import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { format } from 'date-fns';

import { BarChart } from '@/components/charts/BarChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import type { WeekStat } from '@/db/repo/stats';
import { useLocale } from '@/lib/locale';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

import { formatSessionsAverage } from './dashboard-data';

/** Sessions/week bars with the dotted goal line; bars below the goal are dimmed (spec 06.3 §1). */
export function SessionsCard({ weeks, average }: { weeks: WeekStat[]; average: number }) {
  const { t } = useTranslation();
  const locale = useLocale();
  const goal = useSettings((s) => s.weeklyGoal);
  const set = useSettings((s) => s.set);
  const sheet = useRef<SheetHandle>(null);

  const data = weeks.map((w) => ({
    key: w.key,
    label: format(new Date(w.start), 'dd/MM'),
    v: w.sessions,
    dim: w.sessions < goal,
  }));

  return (
    <Card>
      <View style={styles.titleRow}>
        <Text variant="headline">{t('dashboard.sessions.title')}</Text>
        <Chip label={t('dashboard.sessions.goal', { n: goal })} size="sm" onPress={() => sheet.current?.present()} />
      </View>
      <ChartFrame subtitle={t('dashboard.sessions.average', { value: formatSessionsAverage(average, locale) })} height={212}>
        <BarChart
          data={data}
          goal={goal}
          height={160}
          tooltipLabel={(d) => t('dashboard.tooltip.week', { count: d.v, date: d.label })}
        />
      </ChartFrame>
      <Sheet ref={sheet} title={t('dashboard.sessions.goalTitle')}>
        <Stepper value={goal} onChange={(n) => set({ weeklyGoal: n })} step={1} min={1} max={7} format={(n) => t('dashboard.sessions.goal', { n })} />
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
});
