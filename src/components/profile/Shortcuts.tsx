import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { IconCalendar, IconFolder, IconRuler, IconTrophy } from '@/components/ui/icons';
import { space } from '@/theme/tokens';

/** Shortcut tiles to personal pages: 2 × 2 grid so labels wrap on word boundaries (F-012). */
export function Shortcuts() {
  const { t } = useTranslation();
  const router = useRouter();
  const items = [
    { label: t('profile.calendar'), Icon: IconCalendar, route: '/profile/calendar' as string | null },
    { label: t('profile.history'), Icon: IconFolder, route: '/profile/history' as string | null },
    { label: t('profile.measures'), Icon: IconRuler, route: '/body' as string | null },
    { label: t('profile.records'), Icon: IconTrophy, route: '/profile/records' as string | null },
  ];
  return (
    <View style={styles.grid}>
      {items.map((item) => (
        <View key={item.label} style={styles.cell} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ disabled: item.route == null }}>
          {item.route ? (
            <PressableScale onPress={() => router.push(item.route as never)}>
              <Card>
                <View style={styles.content}>
                  <item.Icon size={24} />
                  <Text variant="caption" tone="t1" align="center" numberOfLines={2}>
                    {item.label}
                  </Text>
                </View>
              </Card>
            </PressableScale>
          ) : (
            <Card>
              <View style={styles.content}>
                <item.Icon size={24} />
                <Text variant="caption" tone="t1" align="center" numberOfLines={2}>
                  {item.label}
                </Text>
              </View>
            </Card>
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  cell: { flexBasis: '48%', flexGrow: 1 },
  content: { alignItems: 'center', gap: space.xs, minHeight: 44, justifyContent: 'center' },
});
