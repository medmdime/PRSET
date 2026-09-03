import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/Chip';
import type { Equipment, Muscle } from '@/domain/enums';
import { EQUIPMENT, MUSCLES } from '@/domain/enums';
import { useTranslation } from 'react-i18next';
import { space } from '@/theme/tokens';

export function ExerciseFilters({
  muscles,
  equipment,
  onChangeMuscles,
  onChangeEquipment,
}: {
  muscles: Set<Muscle>;
  equipment: Set<Equipment>;
  onChangeMuscles: (s: Set<Muscle>) => void;
  onChangeEquipment: (s: Set<Equipment>) => void;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Chip label={t('exercises.filters.all')} selected={muscles.size === 0} onPress={() => onChangeMuscles(new Set())} size="sm" />
        {MUSCLES.map((m) => (
          <Chip
            key={m}
            label={t(`muscles.${m}`)}
            selected={muscles.has(m)}
            onPress={() => {
              const next = new Set(muscles);
              if (next.has(m)) next.delete(m);
              else next.add(m);
              onChangeMuscles(next);
            }}
            size="sm"
          />
        ))}
      </ScrollView>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        <Chip label={t('exercises.filters.all')} selected={equipment.size === 0} onPress={() => onChangeEquipment(new Set())} size="sm" />
        {EQUIPMENT.map((e) => (
          <Chip
            key={e}
            label={t(`equipment.${e}`)}
            selected={equipment.has(e)}
            onPress={() => {
              const next = new Set(equipment);
              if (next.has(e)) next.delete(e);
              else next.add(e);
              onChangeEquipment(next);
            }}
            size="sm"
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.sm },
  row: { gap: space.sm, paddingRight: space.lg },
});
