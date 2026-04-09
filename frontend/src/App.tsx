// ============================================================
// OMRE Frontend — Main Application
// ============================================================

import { useEffect } from 'react';
import { useStore } from './store';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import InputBar from './components/InputBar';
import IngestModal from './components/IngestModal';

export default function App() {
  const loadDecisions = useStore((s) => s.loadDecisions);
  const ingestModalOpen = useStore((s) => s.ingestModalOpen);

  useEffect(() => {
    loadDecisions();
  }, [loadDecisions]);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <ChatArea />
        <InputBar />
      </main>
      {ingestModalOpen && <IngestModal />}
    </div>
  );
}
