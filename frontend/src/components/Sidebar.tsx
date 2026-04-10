// ============================================================
// Sidebar — Navigation + Decision list + Ingest button
// ============================================================

import { useStore } from '../store';

const sourceIcons: Record<string, string> = {
  slack: '💬',
  gmail: '📧',
  meeting: '🎙️',
};

export default function Sidebar() {
  const decisions = useStore((s) => s.decisions);
  const decisionsLoading = useStore((s) => s.decisionsLoading);
  const setIngestModalOpen = useStore((s) => s.setIngestModalOpen);
  const activeView = useStore((s) => s.activeView);
  const setView = useStore((s) => s.setView);
  const loadDecisionDetail = useStore((s) => s.loadDecisionDetail);

  const formatDate = (ts: string) => {
    try {
      return new Date(ts).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'var(--accent-emerald)';
    if (score >= 0.6) return 'var(--accent-amber)';
    return 'var(--accent-rose)';
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-header">
        <div className="sidebar-logo" onClick={() => setView('landing')}>
          <div className="sidebar-logo-icon">Ω</div>
          <h1>OMRE</h1>
        </div>
        <div className="sidebar-subtitle">Organizational Memory Engine</div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <button
          className={`sidebar-nav-item ${activeView === 'dashboard' ? 'active' : ''}`}
          onClick={() => setView('dashboard')}
        >
          💬 Chat
        </button>
        <button
          className={`sidebar-nav-item ${activeView === 'data-mines' ? 'active' : ''}`}
          onClick={() => setView('data-mines')}
        >
          ⛏️ Data Mines
        </button>
      </nav>

      {/* Ingest Button */}
      <div className="ingest-panel">
        <button
          id="ingest-button"
          className="ingest-btn"
          onClick={() => setIngestModalOpen(true)}
        >
          <span>＋</span>
          Ingest Discussion
        </button>
      </div>

      {/* Decisions List */}
      <div className="sidebar-section-title">Recent Decisions</div>
      <div className="decision-list">
        {decisionsLoading && (
          <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            Loading decisions...
          </div>
        )}

        {!decisionsLoading && decisions.length === 0 && (
          <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
            No decisions yet. Ingest a discussion to get started.
          </div>
        )}

        {decisions.map((d) => (
          <div
            key={d.decisionId}
            className="decision-item"
            id={`decision-${d.decisionId}`}
            onClick={() => loadDecisionDetail(d.decisionId)}
          >
            <div className="decision-item-title">{d.title}</div>
            <div className="decision-item-meta">
              <span className={`source-badge ${d.sourceType}`}>
                {sourceIcons[d.sourceType] || '📄'} {d.sourceType}
              </span>
              <span
                className="confidence-dot"
                style={{ backgroundColor: getConfidenceColor(d.confidenceScore) }}
              />
              <span>{Math.round(d.confidenceScore * 100)}%</span>
              <span>{formatDate(d.timestamp)}</span>
            </div>
          </div>
        ))}
      </div>
    </aside>
  );
}
