import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ReasoningStep } from '../types';

interface Props { steps: ReasoningStep[]; }

const TYPE_CONFIG: Record<string, { icon: string; label: string; color: string }> = {
  pro:  { icon: 'check_circle', label: 'Pro',  color: '#4ade80' },
  con:  { icon: 'cancel',       label: 'Con',  color: '#ffb4ab' },
  fact: { icon: 'info',         label: 'Fact', color: '#adc6ff' },
  risk: { icon: 'warning',      label: 'Risk', color: '#ffb786' },
};

export default function ReasoningSteps({ steps }: Props) {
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
          <span className="expandable-title">Reasoning Logic & Trade-offs</span>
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
            <div className="reasoning-grid">
              {steps.map((step, i) => {
                const cfg = TYPE_CONFIG[step.stepType] || TYPE_CONFIG.fact;
                return (
                  <motion.div
                    key={i}
                    className="reasoning-step"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08, duration: 0.3 }}
                    whileHover={{ y: -2, backgroundColor: 'var(--surface-bright)' }}
                  >
                    <div className="intent-stripe" style={{ background: cfg.color, opacity: 0.5 }} />
                    <div className="step-top-row">
                      <span className="material-symbols-outlined filled step-type-icon" style={{ color: cfg.color }}>
                        {cfg.icon}
                      </span>
                      <span className="step-type-badge">{cfg.label}: {step.content.split(' ').slice(0, 2).join(' ')}</span>
                    </div>
                    <div className="step-content">{step.content}</div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
