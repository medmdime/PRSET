import { create } from 'zustand';

interface UiState {
  bannerHeight: number;
  setBannerHeight: (h: number) => void;
  /** True once BootGate's migrations have succeeded (single migration source). */
  dbReady: boolean;
  setDbReady: (ready: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  bannerHeight: 0,
  setBannerHeight: (h) => set({ bannerHeight: h }),
  dbReady: false,
  setDbReady: (ready) => set({ dbReady: ready }),
}));

export const TAB_BAR_HEIGHT = 50;
