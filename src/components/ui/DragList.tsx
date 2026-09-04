import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { LinearTransition, runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';
import { moveChunk } from '@/domain/reorder';
import { spring } from '@/theme/motion';
import { space } from '@/theme/tokens';

export interface DragListProps<T> {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (info: { item: T; index: number; drag: () => void; isActive: boolean }) => React.ReactNode;
  onReorder: (orderedKeys: string[]) => void;
  chunkOf?: (item: T) => string;
}

const FALLBACK_ROW_H = 64;

/** Pure helper: which index a drag ending `dy` points below/above should land on. */
function resolveTarget<T>(items: T[], heights: Record<string, number>, getKey: (item: T) => string, start: number, dy: number): number {
  const dir = dy >= 0 ? 1 : -1;
  let remaining = Math.abs(dy);
  let target = start;
  if (dir === 1) {
    for (let i = start; i < items.length - 1 && remaining > 0; i++) {
      const h = heights[getKey(items[i] as T)] ?? FALLBACK_ROW_H;
      remaining -= h;
      if (remaining >= 0) target = i + 1;
    }
  } else {
    for (let i = start; i > 0 && remaining > 0; i--) {
      const h = heights[getKey(items[i - 1] as T)] ?? FALLBACK_ROW_H;
      remaining -= h;
      if (remaining >= 0) target = i - 1;
    }
  }
  return target;
}

export function DragList<T>({ data, keyExtractor, renderItem, onReorder, chunkOf }: DragListProps<T>) {
  const { t } = useTranslation();
  const chunkFn = useMemo(() => chunkOf ?? ((item: T) => keyExtractor(item)), [chunkOf, keyExtractor]);
  const dataIds = data.map(keyExtractor).join('|');
  const [ordered, setOrdered] = useState(data);
  const orderedRef = useRef(ordered);
  const heightsRef = useRef<Record<string, number>>({});
  const sessionRef = useRef({ start: 0, last: 0 });

  useEffect(() => {
    orderedRef.current = ordered;
  }, [ordered]);

  // Resync when `data` changes: the order derives from the data ids.
  useEffect(() => {
    const currentIds = orderedRef.current.map(keyExtractor).join('|');
    if (currentIds !== dataIds) setOrdered(data);
  }, [data, dataIds, keyExtractor]);

  const applyMove = useCallback(
    (fromIndex: number, toIndex: number) => {
      const cur = orderedRef.current;
      const next = moveChunk(cur, chunkFn, fromIndex, toIndex);
      if (next.map(keyExtractor).join('|') === cur.map(keyExtractor).join('|')) return;
      setOrdered(next);
      haptics.selection();
      onReorder(next.map(keyExtractor));
    },
    [chunkFn, keyExtractor, onReorder],
  );

  const handleBegin = useCallback((index: number) => {
    sessionRef.current = { start: index, last: index };
    haptics.rigid();
  }, []);

  const handleDrag = useCallback(
    (dy: number) => {
      const session = sessionRef.current;
      const target = resolveTarget(orderedRef.current, heightsRef.current, keyExtractor, session.start, dy);
      if (target !== session.last) {
        sessionRef.current = { start: session.start, last: target };
        applyMove(session.start, target);
      }
    },
    [applyMove, keyExtractor],
  );

  const handleDrop = useCallback(() => {
    onReorder(orderedRef.current.map(keyExtractor));
  }, [keyExtractor, onReorder]);

  const handleMoveUp = useCallback(
    (index: number) => {
      const cur = orderedRef.current;
      const start = chunkStart(cur, chunkFn, index);
      applyMove(index, start - 1);
    },
    [applyMove, chunkFn],
  );

  const handleMoveDown = useCallback(
    (index: number) => {
      const cur = orderedRef.current;
      const end = chunkEnd(cur, chunkFn, index);
      applyMove(index, end + 1);
    },
    [applyMove, chunkFn],
  );

  const recordHeight = useCallback((itemKey: string, height: number) => {
    heightsRef.current[itemKey] = height;
  }, []);

  return (
    <View style={styles.container}>
      {ordered.map((item, idx) => (
        <DragRow
          key={keyExtractor(item)}
          itemKey={keyExtractor(item)}
          index={idx}
          onBegin={handleBegin}
          onDrag={handleDrag}
          onDrop={handleDrop}
          onMoveUp={handleMoveUp}
          onMoveDown={handleMoveDown}
          onRecordHeight={recordHeight}
          moveLabelUp={t('common.moveUp')}
          moveLabelDown={t('common.moveDown')}
          renderItem={renderItem}
          item={item}
        />
      ))}
    </View>
  );
}

function chunkStart<T>(items: T[], chunkFn: (item: T) => string, index: number): number {
  const key = chunkFn(items[index] as T);
  let s = index;
  while (s > 0 && chunkFn(items[s - 1] as T) === key) s -= 1;
  return s;
}

function chunkEnd<T>(items: T[], chunkFn: (item: T) => string, index: number): number {
  const key = chunkFn(items[index] as T);
  let e = index;
  while (e < items.length - 1 && chunkFn(items[e + 1] as T) === key) e += 1;
  return e;
}

function DragRow<T>({
  item,
  itemKey,
  index,
  onBegin,
  onDrag,
  onDrop,
  onMoveUp,
  onMoveDown,
  onRecordHeight,
  moveLabelUp,
  moveLabelDown,
  renderItem,
}: {
  item: T;
  itemKey: string;
  index: number;
  onBegin: (index: number) => void;
  onDrag: (dy: number) => void;
  onDrop: () => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  onRecordHeight: (itemKey: string, height: number) => void;
  moveLabelUp: string;
  moveLabelDown: string;
  renderItem: DragListProps<T>['renderItem'];
}) {
  const [isActive, setIsActive] = useState(false);
  const scale = useSharedValue(1);
  const indexSv = useSharedValue(index);

  useEffect(() => {
    indexSv.set(index);
  }, [index, indexSv]);

  const setActive = useCallback((value: boolean) => {
    setIsActive(value);
  }, []);

  // Created once per row identity: the worklet only touches shared values and
  // crosses to React state through runOnJS — never reads React state directly.
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .activateAfterLongPress(300)
        .maxPointers(1)
        .onStart(() => {
          scale.set(withSpring(1.03, spring('reorder')));
          runOnJS(onBegin)(indexSv.get());
          runOnJS(setActive)(true);
        })
        .onUpdate((e) => {
          runOnJS(onDrag)(e.translationY);
        })
        .onEnd(() => {
          scale.set(withSpring(1, spring('reorder')));
          runOnJS(setActive)(false);
          runOnJS(onDrop)();
        }),
    [scale, indexSv, onBegin, onDrag, onDrop, setActive],
  );

  const animatedLift = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Animated.View layout={LinearTransition.springify().dampingRatio(1).duration(400)}>
      <View
        onLayout={(e) => {
          onRecordHeight(itemKey, e.nativeEvent.layout.height);
        }}
      >
        <GestureDetector gesture={gesture}>
          <Animated.View style={[animatedLift, isActive && styles.lifted]}>
            <View
              style={styles.row}
              accessible
              accessibilityActions={[
                { name: 'increment', label: moveLabelUp },
                { name: 'decrement', label: moveLabelDown },
              ]}
              onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'increment') onMoveUp(index);
                else if (e.nativeEvent.actionName === 'decrement') onMoveDown(index);
              }}
            >
              <View style={styles.content}>{renderItem({ item, index, drag: () => {}, isActive })}</View>
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  content: { flex: 1, minWidth: 0 },
  lifted: { opacity: 0.92 },
});
