import { Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import type { Program } from '@/catalog/programs';
import type { AppLocale } from '@/lib/locale';
import { space } from '@/theme/tokens';

export function ProgramCard({ program, onPress, locale }: { program: Program; onPress: () => void; locale: AppLocale }) {
  const { t } = useTranslation();
  return (
    <Pressable onPress={onPress} style={styles.cardWrap}>
      <Card style={styles.card}>
        <Text variant="headline" numberOfLines={2}>
          {program.name[locale]}
        </Text>
        <Text variant="caption" tone="t3">
          {t('routines.programs.meta', { days: program.daysPerWeek, level: t(`profile.experience.${program.level}`) })}
        </Text>
        <Text variant="caption" tone="t3" numberOfLines={1}>
          {program.equipment.map((e) => t(`equipment.${e}`)).join(' · ')}
        </Text>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardWrap: { flex: 1, minWidth: 140 },
  card: { gap: space.xs, padding: space.md, minHeight: 120 },
});