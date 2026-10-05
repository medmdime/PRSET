/**
 * How much a short numeric text must shrink to fit a width, as a factor of
 * its font size (1 = fits as it is).
 *
 * The cells of a set compute this themselves instead of using the platform's
 * shrink-to-fit (`adjustsFontSizeToFit`): on iOS that can leave a value drawn
 * at a fraction of its size after the cell is laid out again — "62,5" became
 * unreadable once its field lost focus (M-026). A cell holds digits and a
 * separator, in a tabular face, so its width is known without measuring.
 */
export function fitScale(text: string, width: number, fontSize: number, minScale = 0.7): number {
  if (width <= 0 || fontSize <= 0) return 1;
  let ems = 0;
  for (const ch of text) ems += NARROW.includes(ch) ? NARROW_EM : WIDE_EM;
  const needed = ems * fontSize;
  if (needed <= width) return 1;
  return Math.max(minScale, Math.floor((width / needed) * 100) / 100);
}

/** Advance of a tabular digit of the app's face (Inter), in ems; letters and dashes are counted the same. */
const WIDE_EM = 0.62;
/** Advance of a separator, in ems. */
const NARROW_EM = 0.3;
const NARROW = ',.:· ';
