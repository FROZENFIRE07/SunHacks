// ============================================================
// OMRE Frontend — Main Application with hash-based routing
// ============================================================

import { useEffect } from 'react';
import { useStore } from './store';
import LandingPage from './components/LandingPage';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import InputBar from './components/InputBar';
import IngestModal from './components/IngestModal';
import DataMines from './components/DataMines';
import DecisionDetail from './components/DecisionDetail';

export default function App() {
  const activeView = useStore((s) => s.activeView);
  const loadDecisions = useStore((s) => s.loadDecisions);
  const ingestModalOpen = useStore((s) => s.ingestModalOpen);
  const triggerPassiveStalking = useStore((s) => s.triggerPassiveStalking);

  useEffect(() => {
    loadDecisions();
    // Trigger passive stalking on app load
    triggerPassiveStalking();
  }, [loadDecisions, triggerPassiveStalking]);

  // Landing page — full screen, no sidebar
  if (activeView === 'landing') {
    return <LandingPage />;
  }

  // Dashboard views
  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        {activeView === 'dashboard' && (
          <>
            <ChatArea />
            <InputBar />
          </>
        )}
        {activeView === 'data-mines' && <DataMines />}
        {activeView === 'decision-detail' && <DecisionDetail />}
      </main>
      {ingestModalOpen && <IngestModal />}
    </div>
  );
}
