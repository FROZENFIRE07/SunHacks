import { motion } from 'framer-motion';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { MOCK_AUDIT_TRAIL } from '../mockData';

const ACTION_CONFIG: Record<string, { icon: string; color: string }> = {
  DECISION_CREATED:    { icon: 'add_circle', color: '#4ade80' },
  PROVENANCE_LINKED:   { icon: 'link',       color: '#adc6ff' },
  CONFIDENCE_UPDATED:  { icon: 'trending_up', color: '#ffb786' },
  QUERY_EXECUTED:      { icon: 'search',      color: '#b1c6f9' },
  GRAPH_UPDATED:       { icon: 'hub',         color: '#e879a8' },
};

export default function AuditTrailView() {
  return (
    <div className="dashboard-layout">
      <Navbar />
      <div className="dashboard-body">
        <Sidebar />
        <div className="main-content">
          <div className="chat-area" style={{ padding: 40 }}>
            <div style={{ maxWidth: 900, width: '100%', margin: '0 auto' }}>
              {/* Header */}
              <div style={{ marginLeft: '10%', marginBottom: 40 }}>
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 28, color: 'var(--primary)' }}>history</span>
                    <h1 className="font-headline" style={{ fontSize: '2rem', fontWeight: 800 }}>Audit Trail</h1>
                  </div>
                  <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', maxWidth: 500 }}>
                    Complete audit log of all system actions, queries, and intelligence operations.
                  </p>
                </motion.div>
              </div>

              {/* Audit Timeline */}
              <div style={{ marginLeft: '10%', position: 'relative' }}>
                {/* Vertical line */}
                <div style={{ position: 'absolute', left: 19, top: 20, bottom: 20, width: 1, background: 'var(--outline-variant)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {MOCK_AUDIT_TRAIL.map((event, i) => {
                    const cfg = ACTION_CONFIG[event.action] || { icon: 'info', color: 'var(--outline)' };
                    const date = new Date(event.timestamp);
                    const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                    const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                    return (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, x: -16 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.06, duration: 0.35 }}
                        style={{ display: 'flex', gap: 20, paddingBottom: 32, position: 'relative' }}
                      >
                        {/* Dot */}
                        <div style={{
                          width: 40, height: 40, borderRadius: '50%', flexShrink: 0,
                          background: 'var(--surface-container-high)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          border: `2px solid ${cfg.color}`,
                          zIndex: 1,
                        }}>
                          <span className="material-symbols-outlined filled" style={{ fontSize: 18, color: cfg.color }}>{cfg.icon}</span>
                        </div>

                        {/* Content */}
                        <motion.div
                          whileHover={{ y: -2, backgroundColor: 'var(--surface-bright)' }}
                          style={{
                            flex: 1,
                            background: 'var(--surface-container-high)',
                            padding: 20,
                            borderRadius: 'var(--radius-lg)',
                            transition: 'background 0.2s',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                            <div>
                              <span style={{ fontSize: '0.625rem', padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: `${cfg.color}15`, color: cfg.color, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                {event.action.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <span style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase' }}>{dateStr} • {timeStr}</span>
                          </div>

                          <h4 style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--on-surface)', marginBottom: 4 }}>{event.decisionTitle}</h4>
                          <p style={{ fontSize: '0.8125rem', color: 'var(--on-surface-variant)', lineHeight: 1.6 }}>{event.detail}</p>

                          <div style={{ marginTop: 8, fontSize: '0.6875rem', color: 'var(--outline)' }}>
                            Actor: <span style={{ color: 'var(--primary)', fontWeight: 600 }}>{event.actor}</span>
                          </div>
                        </motion.div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
