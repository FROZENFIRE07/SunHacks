import { motion } from 'framer-motion';
import type { ChatMessage } from '../types';
import ReasoningSteps from './ReasoningSteps';
import ProvenanceSources from './ProvenanceSources';

interface Props { message: ChatMessage; }

export default function MessageBubble({ message }: Props) {
  if (message.role === 'user') {
    return (
      <motion.div
        className="message message-user"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
      >
        <span className="message-label">
          <span>User Query • {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </span>
        <div className="message-bubble">{message.content}</div>
      </motion.div>
    );
  }

  const r = message.response;
  if (!r) return null;

  const confLevel = r.confidence >= 80 ? 'HIGH' : r.confidence >= 50 ? 'MEDIUM' : 'LOW';

  return (
    <motion.div
      className="message message-ai"
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
    >
      {/* ANSWER BLOCK */}
      <div className="answer-block">
        <div className="answer-header">
          <span className="confidence-badge" style={{
            background: r.confidence >= 80 ? 'rgba(77,142,255,0.2)' : 'var(--surface-variant)',
            color: r.confidence >= 80 ? 'var(--primary)' : 'var(--outline)'
          }}>
            {confLevel} CONFIDENCE ({Math.round(r.confidence)}%)
          </span>
        </div>
        <div className="answer-text">{r.answer.split('.')[0]}.</div>
        {r.answer.split('.').length > 1 && (
          <p className="answer-detail">{r.answer.split('.').slice(1).join('.').trim()}</p>
        )}
      </div>

      {/* REASONING SECTION */}
      {r.reasoningSteps?.length > 0 && <ReasoningSteps steps={r.reasoningSteps} />}

      {/* PROVENANCE SECTION */}
      {r.provenance?.length > 0 && <ProvenanceSources sources={r.provenance} />}
    </motion.div>
  );
}
