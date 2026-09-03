import React, { useEffect, useRef, useState } from 'react';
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
  const [displayed, setDisplayed] = useState(current);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (current !== null && displayed !== current) {
    setDisplayed(current);
  }

  useEffect(() => {
    if (current) {
      if (exitTimer.current) clearTimeout(exitTimer.current);
      scale.set(withSpring(1, spring('ui')));
      opacity.set(withSpring(1, spring('ui')));
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        dismiss();
        return true;
      });
      return () => sub.remove();
    } else if (displayed) {
      scale.set(withSpring(0.96, spring('ui')));
      opacity.set(withSpring(0, spring('ui')));
      exitTimer.current = setTimeout(() => setDisplayed(null), 220);
      return () => {
        if (exitTimer.current) clearTimeout(exitTimer.current);
      };
    }
  }, [current, displayed, dismiss, opacity, scale]);

  useEffect(
    () => () => {
      if (exitTimer.current) clearTimeout(exitTimer.current);
    },
    [],
  );

  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
    opacity: opacity.get(),
  }));

  if (!displayed) return null;

  const onConfirm = () => {
    if (displayed.destructive) haptics.rigid();
    resolve(true);
  };
  const onCancel = () => resolve(false);
  const onSecondary = () => {
    displayed.secondary?.onPress();
    resolve('secondary');
  };

  return (
    <View style={[StyleSheet.absoluteFill, styles.overlay, { backgroundColor: 'rgba(0,0,0,0.6)' }]} accessibilityViewIsModal>
      <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Fermer" />
      <Animated.View style={[animated, styles.cardWrap]}>
        <Card level={2} style={[styles.card, { borderColor: c.line, width: 320 }]} accessibilityRole="alert">
          <Text variant="hSm">{displayed.title}</Text>
          {displayed.body ? (
            <Text variant="bodySm" tone="t2" style={styles.body}>
              {displayed.body}
            </Text>
          ) : null}
          <View style={styles.buttons}>
            <Button
              title={displayed.confirmLabel}
              onPress={onConfirm}
              variant={displayed.destructive ? 'destructive' : 'primary'}
              size="md"
              accessibilityLabel={displayed.confirmLabel}
            />
            {displayed.secondary ? (
              <Button title={displayed.secondary.label} onPress={onSecondary} variant="secondary" size="md" accessibilityLabel={displayed.secondary.label} />
            ) : null}
            <Button
              title={displayed.cancelLabel ?? 'Annuler'}
              onPress={onCancel}
              variant="ghost"
              size="md"
              accessibilityLabel={displayed.cancelLabel ?? 'Annuler'}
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
