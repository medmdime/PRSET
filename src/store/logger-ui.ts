import { create } from 'zustand';

export type FocusedField = { setId: string; field: 'weight' | 'reps' | 'duration' | 'distance' | 'rpe' } | null;

interface LoggerUiState {
  focusedField: FocusedField;
  pendingUndo: { setId: string; timeout: ReturnType<typeof setTimeout> } | null;
  setFocus: (f: FocusedField) => void;
  blur: () => void;
}

export const useLoggerUi = create<LoggerUiState>((set) => ({
  focusedField: null,
  pendingUndo: null,
  setFocus: (focusedField) => set({ focusedField }),
  blur: () => set({ focusedField: null }),
}));
