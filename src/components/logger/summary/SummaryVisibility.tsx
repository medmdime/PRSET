import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { Toggle } from '@/components/ui/Toggle';
import type { Visibility } from '@/domain/enums';
import { space } from '@/theme/tokens';

export function SummaryVisibility({
  visibility,
  onChange,
  publishToStrava,
  onPublishChange,
  stravaConnected,
}: {
  visibility: Visibility;
  onChange: (v: Visibility) => void;
  publishToStrava: boolean;
  onPublishChange: (v: boolean) => void;
  stravaConnected: boolean;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.wrap}>
      <Text variant="micro" tone="t3">
        {t('workout.summary.visibility')}
      </Text>
      <SegmentedControl
        options={[
          { key: 'public', label: t('visibility.public') },
          { key: 'followers', label: t('visibility.followers') },
          { key: 'private', label: t('visibility.private') },
        ]}
        value={visibility}
        onChange={(k) => onChange(k as Visibility)}
      />
      {stravaConnected ? (
        <View style={styles.stravaRow}>
          <Text variant="bodySm" style={styles.stravaLabel}>
            {t('workout.summary.strava')}
          </Text>
          <Toggle value={visibility === 'private' ? false : publishToStrava} onValueChange={onPublishChange} disabled={visibility === 'private'} />
        </View>
      ) : null}
      {stravaConnected && visibility === 'private' ? (
        <Text variant="caption" tone="t3">
          {t('workout.summary.stravaPrivateHint')}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.sm },
  stravaRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  stravaLabel: { flex: 1 },
});
