import React, { useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { WorkoutCard } from '@/components/home/WorkoutCard';
import { Button } from '@/components/ui/Button';
import { Sheet, SheetScrollView, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import type { Workout } from '@/db/schema';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

export interface CalendarDaySheetHandle {
  open: (day: string) => void;
}

const SNAP_POINTS = ['60%'];

/** Day sheet (spec 06.4): compact cards of the day or the empty state. */
export const CalendarDaySheet = React.forwardRef<
  CalendarDaySheetHandle,
  { resolve: (day: string) => Workout[]; onLogDay: (day: string) => void }
>(function CalendarDaySheet({ resolve, onLogDay }, ref) {
  const { t } = useTranslation();
  const locale = useLocale() === 'en' ? enUS : fr;
  const inner = useRef<SheetHandle>(null);
  const [day, setDay] = useState<string | null>(null);
  // "Log this day" opens another sheet. Two native sheets cannot be on screen
  // from the same page at once, so this one leaves first and the request is
  // passed on once it is gone.
  const logAfterDismiss = useRef<string | null>(null);
  const onDismissed = () => {
    const pending = logAfterDismiss.current;
    logAfterDismiss.current = null;
    if (pending) onLogDay(pending);
  };

  useImperativeHandle(ref, () => ({
    open: (d: string) => {
      setDay(d);
      inner.current?.present();
    },
  }));

  const list = day ? resolve(day) : [];
  const title = day ? format(new Date(`${day}T12:00:00`), 'EEEE d MMMM', { locale }) : '';

  return (
    <Sheet ref={inner} snapPoints={SNAP_POINTS} title={t('calendar.dayWorkouts', { date: title })} onDismiss={onDismissed}>
      <SheetScrollView contentContainerStyle={styles.list}>
        {list.length === 0 ? (
          <View style={styles.empty}>
            <Text variant="bodySm" tone="t3" align="center">
              {t('calendar.emptyDay')}
            </Text>
            {day ? <Button title={t('calendar.logThisDay')} variant="secondary" size="md" onPress={() => { logAfterDismiss.current = day; inner.current?.dismiss(); }} /> : null}
          </View>
        ) : (
          list.map((w) => <WorkoutCard key={w.id} workout={w} compact />)
        )}
      </SheetScrollView>
    </Sheet>
  );
});

CalendarDaySheet.displayName = 'CalendarDaySheet';

const styles = StyleSheet.create({
  list: { gap: space.sm, paddingBottom: space.xl },
  empty: { gap: space.md, paddingVertical: space.lg },
});
