// User settings (spec 09) — persisted in MMKV, included in the Drive backup.
// Everything here has a sensible default so the app works before onboarding.

import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';

import type { DistanceUnit, LengthUnit, WeightUnit } from '@/domain/calc';
import type { MeasurementKind, PhotoPose, Visibility } from '@/domain/enums';
import { DEFAULT_BAR_KG, DEFAULT_INVENTORY, type PlateInventoryItem } from '@/domain/plates';
import type { WeekStart } from '@/domain/streak';
import { kv } from '@/lib/mmkv';

export type ThemeSetting = 'dark' | 'light' | 'system';
export type Language = 'system' | 'fr' | 'en';
export type Experience = 'beginner' | 'intermediate' | 'advanced';
export type Goal = 'muscle' | 'strength' | 'fat_loss' | 'fitness';
export type WeightIncrement = 1 | 1.25 | 2.5 | 5;
export type TimerSoundName = 'bell' | 'beep' | 'clack';

/** Onboarding resume point (ticket T-070): written at every step so a killed app resumes there. */
export type OnboardingStep = 'intro' | 'profile' | 'questionnaire' | 'permissions' | 'import' | 'backup' | 'support' | 'done';

export interface Settings {
  // Install metadata (T-110)
  installedAt: number | null;

  // Onboarding / profile (spec 01, 06.2)
  onboardingDone: boolean;
  onboardingStep: OnboardingStep | null;
  questionnaireStep: 1 | 2 | 3 | 4;
  username: string;
  displayName: string;
  bio: string;
  /** Kept for backward compatibility (H-004): never read by the UI, initials avatar only. */
  avatarUri: string | null;
  link: string;
  experience: Experience | null;
  goals: Goal[];
  weeklyGoal: number;
  birthDate: string | null; // ISO date, private
  sex: 'm' | 'f' | 'other' | null;

  // Units & format (spec 09)
  weightUnit: WeightUnit;
  distanceUnit: DistanceUnit;
  lengthUnit: LengthUnit;
  weekStart: WeekStart;
  language: Language;

  // Workout (spec 09 › Séance)
  restDefaultS: number; // 30..300 step 15
  restAutoStart: boolean;
  timerSound: boolean;
  timerSoundName: TimerSoundName;
  timerVibration: boolean;
  weightIncrement: WeightIncrement;
  showRpe: boolean;
  keepAwake: boolean;
  barKg: number;
  plateInventory: PlateInventoryItem[];
  previousAsPlaceholder: boolean;
  supersetRestAfterLastOnly: boolean;

  // Appearance
  theme: ThemeSetting;
  /** Manual opt-ins (T-111): effective value = system || setting, so Android users can opt in. */
  a11yHighContrast: boolean;
  a11yReduceTransparency: boolean;

  // Notifications
  notifWorkoutReminders: { days: number[]; hour: number; minute: number } | null;
  notifWeighIn: { days: number[]; hour: number; minute: number } | null;
  notifStreak: boolean;

  // Privacy / sharing
  defaultVisibility: Visibility;

  // Google Drive backup (spec ARCHITECTURE §5, ticket T-080): Google is only
  // the key to the user's Drive — no other Google data is ever read.
  googleAccountEmail: string | null;
  googleConnectedAt: number | null;

  // Drive sync engine (ARCHITECTURE §5, ticket T-082)
  lastSyncAt: number | null;
  lastSyncError: string | null;
  driveBackupFileId: string | null;
  driveBackupEtag: string | null;
  syncEnabled: boolean;
  /** Upload photo binaries on cellular data (default false: Wi-Fi only, T-083). */
  photoSyncCellular: boolean;
  /** User-paused photo binaries sync (uploads and deletes wait, T-083). */
  photoSyncPaused: boolean;

  // Integrations
  stravaAutoPublish: boolean;
  stravaConnected: boolean;
  stravaAthleteName: string | null;
  stravaConnectedAt: number | null;
  stravaPromptShown: boolean; // "Publier aussi sur Strava ?" asked once (spec 16.9)
  stravaImportEnabled: boolean; // "Importer mes activités cardio" (T-102)
  stravaLastImportAt: number | null; // epoch ms of the last import (quota: 6 h)
  healthWeightSource: 'prset' | 'health' | null;
  /** Apple Health / Health Connect opt-in state (spec 09 › Intégrations, T-113). */
  healthConnected: boolean;
  /** Write each saved workout to Health when connected (default true on connect). */
  healthWriteWorkouts: boolean;
  /** Last `requestPermissions` ended denied: card shows the denied state. */
  healthPermissionDenied: boolean;
  /** Last time a weight crossed PRSET ↔ Health in either direction. */
  healthLastWeightSyncAt: number | null;

  // Support (open-source model, no ads: one-time support at 3 levels, like Yuka)
  supporterSince: number | null;
  supporterTier: 'small' | 'medium' | 'large' | null;
  supportCardDismissedAt: number | null;

  // Body goals (spec 07.3)
  weightGoalKg: number | null;
  /** Goals for the other kinds, in canonical units (kg / % / cm) — T-060. */
  measurementGoals: Partial<Record<MeasurementKind, number>>;

  // Dashboard 5.3 (spec 06.3, T-054): card order/visibility + period, persisted.
  dashboardLayout: { order: DashboardCardId[]; hidden: DashboardCardId[] };
  dashboardPeriod: DashboardPeriod;

