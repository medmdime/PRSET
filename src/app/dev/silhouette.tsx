import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Silhouette } from '@/components/silhouette/Silhouette';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { useTranslation } from 'react-i18next';
import { space } from '@/theme/tokens';

export default function SilhouettePreview() {
  const { t } = useTranslation();
  const [preset, setPreset] = useState<0 | 1 | 2 | 3>(0);
  const [pressed, setPressed] = useState('');
  if (!__DEV__) return null;

  const presets: { label: string; body: React.ReactNode }[] = [
    {
      label: 'Primary / secondary',
      body: <Silhouette primary={['pectoraux']} secondary={['triceps', 'epaules']} width={240} legend />,
    },
    {
      label: 'Heatmap',
      body: <Silhouette heat={{ dos: 4, fessiers: 3, quadriceps: 2, mollets: 1 }} width={240} legend />,
    },
    {
      label: 'Corps entier',
      body: <Silhouette primary={['corps_entier']} width={200} />,
    },
    {
      label: 'Tappable (front only)',
      body: (
        <Silhouette
          views={['front']}
          width={140}
          primary={['quadriceps', 'mollets']}
          onPressRegion={(m) => setPressed(m)}
        />
      ),
    },
  ];

  return (
    <Screen title="Silhouette" fixed={false}>
      <View style={styles.row}>
        {presets.map((p, i) => (
          <Button key={p.label} title={p.label} onPress={() => setPreset(i as 0 | 1 | 2 | 3)} size="sm" variant={preset === i ? 'primary' : 'secondary'} />
        ))}
      </View>
      <Card>
        <Text variant="headline">{presets[preset]!.label}</Text>
        {presets[preset]!.body}
        <Text variant="caption" tone="t3">
          {pressed ? t(`muscles.${pressed}`) : t('silhouette.front')}
        </Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', alignItems: 'center' },
});