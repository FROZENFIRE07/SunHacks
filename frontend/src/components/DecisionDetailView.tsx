import { useStore } from '../store';
import Navbar from './Navbar';

const TYPE_CONFIG: Record<string, { icon: string; label: string; color: string; labelDetail: string }> = {
  pro:  { icon: 'add_circle', label: 'PRO',  color: '#b1c6f9', labelDetail: 'Strategic Advantage' },
  con:  { icon: 'cancel',     label: 'CON',  color: '#ffb4ab', labelDetail: 'Operational Risk' },
  fact: { icon: 'info',       label: 'FACT', color: '#adc6ff', labelDetail: 'Technical Fact' },
  risk: { icon: 'warning',    label: 'RISK', color: '#ffb786', labelDetail: 'Operational Risk' },
};

export default function DecisionDetailView() {
  const detail = useStore(s => s.selectedDecisionDetail);
  const navigateTo = useStore(s => s.navigateTo);

  if (!detail) return null;

  const confColor = detail.confidence >= 80
    ? { bg: 'rgba(77,142,255,0.15)', text: '#adc6ff', border: 'rgba(173,198,255,0.3)' }
    : { bg: 'var(--surface-variant)', text: 'var(--outline)', border: 'transparent' };

  return (
    <div className="dashboard-layout">
      <Navbar />
      <div className="detail-view">
        <div className="detail-container">
          {/* Back Navigation */}
          <button className="detail-back" onClick={() => navigateTo('dashboard')}>
            <span className="material-symbols-outlined" style={{ fontSize: 16 }}>arrow_back</span>
            Back to Intelligence
          </button>

          {/* Header Section with Asymmetric Offset */}
          <header className="detail-header">
            <div className="detail-meta">
              <span className="detail-id">Decision ID: DE-{detail.id.slice(0, 4).toUpperCase()}-X</span>
              <span className="detail-conf" style={{ background: confColor.bg, color: confColor.text, border: `1px solid ${confColor.border}` }}>
                {detail.confidence >= 80 ? 'HIGH' : 'MEDIUM'} CONFIDENCE ({Math.round(detail.confidence)}%)
              </span>
            </div>

            <h1 className="detail-title">{detail.title}</h1>

            {/* Primary Conclusion (Glass Panel) */}
            <div className="detail-conclusion glass-panel">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 28, color: 'var(--primary)' }}>auto_awesome</span>
                <div>
                  <div style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: 8 }}>
                    Primary Conclusion
                  </div>
                  <p className="font-headline" style={{ fontSize: '1.5rem', color: 'rgba(216, 226, 255, 0.9)', lineHeight: 1.5 }}>
                    {detail.response.answer}
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* Main Grid: Reasoning + Timeline Sidebar */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32, alignItems: 'start' }}>
            {/* Reasoning Nodes */}
            <section>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginLeft: '10%', marginBottom: 16 }}>
                <h2 className="font-headline" style={{ fontSize: '1.25rem', fontWeight: 700 }}>Reasoning Nodes</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--outline)' }}>Confidence Mean:</span>
                  <span style={{ padding: '4px 8px', background: 'rgba(77,142,255,0.1)', color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 700, borderRadius: 'var(--radius-sm)' }}>
                    {Math.round(detail.response.reasoningSteps.reduce((a, s) => a + s.confidence, 0) / detail.response.reasoningSteps.length)}%
                  </span>
                </div>
              </div>

              <div className="detail-reasoning-grid">
                {detail.response.reasoningSteps.map((step, i) => {
                  const cfg = TYPE_CONFIG[step.stepType] || TYPE_CONFIG.fact;
                  return (
                    <div key={i} className="detail-reasoning-card">
                      <div className="intent-stripe" style={{ background: cfg.color }} />
                      <div className="detail-card-header">
                        <div className="detail-card-type">
                          <span className="material-symbols-outlined filled" style={{ fontSize: 16, color: cfg.color }}>{cfg.icon}</span>
                          <span style={{ fontSize: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: cfg.color, fontWeight: 500 }}>{cfg.labelDetail}</span>
                        </div>
                        <span style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>CONFIDENCE: {Math.round(step.confidence)}%</span>
                      </div>
                      <h3 className="font-headline" style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: 12 }}>
                        {step.content.split(' ').slice(0, 6).join(' ')}
                      </h3>
                      <div className="detail-card-content">{step.content}</div>
                    </div>
                  );
                })}
              </div>

              {/* Provenance Data */}
              <section style={{ marginTop: 80, marginLeft: '10%' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
                  <h2 className="font-headline" style={{ fontSize: '1.25rem', fontWeight: 700 }}>Provenance Data</h2>
                  <div style={{ height: 1, background: 'var(--surface-container-highest)', flex: 1 }} />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {detail.response.provenance.map((src, i) => (
                    <div key={i} style={{
                      background: 'var(--surface-container-low)',
                      padding: 24,
                      borderRadius: 'var(--radius-xl)',
                      border: '1px solid rgba(66,71,84,0.1)',
                      display: 'flex',
                      gap: 24,
                    }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: 'var(--radius-md)', flexShrink: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        background: src.type === 'slack' ? 'var(--surface-container-high)' : 'var(--surface-container-high)',
                        color: src.type === 'slack' ? 'var(--primary-container)' : 'var(--secondary)',
                      }}>
                        <span className="material-symbols-outlined">{src.type === 'slack' ? 'forum' : 'description'}</span>
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ fontSize: '0.625rem', padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--surface-container-highest)', color: 'var(--outline)', textTransform: 'uppercase' }}>
                            {src.type === 'slack' ? `SLACK #${src.author?.split('@')[0] || 'channel'}` : 'EMAIL THREAD'}
                          </span>
                          <span style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>{src.timestamp}</span>
                        </div>
                        <h4 style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--on-surface)', marginBottom: 8 }}>
                          {src.type === 'slack' ? `Thread: ${src.snippet?.slice(0, 50)}` : `Subject: ${src.snippet?.slice(0, 50)}`}
                        </h4>
                        {src.snippet && (
                          <p style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', fontStyle: 'italic', lineHeight: 1.6, marginBottom: 16 }}>
                            "{src.snippet}"
                          </p>
                        )}
                        <a href={src.link} target="_blank" rel="noopener noreferrer" style={{
                          fontSize: '0.625rem', fontWeight: 700, color: 'var(--primary)',
                          display: 'flex', alignItems: 'center', gap: 4, textDecoration: 'none',
                        }}>
                          VIEW FULL DOCUMENT
                          <span className="material-symbols-outlined" style={{ fontSize: 12 }}>open_in_new</span>
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </section>

            {/* Right Sidebar: Timeline + Meta */}
            <aside style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {/* Evolution Timeline */}
              {detail.timeline && detail.timeline.length > 0 && (
                <div className="timeline-panel">
                  <h3 className="timeline-panel-title">
                    <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--primary)' }}>schedule</span>
                    Evolution Timeline
                  </h3>
                  <div className="timeline">
                    {detail.timeline.map((ev, i) => (
                      <div key={i} className="timeline-item">
                        <div className={`timeline-dot ${i === 0 ? 'active' : 'inactive'}`} />
                        <div className="timeline-content">
                          <div className="timeline-date">{ev.date}</div>
                          <div className="timeline-title">{ev.title}</div>
                          <div className="timeline-desc">{ev.description}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Meta Info */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ background: 'rgba(53,52,55,0.3)', padding: 16, borderRadius: 'var(--radius-lg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Model Engine</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>Obsidian-7b-v4</span>
                </div>
                <div style={{ background: 'rgba(53,52,55,0.3)', padding: 16, borderRadius: 'var(--radius-lg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Analysis Cost</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface)' }}>$12.42</span>
                </div>
                <div style={{ background: 'rgba(53,52,55,0.3)', padding: 16, borderRadius: 'var(--radius-lg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>Auth Protocol</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="material-symbols-outlined filled" style={{ fontSize: 14, color: '#4ade80' }}>verified_user</span>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface)' }}>Level 4</span>
                  </div>
                </div>
              </div>

              {/* Related Intelligence */}
              <div>
                <h3 style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.2em', marginBottom: 16 }}>Related Intelligence</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ padding: 12, background: 'var(--surface-container-low)', borderLeft: '2px solid rgba(77,142,255,0.3)', cursor: 'pointer', transition: 'all 0.2s' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: 4 }}>Infrastructure Audit Report</div>
                    <div style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>Entity: Infrastructure Asset Group</div>
                  </div>
                  <div style={{ padding: 12, background: 'var(--surface-container-low)', borderLeft: '2px solid rgba(77,142,255,0.3)', cursor: 'pointer', transition: 'all 0.2s' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, marginBottom: 4 }}>Security Threat Matrix</div>
                    <div style={{ fontSize: '0.625rem', color: 'var(--outline)' }}>Entity: Cybersecurity Matrix</div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>

        {/* Floating Utility Bar (Glassmorphism) */}
        <div style={{
          position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
          padding: '8px 16px', borderRadius: 9999, display: 'flex', alignItems: 'center', gap: 24,
          zIndex: 50, border: '1px solid rgba(66,71,84,0.2)',
        }} className="glass-panel">
          <button style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface)', background: 'none', border: 'none', cursor: 'pointer' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>share</span>
            EXPORT DOSSIER
          </button>
          <div style={{ width: 1, height: 16, background: 'var(--outline-variant)' }} />
          <button style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface)', background: 'none', border: 'none', cursor: 'pointer' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>print</span>
            GENERATE PDF
          </button>
          <div style={{ width: 1, height: 16, background: 'var(--outline-variant)' }} />
          <button style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.75rem', fontWeight: 700, color: 'var(--on-surface)', background: 'none', border: 'none', cursor: 'pointer' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>history_edu</span>
            AUDIT LOG
          </button>
        </div>
      </div>
    </div>
  );
}
