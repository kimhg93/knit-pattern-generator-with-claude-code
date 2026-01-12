import { create } from 'zustand';
import type { Project, Tool, KnitPattern, ChatMessage, PaletteColor } from '../types';
import { deserializeRows, serializeGrid } from '../utils/patternUtils';

interface StoreState {
  // Project state
  project: Project;

  // Editor state
  tool: Tool;
  selectedColorId: number;
  zoom: number;
  pan: { x: number; y: number };
  showGrid: boolean;

  // History for Undo/Redo (max 20 steps)
  history: {
    past: Uint8Array[];
    future: Uint8Array[];
  };

  // UI state
  chatOpen: boolean;
  showPreview: boolean;
  previewPattern: KnitPattern | null;
  isGenerating: boolean;
  chatMessages: ChatMessage[];

  // Actions - Project
  setProjectSize: (w: number, h: number) => void;
  setCell: (x: number, y: number, colorId: number) => void;
  loadPattern: (pattern: KnitPattern) => void;
  applyPattern: (pattern: KnitPattern) => void;

  // Actions - Palette
  addColor: (color: PaletteColor) => void;
  updateColor: (id: number, hex: string, name?: string) => void;
  removeColor: (id: number) => void;

  // Actions - Editor
  setTool: (tool: Tool) => void;
  setSelectedColorId: (id: number) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setShowGrid: (show: boolean) => void;

  // Actions - History
  undo: () => void;
  redo: () => void;
  pushHistory: () => void;

  // Actions - UI
  setChatOpen: (open: boolean) => void;
  setShowPreview: (show: boolean) => void;
  setPreviewPattern: (pattern: KnitPattern | null) => void;
  setIsGenerating: (generating: boolean) => void;
  addChatMessage: (message: ChatMessage) => void;
  clearChat: () => void;

  // Actions - Persistence
  saveToLocalStorage: () => void;
  loadFromLocalStorage: () => void;
  exportJson: () => string;
  importJson: (json: string) => void;
}

const MAX_HISTORY = 20;

// Create initial project
const createInitialProject = (): Project => ({
  title: 'New Pattern',
  author: '',
  w: 64,
  h: 64,
  palette: [
    { id: 0, name: 'background', hex: '#FFFFFF' },
    { id: 1, name: 'black', hex: '#000000' },
    { id: 2, name: 'gray', hex: '#808080' },
  ],
  grid: new Uint8Array(64 * 64), // All zeros (background)
});

export const useStore = create<StoreState>((set, get) => ({
  // Initial state
  project: createInitialProject(),
  tool: 'brush',
  selectedColorId: 1,
  zoom: 1,
  pan: { x: 0, y: 0 },
  showGrid: true,
  history: {
    past: [],
    future: [],
  },
  chatOpen: true,
  showPreview: false,
  previewPattern: null,
  isGenerating: false,
  chatMessages: [],

  // Project actions
  setProjectSize: (w, h) => {
    const newGrid = new Uint8Array(w * h);
    set({ project: { ...get().project, w, h, grid: newGrid } });
    get().pushHistory();
  },

  setCell: (x, y, colorId) => {
    const { project } = get();
    const { w, grid } = project;
    const index = y * w + x;
    if (index >= 0 && index < grid.length) {
      const newGrid = new Uint8Array(grid);
      newGrid[index] = colorId;
      set({ project: { ...project, grid: newGrid } });
    }
  },

  loadPattern: (pattern) => {
    const grid = deserializeRows(pattern.rows, pattern.size.w, pattern.size.h);
    set({
      project: {
        title: pattern.meta?.title || 'Imported Pattern',
        author: '',
        w: pattern.size.w,
        h: pattern.size.h,
        palette: pattern.palette,
        grid,
      },
      history: { past: [], future: [] },
    });
  },

  applyPattern: (pattern) => {
    get().pushHistory();
    get().loadPattern(pattern);
    set({ showPreview: false, previewPattern: null });
  },

  // Palette actions
  addColor: (color) => {
    const { project } = get();
    set({
      project: {
        ...project,
        palette: [...project.palette, color],
      },
    });
  },

  updateColor: (id, hex, name) => {
    const { project } = get();
    set({
      project: {
        ...project,
        palette: project.palette.map((c) =>
          c.id === id ? { ...c, hex, name: name || c.name } : c
        ),
      },
    });
  },

  removeColor: (id) => {
    const { project } = get();
    if (id === 0) return; // Can't remove background
    set({
      project: {
        ...project,
        palette: project.palette.filter((c) => c.id !== id),
      },
    });
  },

  // Editor actions
  setTool: (tool) => set({ tool }),
  setSelectedColorId: (id) => set({ selectedColorId: id }),
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(10, zoom)) }),
  setPan: (pan) => set({ pan }),
  setShowGrid: (show) => set({ showGrid: show }),

  // History actions
  pushHistory: () => {
    const { project, history } = get();
    const newPast = [...history.past, new Uint8Array(project.grid)];
    if (newPast.length > MAX_HISTORY) {
      newPast.shift();
    }
    set({ history: { past: newPast, future: [] } });
  },

  undo: () => {
    const { project, history } = get();
    if (history.past.length === 0) return;

    const newPast = [...history.past];
    const previous = newPast.pop()!;
    const newFuture = [new Uint8Array(project.grid), ...history.future];

    set({
      project: { ...project, grid: previous },
      history: { past: newPast, future: newFuture },
    });
  },

  redo: () => {
    const { project, history } = get();
    if (history.future.length === 0) return;

    const newFuture = [...history.future];
    const next = newFuture.shift()!;
    const newPast = [...history.past, new Uint8Array(project.grid)];

    set({
      project: { ...project, grid: next },
      history: { past: newPast, future: newFuture },
    });
  },

  // UI actions
  setChatOpen: (open) => set({ chatOpen: open }),
  setShowPreview: (show) => set({ showPreview: show }),
  setPreviewPattern: (pattern) => set({ previewPattern: pattern }),
  setIsGenerating: (generating) => set({ isGenerating: generating }),

  addChatMessage: (message) => {
    set({ chatMessages: [...get().chatMessages, message] });
  },

  clearChat: () => set({ chatMessages: [] }),

  // Persistence actions
  saveToLocalStorage: () => {
    const { project } = get();
    const pattern: KnitPattern = {
      type: 'knit_color_chart',
      version: 1,
      size: { w: project.w, h: project.h },
      palette: project.palette,
      rows: serializeGrid(project.grid, project.w, project.h),
      meta: {
        title: project.title,
        notes: '',
      },
    };
    localStorage.setItem('knit-pattern-autosave', JSON.stringify(pattern));
  },

  loadFromLocalStorage: () => {
    const saved = localStorage.getItem('knit-pattern-autosave');
    if (saved) {
      try {
        const pattern: KnitPattern = JSON.parse(saved);
        get().loadPattern(pattern);
      } catch (e) {
        console.error('Failed to load from localStorage:', e);
      }
    }
  },

  exportJson: () => {
    const { project } = get();
    const pattern: KnitPattern = {
      type: 'knit_color_chart',
      version: 1,
      size: { w: project.w, h: project.h },
      palette: project.palette,
      rows: serializeGrid(project.grid, project.w, project.h),
      meta: {
        title: project.title,
        notes: '',
      },
    };
    return JSON.stringify(pattern, null, 2);
  },

  importJson: (json) => {
    try {
      const pattern: KnitPattern = JSON.parse(json);
      get().loadPattern(pattern);
    } catch (e) {
      console.error('Failed to import JSON:', e);
      throw new Error('Invalid JSON format');
    }
  },
}));
