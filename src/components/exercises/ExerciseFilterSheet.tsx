import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { EQUIPMENT, MUSCLES } from '@/domain/enums';
import { space } from '@/theme/tokens';

export interface ExerciseFilterSheetHandle {
  present(): void;
  dismiss(): void;
}

interface Props {
  kind: 'muscle' | 'equipment';
  selected: string[];
  onChange: (next: string[]) => void;
  count: number;
}

/** Filter sheet (spec 05.1): wrap of multi-select toggle chips + apply footer. */
export const ExerciseFilterSheet = forwardRef<ExerciseFilterSheetHandle, Props>(function ExerciseFilterSheet({ kind, selected, onChange, count }, ref) {
  const { t } = useTranslation();
  const sheetRef = useRef<SheetHandle>(null);
  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
  }));
  const options = kind === 'muscle' ? [...MUSCLES] : [...EQUIPMENT];
  const keyOf = (o: string) => (kind === 'muscle' ? `muscles.${o}` : `equipment.${o}`);
  const toggle = (o: string) => onChange(selected.includes(o) ? selected.filter((x) => x !== o) : [...selected, o]);
  const title = kind === 'muscle' ? t('exercises.filters.muscleTitle') : t('exercises.filters.equipmentTitle');

  return (
    <Sheet ref={sheetRef} snapPoints={['70%']} title={title}>
      <View style={styles.wrap}>
        {options.map((o) => (
          <Chip key={o} label={t(keyOf(o))} selected={selected.includes(o)} onPress={() => toggle(o)} />
        ))}
      </View>
      <View style={styles.footer}>
        <Button title={t('common.clear')} variant="ghost" onPress={() => onChange([])} />
        <Button title={t('exercises.filters.apply', { count })} variant="primary" size="lg" onPress={() => sheetRef.current?.dismiss()} />
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingTop: space.sm },
  footer: { flexDirection: 'row', gap: space.md, paddingTop: space.lg },
});