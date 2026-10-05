// Editing a moment one part at a time: its calendar day, or its time of day.
//
// On Android a date and a time are picked in two separate dialogs, and each
// dialog only knows its own part. These functions put the picked part back
// into the moment being edited, in the device's local time.

/** The moment with the calendar day of `picked` and the time of day of `current`. */
export function withDayOf(current: number, picked: number): number {
  const day = new Date(picked);
  const out = new Date(current);
  out.setFullYear(day.getFullYear(), day.getMonth(), day.getDate());
  return out.getTime();
}

/** The moment with the calendar day of `current` and the hour and minute of `picked`, on the minute. */
export function withTimeOf(current: number, picked: number): number {
  const time = new Date(picked);
  const out = new Date(current);
  out.setHours(time.getHours(), time.getMinutes(), 0, 0);
  return out.getTime();
}

/** `ms` kept between `min` and `max`; either bound may be absent. */
export function clampMoment(ms: number, min?: number, max?: number): number {
  let out = ms;
  if (max != null && out > max) out = max;
  if (min != null && out < min) out = min;
  return out;
}
