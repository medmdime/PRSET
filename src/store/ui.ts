import { create } from 'zustand';

interface UiState {
  bannerHeight: number;
  setBannerHeight: (h: number) => void;
}

export const useUiStore = create<UiState>((set) => ({
  bannerHeight: 0,
  setBannerHeight: (h) => set({ bannerHeight: h }),
}));

export const TAB_BAR_HEIGHT = 50;
