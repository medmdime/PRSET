import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { Toggle } from '@/components/ui/Toggle';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { WorkoutSettingsSheet } from '@/components/logger/WorkoutSettingsSheet';
import { formatChrono } from '@/domain/calc';
import { db } from '@/db/client';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import { useActiveWorkout } from '@/store/active-workout';
import { useSettings } from '@/store/settings';
import { resolveTotalFor, useTimer } from '@/store/timer';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export interface RestQuickSetHandle {
  present: () => void;
  dismiss: () => void;
}

/**
 * The rest of one exercise block. The stepper sets the rest of this exercise
 * for the workout (and moves the running timer when it is this block's);
 * "default for this exercise" also keeps it for the next workouts.
 * Opened from the block's « Repos » chip, its ⋯ menu and the running timer.
 */
export const RestQuickSetSheet = forwardRef<RestQuickSetHandle, { workoutExerciseId: string; exerciseId: string; currentTotal: number }>(
  ({ workoutExerciseId, exerciseId, currentTotal }, ref) => {
    const { t } = useTranslation();
    const { c } = useTheme();
    const sheetRef = useRef<SheetHandle>(null);
    const settingsRef = useRef<SheetHandle>(null);
    const [value, setValue] = useState(currentTotal);
    const [asDefault, setAsDefault] = useState(false);
    const adjust = useTimer((s) => s.adjust);
    const active = useTimer((s) => s.active);
    const setRestOverride = useActiveWorkout((s) => s.setRestOverride);
    const globalS = useSettings((s) => s.restDefaultS);
    /** The running timer, when it is the one of this block. */
    const running = active?.workoutExerciseId === workoutExerciseId ? active : null;

    const savePref = (restSeconds: number | null) => {
      try {
        setExercisePrefs(db, exerciseId, { restSeconds });
      } catch {}
    };

    useImperativeHandle(ref, () => ({
      present: () => {
        // What the timer would use right now, read at the moment of opening.
        const start = running?.totalS ?? resolveTotalFor(exerciseId, workoutExerciseId);
        let pref: number | null = null;
        try {
          pref = getExercisePrefs(db, exerciseId)?.restSeconds ?? null;
        } catch {}
        setValue(start);
        setAsDefault(pref != null && pref === start);
        sheetRef.current?.present();
      },
      dismiss: () => sheetRef.current?.dismiss(),
    }));

    const onChange = (next: number) => {
      setValue(next);
      setRestOverride(workoutExerciseId, next);
      if (asDefault) savePref(next);
      if (running) {
        const delta = next - running.totalS;
        if (delta !== 0) void adjust(delta);
      }
    };

    const toggleDefault = (on: boolean) => {
      setAsDefault(on);
      savePref(on ? value : null);
      // The workout keeps the value shown, whatever the preference becomes.
      setRestOverride(workoutExerciseId, value);
    };

    return (
      <Sheet ref={sheetRef} snapPoints={['40%']}>
        <View style={styles.content}>
          <Text variant="headline">{t('workout.timer.quickTitle')}</Text>
          <Stepper value={value} onChange={onChange} step={15} min={30} max={300} format={(n) => formatChrono(n)} accessibilityLabel={t('workout.timer.quickTitle')} />
          <View style={[styles.toggleRow, { borderTopColor: c.line }]}>
            <Text variant="bodySm" style={styles.toggleLabel}>
              {t('workout.timer.defaultForExercise')}
            </Text>
            <Toggle value={asDefault} onValueChange={toggleDefault} />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('workout.timer.globalDefault', { time: formatChrono(globalS) })}
            onPress={() => {
              sheetRef.current?.dismiss();
              setTimeout(() => settingsRef.current?.present(), 250);
            }}
          >
            <Text variant="caption" tone="t3">
              {t('workout.timer.globalDefault', { time: formatChrono(globalS) })}
            </Text>
          </Pressable>
          <Button title={t('common.done')} variant="primary" size="md" onPress={() => sheetRef.current?.dismiss()} />
          <WorkoutSettingsSheet ref={settingsRef} />
        </View>
      </Sheet>
    );
  },
);

RestQuickSetSheet.displayName = 'RestQuickSetSheet';

const styles = StyleSheet.create({
  content: { gap: space.lg, padding: space.lg },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, marginTop: space.sm },
  toggleLabel: { flex: 1 },
});
