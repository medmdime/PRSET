import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { format } from 'date-fns';

import { BarChart } from '@/components/charts/BarChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { formatDurationHuman } from '@/domain/calc';
import type { WeekStat } from '@/db/repo/stats';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

/** Training duration: bars per week or average per session, with a « par semaine / par séance » toggle. */
export function DurationCard({ weeks }: { weeks: WeekStat[] }) {
  const { t } = useTranslation();
  const locale = useLocale() === 'en' ? 'en' : 'fr';
  const [mode, setMode] = useState<'week' | 'session'>('week');

  const current = weeks[weeks.length - 1];
  const data = weeks.map((w) => ({
    key: w.key,
    label: format(new Date(w.start), 'dd/MM'),
    v: mode === 'week' ? w.durationS : w.sessions > 0 ? Math.round(w.durationS / w.sessions) : 0,
  }));
  const thisWeek = mode === 'week' ? (current?.durationS ?? 0) : current && current.sessions > 0 ? Math.round(current.durationS / current.sessions) : 0;

  return (
    <Card>
      <ChartFrame
        title={t('dashboard.duration.title')}
        subtitle={t('dashboard.duration.thisWeek', { value: formatDurationHuman(thisWeek, locale) })}
        height={212}
      >
        <View style={styles.body}>
          <SegmentedControl
            options={[
              { key: 'week', label: t('dashboard.duration.perWeek') },
              { key: 'session', label: t('dashboard.duration.perWorkout') },
            ]}
            value={mode}
            onChange={(k) => setMode(k as 'week' | 'session')}
          />
          <BarChart data={data} formatValue={(v) => formatDurationHuman(v, locale)} height={160} />
        </View>
      </ChartFrame>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.xs },
});
