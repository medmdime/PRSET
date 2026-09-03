import type { Muscle } from '@/domain/enums';

export type View = 'front' | 'back';

export interface Region {
  id: string;
  muscle: Muscle;
  view: View;
  d: string;
}

export const OUTLINE: Record<View, string> = {
  front: 'M100 20 C 110 20, 120 30, 100 50 C 80 30, 90 20, 100 20 Z M 80 50 L 60 80 L 40 140 L 50 200 L 70 280 L 85 380 L 95 380 L 105 380 L 115 380 L 130 280 L 150 200 L 160 140 L 140 80 L 120 50',
  back: 'M100 20 C 110 20, 120 30, 100 50 C 80 30, 90 20, 100 20 Z M 80 50 L 60 80 L 40 140 L 50 200 L 70 280 L 85 380 L 95 380 L 105 380 L 115 380 L 130 280 L 150 200 L 160 140 L 140 80 L 120 50',
};

function r(id: string, muscle: Muscle, view: View, d: string): Region {
  return { id, muscle, view, d };
}

export const REGIONS: Region[] = [
  r('pect-left', 'pectoraux', 'front', 'M70 70 L 90 70 L 90 90 L 70 90 Z'),
  r('pect-right', 'pectoraux', 'front', 'M110 70 L 130 70 L 130 90 L 110 90 Z'),
  r('shoulder-front-left', 'epaules', 'front', 'M60 60 L 75 60 L 75 75 L 60 75 Z'),
  r('shoulder-front-right', 'epaules', 'front', 'M125 60 L 140 60 L 140 75 L 125 75 Z'),
  r('biceps-left', 'biceps', 'front', 'M55 80 L 65 80 L 65 110 L 55 110 Z'),
  r('biceps-right', 'biceps', 'front', 'M135 80 L 145 80 L 145 110 L 135 110 Z'),
  r('forearm-front-left', 'avant_bras', 'front', 'M50 110 L 60 110 L 60 140 L 50 140 Z'),
  r('forearm-front-right', 'avant_bras', 'front', 'M140 110 L 150 110 L 150 140 L 140 140 Z'),
  r('abs', 'abdominaux', 'front', 'M90 90 L 110 90 L 110 150 L 90 150 Z'),
  r('quad-left', 'quadriceps', 'front', 'M70 150 L 90 150 L 90 220 L 70 220 Z'),
  r('quad-right', 'quadriceps', 'front', 'M110 150 L 130 150 L 130 220 L 110 220 Z'),
  r('adduct-left', 'adducteurs_abducteurs', 'front', 'M90 150 L 95 150 L 95 220 L 90 220 Z'),
  r('adduct-right', 'adducteurs_abducteurs', 'front', 'M105 150 L 110 150 L 110 220 L 105 220 Z'),
  r('calf-front-left', 'mollets', 'front', 'M70 280 L 85 280 L 85 350 L 70 350 Z'),
  r('calf-front-right', 'mollets', 'front', 'M115 280 L 130 280 L 130 350 L 115 350 Z'),
  r('trap-front', 'trapezes', 'front', 'M90 50 L 110 50 L 105 65 L 95 65 Z'),
  r('trap-back', 'trapezes', 'back', 'M90 50 L 110 50 L 105 65 L 95 65 Z'),
  r('back-left', 'dos', 'back', 'M70 70 L 90 70 L 90 140 L 70 140 Z'),
  r('back-right', 'dos', 'back', 'M110 70 L 130 70 L 130 140 L 110 140 Z'),
  r('lumbar', 'lombaires', 'back', 'M90 140 L 110 140 L 110 160 L 90 160 Z'),
  r('shoulder-back-left', 'epaules', 'back', 'M60 60 L 75 60 L 75 75 L 60 75 Z'),
  r('shoulder-back-right', 'epaules', 'back', 'M125 60 L 140 60 L 140 75 L 125 75 Z'),
  r('triceps-left', 'triceps', 'back', 'M55 80 L 65 80 L 65 110 L 55 110 Z'),
  r('triceps-right', 'triceps', 'back', 'M135 80 L 145 80 L 145 110 L 135 110 Z'),
  r('forearm-back-left', 'avant_bras', 'back', 'M50 110 L 60 110 L 60 140 L 50 140 Z'),
  r('forearm-back-right', 'avant_bras', 'back', 'M140 110 L 150 110 L 150 140 L 140 140 Z'),
  r('glute-left', 'fessiers', 'back', 'M80 150 L 95 150 L 95 180 L 80 180 Z'),
  r('glute-right', 'fessiers', 'back', 'M105 150 L 120 150 L 120 180 L 105 180 Z'),
  r('ham-left', 'ischio_jambiers', 'back', 'M70 180 L 90 180 L 90 250 L 70 250 Z'),
  r('ham-right', 'ischio_jambiers', 'back', 'M110 180 L 130 180 L 130 250 L 110 250 Z'),
  r('calf-back-left', 'mollets', 'back', 'M70 280 L 85 280 L 85 350 L 70 350 Z'),
  r('calf-back-right', 'mollets', 'back', 'M115 280 L 130 280 L 130 350 L 115 350 Z'),
];

export function regionsFor(muscle: Muscle): Region[] {
  if (muscle === 'cardio') return [];
  if (muscle === 'corps_entier') return REGIONS;
  return REGIONS.filter((r) => r.muscle === muscle);
}

export const HEAT_OPACITY = [0, 0.2, 0.4, 0.65, 0.9] as const;

export function heatLevel(count: number, max: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0 || max <= 0) return 0;
  if (count >= max) return 4;
  return Math.ceil((count / max) * 4) as 0 | 1 | 2 | 3 | 4;
}
