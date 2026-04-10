// ============================================================
// LandingPage — Premium hero with animated gradient text
// ============================================================

import { useStore } from '../store';

export default function LandingPage() {
  const setView = useStore((s) => s.setView);

  return (
    <div className="landing-page">
      <div className="landing-bg-grid" />
      <div className="landing-glow" />

      <div className="landing-badge">
        <span className="landing-badge-dot" />
        Organizational Intelligence
      </div>

      <h1 className="landing-title">
        Memory That<br />Reasons
      </h1>

      <p className="landing-subtitle">
        OMRE captures the <em>why</em> behind every decision your organization makes. 
        It silently monitors Slack, Gmail, and meetings — extracting reasoning chains, 
        tradeoffs, and provenance into a living knowledge graph.
      </p>

      <div className="landing-features">
        <div className="feature-card">
          <span className="feature-card-icon">🧠</span>
          <h3>Memory Engine</h3>
          <p>Dual-layer architecture — vector embeddings for semantic search, Neo4j graph for causal reasoning chains.</p>
        </div>
        <div className="feature-card">
          <span className="feature-card-icon">⛓️</span>
          <h3>Reasoning Chains</h3>
          <p>Every decision preserves the full dialectic — problem, alternatives, tradeoffs, and justification.</p>
        </div>
        <div className="feature-card">
          <span className="feature-card-icon">🔍</span>
          <h3>Full Provenance</h3>
          <p>Trace any answer back to the exact Slack thread, email, or meeting that produced it.</p>
        </div>
      </div>

      <div className="landing-buttons">
        <button
          id="enter-dashboard-btn"
          className="landing-cta"
          onClick={() => setView('dashboard')}
        >
          Enter Dashboard →
        </button>
        <button
          className="landing-cta landing-cta-secondary"
          onClick={() => setView('data-mines')}
        >
          Data Mines
        </button>
      </div>
    </div>
  );
}
