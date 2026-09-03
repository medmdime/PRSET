import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

/** Shortcut row to personal pages. Routes that do not exist yet render disabled (T-053). */
export function Shortcuts() {
  const { t } = useTranslation();
  const router = useRouter();
  const items = [
    { label: t('profile.calendar'), icon: '📅', route: '/profile/calendar' as string | null },
    { label: t('profile.history'), icon: '🗂', route: '/profile/history' as string | null },
    { label: t('profile.measures'), icon: '📏', route: '/body' as string | null },
    { label: t('profile.records'), icon: '🏆', route: '/profile/records' as string | null },
  ];
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <View key={item.label} style={styles.cell} accessibilityRole="button" accessibilityLabel={item.label} accessibilityState={{ disabled: item.route == null }}>
          {item.route ? (
            <Pressable onPress={() => router.push(item.route as never)}>
              <Card>
                <View style={styles.content}>
                  <Text variant="headline" tone="t5">
                    {item.icon}
                  </Text>
                  <Text variant="caption" tone="t5" align="center" numberOfLines={2}>
                    {item.label}
                  </Text>
                </View>
              </Card>
            </Pressable>
          ) : (
            <Card>
              <View style={styles.content}>
                <Text variant="headline" tone="t5">
                  {item.icon}
                </Text>
                <Text variant="caption" tone="t5" align="center" numberOfLines={2}>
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
  row: { flexDirection: 'row', gap: space.sm },
  cell: { flex: 1 },
  content: { alignItems: 'center', gap: space.xs, minHeight: 44, justifyContent: 'center' },
});
