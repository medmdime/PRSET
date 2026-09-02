import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { DragList } from '@/components/ui/DragList';
import { useActiveWorkout } from '@/store/active-workout';
import { resolveExercise } from '@/catalog/index';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';

export default function ReorderScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const workout = useActiveWorkout((s) => s.workout);
  const reorder = useActiveWorkout((s) => s.reorder);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const [ordered, setOrdered] = useState(() => workout?.exercises.map((e) => e.id) ?? []);

  if (!workout) return null;

  const onDone = async () => {
    await reorder(ordered);
    router.back();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => router.back()} />
        <Text variant="headline">{t('workout.reorder.title')}</Text>
        <Button title={t('common.done')} variant="primary" size="sm" onPress={onDone} />
      </View>
      <DragList
        data={workout.exercises}
        keyExtractor={(item) => item.id}
        onReorder={setOrdered}
        chunkOf={(item) => (item.supersetGroup != null ? `g${item.supersetGroup}` : item.id)}
        renderItem={({ item }) => {
          const view = resolveExercise(item.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], 'fr');
          return (
            <View style={styles.row}>
              <Text variant="bodySm">≡</Text>
              <View style={{ flex: 1 }}>
                <Text variant="headline">{view?.name ?? item.exerciseId}</Text>
                <Text variant="caption" tone="t3">
                  {item.sets.length} sets
                </Text>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: StyleSheet.hairlineWidth, borderRadius: 8 },
});
