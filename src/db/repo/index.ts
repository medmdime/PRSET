// Repository barrel — re-exports all aggregates.
// Reactive read example for components:
//
//   import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
//   import { isNull } from 'drizzle-orm';
//   import { routines } from '@/db/schema';
//   const { data } = useLiveQuery(db.select().from(routines).where(isNull(routines.deletedAt)));
//
// (`useLiveQuery` requires `enableChangeListener: true` — already set in src/db/client.ts.)

export * as workoutsRepo from './workouts';
export * as routinesRepo from './routines';
export * as exercisesRepo from './exercises';
export * as recordsRepo from './records';
export * as measurementsRepo from './measurements';
export * as statsRepo from './stats';
export * as importsRepo from './imports';
