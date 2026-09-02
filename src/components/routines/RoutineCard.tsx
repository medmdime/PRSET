import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import type { RoutineTree } from '@/db/repo/routines';
import { relativeDays } from '@/lib/relative-time';
import { useTheme } from '@/theme/ThemeProvider';

export function RoutineCard({ routine, onStart }: { routine: RoutineTree; onStart: () => void }) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const [now] = React.useState(() => Date.now());
  const names = routine.exercises.slice(0, 3).map((re) => {
    const view = resolveExercise(re.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], i18n.language === 'en' ? 'en' : 'fr');
    return view?.name ?? re.exerciseId;
  });
  const more = routine.exercises.length > 3 ? ' · …' : '';
  const last = routine.lastUsedAt ? relativeDays(routine.lastUsedAt, now, i18n.language === 'en' ? 'en' : 'fr') : t('routines.card.neverUsed');
  return (
    <Card>
      <Pressable onPress={() => router.push(`/routine/${routine.id}` as never)}>
        <Text variant="headline">{routine.title}</Text>
        <Text variant="caption" tone="t3" numberOfLines={1}>
          {names.join(' · ')}
          {more}
        </Text>
      </Pressable>
      <View style={styles.footer}>
        <Text variant="caption" tone="t3">
          {last}
        </Text>
        <Button title={t('routines.card.start') ?? 'Démarrer'} size="sm" variant="secondary" onPress={onStart} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
});
