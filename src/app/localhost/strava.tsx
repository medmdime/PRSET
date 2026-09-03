// Cold-start landing for `prset://localhost/strava` (Strava's Authorization
// Callback Domain is `localhost`). When the app was killed while Strava held
// the foreground, the approve redirect relaunches PRSET here instead of
// resolving the `openAuthSessionAsync` promise: read the params and hand the
// code to the OAuth module, then land back on Intégrations.

import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { completeStravaConnect, StravaAuthError } from '@/integrations/strava/oauth';
import { showToast } from '@/store/toast';

export default function StravaRedirect() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; error?: string; scope?: string }>();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;
    const code = typeof params.code === 'string' ? params.code : undefined;
    const scope = typeof params.scope === 'string' ? params.scope : null;
    (async () => {
      if (code) {
        try {
          await completeStravaConnect(code, {}, scope);
        } catch (e) {
          if (e instanceof StravaAuthError && e.code === 'network') showToast({ message: t('strava.error.network') });
          else showToast({ message: t('strava.error.strava') });
        }
      }
      // Denied (error=access_denied, no code): silent, like the warm cancel.
      router.replace('/settings/integrations');
    })();
  }, [params.code, params.scope, router, t]);

  return (
    <Screen>
      <Text tone="t3">{t('common.loading')}</Text>
    </Screen>
  );
}
