import { describe, expect, test } from 'bun:test';

import { buildExerciseRowA11y } from './row-a11y';

describe('buildExerciseRowA11y', () => {
  test('base label only', () => {
    expect(buildExerciseRowA11y({ base: 'Développé couché, pectoraux, barre' })).toBe('Développé couché, pectoraux, barre');
  });
  test('appends the custom suffix for personal exercises', () => {
    expect(
      buildExerciseRowA11y({ base: 'Dips, pectoraux, poids du corps', customSuffix: 'exercice perso' }),
    ).toBe('Dips, pectoraux, poids du corps, exercice perso');
  });
  test('appends the selection position when selected', () => {
    expect(
      buildExerciseRowA11y({
        base: 'Squat, jambes, barre',
        selectedSuffix: 'sélectionné en position 2',
      }),
    ).toBe('Squat, jambes, barre, sélectionné en position 2');
  });
  test('custom + selected combine in order', () => {
    expect(
      buildExerciseRowA11y({
        base: 'Tractions, dos, poids du corps',
        customSuffix: 'exercice perso',
        selectedSuffix: 'sélectionné en position 1',
      }),
    ).toBe('Tractions, dos, poids du corps, exercice perso, sélectionné en position 1');
  });
});
