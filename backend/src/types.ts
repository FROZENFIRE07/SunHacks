// ============================================================
// OMRE Backend - TypeScript Type Definitions
// Organizational Memory & Reasoning Engine
// ============================================================

/**
 * Core Decision entity — the central anchor for all reasoning chains.
 */
export interface Decision {
  id: string;
  title: string;
  status: 'PROPOSED' | 'DEBATED' | 'RESOLVED' | 'REVERTED';
  timestamp: string; // ISO 8601
  confidenceScore: number; // 0.0 - 1.0
  tags: string[];
  problemStatement: string;
  alternativesConsidered: string[];
  tradeoffsIdentified: string[];
  selectedPath: string;
  justification: string;
  sourceType: 'slack' | 'gmail' | 'meeting';
}

/**
 * Reasoning step — a single logical step in the reasoning chain.
 */
export interface ReasoningStep {
  stepType: 'pro' | 'con' | 'fact' | 'risk' | 'tradeoff' | 'context';
  content: string;
  confidence: number;
}

/**
 * Source provenance — traces back to the original communication.
 */
export interface Provenance {
  type: 'slack' | 'gmail' | 'meeting';
  link: string;
  snippet: string;
  timestamp: string;
}

/**
 * Query response — returned by POST /api/query
 */
export interface QueryResponse {
  answer: string;
  confidence: number;
  reasoningSteps: ReasoningStep[];
  provenance: Provenance[];
}

/**
 * Ingest request body — POST /api/ingest
 */
export interface IngestRequest {
  rawText: string;
  sourceType: 'slack' | 'gmail' | 'meeting';
}

/**
 * Ingest response — returned by POST /api/ingest
 */
export interface IngestResponse {
  success: boolean;
  decisionId: string;
  title: string;
}

/**
 * Extraction result from the ReasoningExtractionAgent.
 * This is the structured output from Groq.
 */
export interface ExtractionResult {
  title: string;
  problemStatement: string;
  alternatives: string[];
  tradeoffs: string[];
  justification: string;
  selectedPath: string;
  confidence: number;
  tags: string[];
  reasoningSteps: ReasoningStep[];
}

/**
 * Query request body — POST /api/query
 */
export interface QueryRequest {
  queryText: string;
}
