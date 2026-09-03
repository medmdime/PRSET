import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking } from 'react-native';
import { useFocusEffect } from 'expo-router';

import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { SettingsBack } from '@/components/settings/SettingsBack';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Toggle } from '@/components/ui/Toggle';
import { cancelKind, getPermissionStatus, requestPermission } from '@/lib/notifications';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';

type Perm = 'granted' | 'denied' | 'undetermined';

/** S5 · Notifications (screen spec 08). Day/hour pickers belong to T-062. */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const notifWorkoutReminders = useSettings((s) => s.notifWorkoutReminders);
  const notifWeighIn = useSettings((s) => s.notifWeighIn);
  const notifStreak = useSettings((s) => s.notifStreak);
  const set = useSettings((s) => s.set);
  const [perm, setPerm] = useState<Perm>('undetermined');

  const refresh = useCallback(() => {
    void getPermissionStatus().then(setPerm).catch(() => undefined);
  }, []);
  useFocusEffect(refresh);

  const soon = () => showToast({ message: t('common.soon') });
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

  return (
    <Screen title={t('settings.notifications')} accessory={<SettingsBack />}>
      <Section>
        <Toggle label={t('settings.pages.notifications.master')} value={masterOn} onValueChange={(v) => void onMaster(v)} />
        {perm === 'denied' ? (
          <Row label={t('settings.pages.notifications.denied')} tone="fail" value={t('settings.pages.appearance.openSystem')} chevron onPress={() => void Linking.openSettings()} />
        ) : null}
      </Section>
      <Section title={t('settings.pages.notifications.reminders')}>
        <Row
          label={t('settings.pages.notifications.workoutReminders')}
          value={notifWorkoutReminders ? t('common.on') : t('body.reminderOff')}
          chevron
          onPress={soon}
        />
        <Row label={t('settings.pages.notifications.weighIn')} value={notifWeighIn ? t('common.on') : t('body.reminderOff')} chevron onPress={soon} />
        <Toggle
          label={t('settings.pages.notifications.streak')}
          description={t('settings.pages.notifications.streakHint')}
          value={notifStreak}
          onValueChange={(v) => {
            set({ notifStreak: v });
            if (!v) void cancelKind('streak');
          }}
        />
        <Row label={t('settings.pages.notifications.timer')} value={t('settings.pages.notifications.timerAlways')} />
      </Section>
      {perm === 'denied' ? <Button title={t('settings.pages.appearance.openSystem')} variant="ghost" size="sm" onPress={() => void Linking.openSettings()} /> : null}
    </Screen>
  );
}
