import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import type { ExerciseView } from '@/catalog/types';
import { visibleChips } from '@/import/mapping';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/**
 * One ambiguous foreign name (screen spec I4): the top suggestion is
 * pre-filled, chips offer the other candidates, and the two buttons open
 * the exercise picker or create a custom exercise.
 */
export function MappingCard({
  foreignName,
  suggestions,
  chosenId,
  onChooseSuggestion,
  onChooseExercise,
  onCreateCustom,
}: {
  foreignName: string;
  suggestions: ExerciseView[];
  chosenId: string | null;
  onChooseSuggestion: (id: string) => void;
  onChooseExercise: () => void;
  onCreateCustom: () => void;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const chosen = suggestions.find((s) => s.id === chosenId) ?? null;
  const chips = visibleChips(suggestions, chosenId);
  return (
    <Card>
      <Text variant="headline">{foreignName}</Text>
      {chosen ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('import.mapping.suggestion', { name: chosen.name })}
          onPress={() => onChooseSuggestion(chosen.id)}
          style={styles.suggestion}
        >
          <Text variant="body" tone="success">
            {t('import.mapping.suggestion', { name: chosen.name })} ✓
          </Text>
        </Pressable>
      ) : (
        <Text variant="bodySm" tone="t3">
          {t('import.mapping.noMatch')}
        </Text>
      )}
      {chips.length > 0 ? (
        <View style={styles.chips}>
          {chips.map((s) => {
            const active = s.id === chosenId;
            return (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={s.name}
                accessibilityState={{ selected: active }}
                onPress={() => onChooseSuggestion(s.id)}
                style={[styles.chip, { backgroundColor: c.s2, borderColor: active ? c.edge : c.line }]}
              >
                <Text variant="bodySm">{s.name}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      <View style={styles.actions}>
        <Button title={t('import.mapping.choose')} variant="secondary" size="sm" onPress={onChooseExercise} />
        <Button title={t('import.mapping.create')} variant="ghost" size="sm" onPress={onCreateCustom} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  suggestion: { minHeight: 44, justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  actions: { flexDirection: 'row', gap: space.sm, marginTop: space.md },
});
