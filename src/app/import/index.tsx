// I1 source choice → I2 export tutorial → I3 preview (one state machine,
// screen spec 09). The picker runs on "Choisir le fichier"; parsing happens
// in memory and nothing is written before confirmation.

import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { countDuplicates, startImport } from '@/components/import/start-import';
import { PreviewStats } from '@/components/import/PreviewStats';
import { useImportData } from '@/components/import/use-import-data';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { toWorkoutTrees } from '@/import/convert';
import { detectSourceFromText } from '@/import/detect';
import { parseHevy } from '@/import/hevy';
import { proposeMappings } from '@/import/mapping';
import { pickCsvFile } from '@/import/pick';
import { parseStrong } from '@/import/strong';
import type { ImportSource } from '@/domain/enums';
import { useImportStore } from '@/store/import';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

function isSource(value: string | undefined): value is ImportSource {
  return value === 'hevy' || value === 'strong';
}

export default function ImportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const params = useLocalSearchParams<{ source?: string; from?: string }>();
  const [source, setSource] = useState<ImportSource | null>(isSource(params.source) ? params.source : null);
  const from = typeof params.from === 'string' ? params.from : null;
  const fromOnboarding = from === 'onboarding';
  const returnTo = fromOnboarding ? '/onboarding/backup' : from;
  const setSettings = useSettings((s) => s.set);
  const weightUnit = useSettings((s) => s.weightUnit);
  const distanceUnit = useSettings((s) => s.distanceUnit);
  const status = useImportStore((s) => s.status);
  const parsed = useImportStore((s) => s.parsed);
  const fileName = useImportStore((s) => s.fileName);
  const { index, prior } = useImportData();
  const sourceLabel = (s: ImportSource) => t(`import.sources.${s}` as 'import.sources.hevy');

  const proposal = useMemo(
    () => (parsed ? proposeMappings(parsed.foreignNames, index, prior) : null),
    [parsed, index, prior],
  );

  const goFresh = () => {
    setSettings({ onboardingStep: 'backup' });
    router.push('/onboarding/backup');
  };

  const onPickFile = async () => {
    const picked = await pickCsvFile();
    if (!picked) return;
    const store = useImportStore.getState();
    store.beginParsing('hevy', picked.fileName, returnTo);
    await new Promise((r) => setTimeout(r, 0));
    try {
      const layout = detectSourceFromText(picked.text);
      if (layout == null) {
        store.setError('parse');
        return;
      }
      const result = layout === 'hevy' ? parseHevy(picked.text) : parseStrong(picked.text, weightUnit, distanceUnit);
      if (result.workouts.length === 0) {
        store.setError('parse');
        return;
      }
      setSource(layout);
      store.beginParsing(layout, picked.fileName, returnTo);
      store.setParsed(result);
    } catch {
      store.setError('parse');
    }
  };

  const onImportDirect = () => {
    if (!parsed || !proposal || proposal.ambiguous.length > 0) return;
    const resolved = proposal.auto;
    startImport({
      trees: toWorkoutTrees(parsed, resolved),
      source: parsed.source,
      fileName,
      mappings: resolved,
      notifyTitle: t('import.progress.notificationTitle'),
      notifyBody: (n) => t('import.progress.notificationBody', { count: n, source: sourceLabel(parsed.source) }),
    });
    router.push('/import/progress' as never);
  };

  if (status === 'error') {
    return (
      <Screen title={t('import.screenTitle')}>
        <EmptyState
          title={t('import.errorTitle')}
          body={t('import.errorBody', { source: source ? sourceLabel(source) : '' })}
          cta={{ title: t('import.otherFile'), onPress: () => useImportStore.getState().reset() }}
        />
      </Screen>
    );
  }

  if (parsed && proposal) {
    const toMap = proposal.ambiguous.length;
    const duplicates = countDuplicates(parsed.source, toWorkoutTrees(parsed, proposal.auto));
    return (
      <Screen title={t('import.screenTitle')}>
        <Text variant="h" accessibilityRole="header">
          {t('import.ready')}
        </Text>
        <Text variant="bodySm" tone="t2">
          {t('import.fileAnalysed', { file: fileName ?? '' })}
        </Text>
        <PreviewStats parsed={parsed} recognised={Object.keys(proposal.auto).length} toMap={toMap} />
        {duplicates > 0 ? (
          <Text variant="caption" tone="t3">
            {t('import.duplicates', { count: duplicates })}
          </Text>
        ) : null}
        <Button
          title={toMap > 0 ? t('import.mapCta', { count: toMap }) : t('import.import', { count: parsed.workouts.length })}
          size="lg"
          onPress={() => (toMap > 0 ? router.push('/import/mapping' as never) : onImportDirect())}
        />
        <Button title={t('import.otherFile')} variant="ghost" onPress={() => useImportStore.getState().reset()} />
      </Screen>
    );
  }

  if (source == null) {
    const rows: { key: ImportSource | 'file'; label: string }[] = [
      { key: 'hevy', label: t('import.sources.hevy') },
      { key: 'strong', label: t('import.sources.strong') },
      { key: 'file', label: t('import.sources.file') },
    ];
    return (
      <Screen title={t('import.screenTitle')}>
        <Text variant="h" accessibilityRole="header">
          {t('import.sourceTitle')}
        </Text>
        <Text variant="bodySm" tone="t2">
          {t('import.sourceBody')}
        </Text>
        {rows.map((row) => (
          <Pressable
            key={row.key}
            accessibilityRole="button"
            accessibilityLabel={row.label}
            onPress={() => {
              if (row.key === 'file') {
                void onPickFile();
              } else {
                useImportStore.getState().reset();
                setSource(row.key);
              }
            }}
            style={[styles.row, { backgroundColor: c.s1, borderColor: c.line }]}
          >
            <Text variant="headline">{row.label}</Text>
            <Text variant="headline" tone="t3">
              ›
            </Text>
          </Pressable>
        ))}
        {fromOnboarding ? <Button title={t('import.startFresh')} variant="ghost" size="md" onPress={goFresh} /> : null}
      </Screen>
    );
  }

  const steps = [1, 2, 3, 4].map((n) => ({ n, label: t(`import.tutorial.${source}.step${n}` as 'import.tutorial.hevy.step1') }));
  return (
    <Screen title={t('import.title', { source: sourceLabel(source) })}>
      <Text variant="hSm">{t('import.tutorial.title', { source: sourceLabel(source) })}</Text>
      {steps.map((step) => (
        <View key={step.label} style={styles.step}>
          <View style={[styles.pill, { backgroundColor: c.s2 }]}>
            <Text variant="bodySm" tone="t2">
              {step.n}
            </Text>
          </View>
          <Text variant="body" style={styles.stepText}>
            {step.label}
          </Text>
        </View>
      ))}
      <Text variant="caption" tone="t3">
        {t('import.nothingWritten')}
      </Text>
      <Button title={t('import.pickFile')} size="lg" disabled={status === 'parsing'} onPress={() => void onPickFile()} />
      <Button
        title={t('common.back')}
        variant="ghost"
        onPress={() => {
          useImportStore.getState().reset();
          setSource(null);
        }}
      />
      {fromOnboarding ? <Button title={t('import.startFresh')} variant="ghost" size="md" onPress={goFresh} /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pill: { width: 24, height: 24, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1 },
});
