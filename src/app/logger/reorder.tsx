import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { DragList } from '@/components/ui/DragList';
import { useActiveWorkout } from '@/store/active-workout';
import { resolveExercise } from '@/catalog/index';
import { groupColourIndex } from '@/domain/supersets';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useLocale } from '@/lib/locale';
import { useTheme } from '@/theme/ThemeProvider';
import { SUPERSET, radius, space } from '@/theme/tokens';

export default function ReorderScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const { c } = useTheme();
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
          const view = resolveExercise(item.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
          const name = view?.name ?? item.exerciseId;
          const bar = item.supersetGroup != null ? SUPERSET[groupColourIndex(item.supersetGroup) % SUPERSET.length] : null;
          return (
            <View style={[styles.row, { backgroundColor: c.s1, borderColor: c.line }]}>
              {bar ? <View style={[styles.groupBar, { backgroundColor: bar }]} /> : null}
              <Text variant="bodySm" accessibilityRole="button" accessibilityLabel={t('workout.reorder.handleA11y', { name })}>
                ≡
              </Text>
              <View style={{ flex: 1 }}>
                <Text variant="headline">{name}</Text>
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
  container: { flex: 1, padding: space.lg, gap: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 64, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.sm },
  groupBar: { width: 4, alignSelf: 'stretch', borderRadius: radius.pill },
});
