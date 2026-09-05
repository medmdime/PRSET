// Questionnaire gate rules (spec 01 §0.8): steps 2–3 need a choice, « Passer » stays the explicit skip.

import type { DistanceUnit, LengthUnit, WeightUnit } from './calc';

export type QuestionnaireStep = 1 | 2 | 3 | 4;
export type QuestionnaireExperience = 'beginner' | 'intermediate' | 'advanced';
export type QuestionnaireGoal = 'muscle' | 'strength' | 'fat_loss' | 'fitness';

export interface QuestionnaireAnswers {
  experience: QuestionnaireExperience | null;
  goals: QuestionnaireGoal[];
  units?: { weightUnit: WeightUnit; distanceUnit: DistanceUnit; lengthUnit: LengthUnit };
}

/** True when « Continuer » is allowed on the given step (spec 01 §0.8). */
export function canContinueStep(step: QuestionnaireStep, answers: QuestionnaireAnswers): boolean {
  if (step === 2) return answers.experience !== null;
  if (step === 3) return answers.goals.length > 0;
  return true;
}
