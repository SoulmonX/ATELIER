import { create } from 'zustand';
import type {
  ExportedMediaAsset,
  ExportJobState,
  ThemeMode,
  ToastItem,
  ToolId,
} from '../types/studio';

export type StudioView = 'home' | 'studio';

export interface StageTelemetry {
  resolution?: string;
  aspect?: string;
  detail?: string;
}

interface StudioState {
  view: StudioView;
  activeTool: ToolId;
  theme: ThemeMode;
  inspectorOpen: boolean;
  telemetry: StageTelemetry;

  exportLabel: string;
  exportDisabled: boolean;
  exportAction: (() => void) | null;

  exportJob: ExportJobState;
  toasts: ToastItem[];

  openTool: (tool: ToolId) => void;
  goHome: () => void;
  setActiveTool: (tool: ToolId) => void;
  toggleTheme: () => void;
  setTheme: (theme: ThemeMode) => void;
  toggleInspector: () => void;
  setInspectorOpen: (open: boolean) => void;
  setTelemetry: (telemetry: StageTelemetry) => void;

  registerExportAction: (config: {
    label?: string;
    disabled?: boolean;
    action: (() => void) | null;
  }) => void;

  startExport: (title: string, stage: string, onCancel?: () => void) => void;
  updateExport: (progress: number, stage?: string) => void;
  setExportAssets: (
    assets: ExportedMediaAsset[],
    primaryDownload: { filename: string; blob: Blob } | null,
  ) => void;
  openExportReady: (
    title: string,
    stage: string,
    assets: ExportedMediaAsset[],
    primaryDownload: { filename: string; blob: Blob } | null,
  ) => void;
  completeExport: (stage?: string) => void;
  failExport: (error: string) => void;
  closeExport: () => void;

  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const INITIAL_EXPORT_JOB: ExportJobState = {
  isOpen: false,
  title: '',
  stage: '',
  progress: 0,
  isComplete: false,
  error: null,
  onCancel: undefined,
  assets: [],
  primaryDownload: null,
};

export const useStudioStore = create<StudioState>((set, get) => ({
  view: 'home',
  activeTool: 'carousel',
  theme: 'dark',
  inspectorOpen: true,
  telemetry: { resolution: '1080×1350', aspect: '4:5', detail: 'LOCAL' },

  exportLabel: 'Export',
  exportDisabled: false,
  exportAction: null,

  exportJob: INITIAL_EXPORT_JOB,
  toasts: [],

  openTool: (tool) => {
    const isNarrowScreen = typeof window !== 'undefined' && window.innerWidth < 768;
    set({
      view: 'studio',
      activeTool: tool,
      inspectorOpen: !isNarrowScreen,
      exportAction: null,
      exportDisabled: false,
      exportLabel: 'Export',
    });
  },

  goHome: () =>
    set({
      view: 'home',
      exportAction: null,
      exportDisabled: false,
      exportLabel: 'Export',
    }),

  setActiveTool: (tool) =>
    set({
      activeTool: tool,
      exportAction: null,
      exportDisabled: false,
      exportLabel: 'Export',
    }),

  toggleTheme: () => {
    const next: ThemeMode = get().theme === 'dark' ? 'light' : 'dark';
    set({ theme: next });
  },

  setTheme: (theme) => set({ theme }),

  toggleInspector: () => set((state) => ({ inspectorOpen: !state.inspectorOpen })),

  setInspectorOpen: (open) => set({ inspectorOpen: open }),

  setTelemetry: (telemetry) => set({ telemetry }),

  registerExportAction: ({ label = 'Export', disabled = false, action }) =>
    set({
      exportLabel: label,
      exportDisabled: disabled,
      exportAction: action,
    }),

  startExport: (title, stage, onCancel) =>
    set({
      exportJob: {
        isOpen: true,
        title,
        stage,
        progress: 0,
        isComplete: false,
        error: null,
        onCancel,
        assets: [],
        primaryDownload: null,
      },
    }),

  updateExport: (progress, stage) =>
    set((state) => ({
      exportJob: {
        ...state.exportJob,
        progress: Math.max(0, Math.min(100, Math.round(progress))),
        stage: stage ?? state.exportJob.stage,
      },
    })),

  setExportAssets: (assets, primaryDownload) =>
    set((state) => ({
      exportJob: {
        ...state.exportJob,
        assets,
        primaryDownload,
      },
    })),

  openExportReady: (title, stage, assets, primaryDownload) =>
    set({
      exportJob: {
        isOpen: true,
        title,
        stage,
        progress: 100,
        isComplete: true,
        error: null,
        onCancel: undefined,
        assets,
        primaryDownload,
      },
    }),

  completeExport: (stage = 'Export complete') =>
    set((state) => ({
      exportJob: {
        ...state.exportJob,
        progress: 100,
        stage,
        isComplete: true,
        error: null,
        onCancel: undefined,
      },
    })),

  failExport: (error) =>
    set((state) => ({
      exportJob: {
        ...state.exportJob,
        isComplete: false,
        error,
        onCancel: undefined,
      },
    })),

  closeExport: () => set({ exportJob: INITIAL_EXPORT_JOB }),

  pushToast: (message, tone = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, message, tone }],
    }));
    window.setTimeout(() => {
      get().dismissToast(id);
    }, 3600);
  },

  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));