import { useEffect, useRef } from 'react';
import { useStore } from '../../stores/useStore';
import { deserializeRows } from '../../utils/patternUtils';

export function PreviewModal() {
  const { showPreview, previewPattern, setShowPreview, applyPattern } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!showPreview || !previewPattern || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d')!;
    const { size, palette, rows } = previewPattern;

    const cellSize = Math.min(400 / size.w, 400 / size.h);
    canvas.width = size.w * cellSize;
    canvas.height = size.h * cellSize;

    const grid = deserializeRows(rows, size.w, size.h);

    // Draw cells
    for (let y = 0; y < size.h; y++) {
      for (let x = 0; x < size.w; x++) {
        const colorId = grid[y * size.w + x];
        const color = palette.find((c) => c.id === colorId);
        if (color) {
          ctx.fillStyle = color.hex;
          ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
        }
      }
    }

    // Draw grid lines
    ctx.strokeStyle = '#00000033';
    ctx.lineWidth = 1;

    for (let x = 0; x <= size.w; x++) {
      ctx.beginPath();
      ctx.moveTo(x * cellSize, 0);
      ctx.lineTo(x * cellSize, size.h * cellSize);
      ctx.stroke();
    }

    for (let y = 0; y <= size.h; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellSize);
      ctx.lineTo(size.w * cellSize, y * cellSize);
      ctx.stroke();
    }
  }, [showPreview, previewPattern]);

  if (!showPreview || !previewPattern) return null;

  const handleApply = () => {
    applyPattern(previewPattern);
  };

  const handleCancel = () => {
    setShowPreview(false);
  };

  return (
    <div className="modal-overlay" onClick={handleCancel}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Preview Pattern</h2>
          <button className="close-button" onClick={handleCancel}>
            ×
          </button>
        </div>

        <div className="modal-body">
          <div className="preview-info">
            <h3>{previewPattern.meta?.title || 'Generated Pattern'}</h3>
            <p>Size: {previewPattern.size.w}×{previewPattern.size.h}</p>
            <p>Colors: {previewPattern.palette.length}</p>
            {previewPattern.meta?.notes && <p>{previewPattern.meta.notes}</p>}
          </div>

          <div className="preview-canvas-container">
            <canvas ref={canvasRef} className="preview-canvas" />
          </div>

          <div className="preview-palette">
            {previewPattern.palette.map((color) => (
              <div key={color.id} className="preview-color">
                <div className="color-swatch" style={{ backgroundColor: color.hex }} />
                <span>{color.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={handleCancel} className="btn-secondary">
            Cancel
          </button>
          <button onClick={handleApply} className="btn-primary">
            Apply to Canvas
          </button>
        </div>
      </div>
    </div>
  );
}
