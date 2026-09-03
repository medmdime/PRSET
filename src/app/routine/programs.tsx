// Programs grid (spec 04.4): goal/level/equipment filter chips opening a
// sheet of toggle chips + Effacer, "Suggéré pour toi" from suggestPrograms(),
// then "Tous les programmes". Equipment and level labels go through t().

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
  const [level, setLevel] = useState<ProgramLevel | null>(() => (experience as ProgramLevel) ?? null);
  const [goal, setGoal] = useState<ProgramGoal | null>(() => (goals[0] as ProgramGoal) ?? null);
  const [equipment, setEquipment] = useState<string | null>(null);
  const [sheetKind, setSheetKind] = useState<FilterKind | null>(null);
  const sheetRef = useRef<SheetHandle>(null);

  const filters = useMemo(() => ({ level, goals: goal ? [goal] : undefined, equipment: equipment ? [equipment] : undefined }), [level, goal, equipment]);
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
    setGoal(null);
    setEquipment(null);
  };

  const filterOptions =
    sheetKind === 'level' ? PROGRAM_LEVELS.map((v) => ({ value: v, label: t(`profile.experience.${v}`) })) : sheetKind === 'equipment' ? EQUIPMENT.map((v) => ({ value: v, label: t(`equipment.${v}`) })) : PROGRAM_GOALS.map((v) => ({ value: v, label: t(`profile.goals.${v}`) }));

  const active: Record<FilterKind, string | null> = { goal, level, equipment };
  const select = (value: string | null) => {
    if (sheetKind === 'level') setLevel(value as ProgramLevel | null);
    else if (sheetKind === 'goal') setGoal(value as ProgramGoal | null);
    else setEquipment(value);
    sheetRef.current?.dismiss();
  };

  const chips = (
    <View style={styles.chips}>
      <Chip label={t('routines.programs.filterGoal')} selected={goal != null} onPress={() => openFilter('goal')} />
      <Chip label={t('routines.programs.filterLevel')} selected={level != null} onPress={() => openFilter('level')} />
      <Chip label={t('routines.programs.filterEquipment')} selected={equipment != null} onPress={() => openFilter('equipment')} />
    </View>
  );

  if (suggested.length === 0 && rest.length === 0) {
    return (
      <Screen title={t('routines.programs.title')}>
        {chips}
        <EmptyState title={t('routines.programs.emptyFiltered')} cta={{ title: t('routines.programs.clearFilters'), onPress: clearFilters }} />
        <ProgramFilterSheet ref={sheetRef} kind={sheetKind} options={filterOptions} active={active[sheetKind ?? 'goal'] ?? null} onSelect={select} />
      </Screen>
    );
  }

  return (
    <Screen title={t('routines.programs.title')}>
      {chips}
      {suggested.length > 0 ? (
        <>
          <Text variant="micro" tone="t3">
            {t('routines.programs.suggested')}
          </Text>
          <View style={styles.grid}>
            {suggested.map((p) => (
              <ProgramCard key={p.id} program={p} locale={locale} onPress={() => router.push(`/routine/program/${p.id}` as never)} />
            ))}
          </View>
        </>
      ) : null}
      <Text variant="micro" tone="t3">
        {t('routines.programs.all')}
      </Text>
      <View style={styles.grid}>
        {rest.map((p) => (
          <ProgramCard key={p.id} program={p} locale={locale} onPress={() => router.push(`/routine/program/${p.id}` as never)} />
        ))}
      </View>
      <ProgramFilterSheet ref={sheetRef} kind={sheetKind} options={filterOptions} active={active[sheetKind ?? 'goal'] ?? null} onSelect={select} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: space.sm, padding: space.lg, paddingBottom: space.xs, flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, paddingHorizontal: space.lg },
});