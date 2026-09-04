import React, { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Field } from '@/components/ui/Field';
import { Sheet, SheetScrollView, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { IconCheck } from '@/components/ui/icons';
import { PR_KINDS, type PrKind } from '@/domain/enums';
import { space } from '@/theme/tokens';

export interface RecordFilterHandle {
  present(): void;
  dismiss(): void;
}

interface ExerciseProps {
  exercises: { id: string; name: string }[];
  selected: string | null;
  onChange: (id: string | null) => void;
}

/** Exercise filter sheet: only exercises that hold a record, with search (T-056 step 3). */
export const RecordExerciseSheet = forwardRef<RecordFilterHandle, ExerciseProps>(function RecordExerciseSheet(
  { exercises, selected, onChange },
  ref,
) {
  const { t } = useTranslation();
  const sheetRef = useRef<SheetHandle>(null);
  const [query, setQuery] = useState('');
  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
  }));
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return exercises;
    return exercises.filter((e) => e.name.toLowerCase().includes(q));
  }, [exercises, query]);
  const pick = (id: string | null) => {
    onChange(id);
    sheetRef.current?.dismiss();
  };
  return (
    <Sheet ref={sheetRef} snapPoints={['70%']} title={t('records.filterExercise')}>
      <Field value={query} onChangeText={setQuery} placeholder={t('common.search')} inSheet />
      <SheetScrollView contentContainerStyle={styles.list}>
        <Pressable accessibilityRole="button" onPress={() => pick(null)} style={styles.row}>
          <Text variant="bodySm">{t('records.allExercises')}</Text>
          {selected == null ? <IconCheck size={16} /> : null}
        </Pressable>
        {filtered.map((e) => (
          <Pressable key={e.id} accessibilityRole="button" onPress={() => pick(e.id)} style={styles.row}>
            <Text variant="bodySm" numberOfLines={1}>
              {e.name}
            </Text>
            {selected === e.id ? <IconCheck size={16} /> : null}
          </Pressable>
        ))}
      </SheetScrollView>
    </Sheet>
  );
});

interface KindProps {
  selected: PrKind | null;
  onChange: (kind: PrKind | null) => void;
}

/** Kind filter sheet: single-select toggle group over the 4 record kinds (T-056 step 3). */
export const RecordKindSheet = forwardRef<RecordFilterHandle, KindProps>(function RecordKindSheet({ selected, onChange }, ref) {
  const { t } = useTranslation();
  const sheetRef = useRef<SheetHandle>(null);
  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
  }));
  const labelOf = (k: PrKind) => (k === 'reps_at_weight' ? t('records.kind.reps') : t(`records.kind.${k}`));
  const pick = (k: PrKind | null) => {
    onChange(k);
    sheetRef.current?.dismiss();
  };
  return (
    <Sheet ref={sheetRef} snapPoints={['50%']} title={t('records.filterKind')}>
      <View style={styles.list}>
        <Pressable accessibilityRole="button" onPress={() => pick(null)} style={styles.row}>
          <Text variant="bodySm">{t('records.allKinds')}</Text>
          {selected == null ? <IconCheck size={16} /> : null}
        </Pressable>
        {PR_KINDS.map((k) => (
          <Pressable key={k} accessibilityRole="button" onPress={() => pick(k)} style={styles.row}>
            <Text variant="bodySm">{labelOf(k)}</Text>
            {selected === k ? <IconCheck size={16} /> : null}
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  list: { gap: space.xs, paddingTop: space.sm },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
