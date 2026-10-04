// Coverage ratchet. Reads the lcov report written by `bun test --coverage`
// and fails when line or function coverage falls under a floor.
//
// Why a script: bun's own `coverageThreshold` applies to every file
// separately, so one thin wrapper around a native module (untestable under
// bun by design) fails the run. What matters here is the logic folders, so
// the floors are per folder plus one for the whole project.
//
// The floors are a ratchet: two points under the measured value when they
// were last set, raised when coverage rises, never lowered. To raise them,
// run `bun run check`, read the table this script prints, edit FLOORS.
//
//   bun test --coverage && bun run scripts/check-coverage.ts

import { existsSync, readFileSync } from 'node:fs';

interface Floor {
  /** Path prefix of the files counted; '' is the whole project. */
  prefix: string;
  /** Minimum share of lines executed, in percent. */
  lines: number;
  /** Minimum share of functions called, in percent. */
  functions: number;
}

// Measured on 2026-10-04 (ticket M-003): whole project 83.6 / 82.9, domain
// 95.1 / 95.9, repositories 96.3 / 95.0, stores 72.1 / 77.2 (lines / functions).
const FLOORS: Floor[] = [
  { prefix: '', lines: 81.6, functions: 80.9 },
  { prefix: 'src/domain/', lines: 93.1, functions: 93.9 },
  { prefix: 'src/db/repo/', lines: 94.3, functions: 93.0 },
  { prefix: 'src/store/', lines: 70.1, functions: 75.2 },
];

const REPORT = 'coverage/lcov.info';

interface FileCoverage {
  file: string;
  linesFound: number;
  linesHit: number;
  functionsFound: number;
  functionsHit: number;
}

/** One entry per source file of an lcov report. */
export function parseLcov(text: string): FileCoverage[] {
  const files: FileCoverage[] = [];
  let current: FileCoverage | null = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('SF:')) current = { file: line.slice(3), linesFound: 0, linesHit: 0, functionsFound: 0, functionsHit: 0 };
    else if (!current) continue;
    else if (line.startsWith('LF:')) current.linesFound = Number(line.slice(3));
    else if (line.startsWith('LH:')) current.linesHit = Number(line.slice(3));
    else if (line.startsWith('FNF:')) current.functionsFound = Number(line.slice(4));
    else if (line.startsWith('FNH:')) current.functionsHit = Number(line.slice(4));
    else if (line === 'end_of_record') {
      files.push(current);
      current = null;
    }
  }
  return files;
}

/** Line and function coverage, in percent, of the files under a path prefix. */
export function coverageOf(files: FileCoverage[], prefix: string): { lines: number; functions: number; count: number } {
  const scope = files.filter((f) => f.file.startsWith(prefix));
  const sum = (pick: (f: FileCoverage) => number) => scope.reduce((total, f) => total + pick(f), 0);
  const percent = (hit: number, found: number) => (found === 0 ? 100 : (100 * hit) / found);
  return {
    lines: percent(sum((f) => f.linesHit), sum((f) => f.linesFound)),
    functions: percent(sum((f) => f.functionsHit), sum((f) => f.functionsFound)),
    count: scope.length,
  };
}

function main(): void {
  if (!existsSync(REPORT)) {
    console.error(`coverage: ${REPORT} not found — run \`bun test --coverage\` first.`);
    process.exit(1);
  }
  const files = parseLcov(readFileSync(REPORT, 'utf8'));
  let failed = false;
  console.log('coverage (floor in brackets)');
  for (const floor of FLOORS) {
    const got = coverageOf(files, floor.prefix);
    const ok = got.lines >= floor.lines && got.functions >= floor.functions;
    if (!ok) failed = true;
    const name = (floor.prefix || 'whole project').padEnd(14);
    console.log(
      `  ${ok ? 'ok  ' : 'FAIL'} ${name} lines ${got.lines.toFixed(1)} % [${floor.lines}]  functions ${got.functions.toFixed(1)} % [${floor.functions}]  (${got.count} files)`,
    );
  }
  if (failed) {
    console.error('coverage: under a floor. Add tests for what you changed; do not lower the floor.');
    process.exit(1);
  }
}

if (import.meta.main) main();
