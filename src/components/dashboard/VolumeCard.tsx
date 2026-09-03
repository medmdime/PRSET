import React from 'react';
import { useTranslation } from 'react-i18next';
import { format } from 'date-fns';

import { BarChart } from '@/components/charts/BarChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { formatWeight } from '@/domain/calc';
import type { WeekStat } from '@/db/repo/stats';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';

/** Weekly volume (working sets only, warm-ups excluded). Headline = this week, tonnes above 10 000 kg. */
export function VolumeCard({ weeks }: { weeks: WeekStat[] }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const unit = useSettings((s) => s.weightUnit);

  const current = weeks[weeks.length - 1];
  const data = weeks.map((w) => ({ key: w.key, label: format(new Date(w.start), 'dd/MM'), v: Math.round(w.volumeKg) }));

  return (
    <Card>
      <ChartFrame
        title={t('dashboard.volume.title')}
        subtitle={`${t('dashboard.volume.subtitle')} · ${t('dashboard.thisWeek')}`}
        headline={formatWeight(current?.volumeKg ?? 0, unit, { tonnes: true, locale })}
      >
        <BarChart data={data} formatValue={(v) => formatWeight(v, unit, { tonnes: true, locale })} />
      </ChartFrame>
    </Card>
  );
}
