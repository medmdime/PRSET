import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { haptics } from '@/lib/haptics';
import { IconButton } from '@/components/ui/IconButton';

export interface DragListProps<T> {
  data: T[];
  keyExtractor: (item: T) => string;
  renderItem: (info: { item: T; index: number; drag: () => void; isActive: boolean }) => React.ReactNode;
  onReorder: (orderedKeys: string[]) => void;
  chunkOf?: (item: T) => string;
}

export function DragList<T>({ data, keyExtractor, renderItem, onReorder }: DragListProps<T>) {
  const [ordered, setOrdered] = useState(data);

  const move = (from: number, to: number) => {
    if (to < 0 || to >= ordered.length) return;
    const next = [...ordered];
    const item = next.splice(from, 1)[0]!;
    next.splice(to, 0, item);
    setOrdered(next);
    haptics.selection();
    onReorder(next.map(keyExtractor));
  };

  return (
    <View style={styles.container}>
      {ordered.map((item, idx) => {
        const key = keyExtractor(item);
        return (
          <View key={key} style={styles.row}>
            {renderItem({ item, index: idx, drag: () => {}, isActive: false })}
            <View style={styles.actions}>
              <IconButton icon="chevron-down" label="Down" size={36} onPress={() => move(idx, idx + 1)} />
              <IconButton icon="chevron-down" label="Up" size={36} onPress={() => move(idx, idx - 1)} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actions: { flexDirection: 'row', gap: 4 },
});
