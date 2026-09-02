import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { Card } from '@/components/ui/Card';
import { useTheme } from '@/theme/ThemeProvider';
import { SUPERSET } from '@/theme/tokens';
import type { ExerciseView } from '@/catalog/types';
import type { WorkoutSet } from '@/db/schema';
import { useActiveWorkout } from '@/store/active-workout';
import { SetTable } from './SetTable';
import { useTimer } from '@/store/timer';
import { resolveRestDuration } from '@/domain/rest-duration';
import { getExercisePrefs } from '@/db/repo/exercises';
import { db } from '@/db/client';
import { getSettings, useSettings } from '@/store/settings';
import { groupLabel } from '@/domain/supersets';

export function ExerciseBlock({
  view,
  sets,
  note,
  supersetGroup,
  workoutExerciseId,
  onMenu,
  onAddSet,
  onReplace,
}: {
  view: ExerciseView | null;
  sets: WorkoutSet[];
  note?: string | null;
  supersetGroup?: number | null;
  workoutExerciseId: string;
  onMenu: () => void;
  onAddSet: () => void;
  onReplace: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const targets = useActiveWorkout((s) => s.targets);
  const restAutoStart = useSettings((s) => s.restAutoStart);
  const barColor = supersetGroup != null ? SUPERSET[supersetGroup % SUPERSET.length] : undefined;
  const handleManualTimer = () => {
    const totalS = resolveRestDuration(
      useActiveWorkout.getState().restOverrides[workoutExerciseId] ?? null,
      null,
      (() => {
        try {
          return getExercisePrefs(db as unknown as import('@/db/types').AppDb, view?.id ?? '')?.restSeconds ?? null;
        } catch {
          return null;
        }
      })(),
      getSettings().restDefaultS,
    );
    const name = view?.name ?? '';
    const lastSetNumber = sets.length;
    void useTimer.getState().start({ workoutExerciseId, exerciseId: view?.id ?? '', setNumber: lastSetNumber, totalS, exerciseName: name });
  };
  return (
    <Card style={[styles.card, barColor ? { borderLeftWidth: 4, borderLeftColor: barColor } : null]}>
      <View style={styles.header}>
        <View style={[styles.thumb, { backgroundColor: c.s2 }]}>
          <Text variant="caption">{view?.name?.[0] ?? '?'}</Text>
        </View>
        <View style={styles.headerTexts}>
          <Pressable onPress={onReplace}>
            <Text variant="headline">{view?.name ?? 'Exercice'}</Text>
          </Pressable>
          <Text variant="caption" tone="t3">
            {view ? `${t(`muscles.${view.primaryMuscle}`)} · ${t(`equipment.${view.equipment}`)}` : ''}
          </Text>
          {supersetGroup != null ? (
            <View style={[styles.supersetPill, { backgroundColor: barColor }]}>
              <Text variant="micro" tone="ink">
                {t('workout.superset.label', { letter: groupLabel(supersetGroup), defaultValue: `Superset ${groupLabel(supersetGroup)}` })}
              </Text>
            </View>
          ) : null}
          {note ? (
            <Text variant="caption" tone="t2">
              {note}
            </Text>
          ) : null}
        </View>
        {!restAutoStart ? (
          <IconButton icon={<Text>⏱</Text>} label={t('workout.timer.start', { defaultValue: 'Lancer le timer' })} onPress={handleManualTimer} size={36} />
        ) : null}
        <IconButton icon="more-horizontal" label={t('common.moreActions')} onPress={onMenu} size={36} />
      </View>
      <SetTable workoutExerciseId={workoutExerciseId} exerciseId={view?.id ?? ''} view={view} sets={sets} targets={targets} />
      <Button title={t('workout.addSet')} variant="ghost" size="sm" onPress={onAddSet} style={styles.addSet} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  headerTexts: { flex: 1, gap: 2 },
  supersetPill: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  addSet: { marginTop: 4 },
});
