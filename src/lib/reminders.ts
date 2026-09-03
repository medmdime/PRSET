// Reminder scheduling policy: training + weigh-in weekly reminders and the
// local streak nudge (spec 02 §2.5, spec 07 §7.5, spec 09 › Notifications).
// The date maths (streakReminderDate) is pure and tested in bun. The apply*
// helpers take an optional scheduler so bun tests can pass a fake;
// in the app the scheduler is src/lib/notifications.ts (lazy import because
// expo-notifications is native-only).

import { listWorkouts } from '@/db/repo/workouts';
import type { AppDb } from '@/db/types';
import { addWeeks, currentWeekProgress, weekStartOf, type WeekStart } from '@/domain/streak';
import fr from '@/i18n/fr.json';
import type { Settings } from '@/store/settings';

export interface ReminderText {
  title: string;
  body: string;
}

export type WeeklyReminderCfg = NonNullable<Settings['notifWorkoutReminders']>;

export type WeeklyKind = 'workoutReminder' | 'weighIn';
export type StreakKind = 'streak';

/** The three scheduling calls reminders need (mirrors src/lib/notifications.ts). */
export interface ReminderScheduler {
  scheduleWeekly(kind: WeeklyKind, days: number[], hour: number, minute: number, text: ReminderText): Promise<string[]>;
  cancelKind(kind: WeeklyKind | StreakKind): Promise<void>;
  scheduleStreakNudge(fireAt: number, text: ReminderText): Promise<void>;
}

async function systemScheduler(): Promise<ReminderScheduler> {
  return import('@/lib/notifications');
}

const DAY_MS = 86_400_000;
/** Local hour of the streak nudge (spec 02 §2.5: "for the next evening"). */
const STREAK_HOUR = 19;

const defaultWorkoutText: ReminderText = { title: fr.notif.workout.title, body: fr.notif.workout.body };
const defaultWeighInText: ReminderText = { title: fr.notif.weighin.title, body: fr.notif.weighin.body };
const defaultStreakText: ReminderText = { title: fr.notif.streak.title, body: fr.notif.streak.body };

/** Cancel + reschedule the weekly training reminders (T-005 days: 1=Mon…7=Sun). */
export async function applyWorkoutReminder(
  cfg: Settings['notifWorkoutReminders'],
  text: ReminderText = defaultWorkoutText,
  scheduler?: ReminderScheduler,
): Promise<string[]> {
  const s = scheduler ?? (await systemScheduler());
  await s.cancelKind('workoutReminder');
  if (!cfg || cfg.days.length === 0) return [];
  return s.scheduleWeekly('workoutReminder', [...cfg.days].sort((a, b) => a - b), cfg.hour, cfg.minute, text);
}

/** Cancel + reschedule the weekly weigh-in reminder (same shape, its own id). */
export async function applyWeighInReminder(
  cfg: Settings['notifWeighIn'],
  text: ReminderText = defaultWeighInText,
  scheduler?: ReminderScheduler,
): Promise<string[]> {
  const s = scheduler ?? (await systemScheduler());
  await s.cancelKind('weighIn');
  if (!cfg || cfg.days.length === 0) return [];
  return s.scheduleWeekly('weighIn', [...cfg.days].sort((a, b) => a - b), cfg.hour, cfg.minute, text);
}

/**
 * Fire date of the streak nudge (spec 02 §2.5): null unless exactly one
 * workout is missing and the week ends within 2 days; otherwise the next
 * 19:00 local strictly before the week ends (null when none is left).
 */
export function streakReminderDate(now: number, weekStart: WeekStart, remaining: number): number | null {
  if (remaining !== 1) return null;
  const weekEnd = addWeeks(weekStartOf(now, weekStart), 1).getTime();
  if (weekEnd - now > 2 * DAY_MS) return null;
  const candidate = new Date(now);
  candidate.setHours(STREAK_HOUR, 0, 0, 0);
  let fireAt = candidate.getTime();
  if (fireAt <= now) fireAt += DAY_MS;
  if (fireAt >= weekEnd) return null;
  return fireAt;
}

/**
 * Recompute the streak nudge from completed workouts (spec 02 §2.5):
 * schedule it when one workout is missing and the week ends soon, cancel
 * otherwise (goal met, streak off, or nothing due). Returns the fire date.
 */
export async function applyStreakReminder(
  db: AppDb,
  settings: Pick<Settings, 'weeklyGoal' | 'weekStart' | 'notifStreak'>,
  text: ReminderText = defaultStreakText,
  nowMs: number = Date.now(),
  scheduler?: ReminderScheduler,
): Promise<number | null> {
  const s = scheduler ?? (await systemScheduler());
  if (!settings.notifStreak) {
    await s.cancelKind('streak');
    return null;
  }
  const times = listWorkouts(db)
    .filter((w) => w.status === 'completed')
    .map((w) => w.startedAt);
  const { remaining } = currentWeekProgress(times, settings.weeklyGoal, nowMs, settings.weekStart);
  const fireAt = streakReminderDate(nowMs, settings.weekStart, remaining);
  if (fireAt == null) {
    await s.cancelKind('streak');
    return null;
  }
  await s.scheduleStreakNudge(fireAt, {
    title: text.title,
    body: text.body.replaceAll('{{count}}', String(remaining)),
  });
  return fireAt;
}
