// Build-time only (never imported by the app): shrinks the path data of the
// bundled exercise illustrations. The upstream files carry three decimals on a
// 512 × 512 canvas; one decimal is below a device pixel at every size the app
// draws them, and saves about a third of the bytes.
//
// Rounding relative coordinates one by one would drift (thousands of segments
// per drawing), so every segment is resolved to absolute coordinates first and
// written back relative to the *rounded* current point: the error never
// exceeds half a step anywhere along the path.

type Segment = { cmd: string; args: number[] };

/** Number of arguments one segment of each command consumes. */
const ARITY: Record<string, number> = { m: 2, l: 2, h: 1, v: 1, c: 6, s: 4, q: 4, t: 2, a: 7, z: 0 };

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy;
const FLAG = /[01]/y;
const SEPARATORS = /[\s,]*/y;

/** Split path data into one segment per command repetition (implicit repeats made explicit). */
export function parsePath(d: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;
  const skip = () => {
    SEPARATORS.lastIndex = i;
    SEPARATORS.exec(d);
    i = SEPARATORS.lastIndex;
  };
  const read = (pattern: RegExp): number => {
    skip();
    pattern.lastIndex = i;
    const match = pattern.exec(d);
    if (!match) throw new Error(`invalid path data at offset ${i}`);
    i = pattern.lastIndex;
    return Number(match[0]);
  };
  let cmd = '';
  for (skip(); i < d.length; skip()) {
    const char = d.charAt(i);
    if (/[a-z]/i.test(char)) {
      if (ARITY[char.toLowerCase()] === undefined) throw new Error(`unsupported path command "${char}"`);
      cmd = char;
      i++;
      if (cmd === 'z' || cmd === 'Z') {
        segments.push({ cmd, args: [] });
        continue;
      }
    } else if (!cmd || cmd === 'z' || cmd === 'Z') {
      throw new Error(`invalid path data at offset ${i}`);
    }
    const lower = cmd.toLowerCase();
    const args: number[] = [];
    for (let n = 0; n < (ARITY[lower] ?? 0); n++) {
      // Arc flags are single digits and may be written without separators ("a5 5 0 01.5.5").
      args.push(lower === 'a' && (n === 3 || n === 4) ? read(FLAG) : read(NUMBER));
    }
    segments.push({ cmd, args });
    // After a moveto, further coordinate pairs are implicit linetos.
    if (cmd === 'm') cmd = 'l';
    else if (cmd === 'M') cmd = 'L';
  }
  return segments;
}

function format(value: number, decimals: number): string {
  const fixed = value.toFixed(decimals);
  const text = fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
  if (text === '-0') return '0';
  return text.replace(/^(-?)0\./, '$1.');
}

/** Join numbers with the fewest separators: none before a minus sign. */
function join(parts: string[]): string {
  let out = '';
  for (const part of parts) {
    if (out !== '' && !part.startsWith('-')) out += ' ';
    out += part;
  }
  return out;
}

/**
 * Every point the path names — end points and Bézier control points — in
 * absolute coordinates. Their hull contains the drawing (curves stay inside
 * their control polygon), which is what the crop needs.
 */
export function pathPoints(d: string): [number, number][] {
  const points: [number, number][] = [];
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;
  for (const { cmd, args } of parsePath(d)) {
    const lower = cmd.toLowerCase();
    const relative = cmd === lower;
    const baseX = relative ? x : 0;
    const baseY = relative ? y : 0;
    if (lower === 'z') {
      x = startX;
      y = startY;
      continue;
    }
    if (lower === 'h') x = baseX + (args[0] ?? 0);
    else if (lower === 'v') y = baseY + (args[0] ?? 0);
    else {
      const pairs = lower === 'a' ? args.slice(5) : args;
      for (let n = 0; n < pairs.length; n += 2) {
        x = baseX + (pairs[n] ?? 0);
        y = baseY + (pairs[n + 1] ?? 0);
        points.push([x, y]);
      }
      if (lower === 'm') {
        startX = x;
        startY = y;
      }
      continue;
    }
    points.push([x, y]);
  }
  return points;
}

/**
 * Rewrite path data with `decimals` decimals, all-relative commands and no
 * accumulated rounding error; `offset` is subtracted from every coordinate
 * (the crop). The drawing is unchanged within half a step.
 */
