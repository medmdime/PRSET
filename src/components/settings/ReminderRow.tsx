import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { WeighInReminderSheet, type WeighInReminderSheetHandle } from '@/components/body/WeighInReminderSheet';
import { Row } from '@/components/settings/Row';
import { Chip } from '@/components/ui/Chip';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { IconChevronRight } from '@/components/ui/icons';
import { applyWeighInReminder, applyWorkoutReminder, type WeeklyReminderCfg } from '@/lib/reminders';
import { getPermissionStatus } from '@/lib/notifications';
import { askNotificationsWithExplainer } from '@/store/permissions';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export type ReminderKind = 'workout' | 'weighin';

// ISO days, Monday first (the T-005 convention: 1=Mon…7=Sun).
const DAYS = [
  { day: 1, letter: 'mon', long: 'monday' },
  { day: 2, letter: 'tue', long: 'tuesday' },
  { day: 3, letter: 'wed', long: 'wednesday' },
  { day: 4, letter: 'thu', long: 'thursday' },
  { day: 5, letter: 'fri', long: 'friday' },
  { day: 6, letter: 'sat', long: 'saturday' },
  { day: 7, letter: 'sun', long: 'sunday' },
] as const;

const DEFAULTS: Record<ReminderKind, WeeklyReminderCfg> = {
  workout: { days: [1, 3, 5], hour: 18, minute: 0 },
  weighin: { days: [1], hour: 8, minute: 0 },
};

/** H-012: the drop-in picker has no `minuteInterval`, so round to 5 min in code. */
function roundToFiveMinutes(d: Date): Date {
  const out = new Date(d);
  out.setMinutes(Math.round(out.getMinutes() / 5) * 5, 0, 0);
  return out;
}

/**
 * One reminder row for Réglages › Notifications (T-062, called by T-110's
 * section): a Toggle, and when on, 7 day Chips + a time row opening the
 * native time picker. Writes the settings object and reschedules.
 */
export function ReminderRow({ kind }: { kind: ReminderKind }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const cfg = useSettings((s) => (kind === 'workout' ? s.notifWorkoutReminders : s.notifWeighIn));
  const set = useSettings((s) => s.set);
  const [pickingTime, setPickingTime] = useState(false);
  const sheetRef = useRef<WeighInReminderSheetHandle>(null);

  const title =
    kind === 'workout' ? t('settings.pages.notifications.workoutReminders') : t('settings.pages.notifications.weighIn');
  const preview = kind === 'workout' ? t('permissions.workoutReminderPreview') : t('permissions.weighInPreview');
  const text =
    kind === 'workout'
      ? { title: t('notif.workout.title'), body: t('notif.workout.body') }
      : { title: t('notif.weighin.title'), body: t('notif.weighin.body') };

  const write = (next: WeeklyReminderCfg | null) => {
    if (kind === 'workout') set({ notifWorkoutReminders: next });
    else set({ notifWeighIn: next });
    const apply = kind === 'workout' ? applyWorkoutReminder : applyWeighInReminder;
    return apply(next, text);
  };

  const deniedToast = () =>
    showToast({
      message: t('settings.pages.notifications.permissionDenied'),
      action: { label: t('onboarding.permissions.openSettings'), onPress: () => void Linking.openSettings() },
    });

  const onToggle = async (on: boolean) => {
    if (!on) {
      setPickingTime(false);
      await write(null);
      return;
    }
    // Explain-before-prompt (T-005): the OS prompt appears only after "Activer".
    if ((await getPermissionStatus()) !== 'granted') {
      const ok = await askNotificationsWithExplainer();
      if (!ok) {
        deniedToast();
        return;
      }
    }
    await write(cfg ?? DEFAULTS[kind]);
  };

  const toggleDay = (day: number) => {
    if (!cfg) return;
    const days = cfg.days.includes(day) ? cfg.days.filter((d) => d !== day) : [...cfg.days, day];
    if (days.length === 0) {
      showToast({ message: t('body.reminder.pickDay') });
      return;
    }
    void write({ ...cfg, days });
  };

  const timeValue = new Date();
  if (cfg) timeValue.setHours(cfg.hour, cfg.minute, 0, 0);
  const timeLabel = cfg ? `${String(cfg.hour).padStart(2, '0')}:${String(cfg.minute).padStart(2, '0')}` : '';

  // Weigh-in lives in the B8 sheet (spec 07 § B8): this row only opens it.
  if (kind === 'weighin') {
    const value = cfg
      ? t('body.reminderValue', {
          days: [...cfg.days]
            .sort((a, b) => a - b)
            .map((d) => t(`weekdays.short.${DAYS.find((x) => x.day === d)?.letter ?? 'mon'}`))
            .join(' '),
          time: timeLabel,
        })
      : t('body.reminderOff');
    return (
      <View>
        <Row label={title} value={value} chevron onPress={() => sheetRef.current?.open()} />
        <WeighInReminderSheet ref={sheetRef} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <Toggle label={title} description={preview} value={cfg != null} onValueChange={(v) => void onToggle(v)} />
      {cfg ? (
        <View style={styles.open}>
          <Text variant="caption" tone="t3">
            {t('settings.pages.notifications.days')}
          </Text>
          <View style={styles.days}>
            {DAYS.map((d) => (
              <Chip
                key={d.day}
                label={t(`weekdays.letter.${d.letter}`)}
                selected={cfg.days.includes(d.day)}
                onPress={() => toggleDay(d.day)}
                style={styles.day}
              />
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${t('settings.pages.notifications.time')}, ${timeLabel}`}
            onPress={() => setPickingTime((v) => !v)}
            style={styles.timeRow}
          >
            <Text variant="body">{t('settings.pages.notifications.time')}</Text>
            <View style={styles.timeRight}>
              <Text variant="bodySm" tone="t3">
                {timeLabel}
              </Text>
              <IconChevronRight size={16} color={c.t4} />
            </View>
          </Pressable>
          {pickingTime ? (
            <DateTimePicker
              value={timeValue}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onValueChange={(_, d) => {
                if (Platform.OS === 'android') setPickingTime(false);
                const rounded = roundToFiveMinutes(d);
                void write({ ...cfg, hour: rounded.getHours(), minute: rounded.getMinutes() });
              }}
              onDismiss={() => setPickingTime(false)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { paddingHorizontal: space.lg, paddingVertical: space.sm },
  open: { gap: space.sm, paddingBottom: space.sm },
  days: { flexDirection: 'row', gap: space.xs },
  day: { flex: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  timeRight: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
