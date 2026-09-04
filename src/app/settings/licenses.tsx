import React from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { SettingsBack } from '@/components/settings/SettingsBack';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { space } from '@/theme/tokens';

/** Static list of the main dependencies and their licences (compiled by hand). */
const DEPS: { name: string; version: string; license: string }[] = [
  { name: 'expo', version: '~57.0.19', license: 'MIT' },
  { name: 'expo-router', version: '~57.0.18', license: 'MIT' },
  { name: 'expo-sqlite', version: '~57.0.2', license: 'MIT' },
  { name: 'expo-image', version: '~57.0.4', license: 'MIT' },
  { name: 'expo-notifications', version: '~57.0.16', license: 'MIT' },
  { name: 'react', version: '19.2.3', license: 'MIT' },
  { name: 'react-native', version: '0.86.3', license: 'MIT' },
  { name: 'react-native-reanimated', version: '4.5.1', license: 'MIT' },
  { name: 'react-native-svg', version: '15.15.4', license: 'MIT' },
  { name: 'react-native-mmkv', version: '^4.3.2', license: 'MIT' },
  { name: '@gorhom/bottom-sheet', version: '^5.2.14', license: 'MIT' },
  { name: '@rn-primitives/*', version: '^1.5.2', license: 'MIT' },
  { name: '@shopify/react-native-skia', version: '2.6.2', license: 'MIT' },
  { name: 'victory-native', version: '^42.0.1', license: 'MIT' },
  { name: 'drizzle-orm', version: '^0.45.2', license: 'Apache-2.0' },
  { name: 'zustand', version: '^5.0.15', license: 'MIT' },
  { name: 'i18next / react-i18next', version: '^26.4.1 / ^17.0.13', license: 'MIT' },
  { name: 'date-fns', version: '^4.4.0', license: 'MIT' },
  { name: 'zod', version: '^4.5.4', license: 'MIT' },
  { name: 'papaparse', version: '^5.7.0', license: 'MIT' },
];

/** Licences open source (screen spec 08 S9). */
export default function LicensesScreen() {
  const { t } = useTranslation();
  return (
    <Screen title={t('settings.pages.about.licenses')} accessory={<SettingsBack />}>
      <Text variant="bodySm" tone="t2">
        {t('settings.pages.about.licenseNotice')}
      </Text>
      {DEPS.map((dep) => (
        <View key={dep.name} style={styles.row}>
          <Text variant="body" style={styles.name}>
            {dep.name}
          </Text>
          <Text variant="caption" tone="t3">
            {dep.version} · {dep.license}
          </Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { gap: space.xxs, marginTop: space.sm },
  name: { flex: 1 },
});