export function optimizePath(d: string, decimals = 1, offset: { x: number; y: number } = { x: 0, y: 0 }): string {
  const step = 10 ** decimals;
  const round = (value: number) => Math.round(value * step) / step;
  // Exact position, and the position a renderer reaches by adding up what was written.
  let x = -offset.x;
  let y = -offset.y;
  let startX = x;
  let startY = y;
  let outX = 0;
  let outY = 0;
  let outStartX = 0;
  let outStartY = 0;
  let out = '';
  let previous = '';

  const emit = (cmd: string, values: number[]) => {
    const text = join(values.map((v) => format(v, decimals)));
    // A repeated command letter can be dropped, except after a moveto (a repeat would mean lineto).
    if (cmd === previous && cmd !== 'm' && cmd !== 'M') out += text.startsWith('-') ? text : ` ${text}`;
    else out += cmd + text;
    previous = cmd;
  };

  for (const { cmd, args } of parsePath(d)) {
    const lower = cmd.toLowerCase();
    const relative = cmd === lower;
    const baseX = relative ? x : -offset.x;
    const baseY = relative ? y : -offset.y;
    if (lower === 'z') {
      x = startX;
      y = startY;
      outX = outStartX;
      outY = outStartY;
      out += 'z';
      previous = 'z';
      continue;
    }
    if (lower === 'h' || lower === 'v') {
      const horizontal = lower === 'h';
      const target = (horizontal ? baseX : baseY) + (args[0] ?? 0);
      const delta = round(target - (horizontal ? outX : outY));
      if (horizontal) {
        x = target;
        outX = round(outX + delta);
      } else {
        y = target;
        outY = round(outY + delta);
      }
      emit(lower, [delta]);
      continue;
    }
    if (lower === 'a') {
      const [rx = 0, ry = 0, rotation = 0, large = 0, sweep = 0, ex = 0, ey = 0] = args;
      x = baseX + ex;
      y = baseY + ey;
      const dx = round(x - outX);
      const dy = round(y - outY);
      outX = round(outX + dx);
      outY = round(outY + dy);
      // Radii keep one decimal at least (a 0.4 dot must not become a zero radius), and arcs keep
      // plain separators: compact flags are the least portable corner of the grammar.
      const fine = Math.max(decimals, 1);
      const text = [format(rx, fine), format(ry, fine), format(rotation, fine), String(large), String(sweep), format(dx, decimals), format(dy, decimals)].join(' ');
      out += (previous === 'a' ? ' ' : 'a') + text;
      previous = 'a';
      continue;
    }
    // m, l, t, c, s, q: coordinate pairs, the last one being the end point.
    const values: number[] = [];
    for (let n = 0; n < args.length; n += 2) {
      const px = baseX + (args[n] ?? 0);
      const py = baseY + (args[n + 1] ?? 0);
      values.push(round(px - outX), round(py - outY));
      if (n === args.length - 2) {
        x = px;
        y = py;
      }
    }
    const endX = values[values.length - 2] ?? 0;
    const endY = values[values.length - 1] ?? 0;
    if (lower === 'm') {
      startX = x;
      startY = y;
      if (out === '') {
        // First moveto stays absolute.
        outX = round(x);
        outY = round(y);
        emit('M', [outX, outY]);
      } else {
        outX = round(outX + endX);
        outY = round(outY + endY);
        emit('m', values);
      }
      outStartX = outX;
      outStartY = outY;
      continue;
    }
    outX = round(outX + endX);
    outY = round(outY + endY);
    emit(lower, values);
  }
  return out;
}

/** The single `<path>` of an upstream illustration; throws when the file is not of that shape. */
export function illustrationPath(svg: string): { d: string; fillRule: string | null } {
  const paths = [...svg.matchAll(/<path\b[^>]*\sd="([^"]+)"[^>]*>/g)];
  const first = paths[0];
  if (paths.length !== 1 || !first) throw new Error('unexpected illustration structure');
  return { d: first[1] ?? '', fillRule: /fill-rule="([^"]+)"/.exec(first[0])?.[1] ?? null };
}

export type Crop = { x: number; y: number; size: number };

/**
 * One square crop for all the frames of an exercise (so they stay registered
 * when the app crossfades them): the hull of every frame, a margin, centred.
 * The upstream canvas leaves wide empty borders; cropping makes the figure
 * fill a 44 pt thumbnail.
 */
export function frameCrop(paths: string[], margin = 14): Crop {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const d of paths) {
    for (const [px, py] of pathPoints(d)) {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }
  }
  if (!Number.isFinite(minX)) throw new Error('empty illustration');
  const size = Math.ceil(Math.max(maxX - minX, maxY - minY) + margin * 2);
  return { x: Math.round((minX + maxX) / 2 - size / 2), y: Math.round((minY + maxY) / 2 - size / 2), size };
}

/**
 * The file the app bundles: the upstream drawing, cropped and with rounded
 * coordinates. White on transparent, as upstream — the app tints it with a
 * theme colour at display time.
 */
export function writeIllustration(path: { d: string; fillRule: string | null }, crop: Crop, decimals = 0): string {
  const d = optimizePath(path.d, decimals, crop);
  const rule = path.fillRule ? ` fill-rule="${path.fillRule}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${crop.size}" height="${crop.size}" viewBox="0 0 ${crop.size} ${crop.size}"><path fill="#fff"${rule} d="${d}"/></svg>\n`;
}
