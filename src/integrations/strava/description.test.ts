// Strava description builder (spec 16.3, ticket T-101): exact shape of the
// spec example, lb variant, records-first ordering, 5 + "+ N autres", no
// Records line at 0, duration and bodyweight line formats.

import { describe, expect, test } from 'bun:test';

import { buildDescription, type DescriptionInput } from './description';

/** Narrow no-break space (U+202F) used by formatNumber for fr grouping. */
const NNBSP = ' ';

function specExample(): DescriptionInput {
  return {
    title: 'Push A',
    durationS: 4320,
    volumeKg: 12450,
    setCount: 24,
    records: [{ exerciseName: 'Développé couché', kind: 'max_weight', value: 102.5 }],
    exercises: [
      { name: 'Développé couché', workingSets: 4, topWeightKg: 82.5, measureType: 'weight_reps' },
      { name: 'Dips lestés', workingSets: 3, topWeightKg: 20, measureType: 'reps' },
      { name: 'Élévations lat.', workingSets: 3, topWeightKg: 12, measureType: 'weight_reps' },
      { name: 'Extensions poulie', workingSets: 3, topWeightKg: 25, measureType: 'weight_reps' },
    ],
  };
}

describe('buildDescription', () => {
  test('spec 16.3 example (kg)', () => {
    const out = buildDescription(specExample(), 'kg', 'fr');
    const pad = (name: string) => name.padEnd(17);
    const expected = [
      'Push A · 1 h 12',
      '',
      `Volume    12${NNBSP}450 kg`,
      'Séries    24',
      'Records   1 🏆',
      '',
      `${pad('Développé couché')}  4 × 82,5 kg   🏆 1RM 102,5 kg`,
      `${pad('Dips lestés')}  3 × +20 kg`,
      `${pad('Élévations lat.')}  3 × 12 kg`,
      `${pad('Extensions poulie')}  3 × 25 kg`,
      '',
      'via PRSET',
    ].join('\n');
    expect(out).toBe(expected);
  });

  test('lb variant converts every weight', () => {
    const out = buildDescription(specExample(), 'lb', 'fr');
    expect(out).toContain('Push A · 1 h 12');
    expect(out).toContain('lb');
    expect(out).not.toContain('kg');
    expect(out).toContain('via PRSET');
  });

  test('english labels', () => {
    const out = buildDescription({ ...specExample(), records: [] }, 'kg', 'en');
    expect(out).toContain('Push A · 1h 12m');
    expect(out).toContain('Sets      24');
    expect(out).not.toContain('Records');
  });

  test('exercises holding a record come first', () => {
    const input = specExample();
    input.records = [{ exerciseName: 'Extensions poulie', kind: 'e1rm', value: 30 }];
    const out = buildDescription(input, 'kg', 'fr');
    const body = out.split('\n').slice(6, 10);
    expect(body[0]!.startsWith('Extensions poulie')).toBe(true);
    expect(body[0]).toContain('🏆 1RM 30 kg');
  });

  test('7 exercises render 5 lines plus "+ 2 autres"', () => {
    const input = specExample();
    input.exercises.push(
      { name: 'Squat', workingSets: 5, topWeightKg: 100, measureType: 'weight_reps' },
      { name: 'Gainage', workingSets: 3, topWeightKg: null, topDurationS: 60, measureType: 'duration' },
      { name: 'Curl', workingSets: 3, topWeightKg: 15, measureType: 'weight_reps' },
    );
    const out = buildDescription(input, 'kg', 'fr');
    expect(out).toContain('+ 2 autres');
    expect(out).toContain('Squat');
    expect(out).not.toContain('Gainage');
    expect(out).not.toContain('Curl');
  });

  test('duration exercises render "3 × 1:00"', () => {
    const out = buildDescription(
      {
        title: 'Core',
        durationS: 600,
        volumeKg: 0,
        setCount: 3,
        records: [],
        exercises: [{ name: 'Gainage', workingSets: 3, topWeightKg: null, topDurationS: 60, measureType: 'duration' }],
      },
      'kg',
      'fr',
    );
    const line = out.split('\n').find((l) => l.startsWith('Gainage'));
    expect(line).toContain('3 × 1:00');
  });

  test('bodyweight with added weight renders "+20 kg"', () => {
    const out = buildDescription(
      {
        title: 'Pull',
        durationS: 3600,
        volumeKg: 480,
        setCount: 4,
        records: [],
        exercises: [{ name: 'Dips lestés', workingSets: 4, topWeightKg: 20, measureType: 'reps' }],
      },
      'kg',
      'fr',
    );
    expect(out).toContain('4 × +20 kg');
  });

  test('no URL, no markdown', () => {
    const out = buildDescription(specExample(), 'kg', 'fr');
    expect(out).not.toMatch(/https?:\/\//);
    expect(out).not.toContain('[');
    expect(out).not.toContain('*');
  });
});
