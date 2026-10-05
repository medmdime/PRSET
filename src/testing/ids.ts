// Test IDs: the one registry of `testID` values used by the app and by the
// end-to-end flows in `.maestro/`. Selectors must survive a language switch and
// a copy change, so flows never match on text.
//
// Rules (enforced by `ids.test.ts` and by ESLint):
// - kebab-case, unique across the whole tree;
// - a screen never writes a string literal in a `testID` attribute — it reads
//   one from here;
// - repeated elements get a builder that takes the indexes a flow can know in
//   advance (position on screen), never a database id.

export const ids = {
  tabs: {
    profile: 'tab-profile',
    history: 'tab-history',
    workout: 'tab-workout',
    exercises: 'tab-exercises',
    support: 'tab-support',
  },
  workoutTab: {
    startEmpty: 'workout-start-empty',
    routines: 'workout-routines',
  },
  routines: {
    create: 'routines-create',
  },
  toast: {
    root: 'toast',
    action: 'toast-action',
  },
  sheet: {
    close: 'sheet-close',
    /** The ⋯ menu on the right of a sheet header (workout, routine, exercise). */
    menu: 'sheet-menu',
    /** The confirming action on the right of an editor sheet. */
    save: 'sheet-save',
    cancel: 'sheet-cancel',
  },
  keyboard: {
    root: 'keyboard',
    dismiss: 'keyboard-dismiss',
    next: 'keyboard-next',
    /** The value being typed, between − and +. */
    value: 'keyboard-value',
    /** One key: a digit, `comma` or `back`. */
    key: (key: string) => `keyboard-key-${key === ',' ? 'comma' : key}`,
  },
  session: {
    sheet: 'session-sheet',
    bar: 'session-bar',
    finish: 'session-finish',
    timer: 'session-timer',
    addExercises: 'session-add-exercises',
    cancel: 'session-cancel',
  },
  /** One exercise block of the session, by position (0-based). */
  block: (block: number) => ({
    root: `block-${block}`,
    title: `block-${block}-title`,
    menu: `block-${block}-menu`,
    addSet: `block-${block}-add-set`,
  }),
  /** One set row of the session, by block and set position (0-based). */
  setRow: (block: number, set: number) => ({
    root: `set-${block}-${set}`,
    type: `set-${block}-${set}-type`,
    weight: `set-${block}-${set}-weight`,
    reps: `set-${block}-${set}-reps`,
    duration: `set-${block}-${set}-duration`,
    distance: `set-${block}-${set}-distance`,
    check: `set-${block}-${set}-check`,
  }),
} as const;

/** Suffix helper for kit components that render several touch targets from one `testID`. */
export function subId(base: string | undefined, part: string): string | undefined {
  return base ? `${base}-${part}` : undefined;
}
