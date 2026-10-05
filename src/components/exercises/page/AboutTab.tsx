import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { Silhouette } from '@/components/silhouette/Silhouette';
import { ExerciseThumb } from '@/components/exercises/ExerciseThumb';
import { illustrationSlug } from '@/lib/media';
import { getCatalogExercise, localizedSteps } from '@/catalog/index';
import type { CatalogExercise, ExerciseView } from '@/catalog/types';
import type { Muscle } from '@/domain/enums';
import { useCatalogLocale } from '@/hooks/use-exercise-index';
import { useLocale } from '@/lib/locale';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

/** Tab À propos (spec 05.2 a): silhouette, numbered steps, mistakes, alternative, custom hint. */
export function AboutTab({ view, raw, hasMedia }: { view: ExerciseView; raw: CatalogExercise | undefined; hasMedia: boolean }) {
  const { t } = useTranslation();
  const router = useRouter();
  const locale = useLocale();
  const catalogLocale = useCatalogLocale();
  // H-011 §4: the dataset instruction_steps feed the About tab when the device
  // locale matches; otherwise the FR/EN steps as before.
  const steps = localizedSteps(raw, catalogLocale, locale);
  const mistakes = raw?.mistakes ? (raw.mistakes[locale] ?? raw.mistakes.fr) : null;
  const alt = raw?.alt ? getCatalogExercise(raw.alt) : undefined;

  return (
    <View style={styles.container}>
      {/* G-067: when the header already shows the silhouette fallback (no media),
          About shows only the muscles line + steps — no second silhouette. */}
      {hasMedia ? (
        <View style={styles.silhouetteWrap}>
          <Silhouette
            primary={[view.primaryMuscle as Muscle]}
            secondary={view.secondaryMuscles as Muscle[]}
            width={160}
            onPressRegion={(m) => showToast({ message: t(`muscles.${m}`) })}
          />
        </View>
      ) : null}
      <Text variant="caption" tone="t3" align="center">
        {view.secondaryMuscles.length > 0
          ? t('exercises.page.musclesLine', { primary: t(`muscles.${view.primaryMuscle}`), secondary: view.secondaryMuscles.map((m) => t(`muscles.${m}`)).join(', ') })
          : t('exercises.page.musclesLinePrimaryOnly', { primary: t(`muscles.${view.primaryMuscle}`) })}
      </Text>
      {view.isCustom ? (
        <Text variant="caption" tone="t3" align="center">
          {t('exercises.page.customHint')}
        </Text>
      ) : null}
      {steps ? (
        <Card>
          <Text variant="micro" tone="t3">
            {t('exercises.page.stepsTitle')}
          </Text>
          {steps.map((s, i) => (
            <View key={i} style={styles.stepRow}>
              <Text variant="num" tone="t3" style={styles.stepNum}>
                {String(i + 1)}
              </Text>
              <Text variant="bodySm" style={styles.stepText}>
                {s}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}
      {mistakes ? (
        <Card>
          <Text variant="micro" tone="t3">
            {t('exercises.page.mistakesTitle')}
          </Text>
          {mistakes.map((m, i) => (
            <Text key={i} variant="bodySm" tone="t2">
              • {m}
            </Text>
          ))}
        </Card>
      ) : null}
      {alt ? (
        <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: alt.id } })}>
          <Card style={styles.altRow}>
            <ExerciseThumb name={locale === 'en' ? alt.en : alt.fr} mediaKey={alt.media} size={40} />
            <View style={styles.altText}>
              <Text variant="micro" tone="t3">
                {t('exercises.page.alternativeTitle')}
              </Text>
              <Text variant="bodySm">{locale === 'en' ? alt.en : alt.fr}</Text>
            </View>
          </Card>
        </Pressable>
      ) : null}
      {view.barKg != null ? (
        <Text variant="caption" tone="t3">
          {t('exercises.page.defaultBar', { kg: view.barKg })}
        </Text>
      ) : null}
      {/* Credit of the bundled illustration (CC BY-SA 4.0) — not for a user's own photo. */}
      {illustrationSlug(view.media) != null ? (
        <Text variant="caption" tone="t3" align="center">
          {t('exercises.page.mediaCredit')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: space.md },
  silhouetteWrap: { alignItems: 'center' },
  stepRow: { flexDirection: 'row', gap: space.sm, paddingVertical: space.xs },
  stepNum: { width: 24 },
  stepText: { flex: 1 },
  altRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  altText: { gap: space.xxs, flex: 1 },
});
