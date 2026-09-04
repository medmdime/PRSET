import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { space } from '@/theme/tokens';

export const ProgramFilterSheet = React.forwardRef<
  SheetHandle,
  {
    kind: 'goal' | 'level' | 'equipment' | null;
    options: { value: string; label: string }[];
    selected: string[];
    onToggle: (value: string) => void;
    onClear: () => void;
    onValidate: () => void;
  }
>(function ProgramFilterSheet({ kind, options, selected, onToggle, onClear, onValidate }, ref) {
  const { t } = useTranslation();
  const title = kind === 'level' ? t('routines.programs.filterLevel') : kind === 'equipment' ? t('routines.programs.filterEquipment') : t('routines.programs.filterGoal');
  return (
    <Sheet ref={ref} snapPoints={['40%']} title={title}>
      <View style={styles.sheet}>
        <View style={styles.optionRow}>
          {options.map((o) => (
            <Chip key={o.value} label={o.label} selected={selected.includes(o.value)} size="sm" onPress={() => onToggle(o.value)} />
          ))}
        </View>
        <View style={styles.actions}>
          <Button title={t('common.clear')} variant="ghost" size="md" onPress={onClear} />
          <Button title={t('common.validate')} variant="primary" size="md" onPress={onValidate} />
        </View>
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  sheet: { gap: space.md },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  actions: { flexDirection: 'row', gap: space.sm },
});
