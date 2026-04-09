// ============================================================
// InputBar — Chat input with send button
// ============================================================

import { useState, useRef, type KeyboardEvent } from 'react';
import { useStore } from '../store';

export default function InputBar() {
  const [input, setInput] = useState('');
  const sendQuery = useStore((s) => s.sendQuery);
  const isLoading = useStore((s) => s.isLoading);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    sendQuery(trimmed);
    setInput('');
    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = '48px';
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    // Auto-resize
    const el = e.target;
    el.style.height = '48px';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  };

  return (
    <div className="input-area">
      <div className="input-wrapper">
        <textarea
          ref={textareaRef}
          id="query-input"
          className="input-field"
          placeholder="Ask about any past decision... e.g., 'Why did we choose this vendor?'"
          value={input}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={isLoading}
        />
        <button
          id="send-button"
          className="send-btn"
          onClick={handleSend}
          disabled={!input.trim() || isLoading}
          title="Send query"
        >
          ↗
        </button>
      </div>
    </div>
  );
}
