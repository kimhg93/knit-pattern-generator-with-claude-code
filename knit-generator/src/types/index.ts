// Core data types
export interface PaletteColor {
  id: number;
  name: string;
  hex: string;
}

export interface KnitPattern {
  type: 'knit_color_chart';
  version: number;
  size: {
    w: number;
    h: number;
  };
  palette: PaletteColor[];
  rows: string[];
  meta?: {
    title?: string;
    style?: string;
    notes?: string;
  };
}

export interface Project {
  title: string;
  author?: string;
  w: number;
  h: number;
  palette: PaletteColor[];
  grid: Uint8Array;
}

// Tool types
export type Tool = 'brush' | 'eraser' | 'eyedropper' | 'pan';

export interface EditorState {
  tool: Tool;
  selectedColorId: number;
  zoom: number;
  pan: { x: number; y: number };
  cellSize: number;
  showGrid: boolean;
}

// AI types
export interface AiGenerateRequest {
  prompt: string;
  width?: number;
  height?: number;
  stylePreset?: 'cute' | 'minimal' | 'realistic';
  imageUrl?: string; // User-uploaded image URL for Vision analysis
  shadingLevel?: 'low' | 'medium' | 'high';
  detailLevel?: number;
  colorLimit?: number;
}

export interface AiProvider {
  generate(request: AiGenerateRequest): Promise<KnitPattern>;
  generateVariations(request: AiGenerateRequest, count: number): Promise<KnitPattern[]>;
}

// UI State
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  pattern?: KnitPattern;
}

export interface UiState {
  chatOpen: boolean;
  showPreview: boolean;
  previewPattern: KnitPattern | null;
  isGenerating: boolean;
  chatMessages: ChatMessage[];
}

// History for Undo/Redo
export interface HistoryState {
  past: Uint8Array[];
  present: Uint8Array;
  future: Uint8Array[];
}
