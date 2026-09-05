import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { IconMoreHorizontal } from '@/components/ui/icons';
import { ExerciseMedia } from '@/components/exercises/ExerciseMedia';
import { AboutTab } from '@/components/exercises/page/AboutTab';
import { ChartsTab } from '@/components/exercises/page/ChartsTab';
import { ExerciseCtaDock } from '@/components/exercises/page/ExerciseCtaDock';
import { HistoryTab } from '@/components/exercises/page/HistoryTab';
import { RecordsTab } from '@/components/exercises/page/RecordsTab';
import { getCatalogExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { archiveCustomExercise } from '@/db/repo/exercises';
import { useExerciseIndex } from '@/hooks/use-exercise-index';
import { useActiveWorkout } from '@/store/active-workout';
import { useRoutineEditor } from '@/store/routine-editor';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

type Tab = 'about' | 'history' | 'charts' | 'records';

/**
 * Body of the exercise page (spec 05.2). Rendered by the `/exercise/[id]`
 * route and, since G-019, inside the logger exercise-block Sheet so the
 * workout stays mounted underneath. Header follows G-025 (Perso pill,
 * measureTypes subtitle, common.add with routine variant, no push to logger).
 */
export function ExercisePageContent({ id }: { id: string }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const weightUnit = useSettings((s) => s.weightUnit);
  const { index, isReady } = useExerciseIndex();
  const [tab, setTab] = useState<Tab>('about');
  const view = index.find((v) => v.id === id) ?? null;
  const raw = getCatalogExercise(id);
  const active = useActiveWorkout((s) => s.workout);
  const addExercise = useActiveWorkout((s) => s.addExercises);
  const routineOpen = useRoutineEditor((s) => s.draft !== null);

  if (!isReady || !view) {
    return (
      <View style={styles.fallback}>
        <Text>{isReady ? t('exercises.page.notFound') : t('common.loading')}</Text>
        {isReady ? <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} /> : null}
      </View>
    );
  }

  const onAdd = async () => {
    if (routineOpen) {
      useRoutineEditor.getState().addExercises([id]);
      showToast({ message: t('exercises.page.addedToRoutine') });
      return;
    }
    if (!active) return;
    await addExercise([id]);
    showToast({ message: t('exercises.page.addedToWorkout') });
  };

  // I-005: floating CTA when no workout is active — start an empty workout
  // with this exercise instead of sending the user to the hub.
  const onStart = async () => {
    await useActiveWorkout.getState().startEmpty();
    await addExercise([id]);
    showToast({ message: t('exercises.page.addedToWorkout') });
  };

  const onArchive = async () => {
    const ok = await confirm({ title: t('exercises.form.archiveTitle', { name: view.name }), body: t('exercises.form.archiveBody'), confirmLabel: t('common.delete'), destructive: true });
    if (ok) {
      archiveCustomExercise(db, id);
      router.back();
    }
  };

  const menuActions: MenuAction[] = [
    { id: 'edit', title: t('common.edit'), image: 'pencil' },
    { id: 'archive', title: t('exercises.form.archive'), image: 'archivebox' },
  ];

  const onPressMenuAction = ({ nativeEvent }: NativeActionEvent) => {
    if (nativeEvent.event === 'edit') router.push({ pathname: '/exercise/edit', params: { id } });
    else if (nativeEvent.event === 'archive') void onArchive();
  };

  const showAdd = routineOpen || active != null;

  return (
    <View style={styles.root}>
      {/* I-005: the floating CTA (lg = 56 pt) sits `space.lg` above the bottom
          safe inset — the last section needs its height + both gaps on top of
          the offset so it is never hidden under the button. */}
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.lg + 56 + space.lg }]}>
        <View style={styles.header}>
          <ExerciseMedia mediaKey={view.media} name={view.name} primary={[view.primaryMuscle]} secondary={view.secondaryMuscles} />
          {/* I-015: the native large title carries the exercise name — no
              in-content duplicate. The Perso badge stays for customs. */}
          {view.isCustom ? (
            <View style={styles.titleRow}>
              <View style={[styles.perso, { backgroundColor: c.s2 }]}>
                <Text variant="micro" tone="t2">
                  {t('exercises.custom')}
                </Text>
              </View>
            </View>
          ) : null}
          <Text variant="caption" tone="t3">
            {t(`muscles.${view.primaryMuscle}`)} · {t(`equipment.${view.equipment}`)} · {t(`measureTypes.${view.measureType}`)}
          </Text>
          <View style={styles.actions}>
            {showAdd ? (
              <Button
                title={t('common.add')}
                accessibilityLabel={t(routineOpen ? 'exercises.page.addToRoutine' : 'exercises.page.addToWorkout')}
                variant="secondary"
                size="sm"
                onPress={onAdd}
              />
            ) : null}
            {view.isCustom ? (
              <MenuView actions={menuActions} onPressAction={onPressMenuAction} shouldOpenOnLongPress={false}>
                <View style={[styles.more, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('common.moreActions')}>
                  <IconMoreHorizontal size={18} color={c.t1} />
                </View>
              </MenuView>
            ) : null}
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
        {tab === 'about' ? <AboutTab view={view} raw={raw} hasMedia={view.media != null} /> : null}
        {tab === 'history' ? <HistoryTab exerciseId={id} measureType={view.measureType} unit={weightUnit} /> : null}
        {tab === 'charts' ? <ChartsTab exerciseId={id} measureType={view.measureType} unit={weightUnit} /> : null}
        {tab === 'records' ? <RecordsTab exerciseId={id} unit={weightUnit} /> : null}
      </ScrollView>
      {/* I-005: floating bottom CTA — pill, raised; "Ajouter" into the active
          workout/routine, otherwise start an empty workout with this exercise. */}
      <ExerciseCtaDock
        title={showAdd ? t('common.add') : t('workout.startEmpty')}
        accessibilityLabel={showAdd ? t(routineOpen ? 'exercises.page.addToRoutine' : 'exercises.page.addToWorkout') : t('workout.startEmpty')}
        onPress={showAdd ? onAdd : onStart}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { gap: space.md, paddingBottom: space.xxl },
  fallback: { gap: space.md },
  header: { gap: space.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: { flexShrink: 1 },
  perso: { height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm, borderRadius: radius.pill },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  more: { width: 36, height: 36, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
