// ============================================================
// Zustand Store — Global state management
// ============================================================

import { create } from 'zustand';
import type { ChatMessage, DecisionSummary, AppView, DecisionDetail, GraphNode } from './types';
import { MOCK_DECISIONS, MOCK_QUERY_RESPONSE, MOCK_DECISION_DETAIL } from './mockData';

interface AppState {
  // Auth
  isAuthenticated: boolean;
  userEmail: string;

  // Navigation
  currentView: AppView;
  selectedDecisionId: string | null;
  selectedDecisionDetail: DecisionDetail | null;

  // Graph
  selectedGraphNode: GraphNode | null;
  graphPanelOpen: boolean;

  // Chat state
  messages: ChatMessage[];
  loading: boolean;

  // Decisions sidebar
  decisions: DecisionSummary[];

  // Actions
  login: (email: string, password: string) => void;
  demoLogin: () => void;
  logout: () => void;
  navigateTo: (view: AppView, decisionId?: string) => void;
  sendQuery: (queryText: string) => Promise<void>;
  selectGraphNode: (node: GraphNode | null) => void;
  closeGraphPanel: () => void;
}

export const useStore = create<AppState>((set) => ({
  isAuthenticated: false,
  userEmail: '',
  currentView: 'login',
  selectedDecisionId: null,
  selectedDecisionDetail: null,
  selectedGraphNode: null,
  graphPanelOpen: false,
  messages: [],
  loading: false,
  decisions: [],

  login: (email: string, _password: string) => {
    set({ isAuthenticated: true, userEmail: email, currentView: 'dashboard', decisions: MOCK_DECISIONS });
  },

  demoLogin: () => {
    set({ isAuthenticated: true, userEmail: 'demo@orgmemory.ai', currentView: 'dashboard', decisions: MOCK_DECISIONS });
  },

  logout: () => {
    set({ isAuthenticated: false, userEmail: '', currentView: 'login', messages: [], decisions: [], selectedDecisionDetail: null, selectedGraphNode: null, graphPanelOpen: false });
  },

  navigateTo: (view: AppView, decisionId?: string) => {
    if (view === 'detail' && decisionId) {
      set({ currentView: 'detail', selectedDecisionId: decisionId, selectedDecisionDetail: MOCK_DECISION_DETAIL, graphPanelOpen: false, selectedGraphNode: null });
    } else {
      set({ currentView: view, selectedDecisionDetail: null, graphPanelOpen: false, selectedGraphNode: null });
    }
  },

  selectGraphNode: (node: GraphNode | null) => {
    set({ selectedGraphNode: node, graphPanelOpen: !!node });
  },

  closeGraphPanel: () => {
    set({ selectedGraphNode: null, graphPanelOpen: false });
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
      loading: true,
    }));

    await new Promise((r) => setTimeout(r, 1800));

    const aiMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      content: MOCK_QUERY_RESPONSE.answer,
      response: MOCK_QUERY_RESPONSE,
      timestamp: new Date().toISOString(),
    };

    set((state) => ({
      messages: [...state.messages, aiMsg],
      loading: false,
    }));
  },
}));
