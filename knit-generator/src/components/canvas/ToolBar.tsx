import { useStore } from '../../stores/useStore';
import { Tool } from '../../types';

export function ToolBar() {
  const { tool, setTool, zoom, setZoom, showGrid, setShowGrid } = useStore();

  const tools: { id: Tool; label: string; icon: string }[] = [
    { id: 'brush', label: 'Brush', icon: '✏️' },
    { id: 'eraser', label: 'Eraser', icon: '🧹' },
    { id: 'eyedropper', label: 'Eyedropper', icon: '💧' },
    { id: 'pan', label: 'Pan', icon: '✋' },
  ];

  return (
    <div className="tool-bar">
      <div className="tool-group">
        <label>Tools:</label>
        {tools.map((t) => (
          <button
            key={t.id}
            onClick={() => setTool(t.id)}
            className={tool === t.id ? 'active' : ''}
            title={t.label}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="tool-group">
        <label>Zoom: {(zoom * 100).toFixed(0)}%</label>
        <button onClick={() => setZoom(zoom - 0.2)}>-</button>
        <button onClick={() => setZoom(1)}>Reset</button>
        <button onClick={() => setZoom(zoom + 0.2)}>+</button>
      </div>

      <div className="tool-group">
        <label>
          <input
            type="checkbox"
            checked={showGrid}
            onChange={(e) => setShowGrid(e.target.checked)}
          />
          Show Grid
        </label>
      </div>
    </div>
  );
}
