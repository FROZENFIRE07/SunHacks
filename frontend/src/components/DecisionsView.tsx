import { motion } from 'framer-motion';
import { useStore } from '../store';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { MOCK_DECISIONS } from '../mockData';

export default function DecisionsView() {
  const navigateTo = useStore(s => s.navigateTo);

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
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                    <span className="material-symbols-outlined" style={{ fontSize: 28, color: 'var(--primary)' }}>gavel</span>
                    <h1 className="font-headline" style={{ fontSize: '2rem', fontWeight: 800 }}>Decision Registry</h1>
                  </div>
                  <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem', maxWidth: 500 }}>
                    All organizational decisions extracted and indexed by the Forensic Intel system.
                  </p>
                </motion.div>
              </div>

              {/* Decision Cards */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginLeft: '10%' }}>
                {MOCK_DECISIONS.map((d, i) => (
                  <motion.div
                    key={d.id}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08, duration: 0.35 }}
                    whileHover={{ y: -3, backgroundColor: 'var(--surface-bright)' }}
                    onClick={() => navigateTo('detail', d.id)}
                    style={{
                      background: 'var(--surface-container-high)',
                      padding: 24,
                      borderRadius: 'var(--radius-lg)',
                      cursor: 'pointer',
                      position: 'relative',
                      overflow: 'hidden',
                      transition: 'background 0.2s',
                    }}
                  >
                    {/* Intent stripe */}
                    <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 4, background: d.confidence >= 80 ? '#4ade80' : d.confidence >= 60 ? '#ffb786' : '#ffb4ab', opacity: 0.6 }} />
                    
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <h3 className="font-headline" style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: 8 }}>{d.title}</h3>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span style={{ fontSize: '0.625rem', padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: d.primarySource === 'slack' ? 'rgba(232,121,168,0.15)' : 'rgba(234,134,133,0.15)', color: d.primarySource === 'slack' ? '#e879a8' : '#ea8685', textTransform: 'uppercase', fontWeight: 600 }}>
                            {d.primarySource}
                          </span>
                          <span style={{ fontSize: '0.6875rem', color: 'var(--outline)' }}>{d.lastUpdated}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ padding: '4px 12px', borderRadius: 9999, fontSize: '0.75rem', fontWeight: 700, background: d.confidence >= 80 ? 'rgba(77,142,255,0.15)' : 'var(--surface-variant)', color: d.confidence >= 80 ? 'var(--primary)' : 'var(--outline)' }}>
                          {d.confidence}%
                        </span>
                        <span className="material-symbols-outlined" style={{ fontSize: 18, color: 'var(--outline)' }}>chevron_right</span>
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
