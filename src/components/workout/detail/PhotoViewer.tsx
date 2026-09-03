import React from 'react'
import { Modal, Pressable, StyleSheet } from 'react-native'
import { Image } from 'expo-image'

/** Full-screen photo viewer for the workout detail (tap anywhere to close). */
export function PhotoViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  return (
    <Modal visible={uri != null} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" style={styles.backdrop} onPress={onClose}>
        {uri ? <Image source={{ uri }} contentFit="contain" style={styles.img} /> : null}
      </Pressable>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.9)', alignItems: 'center', justifyContent: 'center' },
  img: { width: '100%', height: '100%' },
})