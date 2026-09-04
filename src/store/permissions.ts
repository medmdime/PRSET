import { create } from 'zustand';

type PendingKind = 'notifications' | 'health' | 'photos' | 'camera' | null;

/** Explainer-sheet kinds: the shared PermissionHost renders one of these. */
export type ExplainerKind = 'notifications' | 'photos' | 'camera';

interface ExplainerCopy {
  readonly title: string;
  readonly body: string;
  readonly cta: string;
}

/** i18n keys for the shared explainer sheet (spec 09 P1/P2). Pure. */
export function explainerKeys(kind: ExplainerKind): ExplainerCopy {
  switch (kind) {
    case 'photos':
      return { title: 'permissions.photos.title', body: 'permissions.photos.body', cta: 'permissions.photos.cta' };
    case 'camera':
      return { title: 'permissions.camera.title', body: 'permissions.camera.body', cta: 'permissions.camera.cta' };
    default:
      return {
        title: 'permissions.notifications.title',
        body: 'permissions.notifications.body',
        cta: 'permissions.notifications.cta',
      };
  }
}

interface PermState {
  pending: PendingKind;
  resolver: ((granted: boolean) => void) | null;
  request: (kind: PendingKind) => Promise<boolean>;
  resolve: (granted: boolean) => void;
}

export const usePermissionsStore = create<PermState>((set, get) => ({
  pending: null,
  resolver: null,
  request: (kind) =>
    new Promise<boolean>((resolve) => {
      set({ pending: kind, resolver: resolve });
    }),
  resolve: (granted) => {
    const r = get().resolver;
    if (r) r(granted);
    set({ pending: null, resolver: null });
  },
}));

export async function askNotificationsWithExplainer(): Promise<boolean> {
  return usePermissionsStore.getState().request('notifications');
}

export async function askPhotosWithExplainer(): Promise<boolean> {
  return usePermissionsStore.getState().request('photos');
}

export async function askCameraWithExplainer(): Promise<boolean> {
  return usePermissionsStore.getState().request('camera');
}
