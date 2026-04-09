// ============================================================
// MessageBubble — Renders a single chat message
// with expandable Reasoning Steps and Provenance sections
// ============================================================

import { useState } from 'react';
import type { ChatMessage } from '../types';
import ReasoningSteps from './ReasoningSteps';
import ProvenanceSources from './ProvenanceSources';

interface Props {
  message: ChatMessage;
}

export default function MessageBubble({ message }: Props) {
  if (message.role === 'user') {
    return (
      <div className="message message-user">
        <div className="message-bubble">{message.content}</div>
      </div>
    );
  }

  const qr = message.queryResponse;

  return (
    <div className="message message-ai">
      <div className="message-label">
        <span className="message-label-dot" />
        OMRE
      </div>
      <div className="message-bubble">{message.content}</div>

      {/* Confidence Bar */}
      {qr && qr.confidence > 0 && (
        <div className="confidence-bar">
          <span>Confidence</span>
          <div className="confidence-track">
            <div
              className="confidence-fill"
              style={{
                width: `${qr.confidence * 100}%`,
                background:
                  qr.confidence >= 0.7
                    ? 'var(--accent-emerald)'
                    : qr.confidence >= 0.4
                    ? 'var(--accent-amber)'
                    : 'var(--accent-rose)',
              }}
            />
          </div>
          <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {Math.round(qr.confidence * 100)}%
          </span>
        </div>
      )}

      {/* Expandable Reasoning Steps */}
      {qr && qr.reasoningSteps && qr.reasoningSteps.length > 0 && (
        <ReasoningSteps steps={qr.reasoningSteps} />
      )}

      {/* Expandable Provenance Sources */}
      {qr && qr.provenance && qr.provenance.length > 0 && (
        <ProvenanceSources sources={qr.provenance} />
      )}
    </div>
  );
}
