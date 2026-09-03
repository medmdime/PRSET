// Routine share file (spec 04 §4.5, ticket T-034) — pure, RN-free.
// A routine is exported as `<title>.prset-routine.json` (validated by
// `RoutineFileSchema`) and sent through the system share sheet. Small
// routines (< 2 KB encoded) can also travel as `prset://routine/import?d=…`.
// The exercise descriptor is embedded so a receiver without that custom
// exercise can recreate it. `bun test` runs this module directly.

import { z } from 'zod';

import type { Equipment, MeasureType, Muscle } from '@/domain/enums';
import { EQUIPMENT, MEASURE_TYPES, MUSCLES, SET_TYPES } from '@/domain/enums';
import type { RoutineTree } from '@/db/repo/routines';

/** Discriminator + version of the share payload. Bump `version` on layout change. */
export const ROUTINE_FILE_FORMAT = 'prset-routine' as const;
export const ROUTINE_FILE_VERSION = 1 as const;
export const ROUTINE_FILE_EXTENSION = '.prset-routine.json' as const;
/** « Copier le lien » is offered while the encoded link fits in this budget. */
export const MAX_LINK_BYTES = 2048 as const;

const routineFileSetSchema = z.object({
  setType: z.enum(SET_TYPES),
  targetRepsMin: z.number().nullish(),
  targetRepsMax: z.number().nullish(),
  targetWeightKg: z.number().nullish(),
  targetRpe: z.number().nullish(),
  targetDurationS: z.number().nullish(),
  targetDistanceM: z.number().nullish(),
});

const routineFileExerciseSchema = z.object({
  exerciseId: z.string().min(1),
  name: z.string().min(1),
  nameEn: z.string().nullish(),
  measureType: z.enum(MEASURE_TYPES),
  primaryMuscle: z.enum(MUSCLES),
  secondaryMuscles: z.array(z.enum(MUSCLES)).default([]),
  equipment: z.enum(EQUIPMENT),
  supersetGroup: z.number().nullish(),
  restSeconds: z.number().nullish(),
  note: z.string().nullish(),
  sets: z.array(routineFileSetSchema),
});

export const RoutineFileSchema = z.object({
  format: z.literal(ROUTINE_FILE_FORMAT),
  version: z.literal(ROUTINE_FILE_VERSION),
  exportedAt: z.number(),
  routine: z.object({
    title: z.string().min(1),
    note: z.string().nullish(),
    sharedBy: z.string().nullish(),
    exercises: z.array(routineFileExerciseSchema),
  }),
});

export type RoutineFile = z.infer<typeof RoutineFileSchema>;
export type RoutineFileExercise = z.infer<typeof routineFileExerciseSchema>;
export type RoutineFileParseResult = { ok: true; file: RoutineFile } | { ok: false; error: string };

/** What `toRoutineFile` needs to describe one exercise (catalogue or custom). */
export interface ExerciseDescriptor {
  name: string;
  nameEn?: string | null;
  measureType: MeasureType;
  primaryMuscle: Muscle;
  secondaryMuscles: Muscle[];
  equipment: Equipment;
}

export type ResolveExerciseDescriptor = (exerciseId: string) => ExerciseDescriptor | null;

/**
 * Build the share payload for a routine tree (spec 04 §4.5). Throws when an
 * exercise id cannot be resolved — the sender must be able to name everything.
 */
export function toRoutineFile(
  tree: RoutineTree,
  resolve: ResolveExerciseDescriptor,
  opts: { exportedAt?: number; sharedBy?: string } = {},
): RoutineFile {
  return {
    format: ROUTINE_FILE_FORMAT,
    version: ROUTINE_FILE_VERSION,
    exportedAt: opts.exportedAt ?? Date.now(),
    routine: {
      title: tree.title,
      note: tree.note,
      sharedBy: opts.sharedBy ?? null,
      exercises: tree.exercises.map((ex) => {
        const descriptor = resolve(ex.exerciseId);
        if (!descriptor) throw new Error(`Unknown exercise ${ex.exerciseId}`);
        return {
          exerciseId: ex.exerciseId,
          name: descriptor.name,
          nameEn: descriptor.nameEn ?? null,
          measureType: descriptor.measureType,
          primaryMuscle: descriptor.primaryMuscle,
          secondaryMuscles: descriptor.secondaryMuscles,
          equipment: descriptor.equipment,
          supersetGroup: ex.supersetGroup,
          restSeconds: ex.restSeconds,
          note: ex.note,
          sets: ex.sets.map((s) => ({
            setType: s.setType as RoutineFileExercise['sets'][number]['setType'],
            targetRepsMin: s.targetRepsMin,
            targetRepsMax: s.targetRepsMax,
            targetWeightKg: s.targetWeightKg,
            targetRpe: s.targetRpe,
            targetDurationS: s.targetDurationS,
            targetDistanceM: s.targetDistanceM,
          })),
        };
      }),
    },
  };
}

