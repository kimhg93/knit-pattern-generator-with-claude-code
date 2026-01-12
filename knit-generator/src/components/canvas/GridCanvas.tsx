import { useEffect, useRef, useState } from 'react';
import { useStore } from '../../stores/useStore';

export function GridCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const {
    project,
    tool,
    selectedColorId,
    zoom,
    pan,
    showGrid,
    setCell,
    setTool,
    setSelectedColorId,
    setPan,
    pushHistory,
  } = useStore();

  const [isPainting, setIsPainting] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  const cellSize = 20 * zoom;

  // Render grid
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d')!;
    const { w, h, grid, palette } = project;

    // Set canvas size
    canvas.width = w * cellSize;
    canvas.height = h * cellSize;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw cells
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const colorId = grid[y * w + x];
        const color = palette.find((c) => c.id === colorId);
        if (color) {
          ctx.fillStyle = color.hex;
          ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
      }
    }

    // Draw grid lines
    if (showGrid) {
      ctx.strokeStyle = '#CCCCCC';
      ctx.lineWidth = 1;

      for (let x = 0; x <= w; x++) {
        ctx.beginPath();
        ctx.moveTo(x * cellSize, 0);
        ctx.lineTo(x * cellSize, h * cellSize);
        ctx.stroke();
      }

      for (let y = 0; y <= h; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * cellSize);
        ctx.lineTo(w * cellSize, y * cellSize);
        ctx.stroke();
      }
    }
  }, [project, cellSize, showGrid]);

  const getGridCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((clientX - rect.left - pan.x) / cellSize);
    const y = Math.floor((clientY - rect.top - pan.y) / cellSize);

    if (x >= 0 && x < project.w && y >= 0 && y < project.h) {
      return { x, y };
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (tool === 'pan') {
      setIsPanning(true);
      setLastPos({ x: e.clientX, y: e.clientY });
      return;
    }

    const coords = getGridCoords(e.clientX, e.clientY);
    if (!coords) return;

    if (tool === 'eyedropper') {
      const colorId = project.grid[coords.y * project.w + coords.x];
      setSelectedColorId(colorId);
      setTool('brush');
      return;
    }

    setIsPainting(true);
    pushHistory();

    if (tool === 'brush') {
      setCell(coords.x, coords.y, selectedColorId);
    } else if (tool === 'eraser') {
      setCell(coords.x, coords.y, 0); // background color
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPanning) {
      const dx = e.clientX - lastPos.x;
      const dy = e.clientY - lastPos.y;
      setPan({ x: pan.x + dx, y: pan.y + dy });
      setLastPos({ x: e.clientX, y: e.clientY });
      return;
    }

    if (!isPainting) return;

    const coords = getGridCoords(e.clientX, e.clientY);
    if (!coords) return;

    if (tool === 'brush') {
      setCell(coords.x, coords.y, selectedColorId);
    } else if (tool === 'eraser') {
      setCell(coords.x, coords.y, 0);
    }
  };

  const handleMouseUp = () => {
    setIsPainting(false);
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const newZoom = zoom + (e.deltaY > 0 ? -0.1 : 0.1);
    useStore.getState().setZoom(Math.max(0.5, Math.min(5, newZoom)));
  };

  return (
    <div className="grid-canvas-container">
      <canvas
        ref={canvasRef}
        className="grid-canvas"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{
          cursor: tool === 'pan' ? 'grab' : tool === 'eyedropper' ? 'crosshair' : 'default',
          transform: `translate(${pan.x}px, ${pan.y}px)`,
        }}
      />
    </div>
  );
}
