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
import { useSettings } from '@/store/settings';
import { useTimer } from '@/store/timer';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export interface RestQuickSetHandle {
  present: () => void;
  dismiss: () => void;
}

export const RestQuickSetSheet = forwardRef<RestQuickSetHandle, { workoutExerciseId: string; exerciseId: string; currentTotal: number }>(
  ({ workoutExerciseId, exerciseId, currentTotal }, ref) => {
    const { t } = useTranslation();
    const { c } = useTheme();
    const sheetRef = useRef<SheetHandle>(null);
    const settingsRef = useRef<SheetHandle>(null);
    const [value, setValue] = useState(currentTotal);
    const adjust = useTimer((s) => s.adjust);
    const active = useTimer((s) => s.active);
    const globalS = useSettings((s) => s.restDefaultS);

    useImperativeHandle(ref, () => ({
      present: () => {
        setValue(active?.totalS ?? currentTotal);
        sheetRef.current?.present();
      },
      dismiss: () => sheetRef.current?.dismiss(),
    }));

    const onChange = (next: number) => {
      setValue(next);
      if (active) {
        const delta = next - active.totalS;
        if (delta !== 0) void adjust(delta);
      }
    };

    const isDefault = (() => {
      try {
        const prefs = getExercisePrefs(db, exerciseId);
        return prefs?.restSeconds === value;
      } catch {
        return false;
      }
    })();

    const toggleDefault = (v: boolean) => {
      try {
        setExercisePrefs(db, exerciseId, { restSeconds: v ? value : null });
      } catch {}
    };

    return (
      <Sheet ref={sheetRef} snapPoints={['40%']}>
        <View style={styles.content}>
          <Text variant="headline">{t('workout.timer.quickTitle')}</Text>
          <Stepper value={value} onChange={onChange} step={15} min={30} max={300} format={(n) => formatChrono(n)} />
          <View style={[styles.toggleRow, { borderTopColor: c.line }]}>
            <Text variant="bodySm" style={{ flex: 1 }}>
              {t('workout.timer.defaultForExercise')}
            </Text>
            <Toggle value={isDefault} onValueChange={toggleDefault} />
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
});
