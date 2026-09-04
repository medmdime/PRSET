import { describe, expect, test } from 'bun:test';

import { timerSoundPreview } from './timer-sound';

describe('timerSoundPreview', () => {
  test('each sound has a distinct non-empty vibration pattern', () => {
    const bell = timerSoundPreview('bell');
    const beep = timerSoundPreview('beep');
    const clack = timerSoundPreview('clack');
    for (const p of [bell, beep, clack]) expect(p.pattern.length).toBeGreaterThan(0);
    expect(new Set([JSON.stringify(bell.pattern), JSON.stringify(beep.pattern), JSON.stringify(clack.pattern)]).size).toBe(3);
  });

  test('bell previews longest (timer end = success haptic)', () => {
    expect(timerSoundPreview('bell').haptic).toBe('success');
    expect(timerSoundPreview('beep').haptic).toBe('medium');
  });
});
