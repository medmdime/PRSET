// Deep-link runtime (ticket T-112 §2, G-063): cold-start (`getInitialURL`) and
// foreground (`url` events) links resolve through `src/lib/links.ts`. Route
// navigation itself is owned by `src/app/+native-intent.tsx`
// (`redirectSystemPath`); this hook keeps only the Strava-code side effect
// (token exchange) and status toasts — never a second `router.push`.
// A link received before the DB gate / onboarding is stashed in this module
// and replayed after `done`. Never throws on unknown `prset://` paths.
// Mounted once in `src/app/_layout.tsx`.

import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { completeStravaConnect } from '@/integrations/strava/oauth';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { useUiStore } from '@/store/ui';

import { parseAppLink, shouldStashLink, type AppLink } from './links';

/** Link received before the app could navigate: replayed once the gates pass. */
let pendingLink: AppLink | null = null;

async function navigate(link: AppLink | null, t: (key: string) => string): Promise<void> {
  // `parseAppLink` never returns null today, but an unknown `prset://` path
  // must never throw here: guard and let `+native-intent` resolve it.
  if (!link) return;
  if (link.kind === 'strava-callback') {
    // Cold-start case: the Strava approve redirect relaunched a killed app
    // instead of resolving `openAuthSessionAsync` — finish the token exchange
    // here (T-100). Navigation is owned by `+native-intent` → the
    // `/localhost/strava` screen, which lands back on Intégrations.
    if (link.code) {
      try {
        await completeStravaConnect(link.code);
      } catch {
        showToast({ message: t('strava.error.strava') });
      }
    }
    return;
  }
  if (link.kind === 'routine-import') showToast({ message: t('links.openingRoutine') });
  if (link.kind === 'unknown') showToast({ message: t('links.unknown') });
}

export function useDeepLinks(): void {
  const dbReady = useUiStore((s) => s.dbReady);
  const onboardingDone = useSettings((s) => s.onboardingDone);
  const { t } = useTranslation();

  useEffect(() => {
    const dispatch = (url: string) => {
      const link = parseAppLink(url);
      if (shouldStashLink(useUiStore.getState().dbReady, useSettings.getState().onboardingDone)) {
        pendingLink = link;
        return;
      }
      void navigate(link, t);
    };
    Linking.getInitialURL()
      .then((url) => {
        if (url) dispatch(url);
      })
      .catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => dispatch(url));
    return () => sub.remove();
  }, [t]);

  useEffect(() => {
    if (!shouldStashLink(dbReady, onboardingDone) && pendingLink) {
      const link = pendingLink;
      pendingLink = null;
      void navigate(link, t);
    }
  }, [dbReady, onboardingDone, t]);
}
