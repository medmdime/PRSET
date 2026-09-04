// Timer end sound preview (spec 08 §S3). Pure.
//
// The app has no audio dependency (docs/STACK.md), so the settings sound
// picker previews each choice with a distinct vibration pattern + haptic.
// The real timer end goes through expo-notifications (`sound` flag).

import type { TimerSoundName } from '@/store/settings';

export interface TimerSoundPreview {
  /** Vibration pattern passed to `Vibration.vibrate()` (wait, duration, …). */
  pattern: number[];
  /** Haptic played on the same frame as the visual selection (spec 11.8). */
  haptic: 'success' | 'medium' | 'selection';
}

/** Distinct vibration preview per timer sound name (spec 08 §S3). */
export function timerSoundPreview(name: TimerSoundName): TimerSoundPreview {
  switch (name) {
    case 'bell':
      return { pattern: [0, 400], haptic: 'success' };
    case 'beep':
      return { pattern: [0, 120], haptic: 'medium' };
    case 'clack':
      return { pattern: [0, 80, 80, 80], haptic: 'selection' };
  }
}
