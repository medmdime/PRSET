// Routine import landing (ticket T-112 §3; the full import flow is T-034).
// Deep links `prset://routine/import?file=…` and `file://*.prset-routine.json`
// land here through `routeFor` in `src/lib/links.ts`. Until T-034 builds the
// "Ajouter à mes routines" sheet, show the file name with "Bientôt".

import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';

export default function RoutineImportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ file?: string }>();
  const file = typeof params.file === 'string' ? params.file : undefined;
  const name = file?.split('/').pop() ?? file ?? null;

  return (
    <Screen title={t('routines.share.importTitle')}>
      <Text variant="body" tone="t2">
        {t('common.soon')}
      </Text>
      {name ? (
        <Text variant="caption" tone="t3">
          {name}
        </Text>
      ) : null}
      <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
