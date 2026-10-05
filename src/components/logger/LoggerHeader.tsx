import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTranslation } from 'react-i18next';
import Animated, { Extrapolation, interpolate, useAnimatedStyle } from 'react-native-reanimated';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { IconChevronDown } from '@/components/ui/icons';
import { WorkoutMenu } from '@/components/logger/WorkoutMenu';
import { useWorkoutPresentation } from '@/components/logger/WorkoutPresentationProvider';
import { useTheme } from '@/theme/ThemeProvider';
import { useChrono } from '@/store/active-workout';
import { radius, space, type } from '@/theme/tokens';

export function LoggerHeader({
  title,
  onTitleChange,
  onClose,
  onFinish,
  cancelTitle,
  finishTitle,
}: {
  title: string;
  onTitleChange: (t: string) => void;
  onClose: () => void;
  onFinish: () => void;
  /** Edit mode (T-024): left ✕ becomes a ghost « Annuler » button. */
  cancelTitle?: string;
  /** Edit mode (T-024): right « Terminer » becomes « Enregistrer ». */
  finishTitle?: string;
}) {
  const { c, scheme, a11y } = useTheme();
  const { t } = useTranslation();
  // G-058: the 1 Hz chrono tick lives here so only the header re-renders.
  const chrono = useChrono();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  return (
    <View style={[styles.header, { backgroundColor: a11y.reduceTransparency ? c.bg : c.chrome }]}>
      {a11y.reduceTransparency ? null : (
        <BlurView tint={scheme === 'light' ? 'light' : 'dark'} intensity={20} style={StyleSheet.absoluteFill} />
      )}
      {cancelTitle ? (
        <Button title={cancelTitle} variant="ghost" size="sm" onPress={onClose} />
      ) : (
        <IconButton icon="close" label={t('workout.minimizeA11y')} onPress={onClose} size={40} variant="ghost" />
      )}
      <View style={styles.centre}>
        {editing ? (
          <TextInput
            value={draft}
            onChangeText={setDraft}
            autoFocus
            selectTextOnFocus
            maxLength={60}
            placeholderTextColor={c.t3}
            onBlur={() => {
              setEditing(false);
              if (draft.trim()) onTitleChange(draft.trim());
            }}
            onSubmitEditing={() => {
              setEditing(false);
              if (draft.trim()) onTitleChange(draft.trim());
            }}
            style={[type.headline, styles.input, { color: c.t1, borderColor: c.line }]}
          />
        ) : (
          <Pressable onPress={() => { setDraft(title); setEditing(true); }} hitSlop={8} style={styles.titleRow}>
            <Text variant="headline" numberOfLines={1} ellipsizeMode="tail" style={styles.titleText}>
              {title}
            </Text>
            <IconChevronDown size={14} color={c.t3} />
          </Pressable>
        )}
        <Text variant="num" tabular tone="t3">
          {chrono}
        </Text>
      </View>
      <Button title={finishTitle ?? t('workout.finish')} variant="success" size="sm" haptic="light" onPress={onFinish} />
      <WorkoutMenu />
    </View>
  );
}

/** The list has to travel this far (pt) under the bar before its edge is fully drawn. */
const EDGE_APPEARS_OVER = 12;

/**
 * The lower edge of the logger header: a hairline that is only there while
 * content is scrolled under the bar. At rest the bar and the list share one
 * ground and nothing is drawn. (It replaces a 24-pt gradient of the ground
 * colour laid over the top of the list, which read as a dirty shadow on the
 * first card.) Driven by the list's scroll offset on the UI thread.
 */
export function LoggerScrollEdge() {
  const { c } = useTheme();
  const { listScrollY } = useWorkoutPresentation();
  const animated = useAnimatedStyle(() => ({
    opacity: interpolate(listScrollY.get(), [0, EDGE_APPEARS_OVER], [0, 1], Extrapolation.CLAMP),
  }));
  return <Animated.View pointerEvents="none" style={[styles.edge, { backgroundColor: c.line }, animated]} />;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s10,
    paddingHorizontal: space.lg,
    // Room for the grabber of the sheet above the row.
    paddingTop: space.xl,
    paddingBottom: space.md,
  },
  centre: { flex: 1, gap: space.xxs, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  titleText: { flexShrink: 1 },
  input: { borderWidth: 1, borderRadius: radius.sm, paddingVertical: space.xs, paddingHorizontal: space.sm },
  // Absolute, so the measured height of the header does not change.
  edge: { position: 'absolute', left: 0, right: 0, bottom: 0, height: StyleSheet.hairlineWidth },
});
