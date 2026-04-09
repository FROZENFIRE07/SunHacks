// ============================================================
// OMRE Frontend — Main Application with View Routing
// ============================================================

import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from './store';
import LoginScreen from './components/LoginScreen';
import Dashboard from './components/Dashboard';
import DecisionDetailView from './components/DecisionDetailView';
import DecisionsView from './components/DecisionsView';
import ProvenanceView from './components/ProvenanceView';
import AuditTrailView from './components/AuditTrailView';
import GraphView from './components/GraphView';

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export default function App() {
  const currentView = useStore((s) => s.currentView);

  const renderView = () => {
    switch (currentView) {
      case 'login':
        return <LoginScreen key="login" />;
      case 'dashboard':
        return <Dashboard key="dashboard" />;
      case 'decisions':
        return <DecisionsView key="decisions" />;
      case 'provenance':
        return <ProvenanceView key="provenance" />;
      case 'audit':
        return <AuditTrailView key="audit" />;
      case 'graph':
        return <GraphView key="graph" />;
      case 'detail':
        return <DecisionDetailView key="detail" />;
      default:
        return <LoginScreen key="default" />;
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={currentView}
        variants={pageVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        style={{ minHeight: '100vh' }}
      >
        {renderView()}
      </motion.div>
    </AnimatePresence>
  );
}
