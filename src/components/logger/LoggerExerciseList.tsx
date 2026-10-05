import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type FlatList } from 'react-native';
import Animated, { useAnimatedScrollHandler } from 'react-native-reanimated';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseBlock } from '@/components/logger/ExerciseBlock';
import { REST_BANNER_SPACE, RestTimerBanner } from '@/components/logger/RestTimerBanner';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { resolveExercise } from '@/catalog/index';
import { exercises } from '@/db/schema';
import type { WorkoutTree } from '@/db/repo/workouts';
import { useActiveWorkout } from '@/store/active-workout';
import { useLoggerUi } from '@/store/logger-ui';
import { useTimer } from '@/store/timer';
import { useUiStore } from '@/store/ui';
import { confirm } from '@/store/dialog';
import { showToast } from '@/store/toast';
import { ids } from '@/testing/ids';
import type { AppLocale } from '@/lib/locale';
import { loggerMargin, space } from '@/theme/tokens';

function isDev(): boolean {
  const dev = (globalThis as { __DEV__?: unknown }).__DEV__;
  if (typeof dev === 'boolean') return dev;
  return typeof process !== 'undefined' && process.env['NODE_ENV'] !== 'production';
}

type ExerciseItem = WorkoutTree['exercises'][number];

/** Where the focused row is brought, as a fraction of what stays visible above the keyboard. */
const FOCUSED_ROW_AT = 1 / 3;
/**
 * Where a set row sits inside its block: the first row comes after the card
 * padding, the title row and the column labels; rows follow every 52 pt. An
 * estimate (a note or a superset chip adds a little) — enough to land the
 * row well inside the visible part.
 */
const FIRST_ROW_OFFSET = 90;
const ROW_PITCH = 52;
/** What a block adds under its last row: the "add a set" button, the card padding and the gap to the next block. */
const BLOCK_TAIL = 76;
/** A sheet that never opens (a workout found at launch stays docked) still gets its whole list after this long (ms). */
const WHOLE_LIST_AFTER_MS = 1200;

/**
 * How many blocks it takes to fill the screen. A workout that starts mounts
 * these and no more while its sheet rises: mounting the rest of a long
 * routine in the middle of the movement froze it for several frames. The
 * rest follows once the sheet has arrived.
 */
function blocksToFill(blocks: readonly ExerciseItem[], height: number): number {
  let filled = 0;
  for (let i = 0; i < blocks.length; i += 1) {
    filled += FIRST_ROW_OFFSET + blocks[i]!.sets.length * ROW_PITCH + BLOCK_TAIL;
    if (filled >= height) return i + 1;
  }
  return blocks.length;
}

