// Programs grid (spec 04.4): goal/level/equipment filter chips opening a
// multi-select sheet of toggle chips + Effacer, "Suggéré pour toi" from
// suggestPrograms(), then "Tous les programmes". Equipment and level labels
// go through t().

import React, { useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import type { SheetHandle } from '@/components/ui/Sheet';
import { ProgramCard } from '@/components/routines/ProgramCard';
import { ProgramFilterSheet } from '@/components/routines/ProgramFilterSheet';
import { filterPrograms, PROGRAM_GOALS, PROGRAM_LEVELS, programs, suggestPrograms, type ProgramGoal, type ProgramLevel } from '@/catalog/programs';
import { useSettings } from '@/store/settings';
import { useLocale } from '@/lib/locale';
import { EQUIPMENT } from '@/domain/enums';
import { space } from '@/theme/tokens';

type FilterKind = 'goal' | 'level' | 'equipment';

export default function ProgramsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const experience = useSettings((s) => s.experience);
  const goals = useSettings((s) => s.goals);
  const [level, setLevel] = useState<ProgramLevel | null>(null);
  const [goalSel, setGoalSel] = useState<ProgramGoal[]>([]);
  const [equipmentSel, setEquipmentSel] = useState<string[]>([]);
  const [sheetKind, setSheetKind] = useState<FilterKind | null>(null);
  const sheetRef = useRef<SheetHandle>(null);

  const filters = useMemo(
    () => ({ level, goals: goalSel.length > 0 ? goalSel : undefined, equipment: equipmentSel.length > 0 ? equipmentSel : undefined }),
    [level, goalSel, equipmentSel],
  );
  const hasOnboarding = experience != null || goals.length > 0;
  const suggested = useMemo(
    () => (hasOnboarding ? filterPrograms(suggestPrograms({ level: experience as ProgramLevel | null, goals: goals as ProgramGoal[] }), filters) : []),
    [hasOnboarding, experience, goals, filters],
  );
  const rest = useMemo(() => {
    const ids = new Set(suggested.map((p) => p.id));
    return filterPrograms(programs, filters).filter((p) => !ids.has(p.id));
  }, [suggested, filters]);

  const openFilter = (kind: FilterKind) => {
    setSheetKind(kind);
    sheetRef.current?.present();
  };
  const clearFilters = () => {
    setLevel(null);
    setGoalSel([]);
    setEquipmentSel([]);
  };
  const clearActiveKind = () => {
    if (sheetKind === 'level') setLevel(null);
    else if (sheetKind === 'goal') setGoalSel([]);
    else if (sheetKind === 'equipment') setEquipmentSel([]);
  };

  const filterOptions =
    sheetKind === 'level' ? PROGRAM_LEVELS.map((v) => ({ value: v, label: t(`profile.experience.${v}`) })) : sheetKind === 'equipment' ? EQUIPMENT.map((v) => ({ value: v, label: t(`equipment.${v}`) })) : PROGRAM_GOALS.map((v) => ({ value: v, label: t(`profile.goals.${v}`) }));

  const selected: string[] =
    sheetKind === 'level' ? (level ? [level] : []) : sheetKind === 'goal' ? goalSel : sheetKind === 'equipment' ? equipmentSel : [];

  const toggle = (value: string) => {
    if (sheetKind === 'level') {
      setLevel(level === value ? null : (value as ProgramLevel));
    } else if (sheetKind === 'goal') {
      setGoalSel((prev) => (prev.includes(value as ProgramGoal) ? prev.filter((g) => g !== value) : [...prev, value as ProgramGoal]));
    } else if (sheetKind === 'equipment') {
      setEquipmentSel((prev) => (prev.includes(value) ? prev.filter((e) => e !== value) : [...prev, value]));
    }
  };

  const chips = (
    <View style={styles.chips}>
      <Chip label={t('routines.programs.filterGoal')} selected={goalSel.length > 0} onPress={() => openFilter('goal')} />
      <Chip label={t('routines.programs.filterLevel')} selected={level != null} onPress={() => openFilter('level')} />
      <Chip label={t('routines.programs.filterEquipment')} selected={equipmentSel.length > 0} onPress={() => openFilter('equipment')} />
    </View>
  );

  const sheet = (
    <ProgramFilterSheet
      ref={sheetRef}
      kind={sheetKind}
      options={filterOptions}
      selected={selected}
      onToggle={toggle}
      onClear={clearActiveKind}
      onValidate={() => sheetRef.current?.dismiss()}
    />
  );

  if (suggested.length === 0 && rest.length === 0) {
    return (
      <Screen title={t('routines.programs.title')} back>
        {chips}
        <EmptyState title={t('routines.programs.emptyFiltered')} cta={{ title: t('routines.programs.clearFilters'), onPress: clearFilters }} />
        {sheet}
      </Screen>
    );
  }

  return (
    <Screen title={t('routines.programs.title')} back>
      {chips}
      {suggested.length > 0 ? (
        <>
          <Text variant="micro" tone="t3">
            {t('routines.programs.suggested')}
          </Text>
          <View style={styles.grid}>
            {suggested.map((p) => (
              <ProgramCard key={p.id} program={p} locale={locale} onPress={() => router.push({ pathname: '/routine/program/[id]', params: { id: p.id } })} />
            ))}
          </View>
        </>
      ) : null}
      <Text variant="micro" tone="t3">
        {t('routines.programs.all')}
      </Text>
      <View style={styles.grid}>
        {rest.map((p) => (
          <ProgramCard key={p.id} program={p} locale={locale} onPress={() => router.push({ pathname: '/routine/program/[id]', params: { id: p.id } })} />
        ))}
      </View>
      {sheet}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: space.sm, paddingVertical: space.xs, flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md },
});
