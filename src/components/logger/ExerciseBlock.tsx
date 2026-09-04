import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { IconButton } from '@/components/ui/IconButton';
import { IconCheck } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';
import { Card } from '@/components/ui/Card';
import { useTheme } from '@/theme/ThemeProvider';
import { SUPERSET, radius, space } from '@/theme/tokens';
import type { ExerciseView } from '@/catalog/types';
import type { WorkoutSet } from '@/db/schema';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { SetTable } from './SetTable';
import { useTimer } from '@/store/timer';
import { resolveRestDuration } from '@/domain/rest-duration';
import { getExercisePrefs } from '@/db/repo/exercises';
import { db } from '@/db/client';
import { getSettings, useSettings } from '@/store/settings';
import { groupColourIndex, groupLabel } from '@/domain/supersets';

export const ExerciseBlock = React.memo(function ExerciseBlock({
  view,
  sets,
  note,
  supersetGroup,
  workoutExerciseId,
  onMenu,
  onAddSet,
}: {
  view: ExerciseView | null;
  sets: WorkoutSet[];
  note?: string | null;
  supersetGroup?: number | null;
  workoutExerciseId: string;
  onMenu: () => void;
  onAddSet: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const targets = useActiveWorkout((s) => s.targets);
  const mode = useActiveWorkout((s) => s.mode);
  const restAutoStart = useSettings((s) => s.restAutoStart);
  const supersetPick = useLoggerUi((s) => s.supersetPick);
  const toggleSupersetPick = useLoggerUi((s) => s.toggleSupersetPick);
  const inPickMode = supersetPick != null && supersetPick.sourceId !== workoutExerciseId;
  const pickSelected = inPickMode && supersetPick.selected.includes(workoutExerciseId);
  const barColor = supersetGroup != null ? SUPERSET[groupColourIndex(supersetGroup) % SUPERSET.length] : undefined;
  const handleManualTimer = () => {
    const totalS = resolveRestDuration(
      useActiveWorkout.getState().restOverrides[workoutExerciseId] ?? null,
      null,
      (() => {
        try {
          return getExercisePrefs(db, view?.id ?? '')?.restSeconds ?? null;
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
          <Pressable onPress={() => view && router.push(`/exercise/${view.id}` as never)}>
            <Text variant="headline">{view?.name ?? 'Exercice'}</Text>
          </Pressable>
          <Text variant="caption" tone="t3">
            {view ? `${t(`muscles.${view.primaryMuscle}`)} · ${t(`equipment.${view.equipment}`)}` : ''}
          </Text>
          {supersetGroup != null ? (
            <View style={[styles.supersetPill, { backgroundColor: barColor }]}>
              <Text variant="micro" tone="ink">
                {t('workout.superset.label', { letter: groupLabel(supersetGroup) })}
              </Text>
            </View>
          ) : null}
          {note ? (
            <Text variant="caption" tone="t2">
              {note}
            </Text>
          ) : null}
        </View>
        {!restAutoStart && mode !== 'edit' ? (
          <IconButton icon="timer" label={t('workout.timer.start')} onPress={handleManualTimer} size={44} />
        ) : null}
        {inPickMode ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: pickSelected }}
            onPress={() => toggleSupersetPick(workoutExerciseId)}
            style={styles.pickHit}
          >
            <View style={[styles.checkbox, { borderColor: pickSelected ? c.primary : c.line, backgroundColor: pickSelected ? c.primary : 'transparent' }]}>
              {pickSelected ? <IconCheck size={14} color={c.bg} /> : null}
            </View>
          </Pressable>
        ) : null}
        <IconButton icon="more-horizontal" label={t('common.moreActions')} onPress={onMenu} size={44} />
      </View>
      <SetTable workoutExerciseId={workoutExerciseId} exerciseId={view?.id ?? ''} view={view} sets={sets} targets={targets} />
      <Button title={t('workout.addSet')} variant="ghost" size="sm" onPress={onAddSet} style={styles.addSet} />
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { padding: space.lg, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  thumb: { width: 40, height: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  headerTexts: { flex: 1, gap: 2 },
  supersetPill: { alignSelf: 'flex-start', paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.xs },
  pickHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  checkbox: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  addSet: { marginTop: space.xs },
});
