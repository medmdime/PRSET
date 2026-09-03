import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { WeekHeatmap } from '@/components/charts/WeekHeatmap';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';

import type { HeatWeek } from './dashboard-data';

/** Assiduity: last 20 weeks as a heatmap + a link to the full calendar (T-055). */
export function CalendarCard({ weeks }: { weeks: HeatWeek[] }) {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <Card>
      <ChartFrame title={t('dashboard.calendar.title')} subtitle={t('dashboard.calendar.subtitle', { weeks: weeks.length })} height={120}>
        <WeekHeatmap weeks={weeks} columns={10} />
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
