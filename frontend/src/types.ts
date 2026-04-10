// ============================================================
// Shared Types — mirrors backend data contracts exactly
// ============================================================

export interface ReasoningStep {
  stepType: 'pro' | 'con' | 'fact' | 'risk';
  content: string;
  confidence: number;
}

export interface Provenance {
  type: 'slack' | 'gmail' | 'meeting';
  link: string;
  snippet: string;
  timestamp: string;
}

export interface QueryResponse {
  answer: string;
  confidence: number;
  reasoningSteps: ReasoningStep[];
  provenance: Provenance[];
}

export interface DecisionSummary {
  decisionId: string;
  title: string;
  status: string;
  timestamp: string;
  confidenceScore: number;
  tags: string[];
  problemStatement: string;
  selectedPath: string;
  sourceType: 'slack' | 'gmail' | 'meeting';
}

export interface DecisionDetail {
  decisionId: string;
  title: string;
  status: string;
  timestamp: string;
  confidenceScore: number;
  tags: string[];
  problemStatement: string;
  alternativesConsidered: string[];
  tradeoffsIdentified: string[];
  selectedPath: string;
  justification: string;
  sourceType: 'slack' | 'gmail' | 'meeting';
  rawText: string;
  reasoningSteps: ReasoningStep[];
  provenance: Provenance[];
}

export interface IngestResponse {
  success: boolean;
  decisionId: string;
  title: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  queryResponse?: QueryResponse;
  timestamp: string;
}

export interface ActivityLogEntry {
  timestamp: string;
  source: string;
  action: string;
  detail: string;
  sampleId: string;
}

export interface StalkerStatus {
  isActive: boolean;
  processedCount: number;
  totalSamples: number;
  activityLog: ActivityLogEntry[];
  minedDecisions: {
    decisionId: string;
    title: string;
    sourceType: string;
    confidence: number;
    timestamp: string;
  }[];
  slack?: {
    isRunning: boolean;
    messagesProcessed: number;
    recentActivity: {
      timestamp: string;
      channel: string;
      user: string;
      text: string;
      processed: boolean;
      decisionTitle?: string;
    }[];
  };
  gmail?: {
    isRunning: boolean;
    emailsProcessed: number;
    recentActivity: {
      timestamp: string;
      subject: string;
      from: string;
      processed: boolean;
      decisionTitle?: string;
    }[];
  };
}

export type AppView = 'landing' | 'dashboard' | 'data-mines' | 'decision-detail';
