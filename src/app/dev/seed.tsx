import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { applySeed, buildSeedPlan, wipeSeed } from '@/dev/seed';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

// Dev-only screen (never shipped): one-tap realistic dataset for testing
// populated screens. Strings are hardcoded English on purpose.
export default function Seed() {
  const [busy, setBusy] = useState(false);
  if (!__DEV__) return null;

  const run = (fn: () => string) => {
    if (busy) return;
    setBusy(true);
    try {
      showToast({ message: fn() });
    } catch (e) {
      showToast({ message: `Seed failed: ${e instanceof Error ? e.message : 'unknown'}` });
    } finally {
      setBusy(false);
    }
  };

  const onSeed = () =>
    run(() => {
      wipeSeed(db);
      const plan = buildSeedPlan(Date.now());
      const counts = applySeed(db, plan);
      useSettings.getState().set({ weightGoalKg: plan.weightGoalKg });
      return `Seeded ${counts.workouts} workouts, ${counts.routines} routines, ${counts.measurements} measures`;
    });

  const onWipe = () =>
    run(() => {
      const counts = wipeSeed(db);
      const plan = buildSeedPlan(Date.now());
      if (useSettings.getState().weightGoalKg === plan.weightGoalKg) {
        useSettings.getState().set({ weightGoalKg: null });
      }
      return `Wiped ${counts.workouts} workouts, ${counts.routines} routines, ${counts.measurements} measures`;
    });

  return (
    <Screen title="Seed">
      <Card>
        <Text variant="headline">Demo dataset</Text>
        <Text tone="t2">14 workouts over 8 weeks (Push / Pull / Legs), 30 weigh-ins, waist entries, a weight goal and a program routine. Tagged [SEED] so the wipe is exact.</Text>
      </Card>
      <View style={styles.actions}>
        <Button title="Seed demo data" onPress={onSeed} loading={busy} />
        <Button title="Wipe demo data" variant="destructive" onPress={onWipe} loading={busy} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space.sm },
});
