import React from 'react'
import { Dimensions, FlatList, Modal, StyleSheet, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Image } from 'expo-image'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { IconButton } from '@/components/ui/IconButton'
import { useTheme } from '@/theme/ThemeProvider'
import { screenMargin } from '@/theme/tokens'

interface ViewerPhoto {
  id: string;
  uri: string;
}

interface Props {
  photos: ViewerPhoto[];
  index: number | null;
  onClose: () => void;
}

/** Full-screen photo viewer for the workout detail: pages horizontally between photos, ✕ to close. */
export function PhotoViewer({ photos, index, onClose }: Props) {
  const { t } = useTranslation()
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const width = Dimensions.get('window').width
  return (
    <Modal visible={index != null} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.backdrop, { backgroundColor: c.scrimStrong }]}>
        {index != null ? (
          <FlatList
            data={photos}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            initialScrollIndex={index}
            getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
            renderItem={({ item }) => <Image source={{ uri: item.uri }} cachePolicy="disk" contentFit="contain" style={[styles.img, { width }]} />}
          />
        ) : null}
        <View style={[styles.close, { top: insets.top + 8, right: screenMargin }]}>
          <IconButton icon="close" label={t('common.close')} size={44} onPress={onClose} />
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  img: { height: '100%' },
  close: { position: 'absolute' },
})
