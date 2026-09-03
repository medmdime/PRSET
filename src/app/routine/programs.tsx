// Programs grid (spec 04.4): goal/level/equipment filter chips opening a
// sheet of toggle chips + Effacer, "Suggéré pour toi" from suggestPrograms(),
// then "Tous les programmes". Equipment and level labels go through t().

import React, { useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { filterPrograms, PROGRAM_GOALS, PROGRAM_LEVELS, programs, suggestPrograms, type Program, type ProgramGoal, type ProgramLevel } from '@/catalog/programs';
import { useSettings } from '@/store/settings';
import { EQUIPMENT } from '@/domain/enums';

type FilterKind = 'goal' | 'level' | 'equipment';

function ProgramCard({ program, onPress, locale }: { program: Program; onPress: () => void; locale: 'fr' | 'en' }) {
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

export default function ProgramsScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const experience = useSettings((s) => s.experience);
  const goals = useSettings((s) => s.goals);
  const locale = (i18n.language === 'en' ? 'en' : 'fr') as 'fr' | 'en';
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

  if (suggested.length === 0 && rest.length === 0) {
    return (
      <Screen title={t('routines.programs.title')}>
        <View style={styles.chips}>
          <Chip label={t('routines.programs.filterGoal')} selected={goal != null} onPress={() => openFilter('goal')} />
          <Chip label={t('routines.programs.filterLevel')} selected={level != null} onPress={() => openFilter('level')} />
          <Chip label={t('routines.programs.filterEquipment')} selected={equipment != null} onPress={() => openFilter('equipment')} />
        </View>
        <EmptyState title={t('routines.programs.emptyFiltered')} cta={{ title: t('routines.programs.clearFilters'), onPress: clearFilters }} />
        <FilterSheet ref={sheetRef} kind={sheetKind} options={filterOptions} active={active[sheetKind ?? 'goal'] ?? null} onSelect={select} />
      </Screen>
    );
  }

  return (
    <Screen title={t('routines.programs.title')}>
      <View style={styles.chips}>
        <Chip label={t('routines.programs.filterGoal')} selected={goal != null} onPress={() => openFilter('goal')} />
        <Chip label={t('routines.programs.filterLevel')} selected={level != null} onPress={() => openFilter('level')} />
        <Chip label={t('routines.programs.filterEquipment')} selected={equipment != null} onPress={() => openFilter('equipment')} />
      </View>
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
      <FilterSheet ref={sheetRef} kind={sheetKind} options={filterOptions} active={active[sheetKind ?? 'goal'] ?? null} onSelect={select} />
    </Screen>
  );
}

const FilterSheet = React.forwardRef<SheetHandle, { kind: FilterKind | null; options: { value: string; label: string }[]; active: string | null; onSelect: (value: string | null) => void }>(function FilterSheet({ kind, options, active, onSelect }, ref) {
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
});

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 8, padding: 16, paddingBottom: 4, flexWrap: 'wrap' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: 16 },
  cardWrap: { flex: 1, minWidth: 140 },
  card: { gap: 4, padding: 12, minHeight: 120 },
  sheet: { gap: 12 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});