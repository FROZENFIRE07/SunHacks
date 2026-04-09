// ============================================================
// ProvenanceSources — Expandable section showing source links
// ============================================================

import { useState } from 'react';
import type { Provenance } from '../types';

interface Props {
  sources: Provenance[];
}

export default function ProvenanceSources({ sources }: Props) {
  const [expanded, setExpanded] = useState(false);

  const formatTime = (ts: string) => {
    try {
      return new Date(ts).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return ts;
    }
  };

  return (
    <div className="expandable-section" id="provenance-section">
      <div className="expandable-header" onClick={() => setExpanded(!expanded)}>
        <div className="expandable-header-left">
          <span className="expandable-icon">📎</span>
          <span className="expandable-title">Provenance Sources</span>
          <span className="expandable-count">{sources.length}</span>
        </div>
        <span className={`expandable-chevron ${expanded ? 'open' : ''}`}>▼</span>
      </div>

      {expanded && (
        <div className="expandable-body">
          {sources.map((src, i) => (
            <div key={i} className="provenance-card" id={`provenance-${i}`}>
              <span className="provenance-icon">
                {src.type === 'slack' ? '💬' : '📧'}
              </span>
              <div className="provenance-info">
                <a
                  href={src.link}
                  className="provenance-link"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {src.link}
                </a>
                <div className="provenance-snippet">{src.snippet}</div>
                <div className="provenance-time">{formatTime(src.timestamp)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
