// Routine import sheet (spec 04 §4.5, ticket G-033): modal route reached
// through `prset://routine/import?d=…` or a `.prset-routine.json` file
// (`fileUri`). I-009: the native header carries the title + ✕ (the native
// grabber replaces the custom handle); « Ajouter » creates an independent
// copy and lands on the new routine. Invalid content shows a message,
// never a crash.

import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { File } from 'expo-file-system';
import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { headerActions } from '@/components/navigation/header-actions';
import { Button } from '@/components/ui/Button';
import { AppBackground } from '@/components/ui/AppBackground';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { showToast } from '@/store/toast';
import { importRoutineFile, unknownExerciseIds } from '@/share/routine-import';
import { decodeLink, fromRoutineFile, type RoutineFile } from '@/share/routine-file';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

const PREVIEW_LINES = 8;

type State = { status: 'loading' } | { status: 'invalid' } | { status: 'ready'; file: RoutineFile; unknown: number };

/** Sheet body shared by the three states; the title + ✕ live in the native header. */
function ImportSheet({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={styles.fill}>
      <Screen style={[styles.sheet, { backgroundColor: c.s2, borderColor: c.line }]}>{children}</Screen>
      {/* J-001: modals that present on their own carry their own background
          copy behind the content. */}
      <View pointerEvents="none" style={styles.behind}>
        <AppBackground />
      </View>
    </View>
  );
}

/** I-009: native header (compact) with the close button. */
function ImportHeader() {
  const { t } = useTranslation();
  const router = useRouter();
  return (
    <Stack.Screen
      options={{
        title: t('routines.share.importTitle'),
        headerLargeTitle: false,
        ...headerActions({ left: [{ kind: 'icon', icon: 'close', label: t('common.close'), onPress: () => router.back() }] }),
      }}
    />
  );
}

export default function RoutineImportScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ d?: string; fileUri?: string; file?: string }>();
  const d = typeof params.d === 'string' ? params.d : undefined;
  const uri = typeof params.fileUri === 'string' ? params.fileUri : typeof params.file === 'string' ? params.file : undefined;
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const parsed = d ? decodeLink(`prset://routine/import?d=${d}`) : uri ? fromRoutineFile(await new File(decodeURIComponent(uri)).text()) : null;
        if (!parsed || !parsed.ok) {
          if (!cancelled) setState({ status: 'invalid' });
          return;
        }
        const unknown = unknownExerciseIds(db, parsed.file).length;
        if (!cancelled) setState({ status: 'ready', file: parsed.file, unknown });
      } catch {
        if (!cancelled) setState({ status: 'invalid' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [d, uri]);

  if (state.status === 'loading') {
    return (
      <>
        <ImportHeader />
        <ImportSheet>
          <Text variant="body" tone="t3">
            {t('common.loading')}
          </Text>
        </ImportSheet>
      </>
    );
  }

  if (state.status === 'invalid') {
    return (
      <>
        <ImportHeader />
        <ImportSheet>
          <Text variant="body" tone="t2">
            {t('routines.share.invalidFile')}
          </Text>
          <Button title={t('common.cancel')} variant="ghost" onPress={() => router.back()} />
        </ImportSheet>
      </>
    );
  }

  const { file, unknown } = state;
  const totalSets = file.routine.exercises.reduce((n, ex) => n + ex.sets.length, 0);
  const shown = file.routine.exercises.slice(0, PREVIEW_LINES);
  const hidden = file.routine.exercises.length - shown.length;

  return (
    <>
      <ImportHeader />
      <ImportSheet>
        <Card>
        <Text variant="hSm">{file.routine.title}</Text>
        {file.routine.sharedBy ? (
          <Text variant="caption" tone="t3">
            {t('routines.share.sharedBy', { name: file.routine.sharedBy })}
          </Text>
        ) : null}
        <Text variant="caption" tone="t3">
          {t('routines.share.summary', { exercises: file.routine.exercises.length, sets: totalSets })}
        </Text>
        <View style={styles.list}>
          {shown.map((ex, idx) => (
            <View key={`${ex.exerciseId}-${idx}`} style={styles.row}>
              <Text variant="body" numberOfLines={1} style={styles.name}>
                {ex.name}
              </Text>
              <Text variant="caption" tone="t3" tabular>
                {t('workout.share.setsLine', { count: ex.sets.length })}
              </Text>
            </View>
          ))}
          {hidden > 0 ? (
            <Text variant="caption" tone="t3">
              {t('routines.share.more', { count: hidden })}
            </Text>
          ) : null}
        </View>
        {unknown > 0 ? (
          <Text variant="caption" tone="warm">
            {t('routines.share.unknownExercises', { count: unknown })}
          </Text>
        ) : null}
      </Card>
      <Button
        title={t('common.add')}
        variant="primary"
        size="lg"
        onPress={() => {
          const { routineId } = importRoutineFile(db, file);
          showToast({ message: t('routines.toast.imported') });
          router.replace({ pathname: '/routine/[id]', params: { id: routineId } });
        }}
      />
      <Button title={t('common.cancel')} variant="ghost" onPress={() => router.back()} />
      </ImportSheet>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  behind: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: -1 },
  sheet: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderWidth: StyleSheet.hairlineWidth },
  list: { gap: space.xs, marginTop: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  name: { flex: 1 },
});
