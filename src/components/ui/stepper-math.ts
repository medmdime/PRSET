/** Pure step + clamp helper for the Stepper (spec 11). Tested in stepper-repeat.test.ts. */
export function nextValue(current: number, step: number, min?: number, max?: number): number {
  let c = current + step;
  if (min != null) c = Math.max(min, c);
  if (max != null) c = Math.min(max, c);
  return c;
}
