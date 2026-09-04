// Share image 3.12 (spec 03 §3.12, ticket T-023, G-015).
// Preview and export render the same ShareCard: view-shot captures the
// full-size card for Enregistrer / Partager / Instagram. Instagram opens via
// the instagram-stories://share deep link when the app is installed (gated by
// canOpenURL); there is no pasteboard sticker module, so the captured PNG is
// handed to the system sheet when the deep link fails.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import * as Linking from 'expo-linking';
import * as Sharing from 'expo-sharing';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { ShareCard } from '@/components/share/ShareCard';
import { StravaPrompt } from '@/components/share/StravaPrompt';
import { buildShareSource } from '@/share/data';
import { captureShareImage, saveShareImage, shareImage } from '@/share/export';
import { SHARE_W, layoutShare, type ShareBackground, type ShareFormat } from '@/share/template';
import { useExerciseIndex } from '@/hooks/use-exercise-index';
import { db } from '@/db/client';
import { workouts } from '@/db/schema';
import { and, eq, isNull } from 'drizzle-orm';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import type { MeasureType } from '@/domain/enums';
import type { WeightUnit } from '@/domain/calc';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

type CaptureAction = 'save' | 'share' | 'instagram';

const INSTAGRAM_STORIES_URL = 'instagram-stories://share';

