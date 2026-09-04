import React, { useCallback, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { IconCheck } from '@/components/ui/icons';
import { Text } from '@/components/ui/Text';
import { Card } from '@/components/ui/Card';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { useTheme } from '@/theme/ThemeProvider';
import { SUPERSET, radius, space } from '@/theme/tokens';
import type { ExerciseView } from '@/catalog/types';
import type { WorkoutSet } from '@/db/schema';
import type { WorkoutTargetSet } from '@/db/repo/workouts';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { SetTable } from './SetTable';
import { useTimer } from '@/store/timer';
import { resolveRestDuration } from '@/domain/rest-duration';
import { getExercisePrefs } from '@/db/repo/exercises';
import { db } from '@/db/client';
import { getSettings, useSettings } from '@/store/settings';
import { groupColourIndex, groupLabel } from '@/domain/supersets';

/** Stable fallback so the per-exercise targets selector never returns a new ref. */
const EMPTY_TARGETS: WorkoutTargetSet[] = [];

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
  onMenu: (workoutExerciseId: string) => void;
  onAddSet: (workoutExerciseId: string) => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  // I-006 item 3: narrow per-block subscriptions. The whole-workout object is
  // never subscribed here, so keystrokes in another block (G-057 rebuilds
  // only the owning exercise) or target updates elsewhere keep this block's
  // props identical and React.memo skips it.
  const targetList = useActiveWorkout((s) => s.targets[workoutExerciseId] ?? EMPTY_TARGETS);
  const isEdit = useActiveWorkout((s) => s.mode === 'edit');
  const restAutoStart = useSettings((s) => s.restAutoStart);
  const pickSourceId = useLoggerUi((s) => s.supersetPick?.sourceId ?? null);
  const pickSelected = useLoggerUi((s) => s.supersetPick?.selected.includes(workoutExerciseId) ?? false);
  const toggleSupersetPick = useLoggerUi((s) => s.toggleSupersetPick);
  const inPickMode = pickSourceId != null && pickSourceId !== workoutExerciseId;
  const setExerciseNote = useActiveWorkout((s) => s.setExerciseNote);
  const noteRef = useRef<SheetHandle>(null);
  const [noteDraft, setNoteDraft] = useState(note ?? '');
  // Id-keyed stable wrappers: the parent passes one stable fn for all blocks.
  const handleMenu = useCallback(() => onMenu(workoutExerciseId), [onMenu, workoutExerciseId]);
  const handleAddSet = useCallback(() => onAddSet(workoutExerciseId), [onAddSet, workoutExerciseId]);
  const barColor = supersetGroup != null ? SUPERSET[groupColourIndex(supersetGroup) % SUPERSET.length] : undefined;
  const openNoteEditor = () => {
    setNoteDraft(note ?? '');
    noteRef.current?.present();
  };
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
        <ExerciseThumb name={view?.name ?? '?'} mediaKey={view?.media ?? null} size={40} />
        <View style={styles.headerTexts}>
          <Pressable
            accessibilityRole="button"
            // H-007 stacked modal: the exercise page presents as a native
            // modal over the logger card, which lowers behind it and rises
            // again on dismiss (✕ / pull down).
            onPress={() => {
              if (view) router.push({ pathname: '/exercise/[id]', params: { id: view.id, modal: '1' } });
            }}
          >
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
            <Pressable accessibilityRole="button" accessibilityLabel={t('workout.block.note')} onPress={openNoteEditor}>
              <Text variant="caption" tone="t3">
                {note}
              </Text>
            </Pressable>
          ) : null}
        </View>
        {!restAutoStart && !isEdit ? (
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
        <IconButton icon="more-horizontal" label={t('common.moreActions')} onPress={handleMenu} size={44} />
      </View>
      <SetTable workoutExerciseId={workoutExerciseId} exerciseId={view?.id ?? ''} view={view} sets={sets} targetList={targetList} />
      <Button title={t('workout.addSet')} variant="ghost" size="sm" onPress={handleAddSet} style={styles.addSet} />
      <Sheet ref={noteRef} snapPoints={['40%']}>
        <Field label={t('workout.block.note')} value={noteDraft} onChangeText={setNoteDraft} placeholder={t('workout.block.notePlaceholder')} />
        <Button
          title={t('common.save')}
          haptic="light"
          onPress={async () => {
            await setExerciseNote(workoutExerciseId, noteDraft || null);
            noteRef.current?.dismiss();
          }}
        />
      </Sheet>
    </Card>
  );
});

const styles = StyleSheet.create({
  card: { padding: space.lg, gap: space.md },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  headerTexts: { flex: 1, gap: space.xxs },
  supersetPill: { alignSelf: 'flex-start', paddingHorizontal: space.s6, paddingVertical: space.xxs, borderRadius: radius.xs },
  pickHit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  checkbox: { width: 24, height: 24, borderRadius: radius.pill, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  addSet: { marginTop: space.xs },
});
