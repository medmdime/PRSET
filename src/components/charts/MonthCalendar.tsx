import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { dayKey, type WeekStart } from '@/domain/streak';
import { useTheme } from '@/theme/ThemeProvider';
import { withAlpha } from '@/theme/tokens';

export interface MonthCalendarProps {
  month: Date;
  days: Record<string, { intensity: number }>;
  onPressDay: (key: string) => void;
  weekStart?: WeekStart;
}

const START_INDEX: Record<WeekStart, number> = { sunday: 0, monday: 1, saturday: 6 };

/** One month grid: day number + a 4/6/8/10-pt dot by intensity, respecting `weekStart` (spec 06.4). */
export function MonthCalendar({ month, days, onPressDay, weekStart = 'monday' }: MonthCalendarProps) {
  const { c } = useTheme();
  const { i18n } = useTranslation();
  const locale = i18n.language === 'en' ? enUS : fr;

  const header = format(month, 'MMMM yyyy', { locale });
  const startIndex = START_INDEX[weekStart];

  const weekdayLetters = useMemo(() => {
    // 2021-01-03 is a Sunday — build the 7 weekday columns from the week start.
    return Array.from({ length: 7 }, (_, i) => format(new Date(2021, 0, 3 + ((startIndex + i) % 7)), 'EEEEE', { locale }));
  }, [locale, startIndex]);

  const cells = useMemo(() => {
    const year = month.getFullYear();
    const mon = month.getMonth();
    const first = new Date(year, mon, 1).getDay();
    const offset = (first - startIndex + 7) % 7;
    const daysInMonth = new Date(year, mon + 1, 0).getDate();
    const out: ({ key: string; day: number } | null)[] = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push({ key: dayKey(new Date(year, mon, d)), day: d });
    return out;
  }, [month, startIndex]);

  return (
    <View style={styles.container}>
      <Text variant="headline">{header}</Text>
      <View style={styles.grid}>
        <View style={styles.row}>
          {weekdayLetters.map((l, i) => (
            <Text key={i} variant="micro" tone="t4" align="center" style={styles.col}>
              {l}
            </Text>
          ))}
        </View>
        {Array.from({ length: Math.ceil(cells.length / 7) }, (_, wi) => (
          <View key={wi} style={styles.row}>
            {Array.from({ length: 7 }, (_, ci) => {
              const cell = cells[wi * 7 + ci];
              if (!cell) return <View key={ci} style={styles.col} />;
              const intensity = days[cell.key]?.intensity ?? 0;
              const dot = 4 + intensity * 2;
              return (
                <Pressable
                  key={ci}
                  accessibilityRole="button"
                  accessibilityLabel={cell.key}
                  onPress={() => onPressDay(cell.key)}
                  style={styles.col}
                >
                  <Text variant="caption" tone={intensity > 0 ? 't1' : 't3'}>
                    {cell.day}
                  </Text>
                  <View style={[styles.dot, { width: dot, height: dot, borderRadius: dot / 2, backgroundColor: withAlpha(c.t1, 0.2 + intensity * 0.2) }]} />
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  grid: { gap: 4 },
  row: { flexDirection: 'row', gap: 2 },
  col: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 44, gap: 2 },
  dot: { marginTop: 1 },
});