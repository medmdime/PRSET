import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, StyleSheet, View } from 'react-native';

import { ReminderRow } from '@/components/settings/ReminderRow';
import { Row } from '@/components/settings/Row';
import { Section } from '@/components/settings/Section';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import { db } from '@/db/client';
import { cancelKind, getPermissionStatus } from '@/lib/notifications';
import { applyStreakReminder } from '@/lib/reminders';
import { askNotificationsWithExplainer } from '@/store/permissions';
import { useSettings } from '@/store/settings';
import { space } from '@/theme/tokens';

type Perm = 'granted' | 'denied' | 'undetermined';

/** S5 · Notifications (screen spec 08). Day/hour pickers: T-062 ReminderRow. */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/settings');
  };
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
      // Explain-before-prompt: the OS prompt appears only after "Activer".
      await askNotificationsWithExplainer();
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
    <Screen title={t('settings.notifications')} back={goBack}>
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
        <View style={styles.preview}>
          <Text variant="caption" tone="t3">
            {t('permissions.streakPreview')}
          </Text>
        </View>
        <Row
          label={t('settings.pages.notifications.timer')}
          value={t('settings.pages.notifications.timerAlways')}
          caption={t('permissions.timerPreview', { exercise: 'Squat', n: 3 })}
        />
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { paddingHorizontal: space.lg, paddingBottom: space.sm },
});
