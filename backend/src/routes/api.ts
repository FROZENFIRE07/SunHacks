// ============================================================
// Express Routes — /api/ingest, /api/query, /api/decisions
// ============================================================

import { Router, Request, Response } from 'express';
import { extractReasoning } from '../agents/extractionAgent';
import { storeDecision } from '../agents/storageAgent';
import { queryDecisions } from '../agents/queryAgent';
import { DecisionModel } from '../models/Decision';
import { IngestRequest, QueryRequest } from '../types';

const router = Router();

// ─── POST /api/ingest ──────────────────────────────────────────
// Accept raw text, run extraction chain, store in all DBs
router.post('/ingest', async (req: Request, res: Response) => {
  try {
    const { rawText, sourceType } = req.body as IngestRequest;

    // Validate input
    if (!rawText || !sourceType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: rawText, sourceType',
      });
    }
    if (!['slack', 'gmail', 'meeting'].includes(sourceType)) {
      return res.status(400).json({
        success: false,
        error: 'sourceType must be "slack", "gmail", or "meeting"',
      });
    }

    console.log(`\n📥 Ingesting ${sourceType} data (${rawText.length} chars)...`);

    // Step 1: Extract reasoning using Groq
    console.log('🧠 Running ReasoningExtractionAgent...');
    const extraction = await extractReasoning(rawText, sourceType);
    console.log(`✅ Extracted: "${extraction.title}" (confidence: ${extraction.confidence})`);

    // Step 2: Store across all databases
    console.log('💾 Running StorageAgent...');
    const { decisionId, title } = await storeDecision(extraction, rawText, sourceType);

    return res.status(201).json({
      success: true,
      decisionId,
      title,
    });
  } catch (error) {
    console.error('❌ Ingest error:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to ingest and extract reasoning',
      details: (error as Error).message,
    });
  }
});

// ─── POST /api/query ───────────────────────────────────────────
// Natural language question → hybrid search → answer with provenance
router.post('/query', async (req: Request, res: Response) => {
  try {
    const { queryText } = req.body as QueryRequest;

    if (!queryText) {
      return res.status(400).json({
        error: 'Missing required field: queryText',
      });
    }

    console.log(`\n❓ Query: "${queryText}"`);

    // Run hybrid search + answer generation
    console.log('🔎 Running QueryAgent (hybrid search)...');
    const result = await queryDecisions(queryText);
    console.log(`✅ Answer generated (confidence: ${result.confidence})`);

    return res.json(result);
  } catch (error) {
    console.error('❌ Query error:', error);
    return res.status(500).json({
      error: 'Failed to process query',
      details: (error as Error).message,
    });
  }
});

// ─── GET /api/decisions ────────────────────────────────────────
// List recent decisions for sidebar display
router.get('/decisions', async (_req: Request, res: Response) => {
  try {
    const decisions = await DecisionModel.find()
      .sort({ timestamp: -1 })
      .limit(50)
      .select({
        decisionId: 1,
        title: 1,
        status: 1,
        timestamp: 1,
        confidenceScore: 1,
        tags: 1,
        problemStatement: 1,
        selectedPath: 1,
        sourceType: 1,
        _id: 0,
      })
      .lean();

    return res.json({ decisions });
  } catch (error) {
    console.error('❌ Decisions list error:', error);
    return res.status(500).json({
      error: 'Failed to fetch decisions',
      details: (error as Error).message,
    });
  }
});

// ─── GET /api/decisions/:id ────────────────────────────────────
// Full detail for a specific decision
router.get('/decisions/:id', async (req: Request, res: Response) => {
  try {
    const decision = await DecisionModel.findOne({
      decisionId: req.params.id,
    }).lean();

    if (!decision) {
      return res.status(404).json({ error: 'Decision not found' });
    }

    return res.json(decision);
  } catch (error) {
    console.error('❌ Decision detail error:', error);
    return res.status(500).json({
      error: 'Failed to fetch decision',
      details: (error as Error).message,
    });
  }
});

export default router;
