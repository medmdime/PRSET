// Logger exercise ⋯ menu (spec 03.2): native MenuView around the ⋯ trigger.
// Actions: note / superset create-or-break / replace / reorder / rest timer /
// bar weight (barbell only) / remove. The note, bar-weight and rest sheets are
// input sheets presented from the menu callbacks — never a sheet of buttons.

import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { IconMoreHorizontal } from '@/components/ui/icons';
import { RestQuickSetSheet, type RestQuickSetHandle } from '@/components/logger/RestQuickSetSheet';
import { showToast } from '@/store/toast';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { getExercisePrefs, setExercisePrefs } from '@/db/repo/exercises';
import { useLocale } from '@/lib/locale';
import { isValidBar } from '@/domain/settings-ranges';
import { getSettings, useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';

export function ExerciseBlockMenu({
  workoutExerciseId,
  exerciseId,
}: {
  workoutExerciseId: string;
  exerciseId: string;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const locale = useLocale();
  const setExerciseNote = useActiveWorkout((s) => s.setExerciseNote);
  const removeExercise = useActiveWorkout((s) => s.removeExercise);
  const restoreLastRemovedExercise = useActiveWorkout((s) => s.restoreLastRemovedExercise);
  const startSupersetPick = useLoggerUi((s) => s.startSupersetPick);
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const noteRef = useRef<SheetHandle>(null);
  const barRef = useRef<SheetHandle>(null);
  const restRef = useRef<RestQuickSetHandle>(null);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const restCurrent = (() => {
    try {
      return getExercisePrefs(db, exerciseId)?.restSeconds ?? getSettings().restDefaultS;
    } catch {
      return restDefaultS;
    }
  })();
  const workout = useActiveWorkout((s) => s.workout);
  const current = workout?.exercises.find((e) => e.id === workoutExerciseId);
  const isInSuperset = current?.supersetGroup != null;
  const breakSuperset = useActiveWorkout((s) => s.breakSuperset);
  const equipment = resolveExercise(exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale)?.equipment;
  const isBarbell = equipment === 'barre';
  const savedBar = (() => {
    try {
      return getExercisePrefs(db, exerciseId)?.barKg ?? null;
    } catch {
      return null;
    }
  })();
  const initialChoice = savedBar === 20 ? 'b20' : savedBar === 15 ? 'b15' : savedBar === 10 ? 'b10' : savedBar != null ? 'custom' : 'b20';
  const [noteDraft, setNoteDraft] = useState('');
  const [barChoice, setBarChoice] = useState(initialChoice);
  const [customBar, setCustomBar] = useState(initialChoice === 'custom' && savedBar != null ? String(savedBar).replace('.', ',') : '');
  const customValid = isValidBar(Number(customBar.replace(',', '.')));

  const saveBar = (kg: number) => {
    setExercisePrefs(db, exerciseId, { barKg: kg });
    barRef.current?.dismiss();
  };

  const actions: MenuAction[] = [
    { id: 'note', title: t('workout.block.note'), image: 'note.text' },
    isInSuperset
      ? { id: 'supersetBreak', title: t('workout.block.supersetBreak'), image: 'link' }
      : { id: 'supersetCreate', title: t('workout.block.supersetCreate'), image: 'link' },
    { id: 'replace', title: t('workout.block.replace'), image: 'arrow.triangle.2.circlepath' },
    { id: 'reorder', title: t('workout.reorder.title'), image: 'arrow.up.arrow.down' },
    { id: 'rest', title: t('workout.block.restTimer'), image: 'timer' },
    ...(isBarbell ? [{ id: 'bar', title: t('workout.block.barWeight'), image: 'scalemass' } as MenuAction] : []),
    { id: 'remove', title: t('workout.block.remove'), image: 'trash' },
  ];

  const onPressAction = ({ nativeEvent }: NativeActionEvent) => {
    switch (nativeEvent.event) {
      case 'note':
        setNoteDraft(current?.note ?? '');
        noteRef.current?.present();
        break;
      case 'supersetCreate':
        startSupersetPick(workoutExerciseId);
        break;
      case 'supersetBreak':
        if (current?.supersetGroup != null) void breakSuperset(current.supersetGroup);
        break;
      case 'replace':
        router.push({ pathname: '/exercise/pick', params: { mode: 'replace', workoutExerciseId } });
        break;
      case 'reorder':
        router.push('/logger/reorder');
        break;
      case 'rest':
        restRef.current?.present();
        break;
      case 'bar':
        barRef.current?.present();
        break;
      case 'remove':
        void (async () => {
          await removeExercise(workoutExerciseId);
          showToast({ message: t('workout.block.removedToast'), action: { label: t('common.undo'), onPress: () => restoreLastRemovedExercise() } });
        })();
        break;
    }
  };

  return (
    <>
      <MenuView actions={actions} onPressAction={onPressAction} shouldOpenOnLongPress={false}>
        <View style={[styles.trigger, { borderColor: c.line }]} accessibilityRole="button" accessibilityLabel={t('common.moreActions')}>
          <IconMoreHorizontal size={20} color={c.t1} />
        </View>
      </MenuView>
      <Sheet ref={noteRef} snapPoints={['40%']}>
        <Field label={t('workout.block.note')} value={noteDraft} onChangeText={setNoteDraft} placeholder={t('workout.block.notePlaceholder')} inSheet />
        <Button
          title={t('common.save')}
          onPress={async () => {
            await setExerciseNote(workoutExerciseId, noteDraft || null);
            noteRef.current?.dismiss();
          }}
        />
      </Sheet>
      {isBarbell ? (
        <Sheet ref={barRef} snapPoints={['50%']}>
          <Text variant="headline">{t('workout.block.barWeight')}</Text>
          <Button title={t('workout.block.barOptions.b20')} variant={barChoice === 'b20' ? 'secondary' : 'ghost'} onPress={() => { setBarChoice('b20'); saveBar(20); }} />
          <Button title={t('workout.block.barOptions.b15')} variant={barChoice === 'b15' ? 'secondary' : 'ghost'} onPress={() => { setBarChoice('b15'); saveBar(15); }} />
          <Button title={t('workout.block.barOptions.b10')} variant={barChoice === 'b10' ? 'secondary' : 'ghost'} onPress={() => { setBarChoice('b10'); saveBar(10); }} />
          <Button title={t('workout.block.barOptions.custom')} variant={barChoice === 'custom' ? 'secondary' : 'ghost'} onPress={() => setBarChoice('custom')} />
          {barChoice === 'custom' ? (
            <Field
              value={customBar}
              onChangeText={setCustomBar}
              keyboardType="decimal-pad"
              inSheet
              error={customBar !== '' && !customValid ? t('errors.invalidNumber') : undefined}
            />
          ) : null}
          {barChoice === 'custom' ? (
            <Button title={t('common.save')} disabled={!customValid} onPress={() => saveBar(Number(customBar.replace(',', '.')))} />
          ) : null}
        </Sheet>
      ) : null}
      <RestQuickSetSheet ref={restRef} workoutExerciseId={workoutExerciseId} exerciseId={exerciseId} currentTotal={restCurrent} />
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { width: 44, height: 44, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
