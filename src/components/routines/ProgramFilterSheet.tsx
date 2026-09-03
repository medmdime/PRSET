import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { space } from '@/theme/tokens';

export const ProgramFilterSheet = React.forwardRef<SheetHandle, { kind: 'goal' | 'level' | 'equipment' | null; options: { value: string; label: string }[]; active: string | null; onSelect: (value: string | null) => void }>(
  function ProgramFilterSheet({ kind, options, active, onSelect }, ref) {
    const { t } = useTranslation();
    const title = kind === 'level' ? t('routines.programs.filterLevel') : kind === 'equipment' ? t('routines.programs.filterEquipment') : t('routines.programs.filterGoal');
    return (
      <Sheet ref={ref} snapPoints={['40%']} title={title}>
        <View style={styles.sheet}>
          <View style={styles.optionRow}>
            {options.map((o) => (
              <Chip key={o.value} label={o.label} selected={active === o.value} size="sm" onPress={() => onSelect(o.value)} />
            ))}
          </View>
          <Button title={t('common.clear')} variant="ghost" size="md" onPress={() => onSelect(null)} />
        </View>
      </Sheet>
    );
  },
);

const styles = StyleSheet.create({
  sheet: { gap: space.md },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});