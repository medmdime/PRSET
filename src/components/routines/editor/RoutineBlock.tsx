// One exercise block of the routine editor (spec 04.2): thumbnail,
// resolved name, ⋯ menu, target rows, add-set row, rest row, superset bar.

import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';
import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { Field } from '@/components/ui/Field';
import { IconButton } from '@/components/ui/IconButton';
import { IconMoreHorizontal } from '@/components/ui/icons';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Stepper } from '@/components/ui/Stepper';
import { Text } from '@/components/ui/Text';
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { TARGET_COLUMNS, TargetRow } from './TargetRow';
import { targetText } from '../summary-text';
import { getCatalogExercise, resolveExercise } from '@/catalog/index';
import { db } from '@/db/client';
import { exercises } from '@/db/schema';
import { formatChrono } from '@/domain/calc';
import { moveChunk } from '@/domain/reorder';
import { displayNumbers } from '@/domain/set-numbering';
import { groupLabel } from '@/domain/supersets';
import { useLocale } from '@/lib/locale';
import { showToast } from '@/store/toast';
import { useRoutineEditor } from '@/store/routine-editor';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function RoutineBlock({ localId, onOpenTarget }: { localId: string; onOpenTarget: (localId: string, setId: string) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const router = useRouter();
  const locale = useLocale();
  const weightUnit = useSettings((s) => s.weightUnit);
  const restDefaultS = useSettings((s) => s.restDefaultS);
  const block = useRoutineEditor((s) => s.draft?.exercises.find((e) => e.localId === localId));
  const others = useRoutineEditor((s) => s.draft?.exercises.filter((e) => e.localId !== localId) ?? []);
  const addSet = useRoutineEditor((s) => s.addSet);
  const removeExercise = useRoutineEditor((s) => s.removeExercise);
  const restoreLastRemovedExercise = useRoutineEditor((s) => s.restoreLastRemovedExercise);
  const setBlockRest = useRoutineEditor((s) => s.setBlockRest);
  const setBlockNote = useRoutineEditor((s) => s.setBlockNote);
  const setSuperset = useRoutineEditor((s) => s.setSuperset);
  const setPendingReplace = useRoutineEditor((s) => s.setPendingReplace);
  const removeSet = useRoutineEditor((s) => s.removeSet);
  const restoreLastRemovedSet = useRoutineEditor((s) => s.restoreLastRemovedSet);
  const restRef = useRef<SheetHandle>(null);
  const supersetRef = useRef<SheetHandle>(null);
  const { data: custom } = useLiveQuery(db.select().from(exercises).where(isNull(exercises.deletedAt)));
  const [noteOpen, setNoteOpen] = useState(false);
  // Local note draft: keystrokes stay local, the store commits on blur (G-060).
  // No reset needed: the list keys items by localId, so an instance never changes block.
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [restDraft, setRestDraft] = useState<number | null>(null);
  const [useDefault, setUseDefault] = useState(false);

  if (!block) return null;
  const view = resolveExercise(block.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale);
  const measure = getCatalogExercise(block.exerciseId)?.t ?? view?.measureType ?? 'weight_reps';
  const group = block.supersetGroup;
  // Série column: warm-ups carry their mark, the other sets are numbered among themselves (as in the logger).
  const setMarks = displayNumbers(block.sets).map((v) => (typeof v === 'number' ? String(v) : t('setTypes.short.W')));

  const openRest = () => {
    setRestDraft(block.restSeconds ?? restDefaultS);
    setUseDefault(block.restSeconds == null);
    restRef.current?.present();
  };

  /** Drag-mode nudge (menu › Réorganiser): move this block's chunk one step. */
  const moveBlock = (dir: -1 | 1) => {
    const all = useRoutineEditor.getState().draft?.exercises ?? [];
    const idx = all.findIndex((e) => e.localId === localId);
    if (idx < 0) return;
    const next = moveChunk(all, (e) => (e.supersetGroup != null ? `ss-${e.supersetGroup}` : e.localId), idx, idx + dir);
    useRoutineEditor.getState().reorder(next.map((e) => e.localId));
  };

  const deleteSet = (setId: string) => {
    if (block.sets.length <= 1) return;
    removeSet(localId, setId);
    showToast({ message: t('workout.setDeleted'), action: { label: t('common.undo'), onPress: () => restoreLastRemovedSet() } });
  };

  const removeBlock = () => {
    removeExercise(localId);
    showToast({ message: t('workout.block.removedToast'), action: { label: t('common.undo'), onPress: () => restoreLastRemovedExercise() } });
  };

  const menuActions: MenuAction[] = [
    { id: 'replace', title: t('workout.menu.replace'), image: 'arrow.triangle.2.circlepath' },
    { id: 'delete', title: t('common.delete'), image: 'trash' },
    group != null
      ? { id: 'breakSuperset', title: t('routines.editor.breakSuperset'), image: 'link' }
      : { id: 'superset', title: t('routines.editor.superset'), image: 'link' },
    { id: 'note', title: t('routines.editor.exerciseNote'), image: 'note.text' },
    { id: 'rest', title: t('routines.editor.rest'), image: 'timer' },
    { id: 'reorder', title: t('workout.menu.reorder'), image: 'arrow.up.arrow.down' },
  ];

  const onPressMenuAction = ({ nativeEvent }: NativeActionEvent) => {
    switch (nativeEvent.event) {
      case 'replace':
        setPendingReplace(localId);
        router.push({ pathname: '/exercise/pick', params: { mode: 'routine' } });
        break;
      case 'delete':
        removeBlock();
        break;
      case 'breakSuperset':
        setSuperset([localId], null);
        break;
      case 'superset':
        supersetRef.current?.present();
        break;
      case 'note':
        setNoteOpen(true);
        break;
      case 'rest':
        openRest();
        break;
      case 'reorder':
        setMoving(true);
        break;
    }
  };

  return (
    <View style={styles.wrap}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <ExerciseThumb name={view?.name ?? block.exerciseId} mediaKey={view?.media ?? null} size={40} />
              <Pressable style={styles.name} onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: block.exerciseId } })}>
            <Text variant="headline" numberOfLines={1}>
              {view?.name ?? block.exerciseId}
            </Text>
          </Pressable>
          {group != null ? <Chip label={t('workout.superset.label', { letter: groupLabel(group) })} size="sm" selected={false} /> : null}
          {view?.isCustom ? <Chip label={t('exercises.custom')} size="sm" selected={false} /> : null}
          <MenuView actions={menuActions} onPressAction={onPressMenuAction} shouldOpenOnLongPress={false}>
            {/* J-007: in-card trigger keeps a subtle veil, no hairline border. */}
            <View style={[styles.more, { backgroundColor: c.s1 }]} accessibilityRole="button" accessibilityLabel={t('common.options')}>
              <IconMoreHorizontal size={20} color={c.t1} />
            </View>
          </MenuView>
        </View>
        <View style={styles.columns}>
          <View style={TARGET_COLUMNS.set}>
            <Text variant="micro" tone="t3" numberOfLines={1}>
              {t('workout.columns.set')}
            </Text>
          </View>
          <Text variant="micro" tone="t3" style={TARGET_COLUMNS.type}>
            {t('routines.editor.colType')}
          </Text>
          <Text variant="micro" tone="t3" style={TARGET_COLUMNS.target}>
            {t('routines.editor.colTarget')}
          </Text>
        </View>
        {block.sets.map((s, idx) => {
          const target = targetText(t, s, measure, weightUnit, locale);
          return (
            <TargetRow
              key={s.id}
              label={setMarks[idx] ?? String(idx + 1)}
              setType={s.setType}
              text={target}
              a11y={t('routines.targets.a11y', { n: idx + 1, type: t(`workout.setTypes.${s.setType}`), target })}
              onPress={() => onOpenTarget(localId, s.id)}
              onDelete={() => deleteSet(s.id)}
            />
          );
        })}
        <Button title={t('workout.addSet')} variant="ghost" size="sm" style={styles.addSet} onPress={() => addSet(localId)} />
        <Pressable accessibilityRole="button" onPress={openRest}>
          <Text variant="caption" tone="t3">
            {block.restSeconds != null ? t('routines.editor.restValue', { time: formatChrono(block.restSeconds) }) : t('routines.editor.restDefault')}
          </Text>
        </Pressable>
        {moving ? (
          <View style={styles.moving}>
            <IconButton icon="arrow-up" label={t('common.moveUp')} size={44} onPress={() => moveBlock(-1)} />
            <IconButton icon="arrow-down" label={t('common.moveDown')} size={44} onPress={() => moveBlock(1)} />
            <Button title={t('common.validate')} variant="primary" size="sm" onPress={() => setMoving(false)} />
          </View>
        ) : null}
        {noteOpen || block.note || noteDraft != null ? (
          <Field
            label={t('routines.editor.exerciseNote')}
            value={noteDraft ?? block.note ?? ''}
            onChangeText={setNoteDraft}
            onBlur={() => {
              if (noteDraft != null) {
                setBlockNote(localId, noteDraft || null);
                setNoteDraft(null);
              }
              setNoteOpen(false);
            }}
            placeholder={t('routines.editor.exerciseNote')}
          />
        ) : null}
      </Card>
      <Sheet ref={restRef} snapPoints={['40%']} title={t('routines.editor.rest')}>
        <Stepper value={restDraft ?? restDefaultS} onChange={(n) => { setRestDraft(n); setUseDefault(false); }} step={15} min={30} max={300} format={(n) => formatChrono(n)} />
        <Button title={t('routines.editor.restDefault')} variant={useDefault ? 'primary' : 'secondary'} size="md" onPress={() => setUseDefault(!useDefault)} />
        <Button
          title={t('common.save')}
          variant="primary"
          size="md"
          onPress={() => {
            setBlockRest(localId, useDefault ? null : restDraft);
            restRef.current?.dismiss();
          }}
        />
      </Sheet>
      <Sheet ref={supersetRef} snapPoints={['50%']} title={t('workout.superset.pickTitle')}>
        {others.map((o) => {
          const name = resolveExercise(o.exerciseId, (custom as unknown as typeof exercises.$inferSelect[]) ?? [], locale)?.name ?? o.exerciseId;
          return (
            <Button
              key={o.localId}
              title={name}
              variant="ghost"
              onPress={() => {
                const next = Math.max(0, ...others.map((e) => e.supersetGroup ?? 0)) + 1;
                setSuperset([localId, o.localId], next);
                supersetRef.current?.dismiss();
              }}
            />
          );
        })}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', gap: 0 },
  card: { flex: 1, gap: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  name: { flex: 1 },
  columns: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md },
  addSet: { height: 44 },
  moving: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  more: { width: 44, height: 44, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
});
