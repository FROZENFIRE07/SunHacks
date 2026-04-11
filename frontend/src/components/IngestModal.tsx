import { useState, useRef, useCallback } from 'react';
import { useStore } from '../store';
import { ingestGithubRepo } from '../api';

export default function IngestModal() {
  const [sourceType, setSourceType] = useState<'slack' | 'gmail' | 'meeting'>('slack');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [githubUrl, setGithubUrl] = useState('');
  const [isFetchingGithub, setIsFetchingGithub] = useState(false);
  const [repoUrl, setRepoUrl] = useState('');
  const [isIngestingRepo, setIsIngestingRepo] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ingest = useStore((s) => s.ingest);
  const loadDecisions = useStore((s) => s.loadDecisions);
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
        const lower = file.name.toLowerCase();
        if (lower.includes('slack') || lower.includes('thread')) setSourceType('slack');
        else if (lower.includes('email') || lower.includes('gmail')) setSourceType('gmail');
        else if (lower.includes('meeting') || lower.includes('transcript')) setSourceType('meeting');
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

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) readFile(file);
  }, [readFile]);

  // ── GitHub Issue/PR URL fetch ──────────────────────────────────
  const parseGithubUrl = (url: string): { owner: string; repo: string; type: string; number: string } | null => {
    const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/(issues|pull|discussions)\/(\d+)/);
    if (match) return { owner: match[1], repo: match[2], type: match[3], number: match[4] };
    return null;
  };

  const fetchGithubContent = async () => {
    if (!githubUrl.trim()) return;
    const parsed = parseGithubUrl(githubUrl);
    if (!parsed) {
      setResult({ success: false, message: '❌ Invalid GitHub URL. Use format: github.com/owner/repo/issues/123' });
      return;
    }

    setIsFetchingGithub(true);
    setResult(null);

    try {
      const { owner, repo, type, number } = parsed;
      let text = '';

      if (type === 'issues' || type === 'pull') {
        const issueRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${number}`);
        if (!issueRes.ok) throw new Error(`GitHub API returned ${issueRes.status}`);
        const issue = await issueRes.json();

        text = `# ${issue.title}\n\n`;
        text += `**Repo:** ${owner}/${repo}\n`;
        text += `**Type:** ${type === 'pull' ? 'Pull Request' : 'Issue'} #${number}\n`;
        text += `**Author:** @${issue.user?.login || 'unknown'}\n`;
        text += `**State:** ${issue.state}\n`;
        text += `**Created:** ${issue.created_at}\n`;
        if (issue.labels?.length) text += `**Labels:** ${issue.labels.map((l: any) => l.name).join(', ')}\n`;
        text += `\n---\n\n${issue.body || '(no description)'}\n`;

        const commentsRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues/${number}/comments?per_page=30`);
        if (commentsRes.ok) {
          const comments = await commentsRes.json();
          if (comments.length > 0) {
            text += `\n---\n\n## Discussion (${comments.length} comments)\n\n`;
            for (const c of comments) {
              text += `**@${c.user?.login}** — ${new Date(c.created_at).toLocaleDateString()}:\n${c.body}\n\n`;
            }
          }
        }
      }

      if (text) {
        setRawText(text);
        setFileName(`github-${owner}-${repo}-${type}-${number}`);
        setSourceType('meeting');
        setResult({ success: true, message: `✅ Fetched ${type} #${number} from ${owner}/${repo} (${text.length} chars)` });
      }
    } catch (err) {
      setResult({ success: false, message: `❌ Failed to fetch: ${(err as Error).message}` });
    } finally {
      setIsFetchingGithub(false);
    }
  };

  // ── Ingest entire GitHub repo (no Groq, direct storage) ───────
  const handleRepoIngest = async () => {
    if (!repoUrl.trim() || isIngestingRepo) return;
    setIsIngestingRepo(true);
    setResult(null);

    try {
      const res = await ingestGithubRepo(repoUrl.trim());
      if (res.success) {
        setResult({
          success: true,
          message: `✅ Ingested ${res.ingested} discussions from ${res.repo}\n${(res.decisions || []).map(d => `  • ${d.title}`).join('\n')}`,
        });
        setRepoUrl('');
        loadDecisions();
      } else {
        setResult({ success: false, message: `❌ ${res.error}` });
      }
    } catch (err) {
      setResult({ success: false, message: `❌ ${(err as Error).message}` });
    }
    setIsIngestingRepo(false);
  };

  // ── Submit text (existing Groq pipeline) ──────────────────────
  const handleSubmit = async () => {
    if (!rawText.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setResult(null);
    const res = await ingest(rawText.trim(), sourceType);
    if (res.success) {
      setResult({ success: true, message: `✅ Successfully extracted: "${res.title}"` });
      setRawText('');
      setFileName(null);
      setGithubUrl('');
    } else {
      setResult({ success: false, message: `❌ ${res.error}` });
    }
    setIsSubmitting(false);
  };

  return (
    <div className="modal-overlay" onClick={() => setIngestModalOpen(false)}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">📥 Ingest Data Source</h2>
          <button className="modal-close" onClick={() => setIngestModalOpen(false)}>✕</button>
        </div>

        {/* ── SECTION 1: GitHub Repo Ingest (No Groq) ──────── */}
        <div style={{
          background: 'rgba(88, 166, 255, 0.06)',
          border: '1px solid rgba(88, 166, 255, 0.2)',
          borderRadius: '10px',
          padding: '14px',
          marginBottom: '14px',
        }}>
          <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent-silver)', marginBottom: '8px' }}>
            🐙 Ingest from GitHub Repository
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '10px' }}>
            Paste a public repo URL → Fetches top discussions → Stores directly (no LLM cost)
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <input
              id="repo-url-input"
              type="text"
              className="github-url-input"
              style={{ flex: 1 }}
              placeholder="https://github.com/owner/repo"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleRepoIngest()}
            />
            <button
              className="github-fetch-btn"
              style={{ minWidth: '120px', fontSize: '12px' }}
              onClick={handleRepoIngest}
              disabled={!repoUrl.trim() || isIngestingRepo}
            >
              {isIngestingRepo ? '⏳ Fetching...' : '🚀 Ingest Repo'}
            </button>
          </div>
          {/* Quick pick buttons */}
          {!repoUrl && (
            <div style={{ marginTop: '8px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {['ollama/ollama', 'langchain-ai/langchain', 'crewAIInc/crewAI'].map((r) => (
                <button
                  key={r}
                  style={{
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: 'var(--accent-silver)',
                    fontSize: '10px',
                    cursor: 'pointer',
                    padding: '3px 8px',
                    borderRadius: '10px',
                    fontFamily: 'monospace',
                  }}
                  onClick={() => setRepoUrl(`https://github.com/${r}`)}
                >
                  {r}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Divider ──────────────────────────────────────── */}
        <div style={{ textAlign: 'center', fontSize: '11px', color: 'var(--text-muted)', margin: '4px 0 14px', position: 'relative' }}>
          <span style={{ background: 'var(--bg-primary)', padding: '0 12px', position: 'relative', zIndex: 1 }}>or ingest manually</span>
          <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', background: 'rgba(255,255,255,0.08)' }} />
        </div>

        {/* Source Type Selector */}
        <div className="source-type-selector">
          <button className={`source-type-btn ${sourceType === 'slack' ? 'active' : ''}`} onClick={() => setSourceType('slack')}>💬 Slack</button>
          <button className={`source-type-btn ${sourceType === 'gmail' ? 'active' : ''}`} onClick={() => setSourceType('gmail')}>📧 Email</button>
          <button className={`source-type-btn ${sourceType === 'meeting' ? 'active' : ''}`} onClick={() => setSourceType('meeting')}>🎙️ Meeting</button>
        </div>

        {/* GitHub Issue/PR URL Input */}
        <div className="github-url-section">
          <div className="github-url-row">
            <input
              type="text"
              className="github-url-input"
              placeholder="🔗 Paste GitHub issue/PR URL (e.g. github.com/vercel/next.js/issues/123)"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchGithubContent()}
            />
            <button
              className="github-fetch-btn"
              onClick={fetchGithubContent}
              disabled={!githubUrl.trim() || isFetchingGithub}
            >
              {isFetchingGithub ? '⏳' : '→'}
            </button>
          </div>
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

        {/* Text Input */}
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
            <button className="ingest-quick-action" onClick={() => fileInputRef.current?.click()}>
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
