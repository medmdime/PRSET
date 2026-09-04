# I-004 · Haptics on every button, timer controls included

- **Status:** done
- **Epic:** E14 Device feedback round 1 (2026-09-04, evening)
- **Depends on:** —
- **Spec:** `specs/11-design-system.md` §11.7 (haptics), `.agents/skills/expo-animation/SKILL.md` (haptics section)
- **Estimate:** XS

## Goal

The rest-timer buttons (−15 s, +15 s, passer) give no haptic feedback, and buttons in general only vibrate when a
call site opts in. Every tappable control gives a light impact by default; the timer controls a medium one; a
destructive confirm keeps `rigid`; set validation keeps `success`.

## Context you need

`src/lib/haptics.ts`, `src/components/ui/Button.tsx` (`haptic` prop), `src/components/ui/IconButton.tsx`,
`src/components/ui/SegmentedControl.tsx`, `src/components/ui/Toggle.tsx`, `src/components/logger/RestTimerBanner.tsx`,
`src/components/logger/RestQuickSetSheet.tsx`, `src/components/logger/TimerRing.tsx` (if tappable).

## Implementation plan

1. `Button`: default `haptic="light"` (callers may still pass `'none'`); `IconButton`: `haptics.light()` on press;
   `SegmentedControl`/`Toggle`: `haptics.selection()` on change.
2. Rest timer: `adjust(±15)` → `haptics.medium()`, `skip()` → `haptics.rigid()`, quick-set chips → selection.
3. Do not add haptics to list rows that navigate (they scroll) — only to buttons, chips, toggles, segments.

## Acceptance criteria

- [x] `grep -n "haptics\." src/components/ui/IconButton.tsx src/components/ui/SegmentedControl.tsx src/components/ui/Toggle.tsx src/components/logger/RestTimerBanner.tsx | wc -l` ≥ 5.
- [x] `grep -n "haptic = 'light'\|haptic = \"light\"" src/components/ui/Button.tsx` = 1.
- [x] Every numbered item above is implemented, or listed in Notes with the reason it could not be.
- [x] `bun run check` passes with 0 warnings.

## Notes (filled by the implementer)

- Button default is now `haptic="light"`; IconButton routes through `src/lib/haptics` (`haptics.light()`) instead of calling expo-haptics directly.
- Toggle fires `haptics.selection()` via one `handleChange` used by both the row Pressable and the Switch; SegmentedControl already had selection, Stepper ticks already had it (covers the quick-set sheet control), so no new chips code was needed.
- RestTimerBanner: ±15 s → `haptics.medium()`, skip → `haptics.rigid()`; timer-end `medium()` unchanged. No haptics added to navigating list rows.
