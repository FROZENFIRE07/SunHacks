// ============================================================
// IngestModal — Modal for ingesting Slack/Gmail/Meeting discussions
// ============================================================

import { useState } from 'react';
import { useStore } from '../store';

export default function IngestModal() {
  const [sourceType, setSourceType] = useState<'slack' | 'gmail' | 'meeting'>('slack');
  const [rawText, setRawText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  const ingest = useStore((s) => s.ingest);
  const setIngestModalOpen = useStore((s) => s.setIngestModalOpen);

  const handleSubmit = async () => {
    if (!rawText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setResult(null);

    const res = await ingest(rawText.trim(), sourceType);

    if (res.success) {
      setResult({ success: true, message: `✅ Successfully extracted: "${res.title}"` });
      setRawText('');
    } else {
      setResult({ success: false, message: `❌ ${res.error}` });
    }
    setIsSubmitting(false);
  };

  const sampleSlack = `#backend-architecture — Slack Thread

@sarah.chen (Tech Lead) — Oct 12, 2024 at 2:15 PM
Team, we need to make a final call on the database for the new microservice.

@mike.patel (Senior Backend) — Oct 12, 2024 at 2:18 PM
I'm strongly in favor of MongoDB. The schema flexibility is critical for the MVP. With PostgreSQL, every schema change means a migration.

@jessica.wright (DBA) — Oct 12, 2024 at 2:22 PM
MongoDB won't give us ACID transactions across collections. PostgreSQL with JSONB gives us the best of both worlds.

@sarah.chen — Oct 12, 2024 at 2:40 PM
Decision: We go with MongoDB. Rationale: Schema flexibility, team expertise 4:1 in MongoDB's favor.`;

  return (
    <div className="modal-overlay" onClick={() => setIngestModalOpen(false)}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">📥 Ingest Discussion</h2>
          <button
            className="modal-close"
            onClick={() => setIngestModalOpen(false)}
          >
            ✕
          </button>
        </div>

        {/* Source Type Selector */}
        <div className="source-type-selector">
          <button
            className={`source-type-btn ${sourceType === 'slack' ? 'active' : ''}`}
            onClick={() => setSourceType('slack')}
          >
            💬 Slack
          </button>
          <button
            className={`source-type-btn ${sourceType === 'gmail' ? 'active' : ''}`}
            onClick={() => setSourceType('gmail')}
          >
            📧 Email
          </button>
          <button
            className={`source-type-btn ${sourceType === 'meeting' ? 'active' : ''}`}
            onClick={() => setSourceType('meeting')}
          >
            🎙️ Meeting
          </button>
        </div>

        {/* Text Input */}
        <textarea
          id="ingest-text-input"
          className="ingest-textarea"
          placeholder="Paste a Slack, email, or meeting thread here..."
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
        />

        {/* Quick sample data button */}
        {!rawText && (
          <button
            style={{
              marginTop: '8px',
              background: 'none',
              border: 'none',
              color: 'var(--accent-silver)',
              fontSize: '12px',
              cursor: 'pointer',
              padding: '4px 0',
              fontFamily: 'Inter, sans-serif',
            }}
            onClick={() => setRawText(sampleSlack)}
          >
            ↳ Load sample Slack thread
          </button>
        )}

        <button
          id="ingest-submit-button"
          className="ingest-submit"
          onClick={handleSubmit}
          disabled={!rawText.trim() || isSubmitting}
        >
          {isSubmitting ? 'Extracting reasoning...' : 'Ingest & Extract Reasoning'}
        </button>

        {result && (
          <div className={`ingest-result ${result.success ? 'success' : 'error'}`}>
            {result.message}
          </div>
        )}
      </div>
    </div>
  );
}
