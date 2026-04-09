import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ProvenanceSource } from '../types';

interface Props { sources: ProvenanceSource[]; }

export default function ProvenanceSources({ sources }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="expandable-section">
      <motion.div
        className="expandable-header"
        onClick={() => setExpanded(!expanded)}
        whileHover={{ x: 2 }}
        whileTap={{ scale: 0.99 }}
      >
        <div className="expandable-header-left">
          <span className="expandable-title">Provenance / Sources</span>
        </div>
        <span className="section-rule" />
        <motion.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: 0.25 }}>
          <span className="material-symbols-outlined" style={{ fontSize: 16, color: 'var(--outline)' }}>expand_more</span>
        </motion.span>
      </motion.div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className="expandable-body">
              {sources.map((src, i) => (
                <motion.a
                  key={i}
                  href={src.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="provenance-card"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1, duration: 0.3 }}
                  whileHover={{ y: -4, scale: 1.01 }}
                >
                  <div className={`provenance-type-icon ${src.type}`}>
                    <span className="material-symbols-outlined filled" style={{ fontSize: 20 }}>
                      {src.type === 'slack' ? 'hub' : 'mail'}
                    </span>
                  </div>
                  <div className="provenance-info">
                    <div className="provenance-source-label">
                      <span className="provenance-platform">
                        {src.type === 'slack' ? `Slack ${src.author ? `#${src.author.replace('@', '')}` : ''}` : `Email Thread`}
                      </span>
                      <span className="provenance-time">{src.timestamp}</span>
                    </div>
                    {src.snippet && <p className="provenance-snippet">"{src.snippet}"</p>}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      {src.author && <span className="provenance-author">{src.author}</span>}
                      <span className="provenance-view-link" style={{ marginLeft: 'auto' }}>View Original</span>
                    </div>
                  </div>
                </motion.a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