  // Progress photos comparator (spec 07.4, T-061): watermark on export.
  photoWatermark: boolean;
  /** B5 privacy caption shown only on first open (spec 07.5, G-044). */
  photosPrivateNoteSeen: boolean;
  /** Last used pose, default for the B6 sheet (spec 07.6, G-044). */
  lastPhotoPose: PhotoPose;
}

export type DashboardCardId =
  | 'sessions'
  | 'duration'
  | 'volume'
  | 'reps'
  | 'muscles'
  | 'calendar'
  | 'records'
  | 'weight';

export type DashboardPeriod = '8S' | '3M' | '6M' | '1A' | 'all';

export const DEFAULT_DASHBOARD_ORDER: DashboardCardId[] = [
  'sessions',
  'duration',
  'volume',
  'reps',
  'muscles',
  'calendar',
  'records',
  'weight',
];

export const DEFAULT_SETTINGS: Settings = {
  installedAt: null,
  onboardingDone: false,
  onboardingStep: null,
  questionnaireStep: 1,
  username: '',
  displayName: '',
  bio: '',
  avatarUri: null,
  link: '',
  experience: null,
  goals: [],
  weeklyGoal: 3,
  birthDate: null,
  sex: null,

  weightUnit: 'kg',
  distanceUnit: 'km',
  lengthUnit: 'cm',
  weekStart: 'monday',
  language: 'system',

  restDefaultS: 120,
  restAutoStart: true,
  timerSound: false,
  timerSoundName: 'bell',
  timerVibration: true,
  weightIncrement: 2.5,
  showRpe: false,
  keepAwake: true,
  barKg: DEFAULT_BAR_KG,
  plateInventory: DEFAULT_INVENTORY,
  previousAsPlaceholder: true,
  supersetRestAfterLastOnly: true,

  theme: 'dark',
  a11yHighContrast: false,
  a11yReduceTransparency: false,

  notifWorkoutReminders: null,
  notifWeighIn: null,
  notifStreak: true,

  defaultVisibility: 'private',

  googleAccountEmail: null,
  googleConnectedAt: null,

  lastSyncAt: null,
  lastSyncError: null,
  driveBackupFileId: null,
  driveBackupEtag: null,
  syncEnabled: true,
  photoSyncCellular: false,
  photoSyncPaused: false,

  stravaAutoPublish: false,
  stravaConnected: false,
  stravaAthleteName: null,
  stravaConnectedAt: null,
  stravaPromptShown: false,
  stravaImportEnabled: false,
  stravaLastImportAt: null,
  healthWeightSource: null,
  healthConnected: false,
  healthWriteWorkouts: true,
  healthPermissionDenied: false,
  healthLastWeightSyncAt: null,

  supporterSince: null,
  supporterTier: null,
  supportCardDismissedAt: null,

  weightGoalKg: null,
  measurementGoals: {},

  dashboardLayout: { order: [...DEFAULT_DASHBOARD_ORDER], hidden: [] },
  dashboardPeriod: '8S',

  photoWatermark: false,
  photosPrivateNoteSeen: false,
  lastPhotoPose: 'front',
};

interface SettingsStore extends Settings {
  set: (patch: Partial<Settings>) => void;
  reset: () => void;
}

const mmkvStorage: StateStorage = {
  getItem: (name) => kv().getString(name) ?? null,
  setItem: (name, value) => kv().set(name, value),
  removeItem: (name) => kv().remove(name),
};

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    {
      name: 'settings',
      storage: createJSONStorage(() => mmkvStorage),
      version: 11,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as Partial<Settings>;
        if (version < 2) {
          state.onboardingStep ??= null;
          state.questionnaireStep ??= 1;
        }
        if (version < 3) {
          state.measurementGoals ??= {};
        }
        if (version < 4) {
          state.dashboardLayout ??= { order: [...DEFAULT_DASHBOARD_ORDER], hidden: [] };
          state.dashboardPeriod ??= '8S';
        }
        if (version < 6) {
          state.googleAccountEmail ??= null;
          state.googleConnectedAt ??= null;
          state.photoWatermark ??= false;
        }
        if (version < 10) {
          state.a11yHighContrast ??= false;
          state.a11yReduceTransparency ??= false;
          state.lastSyncAt ??= null;
          state.lastSyncError ??= null;
          state.driveBackupFileId ??= null;
          state.driveBackupEtag ??= null;
          state.syncEnabled ??= true;
          state.stravaImportEnabled ??= false;
          state.stravaLastImportAt ??= null;
          state.healthConnected ??= false;
          state.healthWriteWorkouts ??= true;
          state.healthPermissionDenied ??= false;
          state.healthLastWeightSyncAt ??= null;
        }
        if (version < 10) {
          state.photoSyncCellular ??= false;
          state.photoSyncPaused ??= false;
        }
        if (version < 11) {
          state.photosPrivateNoteSeen ??= false;
          state.lastPhotoPose ??= 'front';
        }
        return state as Settings;
      },
    },
  ),
);

/** Non-hook accessor for modules outside React (sync, strava, notifications). */
export const getSettings = (): Settings => useSettings.getState();

/** Plain-object snapshot for the backup file (no functions). */
export const settingsSnapshot = (): Settings => {
  const { set: _s, reset: _r, ...rest } = useSettings.getState();
  return rest;
};
