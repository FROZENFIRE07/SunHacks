// ============================================================
// QueryAgent
// Hybrid search: MongoDB keyword + ChromaDB semantic + Neo4j graph
// Then Groq generates final answer with provenance.
// Token-efficient: uses 8b model, caps output.
// ============================================================

import { ChatGroq } from '@langchain/groq';
import { z } from 'zod';
import { getNeo4jDriver, getChromaCollection } from '../db/connections';
import { DecisionModel } from '../models/Decision';
import { QueryResponse, ReasoningStep, Provenance } from '../types';

/**
 * Zod schema for structured query output.
 * The LLM returns its own confidence and reasoning — not hardcoded.
 */
const QueryOutputSchema = z.object({
  answer: z.string().describe('Plain English answer to the question, 2-3 paragraphs, explaining the WHY behind decisions'),
  confidence: z.number().min(0).max(1).describe('How well the provided data answers the question. 0.9+ = directly answers, 0.5 = partial, <0.3 = barely relevant'),
  reasoningSteps: z.array(
    z.object({
      stepType: z.enum(['pro', 'con', 'fact', 'risk']).describe('Type: pro=supporting evidence, con=counterpoint, fact=data point, risk=identified risk'),
      content: z.string().describe('The reasoning step content — a specific logical point'),
      confidence: z.number().min(0).max(1).describe('How certain this step is based on the data'),
    })
  ).describe('Chain of reasoning steps the LLM used to arrive at this answer'),
});

/**
 * Execute hybrid search and generate answer with provenance.
 *
 * Strategy (all run in parallel, then merged):
 * 1. MongoDB keyword search — always runs, catches exact matches
 * 2. ChromaDB semantic search — catches conceptual matches
 * 3. Neo4j graph traversal — pulls reasoning chains
 * 4. Merge all context → Groq 8b-instant → plain English answer
 */
