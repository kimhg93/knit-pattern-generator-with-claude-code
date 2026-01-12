// Pattern Renderer: Converts Design Plan to Pixel Grid
// This is more reliable than asking AI to generate pixels

interface DesignPlan {
  subject: string;
  gridSize: { w: number; h: number };
  features: Feature[];
  palette: PaletteColor[];
}

interface Feature {
  name: string;
  shape: 'circle' | 'oval' | 'rectangle' | 'triangle' | 'line' | 'custom';
  bounds: {
    rowStart: number;
    rowEnd: number;
    colStart: number;
    colEnd: number;
  };
  fillColorId: number;
  outlineColorId: number;
  priority: number;
  symmetric?: boolean;
  notes?: string;
}

interface PaletteColor {
  id: number;
  name: string;
  hex: string;
}

export class PatternRenderer {
  private grid: number[][];
  private width: number;
  private height: number;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.grid = Array(height).fill(0).map(() => Array(width).fill(0));
  }

  // Main rendering method
  render(plan: DesignPlan): string[] {
    console.log('🎨 Rendering pattern from design plan...');

    // Sort features by priority (lower = drawn first, background)
    const sortedFeatures = [...plan.features].sort((a, b) => a.priority - b.priority);

    // Draw each feature
    sortedFeatures.forEach(feature => {
      this.drawFeature(feature);
    });

    // Convert grid to string rows
    const rows = this.grid.map(row => row.join(''));
    console.log('✓ Pattern rendered successfully');
    return rows;
  }

  private drawFeature(feature: Feature) {
    const { shape, bounds, fillColorId, outlineColorId } = feature;
    const { rowStart, rowEnd, colStart, colEnd } = bounds;

    // Validate bounds
    const actualRowStart = Math.max(0, Math.min(rowStart, this.height - 1));
    const actualRowEnd = Math.max(0, Math.min(rowEnd, this.height - 1));
    const actualColStart = Math.max(0, Math.min(colStart, this.width - 1));
    const actualColEnd = Math.max(0, Math.min(colEnd, this.width - 1));

    switch (shape) {
      case 'circle':
      case 'oval':
        this.drawOval(actualRowStart, actualRowEnd, actualColStart, actualColEnd, fillColorId, outlineColorId);
        break;
      case 'rectangle':
        this.drawRectangle(actualRowStart, actualRowEnd, actualColStart, actualColEnd, fillColorId, outlineColorId);
        break;
      case 'triangle':
        this.drawTriangle(actualRowStart, actualRowEnd, actualColStart, actualColEnd, fillColorId, outlineColorId);
        break;
      case 'line':
        this.drawLine(actualRowStart, actualRowEnd, actualColStart, actualColEnd, outlineColorId);
        break;
      default:
        // For 'custom', just fill the bounds as rectangle
        this.drawRectangle(actualRowStart, actualRowEnd, actualColStart, actualColEnd, fillColorId, outlineColorId);
    }
  }

  private drawOval(rowStart: number, rowEnd: number, colStart: number, colEnd: number, fillId: number, outlineId: number) {
    const centerRow = (rowStart + rowEnd) / 2;
    const centerCol = (colStart + colEnd) / 2;
    const radiusRow = (rowEnd - rowStart) / 2;
    const radiusCol = (colEnd - colStart) / 2;

    if (radiusRow <= 0 || radiusCol <= 0) return;

    for (let row = rowStart; row <= rowEnd; row++) {
      for (let col = colStart; col <= colEnd; col++) {
        if (row < 0 || row >= this.height || col < 0 || col >= this.width) continue;

        // Calculate distance from center (normalized)
        const dr = (row - centerRow) / radiusRow;
        const dc = (col - centerCol) / radiusCol;
        const dist = dr * dr + dc * dc;

        if (dist <= 1.0) {
          // Inside the oval
          if (dist > 0.7) {
            // Near edge - use outline
            this.grid[row][col] = outlineId;
          } else {
            // Inside - use fill
            this.grid[row][col] = fillId;
          }
        }
      }
    }
  }

  private drawRectangle(rowStart: number, rowEnd: number, colStart: number, colEnd: number, fillId: number, outlineId: number) {
    for (let row = rowStart; row <= rowEnd; row++) {
      for (let col = colStart; col <= colEnd; col++) {
        if (row < 0 || row >= this.height || col < 0 || col >= this.width) continue;

        // Edge pixels get outline, interior gets fill
        if (row === rowStart || row === rowEnd || col === colStart || col === colEnd) {
          this.grid[row][col] = outlineId;
        } else {
          this.grid[row][col] = fillId;
        }
      }
    }
  }

  private drawTriangle(rowStart: number, rowEnd: number, colStart: number, colEnd: number, fillId: number, outlineId: number) {
    // Draw a triangle with apex at top center
    const apexRow = rowStart;
    const apexCol = (colStart + colEnd) / 2;
    const baseRow = rowEnd;
    const baseLeft = colStart;
    const baseRight = colEnd;

    for (let row = rowStart; row <= rowEnd; row++) {
      if (row < 0 || row >= this.height) continue;

      // Calculate width at this row
      const progress = (row - apexRow) / (baseRow - apexRow);
      const leftEdge = Math.round(apexCol - progress * (apexCol - baseLeft));
      const rightEdge = Math.round(apexCol + progress * (baseRight - apexCol));

      for (let col = leftEdge; col <= rightEdge; col++) {
        if (col < 0 || col >= this.width) continue;

        // Edge pixels get outline
        if (col === leftEdge || col === rightEdge || row === baseRow) {
          this.grid[row][col] = outlineId;
        } else {
          this.grid[row][col] = fillId;
        }
      }
    }
  }

  private drawLine(rowStart: number, rowEnd: number, colStart: number, colEnd: number, colorId: number) {
    // Bresenham's line algorithm
    let x0 = colStart;
    let y0 = rowStart;
    let x1 = colEnd;
    let y1 = rowEnd;

    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (y0 >= 0 && y0 < this.height && x0 >= 0 && x0 < this.width) {
        this.grid[y0][x0] = colorId;
      }

      if (x0 === x1 && y0 === y1) break;

      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        y0 += sy;
      }
    }
  }
}
