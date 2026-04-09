// ============================================================
// QueryAgent
// Hybrid search: ChromaDB semantic + Neo4j traversal
// Then Groq generates final answer with provenance.
// ============================================================

import { ChatGroq } from '@langchain/groq';
import { getNeo4jDriver, getChromaCollection } from '../db/connections';
import { DecisionModel } from '../models/Decision';
import { QueryResponse, ReasoningStep, Provenance } from '../types';

/**
 * Execute hybrid search and generate answer with provenance.
 *
 * Strategy:
 * 1. Semantic search in ChromaDB → find relevant decision chunks
 * 2. Extract decisionIds from matched chunks
 * 3. Neo4j traversal → pull reasoning steps and source nodes
 * 4. Fetch full documents from MongoDB
 * 5. Groq generates final answer with full context
 *
 * @param queryText - The user's natural language question
 * @returns Structured query response with answer + reasoning + provenance
 */
export async function queryDecisions(queryText: string): Promise<QueryResponse> {
  let chromaResults: string[] = [];
  let decisionIds: Set<string> = new Set();
  let contextChunks: string[] = [];

  // ── 1. ChromaDB Semantic Search ──────────────────────────────
  try {
    const collection = getChromaCollection();
    const results = await collection.query({
      queryTexts: [queryText],
      nResults: 10,
    });

    if (results.documents && results.documents[0]) {
      contextChunks = results.documents[0].filter((d): d is string => d !== null);
    }
    if (results.metadatas && results.metadatas[0]) {
      for (const meta of results.metadatas[0]) {
        if (meta && meta.decisionId) {
          decisionIds.add(meta.decisionId as string);
        }
      }
    }
    console.log(`🔍 ChromaDB: Found ${contextChunks.length} relevant chunks across ${decisionIds.size} decisions`);
  } catch (err) {
    console.error('⚠️ ChromaDB search error:', (err as Error).message);
  }

  // ── 2. Neo4j Traversal ───────────────────────────────────────
  let graphContext: string[] = [];
  let allReasoningSteps: ReasoningStep[] = [];

  try {
    const driver = getNeo4jDriver();
    const session = driver.session();

    try {
      // If we have decision IDs from vector search, use them
      // Otherwise, do a full-text search on Decision titles
      if (decisionIds.size > 0) {
        const ids = Array.from(decisionIds);
        const result = await session.run(
          `MATCH (d:Decision)-[:HAS_REASON]->(r:ReasoningStep)
           WHERE d.decisionId IN $ids
           OPTIONAL MATCH (d)-[:SOURCED_FROM]->(s:Source)
           RETURN d, collect(DISTINCT r) as reasons, collect(DISTINCT s) as sources
           ORDER BY d.timestamp DESC`,
          { ids }
        );

        for (const record of result.records) {
          const d = record.get('d').properties;
          const reasons = record.get('reasons');

          graphContext.push(
            `Decision: "${d.title}" — Problem: ${d.problemStatement} — Justification: ${d.justification} — Selected: ${d.selectedPath}`
          );

          for (const r of reasons) {
            const props = r.properties;
            allReasoningSteps.push({
              stepType: props.stepType,
              content: props.content,
              confidence: typeof props.confidence === 'object'
                ? props.confidence.toNumber?.() ?? props.confidence
                : props.confidence,
            });
          }
        }
      } else {
        // Fallback: search by title keyword
        const result = await session.run(
          `MATCH (d:Decision)-[:HAS_REASON]->(r:ReasoningStep)
           OPTIONAL MATCH (d)-[:SOURCED_FROM]->(s:Source)
           RETURN d, collect(DISTINCT r) as reasons, collect(DISTINCT s) as sources
           ORDER BY d.timestamp DESC
           LIMIT 5`
        );

        for (const record of result.records) {
          const d = record.get('d').properties;
          const reasons = record.get('reasons');
          decisionIds.add(d.decisionId);

          graphContext.push(
            `Decision: "${d.title}" — Problem: ${d.problemStatement} — Justification: ${d.justification}`
          );

          for (const r of reasons) {
            const props = r.properties;
            allReasoningSteps.push({
              stepType: props.stepType,
              content: props.content,
              confidence: typeof props.confidence === 'object'
                ? props.confidence.toNumber?.() ?? props.confidence
                : props.confidence,
            });
          }
        }
      }
      console.log(`🕸️ Neo4j: Retrieved ${graphContext.length} decision contexts`);
    } finally {
      await session.close();
    }
  } catch (err) {
    console.error('⚠️ Neo4j search error:', (err as Error).message);
  }

  // ── 3. Fetch Full Docs from MongoDB ──────────────────────────
  let provenanceList: Provenance[] = [];
  const ids = Array.from(decisionIds);

  if (ids.length > 0) {
    const mongoDocs = await DecisionModel.find({ decisionId: { $in: ids } }).lean();
    for (const doc of mongoDocs) {
      if (doc.provenance) {
        for (const p of doc.provenance) {
          provenanceList.push({
            type: p.type as 'slack' | 'gmail',
            link: p.link,
            snippet: p.snippet,
            timestamp: p.timestamp,
          });
        }
      }
      // If no reasoning steps from Neo4j, use MongoDB's
      if (allReasoningSteps.length === 0 && doc.reasoningSteps) {
        allReasoningSteps = doc.reasoningSteps.map((s) => ({
          stepType: s.stepType as 'pro' | 'con' | 'fact' | 'risk',
          content: s.content,
          confidence: s.confidence,
        }));
      }
    }
  }

  // ── 4. Groq Final Answer Generation ──────────────────────────
  const combinedContext = [
    ...contextChunks.map((c) => `[Vector Match] ${c}`),
    ...graphContext.map((c) => `[Graph Context] ${c}`),
  ].join('\n\n');

  const llm = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: 'llama-3.3-70b-versatile',
    temperature: 0.2,
  });

  const systemPrompt = `You are an organizational memory assistant. You answer questions about past decisions using retrieved context from the organization's decision database.

IMPORTANT RULES:
- Only answer based on the provided context. If the context doesn't contain enough information, say so.
- Explain the REASONING behind decisions, not just what was decided.
- Be specific — cite people, dates, alternatives considered, and tradeoffs.
- Keep answers concise but thorough (2-4 paragraphs).
- If multiple decisions are relevant, connect them logically.`;

  let answer: string;
  let confidence: number;

  if (combinedContext.trim().length === 0) {
    answer = "I don't have enough context in the organizational memory to answer this question. Try ingesting relevant Slack or Gmail discussions first.";
    confidence = 0;
  } else {
    const result = await llm.invoke([
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content: `Question: ${queryText}\n\nRetrieved Context:\n${combinedContext}\n\nProvide a comprehensive answer explaining the reasoning behind the relevant decisions.`,
      },
    ]);

    answer = typeof result.content === 'string' ? result.content : JSON.stringify(result.content);
    // Estimate confidence based on context density
    confidence = Math.min(0.95, 0.3 + (contextChunks.length * 0.05) + (graphContext.length * 0.1));
  }

  return {
    answer,
    confidence: Math.round(confidence * 100) / 100,
    reasoningSteps: allReasoningSteps,
    provenance: provenanceList,
  };
}
