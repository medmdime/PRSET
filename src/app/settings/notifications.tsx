import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { ReminderRow } from '@/components/settings/ReminderRow';
import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Toggle } from '@/components/ui/Toggle';
import { db } from '@/db/client';
import { cancelKind, getPermissionStatus, requestPermission } from '@/lib/notifications';
import { applyStreakReminder } from '@/lib/reminders';
import { useSettings } from '@/store/settings';

type Perm = 'granted' | 'denied' | 'undetermined';

/** S5 · Notifications (screen spec 08). Day/hour pickers: T-062 ReminderRow. */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const notifStreak = useSettings((s) => s.notifStreak);
  const set = useSettings((s) => s.set);
  const [perm, setPerm] = useState<Perm>('undetermined');

  const refresh = useCallback(() => {
    void getPermissionStatus().then(setPerm).catch(() => undefined);
  }, []);
  useFocusEffect(refresh);

  const masterOn = perm === 'granted';
  const onMaster = async (v: boolean) => {
    if (v) {
      if (perm === 'denied') {
        await Linking.openSettings();
        return;
      }
      await requestPermission();
      refresh();
    } else {
      await cancelKind('workoutReminder');
      await cancelKind('weighIn');
      await cancelKind('streak');
      set({ notifWorkoutReminders: null, notifWeighIn: null, notifStreak: false });
      refresh();
    }
  };

  const onStreak = (v: boolean) => {
    set({ notifStreak: v });
    if (!v) {
      void cancelKind('streak');
      return;
    }
    void applyStreakReminder(db, useSettings.getState(), {
      title: t('notif.streak.title'),
      body: t('notif.streak.body'),
    });
  };

  return (
    <Screen title={t('settings.notifications')} accessory={<SettingsBack />}>
      <Section>
        <Toggle label={t('settings.pages.notifications.master')} value={masterOn} onValueChange={(v) => void onMaster(v)} />
        {perm === 'denied' ? (
          <Row label={t('settings.pages.notifications.denied')} tone="fail" value={t('settings.pages.appearance.openSystem')} chevron onPress={() => void Linking.openSettings()} />
        ) : null}
      </Section>
      <Section title={t('settings.pages.notifications.reminders')}>
        <ReminderRow kind="workout" />
        <ReminderRow kind="weighin" />
        <Toggle
          label={t('settings.pages.notifications.streak')}
          description={t('settings.pages.notifications.streakHint')}
          value={notifStreak}
          onValueChange={onStreak}
        />
        <Row label={t('settings.pages.notifications.timer')} value={t('settings.pages.notifications.timerAlways')} />
      </Section>
      {perm === 'denied' ? <Button title={t('settings.pages.appearance.openSystem')} variant="ghost" size="sm" onPress={() => void Linking.openSettings()} /> : null}
    </Screen>
  );
}
