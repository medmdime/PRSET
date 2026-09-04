// Accessibility effective-state helper (screen spec 08 §S4).
//
// Each a11y flag has two sources: the OS switch and the manual opt-in in
// Appearance (for users whose OS has no such switch). The UI must show both
// the system state and the effective state, so an active manual switch never
// reads « Système : Désactivé » alone.

/** Effective a11y flag: the OS switch OR the manual opt-in (spec 08 §S4). */
export function effectiveA11y(system: boolean, manual: boolean): boolean {
  return system || manual;
}
