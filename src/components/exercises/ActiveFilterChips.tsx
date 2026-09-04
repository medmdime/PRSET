import React from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Text } from '@/components/ui/Text';
import { IconClose } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import {radius, space} from '@/theme/tokens';

interface Props {
  muscles: string[];
  equipment: string[];
  onRemoveMuscle: (m: string) => void;
  onRemoveEquipment: (e: string) => void;
  onClearAll: () => void;
}

/** Row of active filter chips with ✕ plus "Tout effacer" (spec 05.1). */
export function ActiveFilterChips({ muscles, equipment, onRemoveMuscle, onRemoveEquipment, onClearAll }: Props) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const items = [
    ...muscles.map((m) => ({ key: `m-${m}`, label: t(`muscles.${m}`), onRemove: () => onRemoveMuscle(m) })),
    ...equipment.map((e) => ({ key: `e-${e}`, label: t(`equipment.${e}`), onRemove: () => onRemoveEquipment(e) })),
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {items.map((it) => (
        <Pressable
          key={it.key}
          accessibilityRole="button"
          accessibilityLabel={`${it.label}, ${t('common.clear')}`}
          hitSlop={8}
          onPress={it.onRemove}
          style={[styles.chip, { backgroundColor: c.s1, borderColor: c.line }]}
        >
          <Text variant="bodySm">{it.label}</Text>
          <IconClose size={14} />
        </Pressable>
      ))}
      <Pressable accessibilityRole="button" accessibilityLabel={t('exercises.filters.clearAll')} hitSlop={8} onPress={onClearAll} style={styles.clearAll}>
        <Text variant="caption" tone="t3">
          {t('exercises.filters.clearAll')}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.sm, paddingRight: space.lg, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: space.s6, paddingHorizontal: space.md, height: 32, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth },
  clearAll: { paddingHorizontal: space.xs, paddingVertical: space.sm, minHeight: 44, justifyContent: 'center' },
});