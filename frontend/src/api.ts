// ============================================================
// API Client — connects to OMRE backend
// ============================================================

import type { QueryResponse, DecisionSummary, IngestResponse } from './types';

const API_BASE = '/api';

/**
 * Submit a natural language query to the QueryAgent.
 */
export async function submitQuery(queryText: string): Promise<QueryResponse> {
  const res = await fetch(`${API_BASE}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ queryText }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error || `Query failed (${res.status})`);
  }
  return res.json();
}

/**
 * Ingest raw text through the extraction pipeline.
 */
export async function ingestText(
  rawText: string,
  sourceType: 'slack' | 'gmail'
): Promise<IngestResponse> {
  const res = await fetch(`${API_BASE}/ingest`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ rawText, sourceType }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error || `Ingest failed (${res.status})`);
  }
  return res.json();
}

/**
 * Fetch list of recent decisions for sidebar.
 */
export async function fetchDecisions(): Promise<DecisionSummary[]> {
  const res = await fetch(`${API_BASE}/decisions`);
  if (!res.ok) {
    throw new Error(`Failed to fetch decisions (${res.status})`);
  }
  const data = await res.json();
  return data.decisions;
}
