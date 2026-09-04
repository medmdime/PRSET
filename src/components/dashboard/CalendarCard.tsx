import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { WeekHeatmap } from '@/components/charts/WeekHeatmap';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { formatWeight } from '@/domain/calc';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';

import type { HeatWeek } from './dashboard-data';

/** Assiduity: last 20 weeks as a one-row heatmap + a link to the full calendar (T-055). */
export function CalendarCard({ weeks }: { weeks: HeatWeek[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const unit = useSettings((s) => s.weightUnit);
  const router = useRouter();
  const dateLocale = locale === 'en' ? enUS : fr;

  const labeled = weeks.map((w) => ({
    ...w,
    label: t('dashboard.tooltip.day', {
      count: w.count,
      date: format(new Date(w.start), 'd MMM', { locale: dateLocale }),
      volume: formatWeight(w.volumeKg, unit, { locale }),
    }),
  }));

  return (
    <Card>
      <ChartFrame title={t('dashboard.calendar.title')} subtitle={t('dashboard.calendar.subtitle', { weeks: weeks.length })} height={32}>
        <WeekHeatmap weeks={labeled} columns={20} />
      </ChartFrame>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('dashboard.calendar.open')}
        hitSlop={8}
        onPress={() => router.push('/profile/calendar' as never)}
      >
        <Text variant="caption" tone="t2">
          {t('dashboard.calendar.open')}
        </Text>
      </Pressable>
    </Card>
  );
}
