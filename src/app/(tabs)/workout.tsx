import React from 'react';
import { useTranslation } from 'react-i18next';

import { Button, Screen, Text } from '@/components/ui';

/** Hub Séance (spec 03.1 / 13.1). Ticket T-030. */
export default function WorkoutHubScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('workout.hubTitle')}>
      <Button title={t('workout.startEmpty')} size="lg" onPress={() => {}} />
      <Button title={t('workout.repeatLast')} variant="ghost" onPress={() => {}} />
      <Text variant="micro" tone="t3" style={{ marginTop: 16 }}>
        {t('workout.myRoutines')}
      </Text>
    </Screen>
  );
}
