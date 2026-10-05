import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { useActiveWorkout, useChrono } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { useTheme } from '@/theme/ThemeProvider';
import {radius, space} from '@/theme/tokens';

export function InProgressCard() {
  const { t } = useTranslation();
  const { present, discard } = useWorkoutPresentation();
  const { c } = useTheme();
  const workout = useActiveWorkout((s) => s.workout);
  const abandon = useActiveWorkout((s) => s.abandon);
  const chrono = useChrono();
  if (!workout) return null;
  return (
    <Card material="chrome" style={[styles.card, { borderColor: c.primary, borderWidth: 1 }]}>
      <Text variant="headline">{t('workout.inProgress')}</Text>
      <Text variant="num" tabular>
        {chrono}
      </Text>
      <Text variant="caption" tone="t2" numberOfLines={1}>
        {workout.title}
      </Text>
      <View style={styles.row}>
        <Button title={t('workout.resume')} onPress={present} />
        <Button
          title={t('workout.abandon')}
          variant="ghost"
          onPress={async () => {
            const ok = await confirm({ title: t('workout.abandonDialog.title'), body: t('workout.abandonDialog.body'), confirmLabel: t('workout.abandonDialog.confirm'), cancelLabel: t('workout.abandonDialog.cancel'), destructive: true });
            // The docked bar sinks away first, then the workout is discarded.
            if (ok) await discard(abandon);
          }}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.sm, padding: space.lg, borderRadius: radius.card },
  row: { flexDirection: 'row', gap: space.md, marginTop: space.sm },
});
