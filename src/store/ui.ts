import { create } from 'zustand';

interface UiState {
  bannerHeight: number;
  setBannerHeight: (h: number) => void;
  /** True while the session sheet covers the screen: what is under it is hidden from assistive technologies. */
  sessionOpen: boolean;
  setSessionOpen: (open: boolean) => void;
  /** True once BootGate's migrations have succeeded (single migration source). */
  dbReady: boolean;
  setDbReady: (ready: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  bannerHeight: 0,
  setBannerHeight: (h) => set({ bannerHeight: h }),
  sessionOpen: false,
  setSessionOpen: (open) => set({ sessionOpen: open }),
  dbReady: false,
  setDbReady: (ready) => set({ dbReady: ready }),
}));
