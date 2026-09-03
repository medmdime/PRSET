// B7 comparator (spec 07.7, T-061): side-by-side slider, delta, watermarked export.
// Photos stay on device; only an explicit export writes a PNG to the library.

import { useLocalSearchParams, useRouter } from 'expo-router';
import * as MediaLibrary from 'expo-media-library';
import React, { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { isNull } from 'drizzle-orm';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';

import { CompareSlider } from '@/components/body/CompareSlider';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { db } from '@/db/client';
import { progressPhotos, type ProgressPhoto } from '@/db/schema';
import { formatNumber, kgToUnit } from '@/domain/calc';
import { compareDelta, orderForCompare } from '@/domain/photos';
import { useLocale } from '@/lib/locale';
import { captureShareImage, shareImage } from '@/share/export';
import { confirm } from '@/store/dialog';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';

function chipLabel(photo: ProgressPhoto, weightUnit: 'kg' | 'lb', locale: 'fr' | 'en'): string {
  const date = format(new Date(photo.takenAt), 'd MMM', { locale: locale === 'en' ? enUS : fr });
  if (photo.weightKg == null) return date;
  return `${date} · ${formatNumber(kgToUnit(photo.weightKg, weightUnit), locale, 1)} ${weightUnit}`;
}

export default function CompareScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const params = useLocalSearchParams<{ a: string; b: string }>();
  const weightUnit = useSettings((s) => s.weightUnit);
  const watermark = useSettings((s) => s.photoWatermark);
  const setSettings = useSettings((s) => s.set);
  const exportRef = useRef<View>(null);
  const [swapped, setSwapped] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data } = useLiveQuery(db.select().from(progressPhotos).where(isNull(progressPhotos.deletedAt)));
  const pair = useMemo(() => {
    const all = (data ?? []) as ProgressPhoto[];
    const pa = all.find((p) => p.id === params.a);
    const pb = all.find((p) => p.id === params.b);
    if (!pa || !pb) return null;
    const [older, newer] = orderForCompare(pa, pb);
    return { older, newer };
  }, [data, params.a, params.b]);

  if (!pair) {
    return (
      <Screen>
        <EmptyState title={t('photos.compareTitle')} cta={{ title: t('common.back'), onPress: () => router.back() }} />
      </Screen>
    );
  }

  const left = swapped ? pair.newer : pair.older;
  const right = swapped ? pair.older : pair.newer;
  const delta = compareDelta(pair.older, pair.newer);
  const signed = delta.deltaKg != null ? `${delta.deltaKg >= 0 ? '+' : ''}${formatNumber(kgToUnit(delta.deltaKg, weightUnit), locale, 1)} ${weightUnit}` : '—';

  const onExport = () => {
    if (exporting) return;
    setExporting(true);
    void (async () => {
      try {
        const uri = await captureShareImage(exportRef);
        const current = await MediaLibrary.getPermissionsAsync();
        let granted = current.status === 'granted';
        if (!granted) {
          const ok = await confirm({
            title: t('permissions.photos.title'),
            body: t('permissions.photos.body'),
            confirmLabel: t('permissions.photos.cta'),
            cancelLabel: t('common.later'),
          });
          if (ok) granted = (await MediaLibrary.requestPermissionsAsync(true)).status === 'granted';
        }
        if (!granted) {
          showToast({ message: t('workout.share.permissionDenied') });
          return;
        }
        await MediaLibrary.saveToLibraryAsync(uri);
        await shareImage(uri, t('photos.compareTitle'));
        showToast({ message: t('photos.exported') });
      } catch {
        showToast({ message: t('photos.exportError') });
      } finally {
        setExporting(false);
      }
    })();
  };

  return (
    <Screen>
      <View style={styles.header}>
        <IconButton icon="close" label={t('common.close')} size={44} onPress={() => router.back()} />
        <Text variant="headline">{t('photos.compareTitle')}</Text>
        <Button title={t('photos.export')} variant="ghost" size="sm" disabled={exporting} onPress={onExport} />
      </View>
      {exporting ? <ActivityIndicator /> : null}
      <CompareSlider ref={exportRef} left={left} right={right} leftLabel={chipLabel(left, weightUnit, locale)} rightLabel={chipLabel(right, weightUnit, locale)} watermark={watermark} />
      <Text variant="caption" tone="t3" align="center">
        {t('photos.compareDelta', { delta: signed, days: delta.days })}
      </Text>
      {pair.older.pose !== pair.newer.pose ? (
        <Text variant="caption" tone="t3" align="center">
          {t('photos.poseMismatch')}
        </Text>
      ) : null}
      <Button title={t('photos.swap')} variant="ghost" size="sm" onPress={() => setSwapped((v) => !v)} />
      <Toggle label={t('photos.watermark')} value={watermark} onValueChange={(v) => setSettings({ photoWatermark: v })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