export function LoggerExerciseList({
  workout,
  custom,
  locale,
  keyboardVisible,
  panelHeight,
  onAddExercise,
}: {
  workout: WorkoutTree;
  custom: typeof exercises.$inferSelect[];
  locale: AppLocale;
  keyboardVisible: boolean;
  panelHeight: number;
  onAddExercise: () => void;
}) {
  const { t } = useTranslation();
  const addSet = useActiveWorkout((s) => s.addSet);
  const mode = useActiveWorkout((s) => s.mode);
  const isEdit = mode === 'edit';
  // A boolean, so the list does not re-render on every change of the timer.
  const resting = useTimer((s) => s.active != null) && mode === 'live';
  const focusedField = useLoggerUi((s) => s.focusedField);
  const blur = useLoggerUi((s) => s.blur);
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ExerciseItem>>(null);
  // The first screenful only until the sheet has arrived (see `blocksToFill`).
  const { height: screenHeight } = useWindowDimensions();
  const [whole, setWhole] = useState(() => useUiStore.getState().sessionOpen);
  useEffect(() => {
    const done = () => setWhole(true);
    const unsubscribe = useUiStore.subscribe((ui) => {
      if (ui.sessionOpen) done();
    });
    const timer = setTimeout(done, WHOLE_LIST_AFTER_MS);
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, []);
  const [firstBlocks] = useState(() => Math.max(1, blocksToFill(workout.exercises, screenHeight)));
  const allShown = whole || workout.exercises.length <= firstBlocks;
  const data = useMemo(() => (allShown ? workout.exercises : workout.exercises.slice(0, firstBlocks)), [allShown, firstBlocks, workout.exercises]);
  // This list scrolls like any list: the session sheet is dragged by its
  // header only, never from here. The offset is kept on the UI thread for the
  // edge the header draws once content is under it.
  const { listScrollY, discard } = useWorkoutPresentation();
  const onScroll = useAnimatedScrollHandler((e) => {
    listScrollY.set(e.contentOffset.y);
  });
  // I-006 item 1: dev-only mount timer around the first paint. Read it in the
  // simulator console (`logger:mount: 123.45ms`); the before/after numbers for
  // this ticket are noted in tickets/I-006-logger-open-performance.md.
  useEffect(() => {
    if (!isDev()) return;
    console.time('logger:mount');
    const raf = requestAnimationFrame(() => console.timeEnd('logger:mount'));
    return () => cancelAnimationFrame(raf);
  }, []);
  const views = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveExercise>>();
    for (const we of workout.exercises) map.set(we.id, resolveExercise(we.exerciseId, custom, locale));
    return map;
  }, [workout.exercises, custom, locale]);
  // Stable callbacks (id-keyed) so the memoised ExerciseBlock keeps its props
  // across store updates that touch other blocks. The 150-set guard reads the
  // store via getState so this never subscribes to the whole workout.
  const handleAddSet = useCallback(
    async (workoutExerciseId: string) => {
      const total = (useActiveWorkout.getState().workout?.exercises.flatMap((e) => e.sets).length ?? 0);
      if (total >= 150) {
        showToast({ message: t('workout.setLimit') });
        return;
      }
      try {
        await addSet(workoutExerciseId);
      } catch {
        showToast({ message: t('workout.setLimit') });
      }
    },
    [addSet, t],
  );
  const keyExtractor = useCallback((item: ExerciseItem) => item.id, []);
  const renderItem = useCallback(
    ({ item }: { item: ExerciseItem }) => (
      <ExerciseBlock
        view={views.get(item.id) ?? null}
        sets={item.sets}
        note={item.note}
        supersetGroup={item.supersetGroup}
        workoutExerciseId={item.id}
        onAddSet={handleAddSet}
      />
    ),
    [views, handleAddSet],
  );
  // The end of the list: add exercises, then — last, where it cannot be hit
  // by a thumb aiming at the tab bar — cancel the workout (with a confirmation).
  const onCancelWorkout = useCallback(async () => {
    const ok = await confirm({
      title: t('workout.abandonDialog.title'),
      body: t('workout.abandonDialog.body'),
      confirmLabel: t('workout.abandonDialog.confirm'),
      cancelLabel: t('workout.abandonDialog.cancel'),
      destructive: true,
    });
    // The sheet leaves the screen first, then the workout is discarded.
    if (ok === true) await discard(() => useActiveWorkout.getState().abandon());
  }, [t, discard]);
  const listFooter = useMemo(
    () => (
      <View style={styles.footer}>
        <Button title={t('workout.addExercise')} variant="secondary" size="md" onPress={onAddExercise} style={styles.footerButton} testID={ids.session.addExercises} />
        {isEdit ? null : (
          <Button title={t('workout.cancelWorkout')} variant="destructive" size="md" onPress={onCancelWorkout} style={styles.footerButton} testID={ids.session.cancel} />
        )}
      </View>
    ),
    [onAddExercise, onCancelWorkout, isEdit, t],
  );

  // The row being typed in stays in view above the keyboard: when the focus
  // reaches another set, that row is brought to a third of the way down the
  // part of the list the keyboard leaves visible. Moving between the fields
  // of one row does not scroll. Keyed by the set, not by the workout, so a
  // value saved while typing never moves the list.
  const listHeight = useRef(0);
  const focusedSetId = focusedField?.setId ?? null;
  useEffect(() => {
    if (!focusedSetId) return;
    const blocks = useActiveWorkout.getState().workout?.exercises ?? [];
    const blockIndex = blocks.findIndex((we) => we.sets.some((s) => s.id === focusedSetId));
    if (blockIndex === -1) return;
    const setIndex = blocks[blockIndex]!.sets.findIndex((s) => s.id === focusedSetId);
    const visible = Math.max(0, listHeight.current - panelHeight);
    const viewOffset = visible * FOCUSED_ROW_AT - (FIRST_ROW_OFFSET + setIndex * ROW_PITCH);
    // After the list has taken its keyboard padding, so the target is reachable.
    const timer = setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({ index: blockIndex, animated: true, viewPosition: 0, viewOffset });
      } catch {}
    }, 100);
    return () => clearTimeout(timer);
  }, [focusedSetId, panelHeight]);

  // What the end of the list keeps clear: the keyboard when it is up, else the home indicator.
  const endInset = keyboardVisible ? panelHeight : insets.bottom + 16;
  return (
    <View style={styles.fill}>
    <Animated.FlatList
      ref={listRef}
      data={data}
      onLayout={(e) => {
        listHeight.current = e.nativeEvent.layout.height;
      }}
      onScroll={onScroll}
      scrollEventThrottle={16}
      keyExtractor={keyExtractor}
      // I-006 item 2: progressive mount for 8–10 exercise routines. No
      // getItemLayout: blocks have variable heights (set counts differ), so a
      // fixed layout would misplace rows.
      initialNumToRender={Math.max(2, firstBlocks)}
      windowSize={5}
      removeClippedSubviews
      // The end of the list comes with the last block, not before it.
      ListFooterComponent={allShown ? listFooter : null}
      ListHeaderComponent={
        isEdit ? (
          <Card level={2} style={styles.editBanner}>
            <Text variant="caption" tone="t2">
              {t('workout.edit.banner')}
            </Text>
          </Card>
        ) : null
      }
      contentContainerStyle={[styles.list, { paddingBottom: endInset + (resting ? REST_BANNER_SPACE : 0) }]}
      keyboardShouldPersistTaps="always"
      // K-006: a list drag dismisses the numeric panel (blur flushes the draft).
      onScrollBeginDrag={() => blur()}
      renderItem={renderItem}
    />
    {/* The running rest floats over the end of the list: in view wherever the
        list is, above the keyboard when it is up. It takes no room in the
        list, so validating a set never moves the row under the thumb. */}
    {mode === 'live' ? (
      <View pointerEvents="box-none" style={[styles.restDock, { bottom: endInset - space.sm }]}>
        <RestTimerBanner custom={custom} />
      </View>
    ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { gap: space.lg, padding: loggerMargin },
  restDock: { position: 'absolute', left: loggerMargin, right: loggerMargin },
  editBanner: { marginBottom: space.xs },
  footer: { paddingTop: space.xs, gap: space.sm },
  footerButton: { alignSelf: 'stretch' },
});