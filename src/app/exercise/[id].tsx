import React from 'react';
import { useTranslation } from 'react-i18next';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ExercisePageContent } from '@/components/exercises/page/ExercisePageContent';
import { useExerciseIndex } from '@/hooks/use-exercise-index';

export default function ExercisePage() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id as string;
  const { index, isReady } = useExerciseIndex();
  const view = index.find((v) => v.id === id) ?? null;

  if (!isReady || !view) {
    return (
      <Screen title={t('common.error')}>
        <Text>{isReady ? t('exercises.page.notFound') : t('common.loading')}</Text>
        {isReady ? <Button title={t('common.back')} variant="ghost" onPress={() => router.back()} /> : null}
      </Screen>
    );
  }

  return (
    <Screen title={view.name}>
      <ExercisePageContent id={id} />
    </Screen>
  );
}
