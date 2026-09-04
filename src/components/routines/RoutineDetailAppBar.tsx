import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { IconChevronRight } from '@/components/ui/icons';
import { screenMargin, space } from '@/theme/tokens';

import { RoutineMenu } from './RoutineMenu';

export function RoutineDetailAppBar({ title, onBack, routineId, onMove, onShare }: { title: string; onBack: () => void; routineId: string; onMove: (routineId: string) => void; onShare: (routineId: string) => void }) {
  const { t } = useTranslation();
  return (
    <View style={styles.appbar}>
      <IconButton
        icon={
          <View style={styles.backIcon}>
            <IconChevronRight size={20} />
          </View>
        }
        label={t('common.back')}
        onPress={onBack}
      />
      <Text variant="h" numberOfLines={1} style={styles.appbarTitle}>
        {title}
      </Text>
      <RoutineMenu routineId={routineId} onMove={onMove} onShare={onShare} />
    </View>
  );
}

const styles = StyleSheet.create({
  appbar: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: screenMargin },
  appbarTitle: { flex: 1, textAlign: 'center' },
  backIcon: { transform: [{ rotate: '180deg' }] },
});