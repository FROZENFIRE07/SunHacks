// ============================================================
// DecisionDetail — Full decision deep-dive page
// ============================================================

import { useStore } from '../store';
import ReasoningSteps from './ReasoningSteps';
import ProvenanceSources from './ProvenanceSources';

const sourceIcons: Record<string, string> = {
  slack: '💬',
  gmail: '📧',
  meeting: '🎙️',
};

export default function DecisionDetail() {
  const decision = useStore((s) => s.selectedDecision);
  const loading = useStore((s) => s.selectedDecisionLoading);
  const setView = useStore((s) => s.setView);

  if (loading) {
    return (
      <div className="decision-detail-page">
        <div className="detail-loading">Loading decision details...</div>
      </div>
    );
  }

  if (!decision) {
    return (
      <div className="decision-detail-page">
        <button className="detail-back-btn" onClick={() => setView('dashboard')}>
          ← Back to Dashboard
        </button>
        <div className="detail-loading">Decision not found.</div>
      </div>
    );
  }

  const getConfidenceColor = (score: number) => {
    if (score >= 0.8) return 'var(--accent-emerald)';
    if (score >= 0.6) return 'var(--accent-amber)';
    return 'var(--accent-rose)';
  };

  const formatDate = (ts: string) => {
    try {
      return new Date(ts).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return ts;
    }
  };

  return (
    <div className="decision-detail-page">
      <button className="detail-back-btn" onClick={() => setView('dashboard')}>
        ← Back to Dashboard
      </button>

      {/* Header */}
      <div className="detail-header">
        <h2>{decision.title}</h2>
        <div className="detail-header-meta">
          <span className={`source-badge ${decision.sourceType}`}>
            {sourceIcons[decision.sourceType] || '📄'} {decision.sourceType}
          </span>
          <span className="confidence-dot" style={{ backgroundColor: getConfidenceColor(decision.confidenceScore) }} />
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {Math.round(decision.confidenceScore * 100)}% confidence
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            {formatDate(decision.timestamp)}
          </span>
          <span style={{
            fontSize: '11px',
            padding: '2px 8px',
            background: 'rgba(255,255,255,0.05)',
            borderRadius: '4px',
            color: 'var(--accent-silver)',
            fontWeight: 600,
          }}>
            {decision.status}
          </span>
        </div>
      </div>

      {/* Problem Statement */}
      <div className="detail-section">
        <div className="detail-section-title">Problem Statement</div>
        <div className="detail-section-content">{decision.problemStatement}</div>
      </div>

      {/* Alternatives Considered */}
      {decision.alternativesConsidered?.length > 0 && (
        <div className="detail-section">
          <div className="detail-section-title">Alternatives Considered</div>
          <div className="detail-section-content">
            <ul className="detail-list">
              {decision.alternativesConsidered.map((alt, i) => (
                <li key={i}>{alt}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Tradeoffs Identified */}
      {decision.tradeoffsIdentified?.length > 0 && (
        <div className="detail-section">
          <div className="detail-section-title">Tradeoffs Identified</div>
          <div className="detail-section-content">
            <ul className="detail-list">
              {decision.tradeoffsIdentified.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Selected Path */}
      <div className="detail-section">
        <div className="detail-section-title">Selected Path</div>
        <div className="detail-section-content" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
          {decision.selectedPath}
        </div>
      </div>

      {/* Justification */}
      <div className="detail-section">
        <div className="detail-section-title">Justification</div>
        <div className="detail-section-content">{decision.justification}</div>
      </div>

      {/* Reasoning Steps */}
      {decision.reasoningSteps?.length > 0 && (
        <div className="detail-section">
          <div className="detail-section-title">Reasoning Chain</div>
          <ReasoningSteps steps={decision.reasoningSteps} />
        </div>
      )}

      {/* Provenance Sources */}
      {decision.provenance?.length > 0 && (
        <div className="detail-section">
          <div className="detail-section-title">Provenance</div>
          <ProvenanceSources sources={decision.provenance} />
        </div>
      )}

      {/* Tags */}
      {decision.tags?.length > 0 && (
        <div className="detail-section">
          <div className="detail-section-title">Tags</div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {decision.tags.filter(t => !t.startsWith('passive-stalker:')).map((tag, i) => (
              <span key={i} className="graph-node-tag">{tag}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
