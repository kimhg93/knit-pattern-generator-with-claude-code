import type { Project, PaletteColor } from '../types';

export interface PngExportOptions {
  cellSize: number;
  showGrid: boolean;
  gridColor?: string;
}

export function exportToPng(
  project: Project,
  options: PngExportOptions = { cellSize: 10, showGrid: true }
): string {
  const { w, h, grid, palette } = project;
  const { cellSize, showGrid, gridColor = '#CCCCCC' } = options;

  const canvas = document.createElement('canvas');
  canvas.width = w * cellSize;
  canvas.height = h * cellSize;
  const ctx = canvas.getContext('2d')!;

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
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;

    // Vertical lines
    for (let x = 0; x <= w; x++) {
      ctx.beginPath();
      ctx.moveTo(x * cellSize, 0);
      ctx.lineTo(x * cellSize, h * cellSize);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = 0; y <= h; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellSize);
      ctx.lineTo(w * cellSize, y * cellSize);
      ctx.stroke();
    }
  }

  return canvas.toDataURL('image/png');
}

export function downloadPng(dataUrl: string, filename: string = 'pattern.png') {
  const link = document.createElement('a');
  link.download = filename;
  link.href = dataUrl;
  link.click();
}
