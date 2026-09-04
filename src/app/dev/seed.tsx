import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { applySeed, buildSeedPlan, countSeededRows, wipeSeed } from '@/dev/seed';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

// Dev-only screen (never shipped): one-tap realistic dataset for testing
// populated screens. Copy is French with no seed wording in user-visible text.
export default function Seed() {
  const [busy, setBusy] = useState(false);
  const [stored, setStored] = useState(countSeededRows);
  if (!__DEV__) return null;

  const run = (fn: () => string) => {
    if (busy) return;
    setBusy(true);
    try {
      showToast({ message: fn() });
    } catch (e) {
      showToast({ message: `Échec de la démo : ${e instanceof Error ? e.message : 'erreur inconnue'}` });
    } finally {
      setStored(countSeededRows());
      setBusy(false);
    }
  };

  const onSeed = () =>
    run(() => {
      wipeSeed(db);
      const plan = buildSeedPlan(Date.now());
      const counts = applySeed(db, plan);
      useSettings.getState().set({ weightGoalKg: plan.weightGoalKg });
      return `Démo ajoutée : ${counts.workouts} séances, ${counts.routines} routines, ${counts.measurements} mesures`;
    });

  const onWipe = () =>
    run(() => {
      const counts = wipeSeed(db);
      const plan = buildSeedPlan(Date.now());
      if (useSettings.getState().weightGoalKg === plan.weightGoalKg) {
        useSettings.getState().set({ weightGoalKg: null });
      }
      return `Démo effacée : ${counts.workouts} séances, ${counts.routines} routines, ${counts.measurements} mesures`;
    });

  return (
    <Screen title="Jeu de démo">
      <Card>
        <Text variant="headline">Jeu de démo</Text>
        <Text tone="t2">14 séances sur 8 semaines (Push / Pull / Legs), 30 pesées, tours de taille, un objectif de poids et une routine du programme. La suppression efface exactement les lignes créées.</Text>
        <Text tone="t2">{stored === 0 ? 'Aucune ligne de démo enregistrée.' : `${stored} lignes de démo enregistrées.`}</Text>
      </Card>
      <View style={styles.actions}>
        <Button title="Ajouter la démo" onPress={onSeed} loading={busy} />
        <Button title="Effacer la démo" variant="destructive" onPress={onWipe} loading={busy} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { gap: space.sm },
});
