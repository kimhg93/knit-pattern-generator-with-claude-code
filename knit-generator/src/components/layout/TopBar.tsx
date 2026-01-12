import { useStore } from '../../stores/useStore';
import { exportToPng, downloadPng } from '../../utils/exportUtils';

export function TopBar() {
  const {
    project,
    undo,
    redo,
    history,
    setChatOpen,
    chatOpen,
    exportJson,
    importJson,
    saveToLocalStorage,
  } = useStore();

  const handleExportJson = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${project.title || 'pattern'}.json`;
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const json = event.target?.result as string;
            importJson(json);
            alert('Pattern imported successfully!');
          } catch (error) {
            alert('Failed to import pattern: ' + (error as Error).message);
          }
        };
        reader.readAsText(file);
      }
    };
    input.click();
  };

  const handleExportPng = () => {
    const dataUrl = exportToPng(project, { cellSize: 10, showGrid: true });
    downloadPng(dataUrl, `${project.title || 'pattern'}.png`);
  };

  const handleSave = () => {
    saveToLocalStorage();
    alert('Pattern saved to browser storage!');
  };

  return (
    <div className="top-bar">
      <div className="top-bar-left">
        <h1>🧶 Knit Pattern Generator</h1>
        <span className="project-title">{project.title}</span>
      </div>

      <div className="top-bar-center">
        <button onClick={undo} disabled={history.past.length === 0} title="Undo">
          ↶ Undo
        </button>
        <button onClick={redo} disabled={history.future.length === 0} title="Redo">
          ↷ Redo
        </button>
      </div>

      <div className="top-bar-right">
        <button onClick={handleSave} title="Save to browser">
          💾 Save
        </button>
        <button onClick={handleImportJson} title="Import JSON">
          📁 Import
        </button>
        <button onClick={handleExportJson} title="Export JSON">
          📄 Export JSON
        </button>
        <button onClick={handleExportPng} title="Export PNG">
          🖼️ Export PNG
        </button>
        <button
          onClick={() => setChatOpen(!chatOpen)}
          className="chat-toggle"
          title={chatOpen ? 'Hide Chat' : 'Show Chat'}
        >
          💬 {chatOpen ? 'Hide' : 'Show'} Chat
        </button>
      </div>
    </div>
  );
}
