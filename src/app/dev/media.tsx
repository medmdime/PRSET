import React from 'react';
import { StyleSheet, View } from 'react-native';

import { catalog } from '@/catalog/index';
import { ExerciseMedia } from '@/components/exercises/ExerciseMedia';
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { illustrationFrames } from '@/components/exercises/illustration';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

const WITH_KEY = catalog.exercises.filter((e) => e.media != null);
const BUNDLED = WITH_KEY.filter((e) => illustrationFrames(e.media) != null);
const SAMPLES = BUNDLED.slice(0, 3);

/**
 * Dev-only media diagnostic (I-007, `__DEV__` only, from Réglages › À propos ›
 * Outils dev). The exercise illustrations are bundled in the app: this screen
 * shows how many catalogue keys resolve to a bundled drawing (they must all
 * do) and draws the first ones at thumbnail and header size.
 */
export default function DevMedia() {
  if (!__DEV__) return null;
  return (
    <Screen title="Médias" fixed={false}>
      <Card>
        <Text variant="headline">Illustrations embarquées</Text>
        <Text variant="caption" tone="t3">
          catalogue : {catalog.exercises.length} · avec clé : {WITH_KEY.length} · résolues : {BUNDLED.length}
        </Text>
      </Card>
      {SAMPLES.map((e) => (
        <Card key={e.id}>
          <View style={styles.row}>
            <ExerciseThumb name={e.en} mediaKey={e.media} size={44} playOnPress />
            <ExerciseThumb name={e.en} mediaKey={e.media} size={64} />
            <Text variant="caption" tone="t3">
              {e.media}
            </Text>
          </View>
          <ExerciseMedia mediaKey={e.media} name={e.en} />
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center', marginBottom: space.sm },
});