export async function queryDecisions(queryText: string): Promise<QueryResponse> {
  const decisionIds: Set<string> = new Set();
  const contextParts: string[] = [];
  let allReasoningSteps: ReasoningStep[] = [];
  let provenanceList: Provenance[] = [];

  // ── 1. MongoDB Keyword Search (ALWAYS runs — fast, reliable) ──
  try {
    const keywords = queryText
      .toLowerCase()
      .replace(/[?!.,'"]/g, '')
      .split(/\s+/)
      .filter(w => w.length > 2 && !['the', 'did', 'why', 'how', 'what', 'was', 'were', 'are', 'and', 'for', 'with', 'that', 'this', 'our', 'you'].includes(w));

    console.log(`🔑 Keywords: [${keywords.join(', ')}]`);

    if (keywords.length > 0) {
      // Build regex that matches ANY keyword
      const regexPattern = keywords.join('|');
      const mongoDocs = await DecisionModel.find({
        $or: [
          { title: { $regex: regexPattern, $options: 'i' } },
          { problemStatement: { $regex: regexPattern, $options: 'i' } },
          { justification: { $regex: regexPattern, $options: 'i' } },
          { selectedPath: { $regex: regexPattern, $options: 'i' } },
          { rawText: { $regex: regexPattern, $options: 'i' } },
          { 'alternativesConsidered': { $regex: regexPattern, $options: 'i' } },
          { 'tradeoffsIdentified': { $regex: regexPattern, $options: 'i' } },
        ],
      })
        .sort({ timestamp: -1 })
        .limit(5)
        .lean();

      console.log(`📦 MongoDB: Found ${mongoDocs.length} keyword matches`);

      for (const doc of mongoDocs) {
        decisionIds.add(doc.decisionId);
        // Build rich context from MongoDB doc
        contextParts.push(
          `Decision: "${doc.title}"\n` +
          `  Problem: ${doc.problemStatement}\n` +
          `  Alternatives: ${doc.alternativesConsidered?.join(', ') || 'none listed'}\n` +
          `  Tradeoffs: ${doc.tradeoffsIdentified?.join(', ') || 'none listed'}\n` +
          `  Selected: ${doc.selectedPath}\n` +
          `  Justification: ${doc.justification}`
        );

        // Collect reasoning steps
        if (doc.reasoningSteps) {
          for (const s of doc.reasoningSteps) {
            allReasoningSteps.push({
              stepType: s.stepType as 'pro' | 'con' | 'fact' | 'risk',
              content: s.content,
              confidence: s.confidence,
            });
          }
        }

        // Collect provenance
        if (doc.provenance) {
          for (const p of doc.provenance) {
            provenanceList.push({
              type: p.type as 'slack' | 'gmail' | 'meeting',
              link: p.link,
              snippet: p.snippet,
              timestamp: p.timestamp,
            });
          }
        }
      }
    }
  } catch (err) {
    console.error('⚠️ MongoDB keyword search error:', (err as Error).message);
  }

  // ── 2. ChromaDB Semantic Search ──────────────────────────────
  try {
    const collection = getChromaCollection();
    const results = await collection.query({
      queryTexts: [queryText],
      nResults: 6,
    });

    if (results.documents && results.documents[0]) {
      const chunks = results.documents[0].filter((d): d is string => d !== null);
      for (const chunk of chunks) {
        contextParts.push(`[Semantic] ${chunk}`);
      }
    }
    if (results.metadatas && results.metadatas[0]) {
      for (const meta of results.metadatas[0]) {
        if (meta && meta.decisionId) {
          decisionIds.add(meta.decisionId as string);
        }
      }
    }
    console.log(`🔍 ChromaDB: Found ${results.documents?.[0]?.length ?? 0} semantic matches`);
  } catch (err) {
    console.error('⚠️ ChromaDB search error:', (err as Error).message);
  }

  // ── 3. Neo4j Graph Traversal ─────────────────────────────────
  try {
    const driver = getNeo4jDriver();
    const session = driver.session();
    try {
      const ids = Array.from(decisionIds);
      if (ids.length > 0) {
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

          contextParts.push(
            `[Graph] Decision: "${d.title}" — Problem: ${d.problemStatement} — Justification: ${d.justification} — Selected: ${d.selectedPath}`
          );

          for (const r of reasons) {
            const props = r.properties;
            const step: ReasoningStep = {
              stepType: props.stepType,
              content: props.content,
              confidence: typeof props.confidence === 'object'
                ? props.confidence.toNumber?.() ?? props.confidence
                : props.confidence,
            };
            // Avoid duplicate steps
            if (!allReasoningSteps.some(s => s.content === step.content)) {
              allReasoningSteps.push(step);
            }
          }
        }
        console.log(`🕸️ Neo4j: Retrieved ${result.records.length} graph contexts`);
      }
    } finally {
      await session.close();
    }
  } catch (err) {
    console.error('⚠️ Neo4j search error:', (err as Error).message);
  }

  // ── 4. Fetch any remaining provenance from MongoDB ───────────
  // For decisions found only via ChromaDB/Neo4j (not MongoDB keyword)
  const allIds = Array.from(decisionIds);
  const missingIds = allIds.filter(id => !provenanceList.some(p => p.link?.includes(id.slice(0, 8))));
  if (missingIds.length > 0) {
    try {
      const extraDocs = await DecisionModel.find({ decisionId: { $in: missingIds } }).lean();
      for (const doc of extraDocs) {
        if (doc.provenance) {
          for (const p of doc.provenance) {
            if (!provenanceList.some(existing => existing.link === p.link)) {
              provenanceList.push({
                type: p.type as 'slack' | 'gmail' | 'meeting',
                link: p.link,
                snippet: p.snippet,
                timestamp: p.timestamp,
              });
            }
          }
        }
      }
    } catch {
      // Non-critical
    }
  }

  // ── 5. Generate Answer with LLM-assessed confidence + reasoning ─
  // Deduplicate context and trim for token efficiency
  const uniqueContext = [...new Set(contextParts)].slice(0, 15).join('\n\n');

  let answer: string;
  let confidence: number;
  let queryReasoningSteps: ReasoningStep[] = [];

  if (uniqueContext.trim().length === 0) {
    answer = "I don't have enough data in organizational memory to answer that. Try ingesting relevant Slack threads, emails, or meeting notes — the system extracts reasoning automatically.";
    confidence = 0;
    queryReasoningSteps = [];
  } else {
    try {
      const llm = new ChatGroq({
        apiKey: process.env.GROQ_API_KEY,
        model: 'llama-3.1-8b-instant',
        temperature: 0.15,
        maxTokens: 800,
      });

      // Use structured output so the LLM returns confidence + reasoning steps
      const structuredLlm = llm.withStructuredOutput(QueryOutputSchema);

      const result = await structuredLlm.invoke([
        {
          role: 'system',
          content: `You are OMRE, an organizational memory reasoning engine. Answer questions about past organizational decisions using ONLY the provided data.

Your output must include:
1. "answer" — plain English answer (2-3 paragraphs). Explain the WHY behind decisions, cite specifics (people, alternatives, tradeoffs). Never invent facts.
2. "confidence" — a float 0.0-1.0 reflecting how well the provided data actually answers the question. 0.9+ means the data directly addresses it. 0.5 means partial. Below 0.3 means the data is barely relevant.
3. "reasoningSteps" — your chain of reasoning for THIS specific question. Each step is a logical point you used to arrive at your answer. Use stepType: "pro" for supporting evidence, "con" for counterpoints, "fact" for objective data points, "risk" for identified risks. Each step needs a confidence score (0.0-1.0) for how certain that step is.`
        },
        {
          role: 'user',
          content: `Question: ${queryText}\n\nOrganizational Data:\n${uniqueContext}`,
        },
      ]);

      answer = result.answer;
      confidence = result.confidence;
      queryReasoningSteps = result.reasoningSteps;
    } catch (err) {
      console.error('⚠️ Groq structured output error — trying plain:', (err as Error).message);
      // Fallback to plain text if structured fails
      try {
        const plainLlm = new ChatGroq({
          apiKey: process.env.GROQ_API_KEY,
          model: 'llama-3.1-8b-instant',
          temperature: 0.15,
          maxTokens: 400,
        });
        const plainResult = await plainLlm.invoke([
          { role: 'system', content: 'Answer the question using only the provided data. Be concise, explain reasoning.' },
          { role: 'user', content: `Question: ${queryText}\n\nData:\n${uniqueContext}` },
        ]);
        answer = typeof plainResult.content === 'string' ? plainResult.content : JSON.stringify(plainResult.content);
        confidence = 0.5;
        queryReasoningSteps = allReasoningSteps; // fall back to stored steps
      } catch (err2) {
        console.error('⚠️ Groq plain error — using fallback:', (err2 as Error).message);
        answer = constructFallbackAnswer(contextParts);
        confidence = 0.3;
        queryReasoningSteps = allReasoningSteps;
      }
    }
  }

  return {
    answer,
    confidence: Math.round(confidence * 100) / 100,
    reasoningSteps: queryReasoningSteps,
    provenance: provenanceList,
  };
}

/**
 * Construct answer from raw context without LLM (rate-limit fallback).
 */
function constructFallbackAnswer(contextParts: string[]): string {
  if (contextParts.length === 0) return "No relevant data found in organizational memory.";

  let answer = `Here's what I found in organizational memory:\n\n`;
  for (const ctx of contextParts.slice(0, 5)) {
    if (!ctx.startsWith('[Semantic]')) {
      answer += `• ${ctx}\n\n`;
    }
  }
  return answer;
}

