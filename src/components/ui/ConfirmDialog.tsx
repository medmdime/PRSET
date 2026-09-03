import React, { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { useDialogStore } from '@/store/dialog';
import { haptics } from '@/lib/haptics';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

import { Button } from './Button';
import { Card } from './Card';
import { Text } from './Text';

export function DialogHost() {
  const current = useDialogStore((s) => s.current);
  const resolve = useDialogStore((s) => s.resolve);
  const dismiss = useDialogStore((s) => s.dismiss);
  const { c } = useTheme();
  const scale = useSharedValue(0.96);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (current) {
      scale.set(withSpring(1, spring('ui')));
      opacity.set(withSpring(1, spring('ui')));
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        dismiss();
        return true;
      });
      return () => sub.remove();
    } else {
      scale.set(withSpring(0.96, spring('ui')));
      opacity.set(withSpring(0, spring('ui')));
    }
  }, [current, dismiss, opacity, scale]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
    opacity: opacity.get(),
  }));

  if (!current) return null;

  const onConfirm = () => {
    if (current.destructive) haptics.rigid();
    resolve(true);
  };
  const onCancel = () => resolve(false);
  const onSecondary = () => {
    current.secondary?.onPress();
    resolve('secondary');
  };

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: 'rgba(0,0,0,0.6)' }]} accessibilityViewIsModal>
      <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Fermer" />
      <Animated.View style={[animated, styles.cardWrap]}>
        <Card level={2} style={[styles.card, { borderColor: c.line, width: 320 }]}>
          <Text variant="hSm">{current.title}</Text>
          {current.body ? (
            <Text variant="bodySm" tone="t2" style={styles.body}>
              {current.body}
            </Text>
          ) : null}
          <View style={styles.buttons}>
            <Button
              title={current.confirmLabel}
              onPress={onConfirm}
              variant={current.destructive ? 'destructive' : 'primary'}
              size="md"
              accessibilityLabel={current.confirmLabel}
            />
            {current.secondary ? (
              <Button title={current.secondary.label} onPress={onSecondary} variant="secondary" size="md" accessibilityLabel={current.secondary.label} />
            ) : null}
            <Button
              title={current.cancelLabel ?? 'Annuler'}
              onPress={onCancel}
              variant="ghost"
              size="md"
              accessibilityLabel={current.cancelLabel ?? 'Annuler'}
            />
          </View>
        </Card>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { justifyContent: 'center', alignItems: 'center' },
  cardWrap: {},
  card: { padding: space.xl, gap: space.md, borderRadius: radius.card },
  body: { marginTop: space.xs },
  buttons: { gap: space.sm, marginTop: space.md },
});
