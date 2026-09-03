// Program page (spec 04.4): pageMeta facts, equipment line via equipment.*,
// collapsible session rows with exercise targets, save → toast with Voir.

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { getProgram } from '@/catalog/programs';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { createRoutinesFromProgram } from '@/db/repo/routines';
import { formatTarget } from '@/domain/targets';
import { exercises, folders } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { haptics } from '@/lib/haptics';
import { kvSetJSON } from '@/lib/mmkv';
import { useLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

export default function ProgramDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id as string;
  const program = getProgram(id);
  const weightUnit = useSettings((s) => s.weightUnit);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const locale = useLocale();
  const [open, setOpen] = useState<string | null>(null);

  if (!program) {
    return (
      <Screen title={t('common.error')}>
        <Text>{t('common.error')}</Text>
      </Screen>
    );
  }

  const baseName = program.name[locale];
  const existingNames = new Set((db.select().from(folders).where(isNull(folders.deletedAt)).all() as { name: string }[]).map((r) => r.name));
  const alreadySaved = existingNames.has(baseName);
  const folderName = (() => {
    let name = baseName;
    let suffix = 2;
    while (existingNames.has(name)) {
      name = `${baseName} (${suffix})`;
      suffix += 1;
    }
    return name;
  })();

  const onSave = () => {
    const { folder } = createRoutinesFromProgram(db, program, folderName);
    haptics.success();
    showToast({
      message: t('routines.toast.programSaved'),
      action: {
        label: t('common.view'),
        onPress: () => {
          kvSetJSON('routines.expandedFolders', { [folder.id]: true });
          router.navigate('/(tabs)/routines' as never);
        },
      },
    });
  };

  return (
    <Screen title={program.name[locale]} fixed contentContainerStyle={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text variant="caption" tone="t2">
          {t('routines.programs.pageMeta', { level: t(`profile.experience.${program.level}`), days: program.daysPerWeek, minutes: program.durationMin })}
        </Text>
        <Text variant="caption" tone="t3">
          {t('routines.programs.equipmentLine', { list: program.equipment.map((e) => t(`equipment.${e}`)).join(', ') })}
        </Text>
        <Text variant="bodySm" tone="t2">
          {program.description[locale]}
        </Text>
        <Text variant="micro" tone="t3">
          {t('routines.programs.sessions')}
        </Text>
        {program.routines.map((routine, idx) => {
          const key = `${idx}`;
          const expanded = open === key;
          return (
            <Card key={key} style={styles.sessionCard}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? null : key)} style={styles.sessionHeader}>
                <Text variant="headline" numberOfLines={1}>
                  {routine.title}
                </Text>
                <Text variant="caption" tone="t3">
                  {t('routines.programs.exerciseCount', { count: routine.exercises.length })}
                </Text>
              </Pressable>
              {expanded
                ? routine.exercises.map((ex, exIdx) => {
                    const view = resolveExercise(ex.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
                    return (
                      <View key={exIdx} style={styles.exerciseRow}>
                        <Text variant="bodySm">{view?.name ?? ex.exerciseId}</Text>
                        {ex.sets.map((s, sIdx) => (
                          <Text key={sIdx} variant="caption" tone="t3">
                            {t('routines.detail.setLine', { n: sIdx + 1, target: formatTarget(s as never, (view?.measureType as never) ?? 'weight_reps', weightUnit as never) })}
                          </Text>
                        ))}
                      </View>
                    );
                  })
                : null}
            </Card>
          );
        })}
      </ScrollView>
      <View style={styles.footer}>
        <Button title={alreadySaved ? t('routines.programs.saveAgain') : t('routines.programs.save')} variant={alreadySaved ? 'secondary' : 'primary'} size="lg" onPress={onSave} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.md, padding: space.lg, paddingBottom: space.xl },
  sessionCard: { gap: space.sm, padding: space.md },
  sessionHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  exerciseRow: { gap: space.xs, paddingVertical: space.xs },
  footer: { paddingHorizontal: space.lg, paddingTop: space.sm },
});