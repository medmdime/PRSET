import React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { Card } from '@/components/ui/Card';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

/** Shortcut row to personal pages (T-053, wired to calendar/history in T-055). */
export function Shortcuts() {
  const { t } = useTranslation();
  const router = useRouter();
  const items = [
    { label: t('profile.calendar'), icon: '📅', route: '/profile/calendar' as const, disabled: false },
    { label: t('profile.history'), icon: '🗂', route: '/profile/history' as const, disabled: false },
    { label: t('profile.measures'), icon: '📏', route: null, disabled: true },
    { label: t('profile.records'), icon: '🏆', route: null, disabled: true },
  ];
  return (
    <View style={styles.row}>
      {items.map((item) => (
        <View key={item.label} style={styles.cell}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ disabled: item.disabled }}
            disabled={item.disabled}
            onPress={item.route ? () => router.push(item.route as never) : undefined}
          >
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
