// ============================================================
// Shared Types — mirrors backend data contracts exactly
// ============================================================

export interface ReasoningStep {
  stepType: 'pro' | 'con' | 'fact' | 'risk';
  content: string;
  confidence: number;
}

export interface Provenance {
  type: 'slack' | 'gmail';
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
  sourceType: 'slack' | 'gmail';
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
