// ============================================================
// ChatArea — Main chat display with messages + welcome screen
// ============================================================

import { useRef, useEffect } from 'react';
import { useStore } from '../store';
import MessageBubble from './MessageBubble';

export default function ChatArea() {
  const messages = useStore((s) => s.messages);
  const isLoading = useStore((s) => s.isLoading);
  const setExampleQuery = useStore((s) => s.setExampleQuery);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const exampleQueries = [
    'Why did we choose MongoDB over PostgreSQL?',
    'What CDN vendor did we select and why?',
    'What were the tradeoffs with Auth0?',
    'What security risks were identified?',
  ];

  if (messages.length === 0 && !isLoading) {
    return (
      <div className="chat-area">
        <div className="welcome-screen">
          <div className="welcome-icon">🧠</div>
          <h2>Ask Your Organization's Memory</h2>
          <p>
            Query past decisions and uncover the reasoning behind them. 
            OMRE searches across Slack threads and email discussions to find
            not just <em>what</em> was decided, but <em>why</em>.
          </p>
          <div className="example-queries">
            {exampleQueries.map((q) => (
              <button
                key={q}
                className="example-query"
                onClick={() => setExampleQuery(q)}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="chat-area">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}

      {isLoading && (
        <div className="message message-ai">
          <div className="message-label">
            <span className="message-label-dot" />
            OMRE
          </div>
          <div className="skeleton-loader">
            <div className="thinking-indicator">
              <span className="thinking-dots">
                <span></span>
                <span></span>
                <span></span>
              </span>
              Searching organizational memory...
            </div>
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
            <div className="skeleton-line" />
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
