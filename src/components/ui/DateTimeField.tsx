import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Platform, StyleSheet, View } from 'react-native';

import { clampMoment, withDayOf, withTimeOf } from '@/domain/date-parts';
import { useLocale } from '@/lib/locale';
import { subId } from '@/testing/ids';
import { space } from '@/theme/tokens';

import { Button } from './Button';

type Part = 'date' | 'time';

export interface DateTimeFieldProps {
  value: Date;
  /** What can be changed: the day, the time of day, or both. */
  mode: 'date' | 'time' | 'datetime';
  onChange: (value: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  /** iOS only: how the native picker is drawn in place (wheels, compact field…). */
  iosDisplay?: 'default' | 'spinner' | 'compact' | 'inline';
  testID?: string;
}

/**
 * A date and/or time that can be edited in place — the one way to put a date
 * picker inside a screen or a sheet.
 *
 * The two platforms do not offer the same thing. iOS has a picker that lives
 * in the layout. Android's picker is a dialog, on screen for as long as the
 * component is rendered, and it picks a date *or* a time, never both. Rendered
 * in place on Android it opens by itself and comes back every time it is
 * cancelled (M-028). So on Android this is one button per part showing the
 * current value; pressing it opens the dialog for that part, and choosing or
 * cancelling closes it.
 *
 * Either way `onChange` receives the whole moment, kept within the bounds.
 */
export function DateTimeField({ value, mode, onChange, minimumDate, maximumDate, iosDisplay, testID }: DateTimeFieldProps) {
  const { t } = useTranslation();
  const locale = useLocale();
  const [open, setOpen] = useState<Part | null>(null);

  const commit = (ms: number) => onChange(new Date(clampMoment(ms, minimumDate?.getTime(), maximumDate?.getTime())));

  if (Platform.OS !== 'android') {
    return (
      <DateTimePicker
        testID={testID}
        value={value}
        mode={mode}
        display={iosDisplay}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onValueChange={(_, picked) => commit(picked.getTime())}
      />
    );
  }

  const dateLocale = locale === 'en' ? enUS : fr;
  const parts: Part[] = mode === 'datetime' ? ['date', 'time'] : [mode];
  const shown = (part: Part) => format(value, part === 'date' ? 'EEE PP' : 'p', { locale: dateLocale });

  return (
    <View style={styles.parts}>
      {parts.map((part) => (
        <Button
          key={part}
          testID={subId(testID, part)}
          title={shown(part)}
          accessibilityLabel={`${t(part === 'date' ? 'common.date' : 'common.time')}, ${shown(part)}`}
          variant="secondary"
          size="md"
          onPress={() => setOpen(part)}
          style={styles.part}
        />
      ))}
      {open ? (
        <DateTimePicker
          value={value}
          mode={open}
          // The dialog bounds whole days; the time of day is bounded by `commit`.
          minimumDate={open === 'date' ? minimumDate : undefined}
          maximumDate={open === 'date' ? maximumDate : undefined}
          onValueChange={(_, picked) => {
            const part = open;
            setOpen(null);
            commit(part === 'date' ? withDayOf(value.getTime(), picked.getTime()) : withTimeOf(value.getTime(), picked.getTime()));
          }}
          onDismiss={() => setOpen(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  parts: { flexDirection: 'row', gap: space.sm },
  part: { flex: 1 },
});
