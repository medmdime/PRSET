// Share-image layout maths (spec 03 §3.11, ticket T-023).
// Pure: positions/sizes for the title, stat chips, records, exercise lines
// and wordmark on a 1080-wide canvas. Tested in template.test.ts.

export type ShareFormat = 'story' | 'post';
export type ShareBackground = 'black' | 'gradient' | 'photo';

export interface ShareOptions {
  background: ShareBackground;
  showTitle: boolean;
  showDuration: boolean;
  showVolume: boolean;
  showRecords: boolean;
  showExercises: boolean;
}

export interface ShareRecordLine {
  exerciseName: string;
  label: string;
}

export interface ShareExerciseLine {
  name: string;
  detail: string;
}

export interface ShareData {
  title: string;
  durationLabel: string;
  volumeLabel: string;
  records: ShareRecordLine[];
  exercises: ShareExerciseLine[];
  hasPhoto: boolean;
}

export type ShareBlockKind = 'title' | 'stats' | 'records' | 'exercises' | 'wordmark';

export interface ShareBlock {
  kind: ShareBlockKind;
  x: number;
  y: number;
  w: number;
  h: number;
  fontSize: number;
  /** Rendered text lines (title block, stat chips, wordmark). */
  lines: string[];
  /** Rows to render from data (records / exercises blocks). */
  count: number;
  /** Exercises beyond `count` ("+ n autres"). */
  overflowCount: number;
}

export interface ShareLayout {
  format: ShareFormat;
  background: ShareBackground;
  width: number;
  height: number;
  blocks: ShareBlock[];
}

/** Canvas width in px — both templates are 1080 wide. */
export const SHARE_W = 1080;
/** Story 9:16 export size. */
export const SHARE_STORY_H = 1920;
/** Post 1:1 export size. */
export const SHARE_POST_H = 1080;
/** Instagram UI keep-out: story top 250 / bottom 300, post 80 margins. */
export const SAFE_STORY_TOP = 250;
export const SAFE_STORY_BOTTOM = 300;
export const SAFE_POST_MARGIN = 80;
/** Content inset (px at 1080 width). */
export const CONTENT_X = 80;
/** Max exercise rows before the "+ n autres" truncation line. */
export const MAX_EXERCISE_ROWS = 3;

const TITLE_MAX_CHARS = 24;
const TITLE_MAX_LINES = 3;
const TITLE_LINE_H = 100;
const TITLE_FONT = 84;
const STATS_H = 132;
const STATS_FONT = 44;
const RECORD_ROW_H = 116;
const RECORD_GAP = 16;
const RECORD_FONT = 44;
const EXERCISE_ROW_H = 96;
const EXERCISE_GAP = 8;
const OVERFLOW_H = 88;
const OVERFLOW_FONT = 40;
const WORDMARK_H = 56;
const WORDMARK_FONT = 44;
const BLOCK_GAP = 48;

/**
 * Greedy word wrap capped at `maxLines`; the last line gets an ellipsis
 * when text remains (spec 03 §3.11: long titles wrap, never overflow).
 */
export function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let current = '';
  let index = 0;
  while (index < words.length && lines.length < maxLines) {
    const word = words[index]!;
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars || !current) {
      current = next.length <= maxChars ? next : word.slice(0, maxChars);
      index += 1;
      if (index >= words.length && lines.length < maxLines) {
        lines.push(current);
        current = '';
      }
    } else {
      lines.push(current);
      current = '';
    }
  }
  if (current) lines.push(current);
  const truncated = index < words.length;
  if (truncated && lines.length > 0) {
    const last = lines[lines.length - 1]!;
    lines[lines.length - 1] = `${last.slice(0, Math.max(0, maxChars - 1))}…`;
  }
  return lines.slice(0, maxLines);
}

/** Top-N exercises plus the overflow count for the "+ n autres" line. */
export function visibleExercises(
  exercises: ShareExerciseLine[],
  limit: number = MAX_EXERCISE_ROWS,
): { shown: ShareExerciseLine[]; overflow: number } {
  return { shown: exercises.slice(0, limit), overflow: Math.max(0, exercises.length - limit) };
}

/** Effective background: "photo" falls back to black without a photo. */
export function effectiveBackground(options: ShareOptions, data: ShareData): ShareBackground {
  if (options.background === 'photo' && !data.hasPhoto) return 'black';
  return options.background;
}

/**
 * Block geometry for a 1080-wide canvas (spec 03 §3.11 safe areas).
 * Exercise rows shrink to fit the safe area; records are always fully shown.
 */
export function layoutShare(format: ShareFormat, options: ShareOptions, data: ShareData): ShareLayout {
  const width = SHARE_W;
  const height = format === 'story' ? SHARE_STORY_H : SHARE_POST_H;
  const safeTop = format === 'story' ? SAFE_STORY_TOP : SAFE_POST_MARGIN;
  const safeBottom = format === 'story' ? height - SAFE_STORY_BOTTOM : height - SAFE_POST_MARGIN;
  const contentW = width - CONTENT_X * 2;
  const blocks: ShareBlock[] = [];
  let y = safeTop;

  const push = (block: ShareBlock) => {
    blocks.push(block);
    y = block.y + block.h + BLOCK_GAP;
  };

  if (options.showTitle && data.title.trim()) {
    const lines = wrapLines(data.title.trim(), TITLE_MAX_CHARS, TITLE_MAX_LINES);
    push({ kind: 'title', x: CONTENT_X, y, w: contentW, h: lines.length * TITLE_LINE_H, fontSize: TITLE_FONT, lines, count: lines.length, overflowCount: 0 });
  }

  const chips: string[] = [];
  if (options.showDuration && data.durationLabel) chips.push(data.durationLabel);
  if (options.showVolume && data.volumeLabel) chips.push(data.volumeLabel);
  if (chips.length > 0) {
    push({ kind: 'stats', x: CONTENT_X, y, w: contentW, h: STATS_H, fontSize: STATS_FONT, lines: chips, count: chips.length, overflowCount: 0 });
  }

  if (options.showRecords && data.records.length > 0) {
    const h = data.records.length * RECORD_ROW_H + (data.records.length - 1) * RECORD_GAP;
    push({ kind: 'records', x: CONTENT_X, y, w: contentW, h, fontSize: RECORD_FONT, lines: [], count: data.records.length, overflowCount: 0 });
  }

  if (options.showExercises && data.exercises.length > 0) {
    let shown = Math.min(MAX_EXERCISE_ROWS, data.exercises.length);
    const blockH = (n: number, overflow: boolean) => n * EXERCISE_ROW_H + (n - 1) * EXERCISE_GAP + (overflow ? OVERFLOW_H : 0);
    while (shown > 1 && y + blockH(shown, data.exercises.length > shown) > safeBottom) shown -= 1;
    const overflow = data.exercises.length - shown;
    push({
      kind: 'exercises',
      x: CONTENT_X,
      y,
      w: contentW,
      h: blockH(shown, overflow > 0),
      fontSize: OVERFLOW_FONT,
      lines: [],
      count: shown,
      overflowCount: overflow,
    });
  }

  const wordmarkY = format === 'story' ? height - 200 : height - 140;
  blocks.push({ kind: 'wordmark', x: CONTENT_X, y: wordmarkY, w: contentW, h: WORDMARK_H, fontSize: WORDMARK_FONT, lines: ['PRSET'], count: 1, overflowCount: 0 });

  return { format, background: effectiveBackground(options, data), width, height, blocks };
}