export default function ShareScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { workoutId: workoutIdParam } = useLocalSearchParams<{ workoutId: string }>();
  // Param validation (G-063): a missing or malformed id yields no source,
  // which renders the not-found EmptyState below instead of crashing.
  const workoutId = typeof workoutIdParam === 'string' && workoutIdParam.length > 0 ? workoutIdParam : null;
  const unit = useSettings((s) => s.weightUnit);
  const setSettings = useSettings((s) => s.set);
  const stravaConnected = useSettings((s) => s.stravaConnected);
  const stravaPromptShown = useSettings((s) => s.stravaPromptShown);
  const { index } = useExerciseIndex();
  const { height: winH } = useWindowDimensions();
  const exportRef = useRef<View>(null);

  const [format, setFormat] = useState<ShareFormat>('story');
  const [background, setBackground] = useState<ShareBackground>('black');
  const [flags, setFlags] = useState({ title: true, duration: true, volume: true, records: true, exercises: true });
  const [capturing, setCapturing] = useState<CaptureAction | null>(null);
  const [instagramAvailable, setInstagramAvailable] = useState(false);

  useEffect(() => {
    let live = true;
    Linking.canOpenURL(INSTAGRAM_STORIES_URL)
      .then((ok) => {
        if (live) setInstagramAvailable(ok);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  // One-time Strava prompt (spec 16.9, T-101 step 5): proposed once, after the
  // first saved workout, never to connected users.
  const { data: completed } = useLiveQuery(
    db.select({ id: workouts.id }).from(workouts).where(and(eq(workouts.status, 'completed'), isNull(workouts.deletedAt))),
  );
  const showStravaPrompt = !stravaConnected && !stravaPromptShown && (completed?.length ?? 0) <= 1;

  const source = useMemo(() => {
    if (!workoutId) return null;
    const u: WeightUnit = unit;
    return buildShareSource(db, workoutId, {
      unit: u,
      nameOf: (id) => index.find((v) => v.id === id)?.name ?? id,
      measureOf: (id) => (index.find((v) => v.id === id)?.measureType ?? 'weight_reps') as MeasureType,
      kindLabelOf: (kind) => t(`records.kind.${kind}`),
      setsLine: (count) => t('workout.share.setsLine', { count }),
    });
  }, [workoutId, index, unit, t]);

  const layout = useMemo(
    () =>
      source
        ? layoutShare(format, { background, showTitle: flags.title, showDuration: flags.duration, showVolume: flags.volume, showRecords: flags.records, showExercises: flags.exercises }, source.data)
        : null,
    [format, background, flags, source],
  );

  useEffect(() => {
    if (!capturing || !layout || !source) return;
    const timer = setTimeout(() => {
      void (async () => {
        try {
          const uri = await captureShareImage(exportRef);
          if (capturing === 'save') {
            const res = await saveShareImage(uri);
            showToast({ message: t(res === 'saved' ? 'workout.share.savedToast' : 'workout.share.permissionDenied') });
          } else if (capturing === 'instagram') {
            try {
              await Linking.openURL(INSTAGRAM_STORIES_URL);
            } catch {
              await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: t('workout.share.title') });
            }
          } else {
            await shareImage(uri, t('workout.share.title'));
          }
        } catch {
          showToast({ message: t('workout.share.error') });
        }
        setCapturing(null);
      })();
    }, 400);
    return () => clearTimeout(timer);
  }, [capturing, layout, source, t]);

  if (!source || !layout) {
    return (
      <Screen>
        <EmptyState title={t('workout.detail.notFound')} cta={{ title: t('common.back'), onPress: () => router.back() }} />
      </Screen>
    );
  }

  const specW = format === 'story' ? 270 : 300;
  const previewW = Math.min(specW, ((winH * 0.55) * SHARE_W) / layout.height);
  const toggleRows = [
    { key: 'title' as const, label: t('workout.share.showTitle') },
    { key: 'duration' as const, label: t('workout.share.showDuration') },
    { key: 'volume' as const, label: t('workout.share.showVolume') },
    { key: 'records' as const, label: t('workout.share.showRecords') },
    { key: 'exercises' as const, label: t('workout.share.showTopExercises') },
  ];

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="x" label={t('common.close')} size={44} onPress={() => router.back()} />
        <Text variant="headline">{t('workout.share.title')}</Text>
        <View style={styles.headerSpacer} />
      </View>
      <SegmentedControl options={[{ key: 'story', label: t('workout.share.formatStory') }, { key: 'post', label: t('workout.share.formatPost') }]} value={format} onChange={(k) => setFormat(k as ShareFormat)} />
      <View style={styles.preview}>
        {capturing ? <ActivityIndicator /> : null}
        <ShareCard layout={layout} data={source.data} photoUri={source.photoUri} width={previewW} overflowLabel={(c) => t('routines.share.more', { count: c })} watermark={t('workout.share.watermark')} />
      </View>
      <Text variant="micro" tone="t3">{t('workout.share.background')}</Text>
      <View style={styles.row}>
        <Chip label={t('workout.share.bgBlack')} selected={background === 'black'} onPress={() => setBackground('black')} />
        <Chip label={t('workout.share.bgGradient')} selected={background === 'gradient'} onPress={() => setBackground('gradient')} />
        {source.data.hasPhoto ? <Chip label={t('workout.share.bgPhoto')} selected={background === 'photo'} onPress={() => setBackground('photo')} /> : null}
      </View>
      <Text variant="micro" tone="t3">{t('workout.share.showSection')}</Text>
      {toggleRows.map((row) => (
        <Toggle key={row.key} label={row.label} value={flags[row.key]} onValueChange={(v) => setFlags((f) => ({ ...f, [row.key]: v }))} />
      ))}
      <View style={styles.buttons}>
        <Button title={t('workout.share.shareSheet')} variant="primary" size="lg" disabled={capturing != null} onPress={() => setCapturing('share')} />
        <Button title={t('workout.share.saveImage')} variant="secondary" size="md" disabled={capturing != null} onPress={() => setCapturing('save')} />
        {!instagramAvailable ? null : (
          <Button title={t('workout.share.instagram')} variant="secondary" size="md" disabled={capturing != null} onPress={() => setCapturing('instagram')} />
        )}
      </View>
      {!showStravaPrompt ? null : (
        <StravaPrompt
          onConnect={() => {
            // Proposed once, never again — even when leaving for the settings (spec 16.9).
            setSettings({ stravaPromptShown: true });
            router.push('/settings/integrations');
          }}
          onLater={() => setSettings({ stravaPromptShown: true })}
        />
      )}
      {capturing ? (
        <View style={styles.exportShot}>
          <ShareCard ref={exportRef} layout={layout} data={source.data} photoUri={source.photoUri} width={SHARE_W} overflowLabel={(c) => t('routines.share.more', { count: c })} watermark={t('workout.share.watermark')} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerSpacer: { width: 44 },
  preview: { alignItems: 'center', gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' },
  buttons: { gap: space.sm, marginTop: space.md },
  exportShot: { position: 'absolute', top: 0, left: -12000 },
});
