// ============================================================
// Zustand Store — Global state management
// ============================================================

import { create } from 'zustand';
import type { ChatMessage, DecisionSummary, DecisionDetail, QueryResponse, StalkerStatus, AppView } from './types';
import { submitQuery, fetchDecisions, fetchDecisionDetail as fetchDetail, ingestText, triggerStalker, fetchStalkerStatus } from './api';

let lastStalkerTrigger = 0;

interface AppState {
  // Routing
  activeView: AppView;
  setView: (view: AppView) => void;

  // Chat state
  messages: ChatMessage[];
  isLoading: boolean;

  // Decisions sidebar
  decisions: DecisionSummary[];
  decisionsLoading: boolean;

  // Decision detail
  selectedDecision: DecisionDetail | null;
  selectedDecisionLoading: boolean;

  // Stalker
  stalkerStatus: StalkerStatus | null;

  // Ingest modal
  ingestModalOpen: boolean;

  // Actions
  sendQuery: (queryText: string) => Promise<void>;
  loadDecisions: () => Promise<void>;
  loadDecisionDetail: (id: string) => Promise<void>;
  ingest: (rawText: string, sourceType: 'slack' | 'gmail' | 'meeting') => Promise<{ success: boolean; title?: string; error?: string }>;
  setIngestModalOpen: (open: boolean) => void;
  setExampleQuery: (query: string) => void;
  triggerPassiveStalking: () => Promise<void>;
  loadStalkerStatus: () => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  activeView: 'landing',
  messages: [],
  isLoading: false,
  decisions: [],
  decisionsLoading: false,
  selectedDecision: null,
  selectedDecisionLoading: false,
  stalkerStatus: null,
  ingestModalOpen: false,

  setView: (view: AppView) => {
    set({ activeView: view });
    // Trigger passive stalking on navigation (silent)
    if (view === 'dashboard' || view === 'data-mines') {
      get().triggerPassiveStalking();
    }
  },

  sendQuery: async (queryText: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: queryText,
      timestamp: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, userMsg],
      isLoading: true,
    }));

    try {
      const response: QueryResponse = await submitQuery(queryText);

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        content: response.answer,
        queryResponse: response,
        timestamp: new Date().toISOString(),
      };

      set((state) => ({
        messages: [...state.messages, aiMsg],
        isLoading: false,
      }));
    } catch (error) {
      const errorMsg: ChatMessage = {
        id: `ai-error-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Error: ${(error as Error).message}. Make sure the backend is running and databases are connected.`,
        timestamp: new Date().toISOString(),
      };

      set((state) => ({
        messages: [...state.messages, errorMsg],
        isLoading: false,
      }));
    }
  },

  loadDecisions: async () => {
    set({ decisionsLoading: true });
    try {
      const decisions = await fetchDecisions();
      set({ decisions, decisionsLoading: false });
    } catch (error) {
      console.error('Failed to load decisions:', error);
      set({ decisionsLoading: false });
    }
  },

  loadDecisionDetail: async (id: string) => {
    set({ selectedDecisionLoading: true, selectedDecision: null });
    try {
      const decision = await fetchDetail(id);
      set({ selectedDecision: decision, selectedDecisionLoading: false, activeView: 'decision-detail' });
    } catch (error) {
      console.error('Failed to load decision detail:', error);
      set({ selectedDecisionLoading: false });
    }
  },

  ingest: async (rawText: string, sourceType: 'slack' | 'gmail' | 'meeting') => {
    try {
      const result = await ingestText(rawText, sourceType);
      // Refresh decisions list after ingestion
      get().loadDecisions();
      return { success: true, title: result.title };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  },

  setIngestModalOpen: (open: boolean) => set({ ingestModalOpen: open }),

  setExampleQuery: (query: string) => {
    set({ activeView: 'dashboard' });
    get().sendQuery(query);
  },

  triggerPassiveStalking: async () => {
    // Debounce — only trigger once per 60 seconds
    const now = Date.now();
    if (now - lastStalkerTrigger < 60000) return;
    lastStalkerTrigger = now;
    try {
      await triggerStalker();
      // Refresh decisions after a delay to allow processing
      setTimeout(() => {
        get().loadDecisions();
        get().loadStalkerStatus();
      }, 3000);
    } catch {
      // Silent
    }
  },

  loadStalkerStatus: async () => {
    try {
      const status = await fetchStalkerStatus();
      set({ stalkerStatus: status });
    } catch {
      // Silent
    }
  },
}));
