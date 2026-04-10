// ============================================================
// IngestModal — Drag & Drop + paste for ingesting discussions
// Supports .md, .txt, .json files and plain text paste
// ============================================================

import { useState, useRef, useCallback } from 'react';
import { useStore } from '../store';

export default function IngestModal() {
  const [sourceType, setSourceType] = useState<'slack' | 'gmail' | 'meeting'>('slack');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ingest = useStore((s) => s.ingest);
  const setIngestModalOpen = useStore((s) => s.setIngestModalOpen);

  // ── Read file contents ─────────────────────────────────────────
  const readFile = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text) {
        setRawText(text);
        setFileName(file.name);
        setResult(null);

        // Auto-detect source type from filename/content
        const lower = file.name.toLowerCase();
        if (lower.includes('slack') || lower.includes('thread')) {
          setSourceType('slack');
        } else if (lower.includes('email') || lower.includes('gmail') || lower.includes('mail')) {
          setSourceType('gmail');
        } else if (lower.includes('meeting') || lower.includes('transcript') || lower.includes('standup')) {
          setSourceType('meeting');
        }
      }
    };
    reader.readAsText(file);
  }, []);

  // ── Drag & Drop handlers ───────────────────────────────────────
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (['md', 'txt', 'json', 'csv', 'log'].includes(ext || '')) {
        readFile(file);
      } else {
        setResult({ success: false, message: `❌ Unsupported file type: .${ext}. Use .md, .txt, .json, .csv, or .log` });
      }
    }
  }, [readFile]);

  // ── File input handler ─────────────────────────────────────────
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  }, [readFile]);

  // ── Submit ─────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!rawText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setResult(null);

    const res = await ingest(rawText.trim(), sourceType);

    if (res.success) {
      setResult({ success: true, message: `✅ Successfully extracted: "${res.title}"` });
      setRawText('');
      setFileName(null);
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
          <button className="modal-close" onClick={() => setIngestModalOpen(false)}>✕</button>
        </div>

        {/* Source Type Selector */}
        <div className="source-type-selector">
          <button className={`source-type-btn ${sourceType === 'slack' ? 'active' : ''}`} onClick={() => setSourceType('slack')}>💬 Slack</button>
          <button className={`source-type-btn ${sourceType === 'gmail' ? 'active' : ''}`} onClick={() => setSourceType('gmail')}>📧 Email</button>
          <button className={`source-type-btn ${sourceType === 'meeting' ? 'active' : ''}`} onClick={() => setSourceType('meeting')}>🎙️ Meeting</button>
        </div>

        {/* Drag & Drop Zone */}
        <div
          className={`drop-zone ${isDragging ? 'drop-zone-active' : ''} ${rawText ? 'drop-zone-filled' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !rawText && fileInputRef.current?.click()}
        >
          {!rawText ? (
            <div className="drop-zone-placeholder">
              <div className="drop-zone-icon">{isDragging ? '📂' : '📄'}</div>
              <div className="drop-zone-text">{isDragging ? 'Drop file here...' : 'Drag & drop .md, .txt, or .json file'}</div>
              <div className="drop-zone-or">or click to browse • or paste below</div>
            </div>
          ) : (
            <div className="drop-zone-loaded">
              {fileName && <div className="drop-zone-filename">📎 {fileName}</div>}
              <button className="drop-zone-clear" onClick={(e) => { e.stopPropagation(); setRawText(''); setFileName(null); }}>✕ Clear</button>
            </div>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.txt,.json,.csv,.log"
          style={{ display: 'none' }}
          onChange={handleFileSelect}
        />

        {/* Text Input (also works for paste) */}
        <textarea
          id="ingest-text-input"
          className="ingest-textarea"
          placeholder="Or paste a Slack thread, email, or meeting transcript here..."
          value={rawText}
          onChange={(e) => { setRawText(e.target.value); setFileName(null); }}
        />

        {/* Quick actions */}
        {!rawText && (
          <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
            <button
              className="ingest-quick-action"
              onClick={() => setRawText(sampleSlack)}
            >
              ↳ Load sample Slack thread
            </button>
            <button
              className="ingest-quick-action"
              onClick={() => fileInputRef.current?.click()}
            >
              📁 Browse files
            </button>
          </div>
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
