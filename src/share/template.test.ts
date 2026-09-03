// Tests for the share-image layout maths (ticket T-023 acceptance).

import { describe, expect, test } from 'bun:test';

import {
  CONTENT_X,
  MAX_EXERCISE_ROWS,
  SAFE_POST_MARGIN,
  SAFE_STORY_BOTTOM,
  SAFE_STORY_TOP,
  SHARE_W,
  layoutShare,
  visibleExercises,
  wrapLines,
  type ShareData,
  type ShareOptions,
} from './template';

const allOn: ShareOptions = {
  background: 'black',
  showTitle: true,
  showDuration: true,
  showVolume: true,
  showRecords: true,
  showExercises: true,
};

const base: ShareData = {
  title: 'Séance du soir',
  durationLabel: '48 min',
  volumeLabel: '6 400 kg',
  records: [{ exerciseName: 'Développé couché', label: '100 kg' }],
  exercises: [
    { name: 'Développé couché', detail: '4 séries' },
    { name: 'Dips', detail: '3 séries' },
    { name: 'Tirage vertical', detail: '3 séries' },
  ],
  hasPhoto: false,
};

describe('layoutShare', () => {
  test('story is 1080×1920 and respects the Instagram safe areas', () => {
    const layout = layoutShare('story', allOn, base);
    expect(layout.width).toBe(SHARE_W);
    expect(layout.height).toBe(1920);
    for (const b of layout.blocks) {
      if (b.kind === 'wordmark') continue;
      expect(b.y).toBeGreaterThanOrEqual(SAFE_STORY_TOP);
      expect(b.y + b.h).toBeLessThanOrEqual(1920 - SAFE_STORY_BOTTOM);
      expect(b.x).toBe(CONTENT_X);
      expect(b.w).toBe(SHARE_W - CONTENT_X * 2);
    }
  });

  test('post is 1080×1080 with 80 px margins', () => {
    const layout = layoutShare('post', allOn, base);
    expect(layout.width).toBe(SHARE_W);
    expect(layout.height).toBe(1080);
    for (const b of layout.blocks) {
      if (b.kind === 'wordmark') continue;
      expect(b.y).toBeGreaterThanOrEqual(SAFE_POST_MARGIN);
      expect(b.y + b.h).toBeLessThanOrEqual(1080 - SAFE_POST_MARGIN);
    }
  });

  test('a 60-char title wraps on ≤ 3 lines and never overflows', () => {
    const title = 'Séance pectoraux triceps du lundi soir avec beaucoup de volume';
    expect(title.length).toBeGreaterThanOrEqual(60);
    const data: ShareData = { ...base, records: [], exercises: [] };
    for (const format of ['story', 'post'] as const) {
      const layout = layoutShare(format, allOn, { ...data, title });
      const titleBlock = layout.blocks.find((b) => b.kind === 'title')!;
      expect(titleBlock.lines.length).toBeLessThanOrEqual(3);
      expect(titleBlock.lines.join(' ').startsWith('Séance')).toBe(true);
      const safeBottom = format === 'story' ? 1920 - SAFE_STORY_BOTTOM : 1080 - SAFE_POST_MARGIN;
      expect(titleBlock.y + titleBlock.h).toBeLessThanOrEqual(safeBottom);
    }
  });

  test('8 exercises truncate to Top 3 with a "+ n autres" overflow', () => {
    const exercises = Array.from({ length: 8 }, (_, i) => ({ name: `Exercice ${i + 1}`, detail: `${i + 1} séries` }));
    const { shown, overflow } = visibleExercises(exercises);
    expect(shown).toHaveLength(MAX_EXERCISE_ROWS);
    expect(overflow).toBe(5);
    const layout = layoutShare('story', allOn, { ...base, title: 'Push', records: [], exercises });
    const block = layout.blocks.find((b) => b.kind === 'exercises')!;
    expect(block.count).toBeLessThanOrEqual(MAX_EXERCISE_ROWS);
    expect(block.overflowCount).toBe(exercises.length - block.count);
    expect(block.y + block.h).toBeLessThanOrEqual(1920 - SAFE_STORY_BOTTOM);
  });

  test('toggles hide their blocks', () => {
    const layout = layoutShare('story', { ...allOn, showTitle: false, showDuration: false, showVolume: false, showRecords: false, showExercises: false }, base);
    expect(layout.blocks.map((b) => b.kind)).toEqual(['wordmark']);
  });

  test('photo background falls back to black without a photo', () => {
    expect(layoutShare('story', { ...allOn, background: 'photo' }, base).background).toBe('black');
    expect(layoutShare('story', { ...allOn, background: 'photo' }, { ...base, hasPhoto: true }).background).toBe('photo');
  });

  test('records come before exercises in block order', () => {
    const layout = layoutShare('story', allOn, base);
    const kinds = layout.blocks.map((b) => b.kind);
    expect(kinds.indexOf('records')).toBeLessThan(kinds.indexOf('exercises'));
  });
});

describe('wrapLines', () => {
  test('short text stays on one line', () => {
    expect(wrapLines('Push day', 24, 3)).toEqual(['Push day']);
  });

  test('long text wraps and truncates with an ellipsis', () => {
    const lines = wrapLines('un deux trois quatre cinq six sept huit neuf dix onze douze', 10, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]!.endsWith('…')).toBe(true);
  });
});
