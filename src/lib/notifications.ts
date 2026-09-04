import { Platform } from 'react-native';

import { kvGetJSON, kvSetJSON } from '@/lib/mmkv';
import { nextWeeklyFireDates } from '@/lib/notifications-weekly';

export { nextWeeklyFireDates };

type ExpoNotifications = typeof import('expo-notifications');
let Notifications: ExpoNotifications | null = null;
let notificationsLoaded = false;

/** Lazily load the native module (bun tests use the null fallback). */
async function ensureNotifications(): Promise<ExpoNotifications | null> {
  if (notificationsLoaded) return Notifications;
  notificationsLoaded = true;
  try {
    // Lazy native import: expo-notifications is native-only (cycle-free, kept lazy for bun tests).
    Notifications = await import('expo-notifications');
  } catch {
    Notifications = null;
  }
  return Notifications;
}

async function getNotifications(): Promise<ExpoNotifications | null> {
  if (Notifications) return Notifications;
  return ensureNotifications();
}

export type NotifKind = 'timer' | 'workoutReminder' | 'weighIn' | 'streak';

function idsKey(kind: NotifKind): string {
  return `notif.ids.${kind}`;
}

function loadIds(kind: NotifKind): string[] {
  return kvGetJSON<string[]>(idsKey(kind), []);
}

function saveIds(kind: NotifKind, ids: string[]): void {
  kvSetJSON(idsKey(kind), ids);
}

export async function getPermissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  const Notifications = await getNotifications();
  if (!Notifications) return 'undetermined';
  const perms = await Notifications.getPermissionsAsync();
  if (perms.granted) return 'granted';
  if (perms.canAskAgain === false && perms.status === 'denied') return 'denied';
  if (perms.status === 'denied') return 'denied';
  return 'undetermined';
}

export async function requestPermission(): Promise<boolean> {
  const Notifications = await getNotifications();
  if (!Notifications) return false;
  try {
    const res = await Notifications.requestPermissionsAsync();
    return !!res.granted;
  } catch {
    return false;
  }
}

export async function ensureAndroidChannels(): Promise<void> {
  const Notifications = await getNotifications();
  if (!Notifications) return;
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('timer', {
    name: 'Timer',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 400, 200, 400],
    sound: 'default',
  });
  await Notifications.setNotificationChannelAsync('reminders', {
    name: 'Reminders',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function scheduleTimerEnd(opts: {
  fireAt: number;
  title: string;
  body: string;
  sound: boolean;
  vibrate: boolean;
}): Promise<string> {
  const Notifications = await getNotifications();
  if (!Notifications) {
    const fake = `fake-${Date.now()}`;
    const existing = loadIds('timer');
    saveIds('timer', [...existing, fake]);
    return fake;
  }
  // G-068: the native schedule call itself can throw (missing native module
  // on simulator, e.g. via the RN PushNotificationIOS getter) — fall back to
  // a bookkeeping id so the in-app timer never crashes the logger.
  let id: string;
  try {
    id = await Notifications.scheduleNotificationAsync({
      content: {
        title: opts.title,
        body: opts.body,
        sound: opts.sound ? 'default' : undefined,
        data: { kind: 'timer' as NotifKind },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(opts.fireAt),
        channelId: Platform.OS === 'android' ? 'timer' : undefined,
      },
    });
  } catch {
    id = `fake-${Date.now()}`;
  }
  const existing = loadIds('timer');
  saveIds('timer', [...existing, id]);
  return id;
}

export async function cancel(id: string | null | undefined): Promise<void> {
  if (!id) return;
  const Notifications = await getNotifications();
  if (Notifications) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {}
  }
  (['timer', 'workoutReminder', 'weighIn', 'streak'] as NotifKind[]).forEach((k) => {
    const ids = loadIds(k);
    if (ids.includes(id)) saveIds(k, ids.filter((x) => x !== id));
  });
}

export async function scheduleWeekly(
  kind: 'workoutReminder' | 'weighIn',
  days: number[],
  hour: number,
  minute: number,
  text: { title: string; body: string },
): Promise<string[]> {
  await cancelKind(kind);
  if (days.length === 0) return [];
  const Notifications = await getNotifications();
  if (!Notifications) {
    const fakeIds = days.map((_, i) => `fake-${kind}-${i}-${Date.now()}`);
    saveIds(kind, fakeIds);
    return fakeIds;
  }
  const dates = nextWeeklyFireDates(days, hour, minute, Date.now());
  const ids: string[] = [];
  for (const date of dates) {
    const weekday = date.getDay() === 0 ? 7 : date.getDay();
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: text.title,
        body: text.body,
        data: { kind },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday,
        hour,
        minute,
        channelId: Platform.OS === 'android' ? 'reminders' : undefined,
      },
    });
    ids.push(id);
  }
  saveIds(kind, ids);
  return ids;
}

export async function cancelKind(kind: NotifKind): Promise<void> {
  const ids = loadIds(kind);
  const Notifications = await getNotifications();
  if (Notifications) {
    for (const id of ids) {
      try {
        await Notifications.cancelScheduledNotificationAsync(id);
      } catch {}
    }
  }
  saveIds(kind, []);
}

export async function scheduleStreakNudge(fireAt: number, text: { title: string; body: string }): Promise<void> {
  await cancelKind('streak');
  const Notifications = await getNotifications();
  if (!Notifications) {
    saveIds('streak', [`fake-streak-${Date.now()}`]);
    return;
  }
  const id = await Notifications.scheduleNotificationAsync({
    content: { title: text.title, body: text.body, data: { kind: 'streak' as NotifKind } },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: new Date(fireAt),
      channelId: Platform.OS === 'android' ? 'reminders' : undefined,
    },
  });
  saveIds('streak', [id]);
}

export function configureHandler(): void {  void (async () => {
    const Notifications = await getNotifications();
    if (!Notifications) return;
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        const kind = (notification.request.content.data as unknown as { kind?: NotifKind })?.kind;
        const shouldShowBanner = kind !== 'timer';
        return {
          shouldShowBanner,
          shouldShowList: shouldShowBanner,
          shouldPlaySound: kind === 'timer',
          shouldSetBadge: false,
        };
      },
    });
  })();
}
