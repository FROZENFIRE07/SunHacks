// ============================================================
// API Client — connects to OMRE backend
// ============================================================

import type { QueryResponse, DecisionSummary, DecisionDetail, IngestResponse, StalkerStatus } from './types';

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
  sourceType: 'slack' | 'gmail' | 'meeting'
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

/**
 * Fetch full decision detail by ID.
 */
export async function fetchDecisionDetail(id: string): Promise<DecisionDetail> {
  const res = await fetch(`${API_BASE}/decisions/${id}`);
  if (!res.ok) {
    throw new Error(`Failed to fetch decision (${res.status})`);
  }
  return res.json();
}

/**
 * Trigger passive stalking (fire and forget).
 */
export async function triggerStalker(): Promise<void> {
  try {
    await fetch(`${API_BASE}/stalker/trigger`, { method: 'POST' });
  } catch {
    // Silent — non-critical
  }
}

/**
 * Fetch stalker status and activity log.
 */
export async function fetchStalkerStatus(): Promise<StalkerStatus> {
  const res = await fetch(`${API_BASE}/stalker/status`);
  if (!res.ok) {
    throw new Error(`Failed to fetch stalker status (${res.status})`);
  }
  return res.json();
}

/**
 * Ingest a public GitHub repo — fetches issues and stores directly.
 */
export async function ingestGithubRepo(repoUrl: string): Promise<{
  success: boolean;
  repo?: string;
  ingested?: number;
  decisions?: { decisionId: string; title: string }[];
  error?: string;
}> {
  const res = await fetch(`${API_BASE}/ingest/github`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repoUrl }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Network error' }));
    throw new Error(err.error || `GitHub ingest failed (${res.status})`);
  }
  return res.json();
}
