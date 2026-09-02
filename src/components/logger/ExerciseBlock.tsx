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
  const barColor = supersetGroup != null ? SUPERSET[supersetGroup % SUPERSET.length] : undefined;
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
          {note ? (
            <Text variant="caption" tone="t2">
              {note}
            </Text>
          ) : null}
        </View>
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
  addSet: { marginTop: 4 },
});
