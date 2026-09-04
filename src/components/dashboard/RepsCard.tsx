import React from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';

import { BarChart } from '@/components/charts/BarChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { formatNumber } from '@/domain/calc';
import type { WeekStat } from '@/db/repo/stats';
import { useLocale } from '@/lib/locale';

/** Weekly repetition counts (working sets only). */
export function RepsCard({ weeks }: { weeks: WeekStat[] }) {
  const { t } = useTranslation();
  const locale = useLocale();

  const current = weeks[weeks.length - 1];
  const data = weeks.map((w) => ({ key: w.key, label: format(new Date(w.start), 'dd/MM'), v: w.reps }));

  return (
    <Card>
      <ChartFrame
        title={t('dashboard.reps.title')}
        subtitle={t('dashboard.reps.thisWeek', {
          count: current?.reps ?? 0,
          value: formatNumber(current?.reps ?? 0, locale, 0),
        })}
      >
        <BarChart data={data} formatValue={(v) => formatNumber(v, locale, 0)} />
      </ChartFrame>
    </Card>
  );
}
