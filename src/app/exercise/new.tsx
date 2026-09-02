import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { createCustomExercise } from '@/db/repo/exercises';
import { db } from '@/db/client';
import { showToast } from '@/store/toast';

export default function NewExercise() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ name?: string }>();
  const [name, setName] = useState((params.name as string) ?? '');

  return (
    <Screen title={t('exercises.form.newTitle')}>
      <Field label={t('exercises.form.name')} value={name} onChangeText={setName} placeholder={t('exercises.form.namePlaceholder')} />
      <Text variant="caption" tone="t3">
        {t('exercises.form.duplicateHint')}
      </Text>
      <Button
        title={t('common.save')}
        onPress={() => {
          if (!name.trim()) return;
          createCustomExercise(db as unknown as import('@/db/types').AppDb, {
            name: name.trim(),
            measureType: 'weight_reps',
            primaryMuscle: 'pectoraux',
            equipment: 'barre',
          });
          showToast({ message: t('exercises.form.toastSaved') });
          router.back();
        }}
      />
    </Screen>
  );
}
