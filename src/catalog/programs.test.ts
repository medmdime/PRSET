import { describe, expect, test } from 'bun:test';

import { getCatalogExercise } from './index';
import programsJson from './programs.json';
import { ProgramsFileSchema, filterPrograms, programs, suggestPrograms } from './programs';

describe('programs.json (spec 04.4)', () => {
  test('validates against the schema', () => {
    const parsed = ProgramsFileSchema.safeParse(programsJson);
    expect(parsed.success).toBe(true);
  });

  test('ships the 7 official programs with unique ids', () => {
    expect(programs.length).toBe(7);
    expect(new Set(programs.map((p) => p.id)).size).toBe(7);
    const ids = programs.map((p) => p.id);
    for (const id of ['debutant-full-body-3j', 'push-pull-legs-6j', 'upper-lower-4j', 'force-5x5', 'halteres-maison', 'sans-materiel', 'seche-express-30']) {
      expect(ids).toContain(id);
    }
  });

  test('every exerciseId resolves in the catalogue', () => {
    for (const p of programs) {
      for (const r of p.routines) {
        for (const e of r.exercises) {
          expect(getCatalogExercise(e.exerciseId), `${p.id} › ${r.title} › ${e.exerciseId}`).toBeDefined();
        }
      }
    }
  });

  test('targets match the exercise measure type and ranges are coherent', () => {
    for (const p of programs) {
      for (const r of p.routines) {
        for (const e of r.exercises) {
          const ex = getCatalogExercise(e.exerciseId)!;
          for (const s of e.sets) {
            if (ex.t === 'duration' || ex.t === 'cardio') {
              expect(s.targetDurationS, `${p.id} › ${r.title} › ${e.exerciseId}`).not.toBeNull();
            } else {
              expect(s.targetRepsMin, `${p.id} › ${r.title} › ${e.exerciseId}`).not.toBeNull();
              expect(s.targetRepsMax! >= s.targetRepsMin!).toBe(true);
            }
          }
        }
      }
    }
  });

  test('program equipment covers the equipment of its exercises', () => {
    for (const p of programs) {
      for (const r of p.routines) {
        for (const e of r.exercises) {
          const ex = getCatalogExercise(e.exerciseId)!;
          expect(p.equipment, `${p.id} › ${ex.id} needs ${ex.e}`).toContain(ex.e);
        }
      }
    }
  });

  test('multi-day programs have one routine per training day (or an A/B split)', () => {
    for (const p of programs) {
      expect(p.routines.length).toBeGreaterThanOrEqual(2);
      expect(p.routines.length).toBeLessThanOrEqual(p.daysPerWeek);
    }
  });

  test('suggestPrograms ranks the onboarding match first without hiding anything', () => {
    const ranked = suggestPrograms({ level: 'beginner', goals: ['strength'], daysPerWeek: 3 });
    expect(ranked.length).toBe(programs.length);
    expect(ranked[0]!.id).toBe('force-5x5');
  });

  test('filterPrograms narrows by level and goals', () => {
    const byLevel = filterPrograms(programs, { level: 'beginner' });
    expect(byLevel.length).toBeGreaterThan(0);
    expect(byLevel.every((p) => p.level === 'beginner')).toBe(true);
    const strength = filterPrograms(programs, { goals: ['strength'] });
    expect(strength.length).toBeGreaterThan(0);
    expect(strength.every((p) => p.goals.includes('strength'))).toBe(true);
    const strict = filterPrograms(programs, { level: 'advanced', goals: ['strength'] });
    expect(strict.every((p) => p.level === 'advanced' && p.goals.includes('strength'))).toBe(true);
  });

  test('filterPrograms with equipment keeps only programs covering all of it', () => {
    const bodyweight = filterPrograms(programs, { equipment: ['poids_du_corps'] });
    expect(bodyweight.map((p) => p.id)).toContain('sans-materiel');
    expect(bodyweight.map((p) => p.id)).not.toContain('force-5x5');
    const bar = filterPrograms(programs, { equipment: ['barre'] });
    expect(bar.map((p) => p.id)).toContain('force-5x5');
    const dumbbellsOnly = filterPrograms(programs, { equipment: ['halteres', 'poids_du_corps'] });
    expect(dumbbellsOnly.map((p) => p.id)).toContain('halteres-maison');
    expect(dumbbellsOnly.every((p) => p.equipment.includes('halteres') && p.equipment.includes('poids_du_corps'))).toBe(true);
  });

  test('filterPrograms combines level, goals and equipment', () => {
    const combo = filterPrograms(programs, { level: 'beginner', goals: ['strength'], equipment: ['barre'] });
    expect(combo.map((p) => p.id)).toContain('force-5x5');
    expect(combo.every((p) => p.level === 'beginner' && p.goals.includes('strength') && p.equipment.includes('barre'))).toBe(true);
  });
});
