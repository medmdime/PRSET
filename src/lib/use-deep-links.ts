// Deep-link runtime (ticket T-112 §2): cold-start (`getInitialURL`) and
// foreground (`url` events) links resolve through `src/lib/links.ts` and push
// the matching route. Navigation waits for the DB gate and onboarding: a link
// received earlier is stashed in this module and replayed after `done`.
// Mounted once in `src/app/_layout.tsx`.

import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import { completeStravaConnect } from '@/integrations/strava/oauth';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { useUiStore } from '@/store/ui';

import { parseAppLink, routeFor, shouldStashLink, type AppLink } from './links';

/** Link received before the app could navigate: replayed once the gates pass. */
let pendingLink: AppLink | null = null;

async function navigate(link: AppLink, t: (key: string) => string): Promise<void> {
  if (link.kind === 'strava-callback') {
    // Cold-start case: the Strava approve redirect relaunched a killed app
    // instead of resolving `openAuthSessionAsync` — finish the token exchange
    // here (T-100), then land back on Intégrations like the warm flow.
    if (link.code) {
      try {
        await completeStravaConnect(link.code);
      } catch {
        showToast({ message: t('strava.error.strava') });
      }
    }
    router.replace('/settings/integrations');
    return;
  }
  if (link.kind === 'routine-import') showToast({ message: t('links.openingRoutine') });
  const href = routeFor(link);
  if (!href) {
    showToast({ message: t('links.unknown') });
    router.push('/(tabs)/workout' as never);
    return;
  }
  router.push(href);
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
