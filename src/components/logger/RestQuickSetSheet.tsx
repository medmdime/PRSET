import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { Toggle } from '@/components/ui/Toggle';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { formatChrono } from '@/domain/calc';
import { db } from '@/db/client';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import { useTimer } from '@/store/timer';
import { useTheme } from '@/theme/ThemeProvider';

export interface RestQuickSetHandle {
  present: () => void;
  dismiss: () => void;
}

export const RestQuickSetSheet = forwardRef<RestQuickSetHandle, { workoutExerciseId: string; exerciseId: string; currentTotal: number }>(
  ({ workoutExerciseId, exerciseId, currentTotal }, ref) => {
    const { t } = useTranslation();
    const { c } = useTheme();
    const sheetRef = useRef<SheetHandle>(null);
    const [value, setValue] = useState(currentTotal);
    const adjust = useTimer((s) => s.adjust);
    const active = useTimer((s) => s.active);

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
        const prefs = getExercisePrefs(db as unknown as import('@/db/types').AppDb, exerciseId);
        return prefs?.restSeconds === value;
      } catch {
        return false;
      }
    })();

    const toggleDefault = (v: boolean) => {
      try {
        setExercisePrefs(db as unknown as import('@/db/types').AppDb, exerciseId, { restSeconds: v ? value : null });
      } catch {}
    };

    return (
      <Sheet ref={sheetRef} snapPoints={['40%']}>
        <View style={styles.content}>
          <Text variant="headline">{t('workout.timer.quickTitle', { defaultValue: 'Repos' })}</Text>
          <Stepper value={value} onChange={onChange} step={15} min={30} max={300} format={(n) => formatChrono(n)} />
          <View style={[styles.toggleRow, { borderTopColor: c.line }]}>
            <Text variant="bodySm" style={{ flex: 1 }}>
              {t('workout.timer.defaultForExercise')}
            </Text>
            <Toggle value={isDefault} onValueChange={toggleDefault} />
          </View>
          <Text variant="caption" tone="t3">
            {t('workout.timer.globalDefault', { time: formatChrono(value) })}
          </Text>
          <Button title={t('common.done')} variant="primary" size="md" onPress={() => sheetRef.current?.dismiss()} />
        </View>
      </Sheet>
    );
  },
);

RestQuickSetSheet.displayName = 'RestQuickSetSheet';

const styles = StyleSheet.create({
  content: { gap: 16, padding: 16 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 8 },
});
