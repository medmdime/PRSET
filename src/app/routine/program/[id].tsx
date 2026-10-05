// Program page (spec 04.4): pageMeta facts, equipment line via equipment.*,
// one card per session (thumbnails folded, exercises with their sets in words
// unfolded), save → toast with Voir. The scroll view is the screen's root so
// the native large title insets and collapses it (see the note in the JSX).

import React, { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { headerActions } from '@/components/navigation/header-actions';
import { EmptyState } from '@/components/ui/EmptyState';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ProgramSessionCard } from '@/components/routines/ProgramSessionCard';
import { useBottomInset } from '@/components/navigation/BannerSlot';
import { getProgram } from '@/catalog/programs';
import { db } from '@/db/client';
import { createRoutinesFromProgram, listFolders } from '@/db/repo/routines';
import { listCustomExercises } from '@/db/repo/exercises';
import { showToast } from '@/store/toast';
import { haptics } from '@/lib/haptics';
import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { useLocale } from '@/lib/locale';
import { screenMargin, space } from '@/theme/tokens';

export default function ProgramDetailScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id as string;
  const program = getProgram(id);
  const locale = useLocale();
  const bottomInset = useBottomInset();
  // The first session opens unfolded so the page shows real exercises at once; the others preview theirs as thumbnails.
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set([0]));
  const toggle = (idx: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/(workout)/workout');
  };

  if (!program) {
    return (
      <>
        <Stack.Screen options={{ title: t('common.error') }} />
        <Screen>
          <EmptyState title={t('common.error')} cta={{ title: t('common.back'), onPress: goBack }} />
        </Screen>
      </>
    );
  }

  const custom = listCustomExercises(db);
  const baseName = program.name[locale];
  const existingNames = new Set(listFolders(db).map((r) => r.name));
  const alreadySaved = existingNames.has(baseName);
  const folderName = (() => {
    let name = baseName;
    let suffix = 2;
    while (existingNames.has(name)) {
      name = `${baseName} (${suffix})`;
      suffix += 1;
    }
    return name;
  })();

  const onSave = () => {
    const { folder } = createRoutinesFromProgram(db, program, folderName);
    haptics.success();
    showToast({
      message: t('routines.toast.programSaved'),
      action: {
        label: t('common.view'),
        onPress: () => {
          const prev = kvGetJSON<Record<string, boolean>>('routines.expandedFolders', {});
          kvSetJSON('routines.expandedFolders', { ...prev, [folder.id]: true });
          router.navigate('/routine');
        },
      },
    });
  };

  return (
    <>
    {/* H-013: native header carries the program name (large title). The root
        `routine/program/[id]` entry declares no title so it never overrides
        this one. No in-content title duplicate; « Enregistrer » lives in the
        header (borderless text button), not in a footer. */}
    <Stack.Screen
      options={{
        title: program.name[locale],
        ...headerActions({
          right: [{ kind: 'text', label: alreadySaved ? t('routines.programs.saveAgain') : t('routines.programs.save'), androidStyle: styles.headerAction, onPress: onSave }],
        }),
      }}
    />
    {/* The scroll view is the root view of the screen, with nothing wrapped
        around it: the transparent large-title header insets and tracks the
        first scroll view only. Wrapped in `Screen fixed` it sat below a
        top padding equal to the live header height: that height shrinks
        when the large title collapses (and reaches JS debounced), so the
        whole list jumped up ~50 pt a moment after the scroll started. */}
    <ScrollView
      style={styles.fill}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={[styles.content, { paddingBottom: bottomInset + space.xl }]}
    >
      <Text variant="caption" tone="t2">
        {t('routines.programs.pageMeta', { level: t(`profile.experience.${program.level}`), days: program.daysPerWeek, minutes: program.durationMin })}
      </Text>
      <Text variant="caption" tone="t3">
        {t('routines.programs.equipmentLine', { list: program.equipment.map((e) => t(`equipment.${e}`)).join(', ') })}
      </Text>
      <Text variant="bodySm" tone="t2">
        {program.description[locale]}
      </Text>
      <Text variant="micro" tone="t3" style={styles.section}>
        {t('routines.programs.sessions')}
      </Text>
      {program.routines.map((routine, idx) => (
        <ProgramSessionCard key={idx} routine={routine} custom={custom} locale={locale} expanded={open.has(idx)} onToggle={() => toggle(idx)} />
      ))}
    </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { gap: space.md, paddingHorizontal: screenMargin, paddingTop: space.sm },
  section: { marginTop: space.sm },
  headerAction: { borderWidth: 0 },
});
