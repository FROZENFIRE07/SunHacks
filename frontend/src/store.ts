// ============================================================
// Zustand Store — Global state management
// ============================================================

import { create } from 'zustand';
import type { ChatMessage, DecisionSummary, QueryResponse } from './types';
import { submitQuery, fetchDecisions, ingestText } from './api';

interface AppState {
  // Chat state
  messages: ChatMessage[];
  isLoading: boolean;

  // Decisions sidebar
  decisions: DecisionSummary[];
  decisionsLoading: boolean;

  // Ingest modal
  ingestModalOpen: boolean;

  // Actions
  sendQuery: (queryText: string) => Promise<void>;
  loadDecisions: () => Promise<void>;
  ingest: (rawText: string, sourceType: 'slack' | 'gmail') => Promise<{ success: boolean; title?: string; error?: string }>;
  setIngestModalOpen: (open: boolean) => void;
  setExampleQuery: (query: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  messages: [],
  isLoading: false,
  decisions: [],
  decisionsLoading: false,
  ingestModalOpen: false,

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

  ingest: async (rawText: string, sourceType: 'slack' | 'gmail') => {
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
    get().sendQuery(query);
  },
}));
