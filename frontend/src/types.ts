// ============================================================
// Shared Types — mirrors backend data contracts exactly
// ============================================================

export interface ReasoningStep {
  stepType: 'pro' | 'con' | 'fact' | 'risk';
  content: string;
  confidence: number;
}

export interface ProvenanceSource {
  type: 'slack' | 'gmail';
  link: string;
  snippet: string;
  timestamp: string;
  author?: string;
}

export interface QueryResponse {
  answer: string;
  confidence: number;
  reasoningSteps: ReasoningStep[];
  provenance: ProvenanceSource[];
}

export interface DecisionSummary {
  id: string;
  title: string;
  confidence: number;
  primarySource: 'slack' | 'gmail';
  lastUpdated: string;
}

export interface TimelineEvent {
  date: string;
  title: string;
  description: string;
  source: 'slack' | 'gmail';
}

export interface DecisionDetail {
  id: string;
  title: string;
  confidence: number;
  response: QueryResponse;
  timeline: TimelineEvent[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  response?: QueryResponse;
  timestamp: string;
}

// ─── Graph Types ─────────────────────────────────────────
export type GraphNodeType = 'decision' | 'person' | 'system' | 'source';

export interface GraphNode {
  id: string;
  label: string;
  type: GraphNodeType;
  description?: string;
}

export interface GraphLink {
  source: string;
  target: string;
  label?: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
}

// ─── Views ───────────────────────────────────────────────
export type AppView = 'login' | 'dashboard' | 'decisions' | 'provenance' | 'audit' | 'graph' | 'detail';
