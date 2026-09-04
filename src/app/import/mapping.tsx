// I4 exercise mapping (screen spec 09): one card per ambiguous name, the
// top suggestion pre-filled. "Choisir" opens the T-013 picker in
// single-select return mode; "Créer" makes a custom exercise whose measure
// type is guessed from the imported sets. The CTA enables when every row is
// resolved, then the import starts in the background.

import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { MappingCard } from '@/components/import/MappingCard';
import { startImport } from '@/components/import/start-import';
import { useImportData } from '@/components/import/use-import-data';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { createCustomExercise } from '@/db/repo/exercises';
import type { AppDb } from '@/db/types';
import type { Muscle } from '@/domain/enums';
import { toWorkoutTrees } from '@/import/convert';
import { guessMeasureType, proposeMappings } from '@/import/mapping';
import type { MappingDecisions } from '@/import/types';
import { showToast } from '@/store/toast';
import { useImportStore } from '@/store/import';
import { usePickerStore } from '@/store/picker';

export default function MappingScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const parsed = useImportStore((s) => s.parsed);
  const fileName = useImportStore((s) => s.fileName);
  const storedDecisions = useImportStore((s) => s.decisions);
  const { index, prior } = useImportData();
  const [overrides, setOverrides] = useState<MappingDecisions>({});
  const sourceLabel = parsed ? t(`import.sources.${parsed.source}` as 'import.sources.hevy') : '';

  const proposal = useMemo(
    () => (parsed ? proposeMappings(parsed.foreignNames, index, prior) : null),
    [parsed, index, prior],
  );

  const decisions: MappingDecisions = useMemo(() => {
    const base: MappingDecisions = { ...storedDecisions };
    if (proposal) {
      for (const [name, id] of Object.entries(proposal.auto)) {
        if (base[name] == null) base[name] = id;
      }
      for (const row of proposal.ambiguous) {
        if (base[row.name] == null && row.suggestions[0]) base[row.name] = row.suggestions[0].id;
      }
    }
    return { ...base, ...overrides };
  }, [proposal, storedDecisions, overrides]);

  if (!parsed || !proposal) {
    return (
      <Screen title={t('import.mapping.title')} back>
        <EmptyState
          title={t('import.errorTitle')}
          body={parsed ? t('import.errorBody', { source: sourceLabel }) : undefined}
          cta={{
            title: t('import.otherFile'),
            size: 'sm',
            onPress: () => {
              useImportStore.getState().reset();
              router.replace('/import');
            },
          }}
        />
      </Screen>
    );
  }

  const unresolved = proposal.ambiguous.filter((row) => typeof decisions[row.name] !== 'string').length;

  const onChooseExercise = (name: string) => {
    usePickerStore.getState().openPicker({
      mode: 'return',
      onDone: (ids) => {
        if (ids[0]) setOverrides((prev) => ({ ...prev, [name]: ids[0] as string }));
      },
    });
    router.push({ pathname: '/exercise/pick', params: { mode: 'return' } });
  };

  const onCreateCustom = (name: string) => {
    const imported = parsed.workouts.flatMap((w) => w.exercises).find((e) => e.foreignName === name);
    if (!imported) return;
    const created = createCustomExercise(db as unknown as AppDb, {
      name,
      measureType: guessMeasureType(imported),
      // Spec I4 wants muscle "autre": MUSCLES (domain/enums, locked) has no
      // such value, so this is cast — a follow-up should add 'autre' to the
      // enum, MUSCLE_GROUPS, the silhouette and stats bucketing instead.
      primaryMuscle: 'autre' as unknown as Muscle,
      equipment: 'autre',
    });
    setOverrides((prev) => ({ ...prev, [name]: created.id }));
    showToast({ message: t('exercises.form.toastSaved') });
  };

  const onImport = () => {
    if (unresolved > 0) return;
    const resolved = Object.fromEntries(
      Object.entries({ ...proposal.auto, ...decisions }).filter(([, v]) => typeof v === 'string'),
    ) as Record<string, string>;
    useImportStore.getState().setDecisions(resolved);
    startImport({
      trees: toWorkoutTrees(parsed, resolved),
      source: parsed.source,
      fileName,
      mappings: resolved,
      notifyTitle: t('import.progress.notificationTitle'),
      notifyBody: (n) => t('import.progress.notificationBody', { count: n, source: sourceLabel }),
    });
    router.push('/import/progress');
  };

  return (
    <Screen title={t('import.mapping.title')} back>
      <Text variant="caption" tone="t3">
        {t('import.mapping.remaining', { count: unresolved })}
      </Text>
      <Text variant="bodySm" tone="t2">
        {t('import.mapping.hint')}
      </Text>
      {proposal.ambiguous.map((row) => {
        const chosen = decisions[row.name];
        return (
          <MappingCard
            key={row.name}
            foreignName={row.name}
            suggestions={row.suggestions}
            chosenId={typeof chosen === 'string' ? chosen : null}
            onChooseSuggestion={(id) => setOverrides((prev) => ({ ...prev, [row.name]: id }))}
            onChooseExercise={() => onChooseExercise(row.name)}
            onCreateCustom={() => onCreateCustom(row.name)}
          />
        );
      })}
      <Button title={t('import.import', { count: parsed.workouts.length })} size="lg" disabled={unresolved > 0} haptic="light" onPress={onImport} />
    </Screen>
  );
}
