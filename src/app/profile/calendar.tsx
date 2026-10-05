import { sheetCloseHeader } from '@/components/navigation/header-actions';
import { SheetBackground } from '@/components/navigation/sheet';
import React, { useCallback, useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { useCalendarMonths } from '@/components/profile/use-calendar-months';
import { CalendarDaySheet, type CalendarDaySheetHandle } from '@/components/calendar/CalendarDaySheet';
import { MonthCalendar } from '@/components/charts/MonthCalendar';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { LogPastWorkoutSheet, type LogPastWorkoutSheetHandle } from '@/components/workout/LogPastWorkoutSheet';
import { formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { screenMargin, space } from '@/theme/tokens';

/** Calendrier 5.4 (spec 06.4): months stacked, dots sized by volume, day sheet. */
export default function CalendarScreen() {
  const { t } = useTranslation();
  const appLocale = useLocale();
  const locale = appLocale === 'en' ? enUS : fr;
  const params = useLocalSearchParams<{ day?: string }>();
  const weekStart = useSettings((s) => s.weekStart);
  const weightUnit = useSettings((s) => s.weightUnit);
  const { months, dayToWorkouts, isReady, hasAny } = useCalendarMonths();
  const listRef = useRef<FlatList>(null);
  const daySheet = useRef<CalendarDaySheetHandle>(null);
  const pastSheet = useRef<LogPastWorkoutSheetHandle>(null);

  const resolve = useCallback((day: string) => dayToWorkouts.get(day) ?? [], [dayToWorkouts]);

  const renderMonth = useCallback(
    ({ item }: { item: (typeof months)[number] }) => (
      <View style={styles.month}>
        <View style={styles.monthHeader}>
          <Text variant="hSm">{format(item.date, 'MMMM yyyy', { locale })}</Text>
          <Text variant="caption" tone="t3">
            {t('calendar.monthSummary', { count: item.count, volume: formatWeight(item.volumeKg, weightUnit, { tonnes: true, locale: appLocale }) })}
          </Text>
        </View>
        <MonthCalendar month={item.date} days={item.days} weekStart={weekStart} onPressDay={(d) => daySheet.current?.open(d)} />
      </View>
    ),
    [locale, appLocale, t, weightUnit, weekStart],
  );

  useEffect(() => {
    const day = typeof params.day === 'string' ? params.day : null;
    if (day && isReady) {
      const timer = setTimeout(() => daySheet.current?.open(day), 350);
      return () => clearTimeout(timer);
    }
  }, [params.day, isReady]);

  if (!isReady) {
    return (
      <Screen fixed>
        <View style={styles.loading}>
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} height={220} radius={12} />
          ))}
        </View>
      </Screen>
    );
  }

  return (
    <>
    <Stack.Screen options={{ ...sheetCloseHeader() }} />
    <Screen fixed>
      <View style={styles.topRow}>
        <Button title={t('common.today')} variant="ghost" size="sm" onPress={() => listRef.current?.scrollToIndex({ index: 0, animated: true })} />
      </View>
      {!hasAny ? (
        <Text variant="caption" tone="t3">
          {t('calendar.emptyHint')}
        </Text>
      ) : null}
      <FlatList
        ref={listRef}
        data={months}
        keyExtractor={(m) => m.key}
        contentContainerStyle={styles.list}
        contentInsetAdjustmentBehavior="automatic"
        renderItem={renderMonth}
        initialNumToRender={2}
        windowSize={3}
        removeClippedSubviews
      />
      <View style={styles.footer}>
        <Button title={t('calendar.logPast')} variant="secondary" size="md" onPress={() => pastSheet.current?.open()} />
      </View>
      <CalendarDaySheet
        ref={daySheet}
        resolve={resolve}
        onLogDay={(d) => {
          pastSheet.current?.open(d);
        }}
      />
      <LogPastWorkoutSheet ref={pastSheet} />
    </Screen>
    <SheetBackground />
    </>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: screenMargin },
  loading: { gap: space.md, paddingHorizontal: screenMargin },
  list: { gap: space.xl, paddingHorizontal: screenMargin, paddingBottom: space.xl },
  month: { gap: space.sm },
  monthHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  footer: { gap: space.sm, paddingHorizontal: screenMargin, paddingTop: space.sm },
});
