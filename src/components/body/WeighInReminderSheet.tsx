import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { IconChevronRight } from '@/components/ui/icons';
import { applyWeighInReminder, type WeeklyReminderCfg } from '@/lib/reminders';
import { getPermissionStatus } from '@/lib/notifications';
import { askNotificationsWithExplainer } from '@/store/permissions';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';
import { useTheme } from '@/theme/ThemeProvider';
import { space } from '@/theme/tokens';

export interface WeighInReminderSheetHandle extends SheetHandle {
  open(): void;
}

// ISO days, Monday first (the T-005 convention: 1=Mon…7=Sun).
const DAYS = [
  { day: 1, short: 'mon', long: 'monday' },
  { day: 2, short: 'tue', long: 'tuesday' },
  { day: 3, short: 'wed', long: 'wednesday' },
  { day: 4, short: 'thu', long: 'thursday' },
  { day: 5, short: 'fri', long: 'friday' },
  { day: 6, short: 'sat', long: 'saturday' },
  { day: 7, short: 'sun', long: 'sunday' },
] as const;

const DEFAULT: WeeklyReminderCfg = { days: [1], hour: 8, minute: 0 };

/** H-012: the drop-in picker has no `minuteInterval`, so round to 5 min in code. */
function roundToFiveMinutes(d: Date): Date {
  const out = new Date(d);
  out.setMinutes(Math.round(out.getMinutes() / 5) * 5, 0, 0);
  return out;
}

/**
 * B8 weigh-in reminder sheet (spec 07 § B8, also mounted from
 * Réglages › Notifications and — by G-041 — from the body hub):
 * toolbar Annuler / title / Enregistrer, an enable toggle, 7 day chips,
 * a time row opening the native picker (5-min steps), and the
 * permissions.weighInPreview caption. Save writes
 * settings.notifWeighIn and reschedules (T-005); the OS prompt appears
 * only after the permission explanation.
 */
export const WeighInReminderSheet = forwardRef<WeighInReminderSheetHandle>(function WeighInReminderSheet(_, ref) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const sheetRef = useRef<SheetHandle>(null);

  const [enabled, setEnabled] = useState(false);
  const [days, setDays] = useState<number[]>(DEFAULT.days);
  const [hour, setHour] = useState(DEFAULT.hour);
  const [minute, setMinute] = useState(DEFAULT.minute);
  const [pickingTime, setPickingTime] = useState(false);

  useImperativeHandle(ref, () => ({
    present: () => sheetRef.current?.present(),
    dismiss: () => sheetRef.current?.dismiss(),
    open: () => {
      const cfg = useSettings.getState().notifWeighIn;
      setEnabled(cfg != null);
      setDays(cfg?.days ?? DEFAULT.days);
      setHour(cfg?.hour ?? DEFAULT.hour);
      setMinute(cfg?.minute ?? DEFAULT.minute);
      setPickingTime(false);
      sheetRef.current?.present();
    },
  }));

  const toggleDay = (day: number) => {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const timeValue = new Date();
  timeValue.setHours(hour, minute, 0, 0);
  const timeLabel = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;

  const onSave = async () => {
    if (enabled && days.length === 0) {
      showToast({ message: t('body.reminder.pickDay') });
      return;
    }
    const set = useSettings.getState().set;
    const text = { title: t('notif.weighin.title'), body: t('notif.weighin.body') };
    if (!enabled) {
      set({ notifWeighIn: null });
      await applyWeighInReminder(null, text);
      sheetRef.current?.dismiss();
      return;
    }
    // Explain-before-prompt (T-005): the OS prompt appears only after "Enregistrer".
    if ((await getPermissionStatus()) !== 'granted') {
      const ok = await askNotificationsWithExplainer();
      if (!ok) {
        showToast({
          message: t('settings.pages.notifications.permissionDenied'),
          action: { label: t('onboarding.permissions.openSettings'), onPress: () => void Linking.openSettings() },
        });
        return;
      }
    }
    const next: WeeklyReminderCfg = { days: [...days].sort((a, b) => a - b), hour, minute };
    set({ notifWeighIn: next });
    await applyWeighInReminder(next, text);
    sheetRef.current?.dismiss();
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['60%']}>
      <View style={styles.content}>
        <View style={styles.toolbar}>
          <Button title={t('common.cancel')} variant="ghost" size="sm" onPress={() => sheetRef.current?.dismiss()} />
          <Text variant="hSm">{t('body.reminder.title')}</Text>
          <Button title={t('common.save')} variant="primary" size="sm" onPress={() => void onSave()} />
        </View>
        <Toggle
          label={t('body.reminder.enable')}
          value={enabled}
          onValueChange={setEnabled}
        />
        {enabled ? (
          <View style={styles.open}>
            <View style={styles.days}>
              {DAYS.map((d) => (
                <View
                  key={d.day}
                  style={styles.day}
                  accessible
                  accessibilityRole="checkbox"
                  accessibilityState={{ selected: days.includes(d.day) }}
                  accessibilityLabel={t(`weekdays.long.${d.long}`)}
                >
                  <Chip
                    label={t(`weekdays.short.${d.short}`)}
                    selected={days.includes(d.day)}
                    onPress={() => toggleDay(d.day)}
                    compact
                    style={styles.chip}
                  />
                </View>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t('body.reminder.time')}, ${timeLabel}`}
              onPress={() => setPickingTime((v) => !v)}
              style={styles.timeRow}
            >
              <Text variant="body">{t('body.reminder.time')}</Text>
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
                  setHour(rounded.getHours());
                  setMinute(rounded.getMinutes());
                }}
                onDismiss={() => setPickingTime(false)}
              />
            ) : null}
          </View>
        ) : null}
        <Text variant="caption" tone="t3">
          {t('permissions.weighInPreview')}
        </Text>
      </View>
    </Sheet>
  );
});

WeighInReminderSheet.displayName = 'WeighInReminderSheet';

const styles = StyleSheet.create({
  content: { gap: space.md },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  open: { gap: space.sm },
  days: { flexDirection: 'row', gap: space.xs, height: 32 },
  day: { flex: 1 },
  chip: { flex: 1 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  timeRight: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
});
