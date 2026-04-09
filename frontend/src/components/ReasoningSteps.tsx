// ============================================================
// ReasoningSteps — Expandable section showing reasoning chain
// ============================================================

import { useState } from 'react';
import type { ReasoningStep } from '../types';

interface Props {
  steps: ReasoningStep[];
}

const stepEmoji: Record<string, string> = {
  pro: '✅',
  con: '❌',
  fact: '📊',
  risk: '⚠️',
};

export default function ReasoningSteps({ steps }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="expandable-section" id="reasoning-steps-section">
      <div className="expandable-header" onClick={() => setExpanded(!expanded)}>
        <div className="expandable-header-left">
          <span className="expandable-icon">🧩</span>
          <span className="expandable-title">Reasoning Steps</span>
          <span className="expandable-count">{steps.length}</span>
        </div>
        <span className={`expandable-chevron ${expanded ? 'open' : ''}`}>▼</span>
      </div>

      {expanded && (
        <div className="expandable-body">
          {steps.map((step, i) => (
            <div key={i} className="reasoning-step" id={`step-${i}`}>
              <span className={`step-type-badge ${step.stepType}`}>
                {stepEmoji[step.stepType]} {step.stepType}
              </span>
              <span className="step-content">{step.content}</span>
              <span className="step-confidence">
                {Math.round(step.confidence * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
