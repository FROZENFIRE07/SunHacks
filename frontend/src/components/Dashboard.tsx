import { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useStore } from '../store';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import MessageBubble from './MessageBubble';

const EXAMPLE_QUERIES = [
  'Why did we decide to migrate to AWS instead of staying on-premise?',
  'What CDN vendor did we select and why?',
  'What were the tradeoffs with Auth0 vs Cognito?',
  'What security risks were identified last quarter?',
];

export default function Dashboard() {
  const messages = useStore(s => s.messages);
  const loading = useStore(s => s.loading);
  const sendQuery = useStore(s => s.sendQuery);
  const [input, setInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim() || loading) return;
    sendQuery(input.trim());
    setInput('');
  };

  const isEmpty = messages.length === 0;

  return (
    <div className="dashboard-layout">
      <Navbar />
      <div className="dashboard-body">
        <Sidebar />
        <div className="main-content">
          <div className="chat-area">
            {isEmpty ? (
              <motion.div
                className="welcome-screen"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <div className="welcome-icon">
                  <span className="material-symbols-outlined" style={{ fontSize: 28 }}>psychology</span>
                </div>
                <h2>Forensic Intelligence</h2>
                <p>
                  Query past decisions and uncover the reasoning behind them.
                  OMRE searches across Slack threads and email discussions to find not just <em>what</em> was decided, but <em>why</em>.
                </p>
                <div className="example-queries">
                  {EXAMPLE_QUERIES.map((q, i) => (
                    <motion.button
                      key={i}
                      className="example-query"
                      onClick={() => { setInput(q); sendQuery(q); }}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + i * 0.1, duration: 0.3 }}
                      whileHover={{ scale: 1.05, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      {q}
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            ) : (
              <>
                {messages.map(m => <MessageBubble key={m.id} message={m} />)}
                {loading && (
                  <motion.div
                    className="skeleton-loader"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="thinking-indicator">
                      <span className="material-symbols-outlined" style={{ fontSize: 16 }}>auto_awesome</span>
                      Assembling forensic dossier
                      <span className="thinking-dots"><span /><span /><span /></span>
                    </div>
                    <div className="skeleton-line" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line" />
                    <div className="skeleton-line" />
                  </motion.div>
                )}
                <div ref={chatEndRef} />
              </>
            )}
          </div>

          {/* Sticky Input Area */}
          <div className="input-area">
            <div className="input-wrapper">
              <div className="input-glass" />
              <div className="input-inner">
                <span className="material-symbols-outlined" style={{ color: 'var(--primary)', fontSize: 20 }}>search</span>
                <input
                  className="input-field"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="Ask anything about our decisions..."
                />
                <motion.button
                  className="send-btn"
                  disabled={!input.trim() || loading}
                  onClick={handleSend}
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                >
                  <span className="material-symbols-outlined" style={{ fontSize: 20 }}>arrow_upward</span>
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
