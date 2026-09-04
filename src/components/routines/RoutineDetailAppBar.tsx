import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { IconChevronRight } from '@/components/ui/icons';
import { screenMargin, space } from '@/theme/tokens';

export function RoutineDetailAppBar({ title, onBack, onMenu }: { title: string; onBack: () => void; onMenu: () => void }) {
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
      <IconButton icon="more-horizontal" label={t('common.options')} onPress={onMenu} />
    </View>
  );
}

const styles = StyleSheet.create({
  appbar: { flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: screenMargin },
  appbarTitle: { flex: 1, textAlign: 'center' },
  backIcon: { transform: [{ rotate: '180deg' }] },
});