import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { ExerciseMedia } from '@/components/exercises/ExerciseMedia';
import { AboutTab } from '@/components/exercises/page/AboutTab';
import { ChartsTab } from '@/components/exercises/page/ChartsTab';
import { HistoryTab } from '@/components/exercises/page/HistoryTab';
import { RecordsTab } from '@/components/exercises/page/RecordsTab';
import { getCatalogExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { archiveCustomExercise } from '@/db/repo/exercises';
import { useExerciseIndex } from '@/hooks/use-exercise-index';
import { useActiveWorkout } from '@/store/active-workout';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

type Tab = 'about' | 'history' | 'charts' | 'records';

/**
 * Body of the exercise page (spec 05.2). Rendered by the `/exercise/[id]`
 * route and, since G-019, inside the logger exercise-block Sheet so the
 * workout stays mounted underneath.
 */
export function ExercisePageContent({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const weightUnit = useSettings((s) => s.weightUnit);
  const { index, isReady } = useExerciseIndex();
  const [tab, setTab] = useState<Tab>('about');
  const menuRef = useRef<SheetHandle>(null);
  const view = index.find((v) => v.id === id) ?? null;
  const raw = getCatalogExercise(id);
  const active = useActiveWorkout((s) => s.workout);
  const addExercise = useActiveWorkout((s) => s.addExercises);

  if (!isReady || !view) {
    return (
      <View style={styles.fallback}>
        <Text>{isReady ? t('exercises.page.notFound') : t('common.loading')}</Text>
        {isReady ? <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} /> : null}
      </View>
    );
  }

  const onAdd = async () => {
    if (!active) return;
    await addExercise([id]);
    showToast({ message: t('exercises.page.addedToWorkout') });
    router.push('/logger' as never);
  };

  const onArchive = async () => {
    menuRef.current?.dismiss();
    const ok = await confirm({ title: t('exercises.form.archiveTitle', { name: view.name }), body: t('exercises.form.archiveBody'), confirmLabel: t('common.delete'), destructive: true });
    if (ok) {
      archiveCustomExercise(db, id);
      router.back();
    }
  };

  return (
    <View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <ExerciseMedia mediaKey={view.media} name={view.name} primary={[view.primaryMuscle]} secondary={view.secondaryMuscles} />
          <View style={styles.titleRow}>
            <Text variant="h" style={styles.title}>
              {view.name}
            </Text>
            {view.isCustom ? <Chip label={t('exercises.custom')} size="sm" selected={false} /> : null}
          </View>
          <Text variant="caption" tone="t3">
            {t(`muscles.${view.primaryMuscle}`)} · {t(`equipment.${view.equipment}`)}
          </Text>
          <View style={styles.actions}>
            {active ? <Button title={t('exercises.page.addToWorkout')} variant="secondary" size="sm" onPress={onAdd} /> : null}
            {view.isCustom ? <IconButton icon="more-horizontal" label={t('common.moreActions')} size={36} onPress={() => menuRef.current?.present()} /> : null}
          </View>
        </View>
        <SegmentedControl
          options={[
            { key: 'about', label: t('exercises.tabs.about') },
            { key: 'history', label: t('exercises.tabs.history') },
            { key: 'charts', label: t('exercises.tabs.charts') },
            { key: 'records', label: t('exercises.tabs.records') },
          ]}
          value={tab}
          onChange={(k) => setTab(k as Tab)}
        />
        {tab === 'about' ? <AboutTab view={view} raw={raw} /> : null}
        {tab === 'history' ? <HistoryTab exerciseId={id} measureType={view.measureType} unit={weightUnit} /> : null}
        {tab === 'charts' ? <ChartsTab exerciseId={id} measureType={view.measureType} unit={weightUnit} /> : null}
        {tab === 'records' ? <RecordsTab exerciseId={id} unit={weightUnit} /> : null}
      </ScrollView>
      <Sheet ref={menuRef} snapPoints={['30%']}>
        <View style={styles.menu}>
          <Button title={t('common.edit')} variant="ghost" onPress={() => { menuRef.current?.dismiss(); router.push(`/exercise/edit?id=${id}` as never); }} />
          <Button title={t('exercises.form.archive')} variant="ghost" onPress={onArchive} />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.md, padding: space.lg, paddingBottom: space.xxl },
  fallback: { gap: space.md, padding: space.lg },
  header: { gap: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flexShrink: 1 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  menu: { gap: space.sm },
});
