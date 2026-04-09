import { useState } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import type { AppView } from '../types';

const NAV_ITEMS: { icon: string; label: string; view: AppView }[] = [
  { icon: 'psychology', label: 'Intelligence', view: 'dashboard' },
  { icon: 'gavel', label: 'Decisions', view: 'decisions' },
  { icon: 'menu_book', label: 'Provenance', view: 'provenance' },
  { icon: 'history', label: 'Audit Trail', view: 'audit' },
  { icon: 'hub', label: 'Knowledge Graph', view: 'graph' },
];

export default function Sidebar() {
  const decisions = useStore(s => s.decisions);
  const currentView = useStore(s => s.currentView);
  const navigateTo = useStore(s => s.navigateTo);
  const [showIngest, setShowIngest] = useState(false);

  return (
    <aside className="sidebar">
      {/* Brand Section */}
      <div style={{ padding: '0 24px', marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', background: 'var(--primary-container)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <span className="material-symbols-outlined" style={{ fontSize: 20, color: 'var(--on-primary-container)' }}>psychology</span>
          </div>
          <div>
            <div className="font-headline" style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--on-surface)' }}>Forensic Intel</div>
            <div style={{ fontSize: '0.625rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.1em', opacity: 0.6 }}>Deep-Obsidian Protocol</div>
          </div>
        </div>
      </div>

      {/* Navigation Items */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: 2, marginBottom: 16 }}>
        {NAV_ITEMS.map((item) => {
          const isActive = currentView === item.view;
          return (
            <motion.div
              key={item.view}
              className="decision-item"
              onClick={() => navigateTo(item.view)}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              style={{
                borderLeftColor: isActive ? 'var(--primary)' : 'transparent',
                opacity: isActive ? 1 : 0.5,
                color: isActive ? 'var(--primary)' : 'var(--on-surface)',
                fontWeight: isActive ? 600 : 400,
                background: isActive ? 'rgba(57, 57, 59, 0.05)' : 'transparent',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span className="material-symbols-outlined" style={{ fontSize: 20 }}>{item.icon}</span>
                <span style={{ fontSize: '0.875rem' }}>{item.label}</span>
              </div>
            </motion.div>
          );
        })}
      </nav>

      {/* Recent Decisions */}
      {decisions.length > 0 && (
        <>
          <div className="sidebar-section-title">Recent Decisions</div>
          <div className="decision-list">
            {decisions.slice(0, 4).map((d, i) => (
              <motion.div
                key={d.id}
                className="decision-item"
                onClick={() => navigateTo('detail', d.id)}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.06, duration: 0.3 }}
                whileHover={{ x: 4, opacity: 1 }}
              >
                <div className="decision-item-title">{d.title}</div>
                <div className="decision-item-meta">
                  <span className={`source-badge ${d.primarySource}`}>{d.primarySource.toUpperCase()}</span>
                  <span className="confidence-dot" style={{ background: d.confidence >= 80 ? '#4ade80' : d.confidence >= 60 ? '#ffb786' : 'var(--error)' }} />
                  <span>{d.confidence}%</span>
                  <span>{d.lastUpdated}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      {/* New Analysis Button */}
      <div className="ingest-panel">
        <motion.button
          className="ingest-btn"
          onClick={() => setShowIngest(true)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.95 }}
        >
          <span className="material-symbols-outlined" style={{ fontSize: 16 }}>add</span>
          New Analysis
        </motion.button>
      </div>

      {showIngest && <IngestModal onClose={() => setShowIngest(false)} />}
    </aside>
  );
}

function IngestModal({ onClose }: { onClose: () => void }) {
  const [sourceType, setSourceType] = useState<'slack' | 'gmail'>('slack');
  const [rawText, setRawText] = useState('');
  const [result, setResult] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!rawText.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: sourceType, rawText }),
      });
      if (res.ok) {
        setResult({ type: 'success', msg: 'Data ingested into the Forensic Intel system.' });
        setRawText('');
      } else {
        setResult({ type: 'error', msg: `Ingestion failed: ${res.statusText}` });
      }
    } catch {
      setResult({ type: 'error', msg: 'Network error — protocol unreachable.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        className="modal-content"
        onClick={e => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
      >
        <div className="modal-header">
          <span className="modal-title">Ingest Intelligence Data</span>
          <button className="modal-close" onClick={onClose}>
            <span className="material-symbols-outlined" style={{ fontSize: 18 }}>close</span>
          </button>
        </div>
        <div className="source-type-selector">
          <button className={`source-type-btn ${sourceType === 'slack' ? 'active' : ''}`} onClick={() => setSourceType('slack')}>Slack Thread</button>
          <button className={`source-type-btn ${sourceType === 'gmail' ? 'active' : ''}`} onClick={() => setSourceType('gmail')}>Gmail Thread</button>
        </div>
        <textarea className="ingest-textarea" value={rawText} onChange={e => setRawText(e.target.value)} placeholder="Paste raw thread content..." />
        <motion.button className="ingest-submit" disabled={!rawText.trim() || loading} onClick={handleSubmit} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.97 }}>
          {loading ? 'Processing...' : 'Initiate Analysis'}
        </motion.button>
        {result && <div className={`ingest-result ${result.type}`}>{result.msg}</div>}
      </motion.div>
    </div>
  );
}
