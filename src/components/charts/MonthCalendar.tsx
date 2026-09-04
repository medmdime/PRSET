import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { Text } from '@/components/ui/Text';
import { calendarDotSize } from '@/domain/calendar';
import { formatWeight } from '@/domain/calc';
import { dayKey, type WeekStart } from '@/domain/streak';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, withAlpha, space } from '@/theme/tokens';

export interface MonthCalendarProps {
  month: Date;
  days: Record<string, { intensity: number; count?: number; volumeKg?: number }>;
  onPressDay: (key: string) => void;
  weekStart?: WeekStart;
}

const START_INDEX: Record<WeekStart, number> = { sunday: 0, monday: 1, saturday: 6 };

/** One month grid: day number + a 6–12-pt dot by intensity, respecting `weekStart` (spec 06.4). */
export function MonthCalendar({ month, days, onPressDay, weekStart = 'monday' }: MonthCalendarProps) {
  const { c } = useTheme();
  const { t } = useTranslation();
  const appLocale = useLocale();
  const locale = appLocale === 'en' ? enUS : fr;
  const weightUnit = useSettings((s) => s.weightUnit);

  const year = month.getFullYear();
  const mon = month.getMonth();
  const startIndex = START_INDEX[weekStart];
  const today = dayKey(new Date());

  const weekdayLetters = useMemo(() => {
    // 2021-01-03 is a Sunday — build the 7 weekday columns from the week start.
    return Array.from({ length: 7 }, (_, i) => format(new Date(2021, 0, 3 + ((startIndex + i) % 7)), 'EEEEE', { locale }));
  }, [locale, startIndex]);

  const cells = useMemo(() => {
    const first = new Date(year, mon, 1).getDay();
    const offset = (first - startIndex + 7) % 7;
    const daysInMonth = new Date(year, mon + 1, 0).getDate();
    const out: ({ key: string; day: number } | null)[] = [];
    for (let i = 0; i < offset; i++) out.push(null);
    for (let d = 1; d <= daysInMonth; d++) out.push({ key: dayKey(new Date(year, mon, d)), day: d });
    return out;
  }, [year, mon, startIndex]);

  return (
    <View style={styles.container}>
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
              const info = days[cell.key];
              const intensity = info?.intensity ?? 0;
              const count = info?.count ?? 0;
              const volumeKg = info?.volumeKg ?? 0;
              const dot = calendarDotSize(intensity);
              const isToday = cell.key === today;
              const dateLabel = format(new Date(year, mon, cell.day), 'd MMMM', { locale });
              const accessibilityLabel =
                info?.count != null && count > 0
                  ? t('calendar.dayA11y', { date: dateLabel, count, volume: formatWeight(volumeKg, weightUnit, { locale: appLocale }) })
                  : t('calendar.dayA11yEmpty', { date: dateLabel });
              return (
                <Pressable
                  key={ci}
                  accessibilityRole="button"
                  accessibilityLabel={accessibilityLabel}
                  onPress={() => onPressDay(cell.key)}
                  style={[styles.col, isToday ? { ...styles.today, borderColor: c.edge } : null]}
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
  container: { gap: space.sm },
  grid: { gap: space.xs },
  row: { flexDirection: 'row', gap: space.xxs },
  col: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 44, gap: space.xxs },
  today: { borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm },
  dot: { marginTop: 1 },
});
