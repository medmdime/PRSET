import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { format } from 'date-fns';

import { BarChart } from '@/components/charts/BarChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { Card } from '@/components/ui/Card';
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
      <ChartFrame
        title={t('dashboard.sessions.title')}
        subtitle={t('dashboard.sessions.average', { value: formatSessionsAverage(average, locale) })}
        height={212}
      >
        <View style={styles.body}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('dashboard.sessions.goalTitle')}
            hitSlop={8}
            onPress={() => sheet.current?.present()}
          >
            <Text variant="caption" tone="t2">
              {`${t('dashboard.sessions.goal', { n: goal })} ▾`}
            </Text>
          </Pressable>
          <BarChart data={data} goal={goal} height={160} />
        </View>
      </ChartFrame>
      <Sheet ref={sheet} title={t('dashboard.sessions.goalTitle')}>
        <Stepper value={goal} onChange={(n) => set({ weeklyGoal: n })} step={1} min={1} max={7} format={(n) => t('dashboard.sessions.goal', { n })} />
      </Sheet>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: space.xs },
});
