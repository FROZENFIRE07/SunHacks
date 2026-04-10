// ============================================================
// DataMines — Stalker control center: activity feed + mined grid
// ============================================================

import { useEffect } from 'react';
import { useStore } from '../store';

const sourceIcons: Record<string, string> = {
  slack: '💬',
  gmail: '📧',
  meeting: '🎙️',
};

export default function DataMines() {
  const stalkerStatus = useStore((s) => s.stalkerStatus);
  const loadStalkerStatus = useStore((s) => s.loadStalkerStatus);
  const triggerPassiveStalking = useStore((s) => s.triggerPassiveStalking);
  const loadDecisionDetail = useStore((s) => s.loadDecisionDetail);

  useEffect(() => {
    loadStalkerStatus();
    triggerPassiveStalking();
    // Poll status every 5 seconds
    const interval = setInterval(loadStalkerStatus, 5000);
    return () => clearInterval(interval);
  }, [loadStalkerStatus, triggerPassiveStalking]);

  const processedCount = stalkerStatus?.processedCount ?? 0;
  const activityLog = stalkerStatus?.activityLog ?? [];
  const minedDecisions = stalkerStatus?.minedDecisions ?? [];
  const slackStatus = stalkerStatus?.slack;
  const gmailStatus = stalkerStatus?.gmail;

  const formatTime = (ts: string) => {
    try {
      return new Date(ts).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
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
    <div className="data-mines-page">
      {/* Header */}
      <div className="data-mines-header">
        <h2>Data Mines</h2>
        <p>🟢 Passively stalking company activity • Slack, Gmail, Meetings, Docs</p>
      </div>

      {/* Stalking Status */}
      <div className="stalker-status">
        <span className="stalker-pulse" />
        <span className="stalker-status-text">
          Actively listening for new events… <strong>({processedCount} decisions mined)</strong>
        </span>
      </div>

      {/* Slack Live Status */}
      {slackStatus && (
        <div className="stalker-status" style={{ marginBottom: '12px', borderColor: slackStatus.isRunning ? 'rgba(52,211,153,0.2)' : 'var(--border-subtle)' }}>
          <span className="stalker-pulse" style={{ background: slackStatus.isRunning ? 'var(--accent-emerald)' : 'var(--accent-amber)' }} />
          <span className="stalker-status-text">
            {slackStatus.isRunning
              ? <>🟢 <strong>Stalking Slack live</strong> (Socket Mode active) • {slackStatus.messagesProcessed} messages processed</>
              : <>🟡 Slack stalker connecting...</>
            }
          </span>
        </div>
      )}

      {/* Gmail Live Status */}
      {gmailStatus && (
        <div className="stalker-status" style={{ marginBottom: '28px', borderColor: gmailStatus.isRunning ? 'rgba(52,211,153,0.2)' : 'var(--border-subtle)' }}>
          <span className="stalker-pulse" style={{ background: gmailStatus.isRunning ? 'var(--accent-emerald)' : 'var(--accent-amber)' }} />
          <span className="stalker-status-text">
            {gmailStatus.isRunning
              ? <>🟢 <strong>Stalking Gmail</strong> (polling active) • {gmailStatus.emailsProcessed} emails processed</>
              : <>🟡 Gmail stalker connecting...</>
            }
          </span>
        </div>
      )}

      {/* Slack Live Activity */}
      {slackStatus && slackStatus.recentActivity.length > 0 && (
        <div className="activity-section">
          <div className="section-title">⚡ Slack Live Feed</div>
          <div className="activity-feed">
            {slackStatus.recentActivity.map((entry, i) => (
              <div key={`slack-${i}`} className="activity-entry">
                <span className="activity-entry-dot slack" />
                <span className="activity-entry-text">
                  <strong>#{entry.channel}</strong> — @{entry.user}: {entry.text.substring(0, 100)}...
                  {entry.processed && entry.decisionTitle && (
                    <span style={{ color: 'var(--accent-emerald)', marginLeft: '8px' }}>
                      → Mined: "{entry.decisionTitle}"
                    </span>
                  )}
                </span>
                <span className="activity-entry-time">{formatTime(entry.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Gmail Live Activity */}
      {gmailStatus && gmailStatus.recentActivity.length > 0 && (
        <div className="activity-section">
          <div className="section-title">📧 Gmail Feed</div>
          <div className="activity-feed">
            {gmailStatus.recentActivity.map((entry, i) => (
              <div key={`gmail-${i}`} className="activity-entry">
                <span className="activity-entry-dot gmail" />
                <span className="activity-entry-text">
                  <strong>{entry.subject}</strong> — from {entry.from}
                  {entry.processed && entry.decisionTitle && (
                    <span style={{ color: 'var(--accent-emerald)', marginLeft: '8px' }}>
                      → Mined: "{entry.decisionTitle}"
                    </span>
                  )}
                </span>
                <span className="activity-entry-time">{formatTime(entry.timestamp)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Sample Data Activity Feed */}
      <div className="activity-section">
        <div className="section-title">📡 Passive Mining Activity</div>
        <div className="activity-feed">
          {activityLog.length === 0 && (
            <div className="empty-state">
              Waiting for activity... The system is processing data mines in the background.
            </div>
          )}
          {activityLog.map((entry, i) => (
            <div key={`${entry.sampleId}-${i}`} className="activity-entry">
              <span className={`activity-entry-dot ${entry.source}`} />
              <span className="activity-entry-text">{entry.detail}</span>
              <span className="activity-entry-time">{formatTime(entry.timestamp)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Graph Growth */}
      {minedDecisions.length > 0 && (
        <div className="graph-growth">
          <div className="section-title">🕸️ Graph Growth</div>
          <div className="graph-nodes">
            {minedDecisions.map((d) => (
              <span key={d.decisionId} className="graph-node-tag">
                Decision: {d.title.length > 30 ? d.title.substring(0, 30) + '...' : d.title}
              </span>
            ))}
            <span className="graph-node-tag">ReasoningStep × {minedDecisions.length * 3}+</span>
            <span className="graph-node-tag">Source × {minedDecisions.length}</span>
          </div>
          <div className="graph-relationship">
            Decision --HAS_REASON--&gt; ReasoningStep --SOURCED_FROM--&gt; Source
          </div>
          <div className="graph-relationship">
            Decision --INFLUENCED_BY--&gt; Prior Decision
          </div>
        </div>
      )}

      {/* Mined Decisions Grid */}
      <div className="activity-section">
        <div className="section-title">⛏️ Mined Decisions</div>
        <div className="mined-grid">
          {minedDecisions.length === 0 && (
            <div className="empty-state">
              No decisions mined yet. Processing will begin automatically...
            </div>
          )}
          {minedDecisions.map((d) => (
            <div key={d.decisionId} className="mined-card">
              <div className="mined-card-title">{d.title}</div>
              <div className="mined-card-meta">
                <span className={`source-badge ${d.sourceType}`}>
                  {sourceIcons[d.sourceType] || '📄'} {d.sourceType}
                </span>
                <span
                  className="confidence-dot"
                  style={{ backgroundColor: getConfidenceColor(d.confidence) }}
                />
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {Math.round(d.confidence * 100)}%
                </span>
              </div>
              <button
                className="mined-card-explore"
                onClick={() => loadDecisionDetail(d.decisionId)}
              >
                Explore Graph Path →
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
