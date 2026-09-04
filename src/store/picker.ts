import { create } from 'zustand';

export type PickerMode = 'add' | 'replace' | 'return';

export interface PickerRequest {
  mode: PickerMode;
  workoutExerciseId?: string;
  onDone?: (ids: string[], opts: { superset: boolean }) => void;
}

interface PickerState {
  request: PickerRequest | null;
  openPicker: (req: PickerRequest) => void;
  consume: () => PickerRequest | null;
  close: () => void;
  /** Id of an exercise just created from the picker: the picker pre-selects it once, then clears it. */
  preselectId: string | null;
  setPreselectId: (id: string | null) => void;
}

export const usePickerStore = create<PickerState>((set, get) => ({
  request: null,
  openPicker: (request) => set({ request }),
  consume: () => {
    const r = get().request;
    set({ request: null });
    return r;
  },
  close: () => set({ request: null }),
  preselectId: null,
  setPreselectId: (preselectId) => set({ preselectId }),
}));
