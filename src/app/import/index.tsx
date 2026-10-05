// I1 source choice → I2 export tutorial → I3 preview (one state machine,
// screen spec 09). The picker runs on "Choisir le fichier"; parsing happens
// in memory and nothing is written before confirmation.

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { headerActions } from '@/components/navigation/header-actions';
import { countDuplicates, startImport } from '@/components/import/start-import';
import { PreviewStats } from '@/components/import/PreviewStats';
import { useImportData } from '@/components/import/use-import-data';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconDumbbell, IconFileText } from '@/components/ui/icons';
import { Progress } from '@/components/ui/Progress';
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
  const rowCount = useImportStore((s) => s.rowCount);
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
    // Detection first: never mark a source before `detectSourceFromText` ran.
    await new Promise((r) => setTimeout(r, 0));
    try {
      const layout = detectSourceFromText(picked.text);
      if (layout == null) {
        store.setError('parse');
        return;
      }
      const rowCount = picked.text.split('\n').length;
      store.beginParsing(layout, picked.fileName, returnTo, rowCount);
      await new Promise((r) => setTimeout(r, 0));
      const result = layout === 'hevy' ? parseHevy(picked.text) : parseStrong(picked.text, weightUnit, distanceUnit);
      if (result.workouts.length === 0) {
        store.setError('parse');
        return;
      }
      setSource(layout);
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
    router.push('/import/progress');
  };

  if (status === 'error') {
    return (
      <Screen title={t('import.screenTitle')} back>
        <EmptyState
          title={t('import.errorTitle')}
          // Never interpolate an empty source into the body (spec I3).
          body={source ? t('import.errorBody', { source: sourceLabel(source) }) : undefined}
          cta={{ title: t('import.otherFile'), size: 'sm', onPress: () => useImportStore.getState().reset() }}
        />
      </Screen>
    );
  }

  if (status === 'parsing') {
    return (
      <Screen title={t('import.screenTitle')} back>
        <Text variant="hSm">{t('import.parsing', { file: fileName ?? '' })}</Text>
        <Progress value={0} />
        {rowCount != null ? (
          <Text variant="bodySm" tone="t2">
            {t('import.rows', { count: rowCount })}
          </Text>
        ) : null}
      </Screen>
    );
  }

  if (parsed && proposal) {
    const toMap = proposal.ambiguous.length;
    const duplicates = countDuplicates(parsed.source, toWorkoutTrees(parsed, proposal.auto));
    return (
      <Screen title={t('import.screenTitle')} back>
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
          onPress={() => (toMap > 0 ? router.push('/import/mapping') : onImportDirect())}
        />
        <Button title={t('import.otherFile')} variant="ghost" size="sm" onPress={() => useImportStore.getState().reset()} />
      </Screen>
    );
  }

  if (source == null) {
    const rows: { key: ImportSource | 'file'; label: string; glyph: React.ReactNode }[] = [
      { key: 'hevy', label: t('import.sources.hevy'), glyph: <IconDumbbell size={32} /> },
      { key: 'strong', label: t('import.sources.strong'), glyph: <IconDumbbell size={32} /> },
      { key: 'file', label: t('import.sources.file'), glyph: <IconFileText size={32} /> },
    ];
    return (
      <Screen title={t('import.screenTitle')} back>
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
            style={styles.rowPress}
          >
            <Card style={styles.rowCard}>
              <View style={styles.rowInner}>
                {row.glyph}
                <Text variant="headline" style={styles.rowLabel}>
                  {row.label}
                </Text>
                <Text variant="headline" tone="t3">
                  ›
                </Text>
              </View>
            </Card>
          </Pressable>
        ))}
        {from != null ? <Button title={t('import.startFresh')} variant="ghost" size="md" onPress={goFresh} /> : null}
      </Screen>
    );
  }

  const goTutorialBack = () => {
    useImportStore.getState().reset();
    setSource(null);
  };
  const steps = [1, 2, 3, 4].map((n) => ({ n, label: t(`import.tutorial.${source}.step${n}` as 'import.tutorial.hevy.step1') }));
  return (
    <>
    {/* H-013: the tutorial step-back resets the flow state instead of
        popping the route, so it needs a custom headerLeft. */}
    <Stack.Screen
      options={{
        title: t('import.title', { source: sourceLabel(source) }),
        ...headerActions({ left: [{ kind: 'icon', icon: 'chevron-left', label: t('common.back'), onPress: goTutorialBack }] }),
      }}
    />
    <Screen>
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
      <Button title={t('import.pickFile')} size="lg" onPress={() => void onPickFile()} />
      {from != null ? <Button title={t('import.startFresh')} variant="ghost" size="md" onPress={goFresh} /> : null}
    </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  rowPress: { minHeight: 64, justifyContent: 'center' },
  rowCard: { flex: 1 },
  rowInner: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  rowLabel: { flex: 1 },
  step: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  pill: { width: 24, height: 24, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  stepText: { flex: 1 },
});
