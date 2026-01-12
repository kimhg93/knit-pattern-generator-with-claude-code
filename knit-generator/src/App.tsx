import { useEffect } from 'react';
import { TopBar } from './components/layout/TopBar';
import { GridCanvas } from './components/canvas/GridCanvas';
import { ToolBar } from './components/canvas/ToolBar';
import { PalettePanel } from './components/palette/PalettePanel';
import { ChatPanel } from './components/chat/ChatPanel';
import { PreviewModal } from './components/modals/PreviewModal';
import { useStore } from './stores/useStore';
import './App.css';

function App() {
  const { chatOpen, loadFromLocalStorage } = useStore();

  useEffect(() => {
    // Load saved pattern on mount
    loadFromLocalStorage();

    // Auto-save every 30 seconds
    const interval = setInterval(() => {
      useStore.getState().saveToLocalStorage();
    }, 30000);

    return () => clearInterval(interval);
  }, [loadFromLocalStorage]);

  return (
    <div className="app">
      <TopBar />

      <div className="workspace">
        <div className="editor-area">
          <ToolBar />
          <div className="canvas-wrapper">
            <GridCanvas />
          </div>
          <PalettePanel />
        </div>

        {chatOpen && (
          <div className="chat-area">
            <ChatPanel />
          </div>
        )}
      </div>

      <PreviewModal />
    </div>
  );
}

export default App;
