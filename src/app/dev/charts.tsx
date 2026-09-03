import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

import { BarChart } from '@/components/charts/BarChart';
import { ChartFrame } from '@/components/charts/ChartFrame';
import { DonutChart } from '@/components/charts/DonutChart';
import { LineChart } from '@/components/charts/LineChart';
import { MonthCalendar } from '@/components/charts/MonthCalendar';
import { PeriodControl } from '@/components/charts/PeriodControl';
import { WeekHeatmap } from '@/components/charts/WeekHeatmap';
import type { Period } from '@/components/charts/period';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { dayKey } from '@/domain/streak';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

const DAY = 86_400_000;

function weekTimestamps(n: number): number[] {
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => now - (n - 1 - i) * DAY);
}

export default function Charts() {
  const theme = useSettings((s) => s.theme);
  const set = useSettings((s) => s.set);
  const [period, setPeriod] = useState<Period>('3M');
  const [reduced, setReduced] = useState(false);
  if (!__DEV__) return null;

  const lineData = weekTimestamps(12).map((t, i) => ({ t, v: 60 + Math.round(Math.sin(i / 2) * 8 + i * 1.5) }));
  const barVals = [4, 5, 3, 6, 2, 7, 4, 5];
  const barData = weekTimestamps(8).map((t, i) => ({
    key: String(t),
    label: format(new Date(t), 'dd/MM', { locale: fr }),
    v: barVals[i] ?? 4,
    dim: (barVals[i] ?? 4) < 4,
    best: i === 5,
  }));
  const donutData = [
    { key: 'pecs', label: 'Pectoraux', value: 48 },
    { key: 'back', label: 'Dos', value: 41 },
    { key: 'legs', label: 'Jambes', value: 23 },
    { key: 'arms', label: 'Bras', value: 12 },
  ];
  const heatmapWeeks = weekTimestamps(20).map((t, i) => ({
    key: new Date(t).toISOString().slice(0, 10),
    level: (i % 5) as 0 | 1 | 2 | 3 | 4,
  }));
  const month = new Date();
  const calendarDays: Record<string, { intensity: number }> = {};
  for (let i = 0; i < 6; i++) {
    const d = new Date(month.getFullYear(), month.getMonth(), 1 + i * 4);
    if (d.getMonth() === month.getMonth()) calendarDays[dayKey(d)] = { intensity: (i % 3) as 0 | 1 | 2 | 3 };
  }

  return (
    <Screen title="Charts" fixed={false}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.row}>
          <Button title="Dark" onPress={() => set({ theme: 'dark' })} variant={theme === 'dark' ? 'primary' : 'secondary'} size="sm" />
          <Button title="Light" onPress={() => set({ theme: 'light' })} variant={theme === 'light' ? 'primary' : 'secondary'} size="sm" />
          <Button title="Reduced motion" onPress={() => setReduced(!reduced)} variant={reduced ? 'primary' : 'secondary'} size="sm" />
        </View>

        <PeriodControl value={period} onChange={setPeriod} />

        <Card>
          <ChartFrame title="Poids" headline="78,4 kg" delta="-0,8 kg" subtitle="MA7">
            <LineChart data={lineData} unit="kg" goal={76} showMovingAverage reducedMotion={reduced} />
          </ChartFrame>
        </Card>

        <Card>
          <ChartFrame title="Séances par semaine" subtitle="Moyenne : 3,8 / semaine">
            <BarChart data={barData} goal={4} formatValue={(v) => `${v} séances`} reducedMotion={reduced} />
          </ChartFrame>
        </Card>

        <Card>
          <Text variant="headline">Répartition</Text>
          <DonutChart data={donutData} reducedMotion={reduced} />
        </Card>

        <Card>
          <Text variant="headline">Assiduité · 20 dernières semaines</Text>
          <WeekHeatmap weeks={heatmapWeeks} onPress={(k) => {}} />
        </Card>

        <Card>
          <MonthCalendar month={month} days={calendarDays} onPressDay={() => {}} weekStart="monday" />
        </Card>

        <Card>
          <ChartFrame title="Vide" empty onEmptyPress={() => {}} />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.lg },
  row: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', alignItems: 'center' },
});