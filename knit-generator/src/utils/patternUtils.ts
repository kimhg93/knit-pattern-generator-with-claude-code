import type { KnitPattern, PaletteColor } from '../types';

// Base36 encoding/decoding for compact row representation
export function encodeBase36(num: number): string {
  return num.toString(36);
}

export function decodeBase36(char: string): number {
  return parseInt(char, 36);
}

// Serialize grid to rows (base36)
export function serializeGrid(grid: Uint8Array, width: number, height: number): string[] {
  const rows: string[] = [];
  for (let y = 0; y < height; y++) {
    let row = '';
    for (let x = 0; x < width; x++) {
      const colorId = grid[y * width + x];
      row += encodeBase36(colorId);
    }
    rows.push(row);
  }
  return rows;
}

// Deserialize rows to grid
export function deserializeRows(rows: string[], width: number, height: number): Uint8Array {
  const grid = new Uint8Array(width * height);
  for (let y = 0; y < height && y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < width && x < row.length; x++) {
      grid[y * width + x] = decodeBase36(row[x]);
    }
  }
  return grid;
}

// Validate KnitPattern schema
export function validatePattern(pattern: any): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!pattern || typeof pattern !== 'object') {
    errors.push('Pattern must be an object');
    return { valid: false, errors };
  }

  if (pattern.type !== 'knit_color_chart') {
    errors.push('Pattern type must be "knit_color_chart"');
  }

  if (!pattern.size || typeof pattern.size.w !== 'number' || typeof pattern.size.h !== 'number') {
    errors.push('Pattern must have valid size.w and size.h');
  }

  if (!Array.isArray(pattern.palette) || pattern.palette.length === 0) {
    errors.push('Pattern must have a non-empty palette array');
  }

  // Check palette has id=0 (background)
  const hasBg = pattern.palette?.some((c: PaletteColor) => c.id === 0);
  if (!hasBg) {
    errors.push('Palette must contain a color with id=0 (background)');
  }

  if (!Array.isArray(pattern.rows)) {
    errors.push('Pattern must have a rows array');
  } else {
    if (pattern.rows.length !== pattern.size?.h) {
      errors.push(`rows.length (${pattern.rows.length}) must equal size.h (${pattern.size?.h})`);
    }

    pattern.rows.forEach((row: string, idx: number) => {
      if (typeof row !== 'string') {
        errors.push(`Row ${idx} must be a string`);
      } else if (row.length !== pattern.size?.w) {
        errors.push(`Row ${idx} length (${row.length}) must equal size.w (${pattern.size?.w})`);
      }
    });

    // Validate that all characters in rows are valid palette IDs
    const maxPaletteId = Math.max(...(pattern.palette?.map((c: PaletteColor) => c.id) || [0]));
    pattern.rows.forEach((row: string, idx: number) => {
      for (let i = 0; i < row.length; i++) {
        const colorId = decodeBase36(row[i]);
        if (colorId > maxPaletteId || isNaN(colorId)) {
          errors.push(`Row ${idx}, char ${i}: invalid color ID "${row[i]}" (decoded: ${colorId})`);
          break; // Only report first error per row
        }
      }
    });
  }

  return { valid: errors.length === 0, errors };
}

// Create default empty pattern
export function createEmptyPattern(width: number, height: number): KnitPattern {
  return {
    type: 'knit_color_chart',
    version: 1,
    size: { w: width, h: height },
    palette: [
      { id: 0, name: 'background', hex: '#FFFFFF' },
      { id: 1, name: 'color1', hex: '#000000' },
    ],
    rows: Array(height).fill('0'.repeat(width)),
    meta: {
      title: 'New Pattern',
      style: 'default',
      notes: '',
    },
  };
}

// Suggest grid size based on prompt complexity
export function suggestGridSize(prompt: string): { w: number; h: number; reason: string } {
  const lower = prompt.toLowerCase();

  // Simple objects - medium size for clear details
  if (lower.match(/simple|icon|logo|heart|apple|star|emoji/i)) {
    return { w: 48, h: 48, reason: 'Simple shapes with clear details' };
  }

  // Animals/Objects - standard size for good detail
  if (lower.match(/dog|cat|puppy|kitten|animal|flower|bird|face|head/i)) {
    return { w: 64, h: 64, reason: 'Standard size for detailed features' };
  }

  // Characters - same as animals
  if (lower.match(/portrait|character|person/i)) {
    return { w: 64, h: 64, reason: 'Good size for character details' };
  }

  // Full body/complex - larger for detail
  if (lower.match(/full body|scene|landscape|detailed|complex/i)) {
    return { w: 80, h: 80, reason: 'Larger canvas for complex scenes' };
  }

  // Default - 64×64 standard size
  return { w: 64, h: 64, reason: 'Standard size for most patterns' };
}
