// ============================================================
// StorageAgent
// Saves extracted reasoning to all three data stores:
// 1. MongoDB (raw document)
// 2. ChromaDB (vector embeddings with metadata)
// 3. Neo4j (graph: Decision → ReasoningStep, Decision → Source)
// ============================================================

import { v4 as uuidv4 } from 'uuid';
import { DecisionModel } from '../models/Decision';
import { getNeo4jDriver, getChromaCollection } from '../db/connections';
import { ExtractionResult, Decision } from '../types';

/**
 * Store extraction results across all three databases.
 *
 * @param extraction - Structured extraction from the ReasoningExtractionAgent
 * @param rawText - Original raw text
 * @param sourceType - 'slack' or 'gmail'
 * @returns The decision ID and title
 */
export async function storeDecision(
  extraction: ExtractionResult,
  rawText: string,
  sourceType: 'slack' | 'gmail' | 'meeting'
): Promise<{ decisionId: string; title: string }> {
  const decisionId = uuidv4();
  const timestamp = new Date().toISOString();

  // ── 1. Save to MongoDB ──────────────────────────────────────
  const mongoDoc = await DecisionModel.create({
    decisionId,
    title: extraction.title,
    status: 'RESOLVED',
    timestamp,
    confidenceScore: extraction.confidence,
    tags: extraction.tags,
    problemStatement: extraction.problemStatement,
    alternativesConsidered: extraction.alternatives,
    tradeoffsIdentified: extraction.tradeoffs,
    selectedPath: extraction.selectedPath,
    justification: extraction.justification,
    sourceType,
    rawText,
    reasoningSteps: extraction.reasoningSteps,
    provenance: [
      {
        type: sourceType,
        link: sourceType === 'slack'
          ? `slack://channel/decision-${decisionId.slice(0, 8)}`
          : `mailto:thread-${decisionId.slice(0, 8)}`,
        snippet: rawText.substring(0, 200),
        timestamp,
      },
    ],
  });
  console.log(`📦 MongoDB: Saved decision "${extraction.title}" (${decisionId})`);

  // ── 2. Save to ChromaDB ─────────────────────────────────────
  try {
    const collection = getChromaCollection();

    // Create searchable text chunks from the decision data
    const documents = [
      `Decision: ${extraction.title}. Problem: ${extraction.problemStatement}. Justification: ${extraction.justification}. Selected: ${extraction.selectedPath}.`,
      `Alternatives considered: ${extraction.alternatives.join('. ')}`,
      `Tradeoffs: ${extraction.tradeoffs.join('. ')}`,
      ...extraction.reasoningSteps.map(
        (step) => `[${step.stepType.toUpperCase()}] ${step.content}`
      ),
    ];

    const ids = documents.map((_, i) => `${decisionId}-chunk-${i}`);
    const metadatas = documents.map(() => ({
      decisionId,
      sourceType,
      timestamp: Date.now(),
    }));

    await collection.add({
      ids,
      documents,
      metadatas,
    });
    console.log(`🔍 ChromaDB: Stored ${documents.length} chunks for decision ${decisionId}`);
  } catch (err) {
    console.error('⚠️ ChromaDB storage error (non-fatal):', (err as Error).message);
  }

  // ── 3. Save to Neo4j ────────────────────────────────────────
  try {
    const driver = getNeo4jDriver();
    const session = driver.session();

    try {
      // Create Decision node
      await session.run(
        `MERGE (d:Decision {decisionId: $decisionId})
         SET d.title = $title,
             d.problemStatement = $problemStatement,
             d.selectedPath = $selectedPath,
             d.justification = $justification,
             d.confidence = $confidence,
             d.timestamp = $timestamp,
             d.status = 'RESOLVED',
             d.tags = $tags`,
        {
          decisionId,
          title: extraction.title,
          problemStatement: extraction.problemStatement,
          selectedPath: extraction.selectedPath,
          justification: extraction.justification,
          confidence: extraction.confidence,
          timestamp,
          tags: extraction.tags,
        }
      );

      // Create ReasoningStep nodes with HAS_REASON relationships
      for (let i = 0; i < extraction.reasoningSteps.length; i++) {
        const step = extraction.reasoningSteps[i];
        const stepId = `${decisionId}-step-${i}`;
        await session.run(
          `MATCH (d:Decision {decisionId: $decisionId})
           MERGE (r:ReasoningStep {id: $stepId})
           SET r.stepType = $stepType,
               r.content = $content,
               r.confidence = $confidence,
               r.orderIndex = $orderIndex
           MERGE (d)-[:HAS_REASON]->(r)`,
          {
            decisionId,
            stepId,
            stepType: step.stepType,
            content: step.content,
            confidence: step.confidence,
            orderIndex: i,
          }
        );
      }

      // Create Source node with SOURCED_FROM relationship
      const sourceId = uuidv4();
      await session.run(
        `MATCH (d:Decision {decisionId: $decisionId})
         MERGE (s:Source {id: $sourceId})
         SET s.type = $sourceType,
             s.snippet = $snippet,
             s.timestamp = $timestamp
         MERGE (d)-[:SOURCED_FROM]->(s)`,
        {
          decisionId,
          sourceId,
          sourceType,
          snippet: rawText.substring(0, 500),
          timestamp,
        }
      );

      console.log(`🕸️ Neo4j: Created graph for decision ${decisionId}`);
    } finally {
      await session.close();
    }
  } catch (err) {
    console.error('⚠️ Neo4j storage error (non-fatal):', (err as Error).message);
  }

  return { decisionId, title: extraction.title };
}
