import React, { useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { DateTimeField } from '@/components/ui/DateTimeField';
import { Field } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

export interface LogPastWorkoutSheetHandle {
  /** Opens the sheet; `dayPreset` is a "YYYY-MM-DD" day to prefill (day sheet flow). */
  open: (dayPreset?: string) => void;
}

export interface LogPastWorkoutSheetProps {
  /** Called when the sheet is dismissed (scrim, swipe, or after a confirmed start). */
  onDismiss?: () => void;
}

/** One stable array: a new one on every render re-declares the detents of the native sheet (G-060). */
const SNAP_POINTS = ['62%'];

/**
 * « Enregistrer une séance passée » (T-055, spec 03.10): date picker (default
 * today) + time picker (default now − 1 h) + title → `startPast` (mode 'past':
 * chrono frozen, no rest timer) → the session opens. Blocked when a workout is active.
 *
 * Keep it mounted and call `open()` from the press: a native sheet asked to
 * open in the commit that mounts it does not open.
 */
export const LogPastWorkoutSheet = React.forwardRef<LogPastWorkoutSheetHandle, LogPastWorkoutSheetProps>(function LogPastWorkoutSheet({ onDismiss }, ref) {
  const { t } = useTranslation();
  const { present } = useWorkoutPresentation();
  const sheetRef = useRef<SheetHandle>(null);
  const defaultTitle = t('history.pastSheet.title');
  const [title, setTitle] = useState(defaultTitle);
  const [at, setAt] = useState(() => Date.now() - 3_600_000);

  useImperativeHandle(ref, () => ({
    open: (dayPreset?: string) => {
      setTitle(defaultTitle);
      const base = Date.now() - 3_600_000;
      if (dayPreset) {
        const [y, m, d] = dayPreset.split('-').map(Number);
        if (y && m && d) {
          const withDay = new Date(base);
          withDay.setFullYear(y, m - 1, d);
          setAt(Math.min(withDay.getTime(), Date.now() - 60_000));
        } else {
          setAt(base);
        }
      } else {
        setAt(base);
      }
      sheetRef.current?.present();
    },
  }));

  const onStart = async () => {
    const startedAt = Math.min(at, Date.now() - 1000);
    const finalTitle = title.trim() || defaultTitle;
    if (useActiveWorkout.getState().workout) {
      const choice = await confirm({
        title: t('history.activeBlock'),
        confirmLabel: t('history.pastSheet.resume'),
        cancelLabel: t('history.pastSheet.cancel'),
      });
      if (choice === true) {
        sheetRef.current?.dismiss();
        present();
      }
      return;
    }
    try {
      await useActiveWorkout.getState().startPast({ title: finalTitle, startedAt });
    } catch {
      showToast({ message: t('common.error') });
      return;
    }
    sheetRef.current?.dismiss();
    present();
  };

  return (
    <Sheet ref={sheetRef} snapPoints={SNAP_POINTS} title={t('history.pastSheet.title')} onDismiss={onDismiss}>
      <View style={styles.content}>
        <Field label={t('history.pastSheet.title')} value={title} onChangeText={setTitle} maxLength={80} inSheet returnKeyType="done" />
        <Text variant="caption" tone="t2">
          {t('history.pastSheet.date')}
        </Text>
        <DateTimeField value={new Date(at)} mode="date" iosDisplay="spinner" maximumDate={new Date()} onChange={(d) => setAt(d.getTime())} />
        <Text variant="caption" tone="t2">
          {t('history.pastSheet.time')}
        </Text>
        <DateTimeField value={new Date(at)} mode="time" iosDisplay="spinner" onChange={(d) => setAt(d.getTime())} />
        <Button title={t('history.pastSheet.start')} variant="primary" size="md" onPress={() => void onStart()} />
      </View>
    </Sheet>
  );
});

LogPastWorkoutSheet.displayName = 'LogPastWorkoutSheet';

const styles = StyleSheet.create({
  content: { gap: space.sm, paddingBottom: space.lg },
});
