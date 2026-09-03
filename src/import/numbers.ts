// Tolerant number parsing for CSV imports (ticket T-071 §2). Pure.
// Spreadsheets and locales disagree: "62,5" (decimal comma), "1 240.5"
// (thin-space thousands). Unparsable → null, never a throw.

/** Parse a decimal number, accepting decimal commas and space thousands separators. */
export function parseNumber(raw: unknown): number | null {
  if (raw == null) return null;
  let s = String(raw).replace(/[\s_]/g, '').trim();
  if (s === '' || s === '-' || s === '.') return null;
  if (s.includes('.') && s.includes(',')) {
    // Both separators: the LAST one is the decimal mark.
    if (s.lastIndexOf(',') > s.lastIndexOf('.')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else {
      s = s.replace(/,/g, '');
    }
  } else if (s.includes(',')) {
    s = s.replace(',', '.');
  }
  // A second comma ("1,2,3") or a trailing unit ("80kg") is not a number.
  if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

/** Parse an integer (reps, set index, superset id): truncates decimals. */
export function parseIntOrNull(raw: unknown): number | null {
  const v = parseNumber(raw);
  if (v == null) return null;
  return Math.trunc(v);
}
