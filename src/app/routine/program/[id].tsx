// Program page (spec 04.4): pageMeta facts, equipment line via equipment.*,
// collapsible session rows with exercise targets, save → toast with Voir.

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { getProgram } from '@/catalog/programs';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { createRoutinesFromProgram, listFolders } from '@/db/repo/routines';
import { listCustomExercises } from '@/db/repo/exercises';
import { formatTarget } from '@/domain/targets';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { haptics } from '@/lib/haptics';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { useLocale } from '@/lib/locale';
import { screenMargin, space } from '@/theme/tokens';

export default function ProgramDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id as string;
  const program = getProgram(id);
  const weightUnit = useSettings((s) => s.weightUnit);
  const locale = useLocale();
  const [open, setOpen] = useState<string | null>(null);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/(routines)/routines');
  };

  if (!program) {
    return (
      <>
        <Stack.Screen options={{ title: t('common.error') }} />
        <Screen>
          <EmptyState title={t('common.error')} cta={{ title: t('common.back'), onPress: goBack }} />
        </Screen>
      </>
    );
  }

  const custom = listCustomExercises(db);
  const baseName = program.name[locale];
  const existingNames = new Set(listFolders(db).map((r) => r.name));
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
          const prev = kvGetJSON<Record<string, boolean>>('routines.expandedFolders', {});
          kvSetJSON('routines.expandedFolders', { ...prev, [folder.id]: true });
          router.navigate('/(tabs)/(routines)/routines');
        },
      },
    });
  };

  return (
    <>
    {/* H-013: native header carries the program name (large title). The root
        `routine/program/[id]` entry declares no title so it never overrides
        this one. No in-content title duplicate; « Enregistrer » lives in the
        header (borderless text button), not in a footer. */}
    <Stack.Screen
      options={{
        title: program.name[locale],
        headerRight: () => (
          <Button
            title={alreadySaved ? t('routines.programs.saveAgain') : t('routines.programs.save')}
            accessibilityLabel={alreadySaved ? t('routines.programs.saveAgain') : t('routines.programs.save')}
            variant="ghost"
            size="sm"
            style={styles.headerAction}
            onPress={onSave}
          />
        ),
      }}
    />
    <Screen fixed contentContainerStyle={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} contentInsetAdjustmentBehavior="automatic">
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
                    const view = resolveExercise(ex.exerciseId, custom, locale);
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
    </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.md, paddingHorizontal: screenMargin, paddingVertical: space.md },
  sessionCard: { gap: space.sm },
  sessionHeader: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  exerciseRow: { gap: space.xs, paddingVertical: space.xs },
  headerAction: { borderWidth: 0 },
});
