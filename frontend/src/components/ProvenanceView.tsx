import { motion } from 'framer-motion';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { MOCK_PROVENANCE_FEED } from '../mockData';

export default function ProvenanceView() {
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
                    <span className="material-symbols-outlined" style={{ fontSize: 28, color: 'var(--primary)' }}>menu_book</span>
                    <h1 className="font-headline" style={{ fontSize: '2rem', fontWeight: 800 }}>Provenance Feed</h1>
                  </div>
                  <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', maxWidth: 500 }}>
                    All verified source material from Slack and Gmail, indexed chronologically.
                  </p>
                </motion.div>
              </div>

              {/* Provenance Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginLeft: '10%' }}>
                {MOCK_PROVENANCE_FEED.map((item, i) => (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08, duration: 0.35 }}
                    whileHover={{ y: -4, scale: 1.01 }}
                    style={{
                      background: 'var(--surface-container-lowest)',
                      padding: 24,
                      borderRadius: 'var(--radius-xl)',
                      border: '1px solid rgba(66,71,84,0.1)',
                      display: 'flex',
                      gap: 20,
                      cursor: 'pointer',
                      transition: 'background 0.2s',
                    }}
                  >
                    {/* Platform Icon */}
                    <div style={{
                      width: 48, height: 48, borderRadius: 'var(--radius-md)', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: item.type === 'slack' ? '#4a154b' : '#ea4335',
                      color: 'white',
                    }}>
                      <span className="material-symbols-outlined filled" style={{ fontSize: 20 }}>
                        {item.type === 'slack' ? 'hub' : 'mail'}
                      </span>
                    </div>

                    <div style={{ flex: 1 }}>
                      {/* Header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                        <div>
                          <h4 style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--on-surface)', marginBottom: 4 }}>
                            {item.type === 'slack' ? item.channel : item.subject}
                          </h4>
                          <span style={{ fontSize: '0.625rem', padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--surface-container-highest)', color: 'var(--outline)', textTransform: 'uppercase' }}>
                            {item.decisionTitle}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.625rem', color: 'var(--outline)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{item.timestamp}</span>
                      </div>

                      {/* Snippet */}
                      <p style={{ fontSize: '0.8125rem', color: 'var(--on-surface-variant)', fontStyle: 'italic', lineHeight: 1.6, marginBottom: 12 }}>
                        "{item.snippet}"
                      </p>

                      {/* Footer */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--primary)' }}>{item.author}</span>
                        <span style={{ fontSize: '0.625rem', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                          VIEW ORIGINAL
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