/** Validate parsed JSON (or a JSON string) against the schema. Never throws. */
export function fromRoutineFile(json: unknown): RoutineFileParseResult {
  let value: unknown = json;
  if (typeof json === 'string') {
    try {
      value = JSON.parse(json);
    } catch {
      return { ok: false, error: 'not-json' };
    }
  }
  const parsed = RoutineFileSchema.safeParse(value);
  if (!parsed.success) {
    const first = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`);
    return { ok: false, error: `invalid-schema: ${first.join('; ')}` };
  }
  return { ok: true, file: parsed.data };
}

// ── base64url (no Buffer: Hermes has none; TextEncoder/TextDecoder exist) ──

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i] ?? 0;
    const b = bytes[i + 1] ?? 0;
    const c = bytes[i + 2] ?? 0;
    const n = (a << 16) | (b << 8) | c;
    out += B64_ALPHABET[(n >> 18) & 63];
    out += B64_ALPHABET[(n >> 12) & 63];
    out += i + 1 < bytes.length ? B64_ALPHABET[(n >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64_ALPHABET[n & 63] : '=';
  }
  return out;
}

function base64ToBytes(b64: string): Uint8Array | null {
  if (b64.length % 4 === 1) return null;
  const table = new Map<string, number>([...B64_ALPHABET].map((ch, idx) => [ch, idx]));
  let pad = 0;
  if (b64.endsWith('==')) pad = 2;
  else if (b64.endsWith('=')) pad = 1;
  const body = b64.slice(0, b64.length - pad);
  for (const ch of body) if (!table.has(ch)) return null;
  const out = new Uint8Array(((b64.length / 4) | 0) * 3 - pad);
  let o = 0;
  for (let i = 0; i < b64.length; i += 4) {
    const n =
      ((table.get(b64[i] ?? '=') ?? 0) << 18) |
      ((table.get(b64[i + 1] ?? '=') ?? 0) << 12) |
      ((table.get(b64[i + 2] ?? '=') ?? 0) << 6) |
      (table.get(b64[i + 3] ?? '=') ?? 0);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

function base64UrlEncode(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function base64UrlDecode(s: string): Uint8Array | null {
  if (s.length === 0 || !/^[A-Za-z0-9\-_]*$/.test(s)) return null;
  const b64 = s.replaceAll('-', '+').replaceAll('_', '/');
  return base64ToBytes(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
}

/** Byte length of the canonical JSON payload (the < 2 KB budget counts links). */
export function routineFileJsonByteLength(file: RoutineFile): number {
  return new TextEncoder().encode(JSON.stringify(file)).length;
}

/** Full `prset://routine/import?d=…` link for a payload (no size check). */
export function encodeLink(file: RoutineFile): string {
  const bytes = new TextEncoder().encode(JSON.stringify(file));
  return `prset://routine/import?d=${base64UrlEncode(bytes)}`;
}

/** Byte length of the encoded link (UTF-8; ASCII in practice). */
export function linkByteLength(file: RoutineFile): number {
  return new TextEncoder().encode(encodeLink(file)).length;
}

/** « Copier le lien » is offered while the encoded link fits the budget. */
export function canShareAsLink(file: RoutineFile): boolean {
  return linkByteLength(file) <= MAX_LINK_BYTES;
}

/** Parse a `prset://routine/import?d=…` link back into a payload. Never throws. */
export function decodeLink(url: string): RoutineFileParseResult {
  let d: string | null = null;
  try {
    d = new URL(url).searchParams.get('d');
  } catch {
    return { ok: false, error: 'not-a-url' };
  }
  if (!d) return { ok: false, error: 'missing-d' };
  const bytes = base64UrlDecode(d);
  if (!bytes) return { ok: false, error: 'not-base64url' };
  let text: string;
  try {
    text = new TextDecoder().decode(bytes);
  } catch {
    return { ok: false, error: 'not-utf8' };
  }
  return fromRoutineFile(text);
}

/** `<title>.prset-routine.json`, stripped of characters Files/Mail dislike. */
export function sanitizeRoutineFileName(title: string): string {
  const base = title
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, '-')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return `${base.length > 0 ? base : 'routine'}${ROUTINE_FILE_EXTENSION}`;
}
