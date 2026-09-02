import { create } from 'zustand';

interface PlateBridgeState {
  openSetId: string | null;
  openPlateCalculator: (setId: string) => void;
  close: () => void;
}

export const usePlateBridge = create<PlateBridgeState>((set) => ({
  openSetId: null,
  openPlateCalculator: (setId: string) => set({ openSetId: setId }),
  close: () => set({ openSetId: null }),
}));
