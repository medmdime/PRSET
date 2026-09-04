import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTranslation } from 'react-i18next';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { IconChevronDown, IconMoreHorizontal } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { useChrono } from '@/store/active-workout';
import { fonts, radius, space } from '@/theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function LoggerHeader({
  title,
  onTitleChange,
  onClose,
  onFinish,
  onMenu,
  cancelTitle,
  finishTitle,
}: {
  title: string;
  onTitleChange: (t: string) => void;
  onClose: () => void;
  onFinish: () => void;
  onMenu: () => void;
  /** Edit mode (T-024): left ✕ becomes a ghost « Annuler » button. */
  cancelTitle?: string;
  /** Edit mode (T-024): right « Terminer » becomes « Enregistrer ». */
  finishTitle?: string;
}) {
  const { c, scheme, a11y } = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  // G-058: the 1 Hz chrono tick lives here so only the header re-renders.
  const chrono = useChrono();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  return (
    <View style={[styles.header, { paddingTop: insets.top + 4, backgroundColor: a11y.reduceTransparency ? c.bg : c.chrome }]}>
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
            style={[styles.input, { color: c.t1, borderColor: c.line, fontFamily: fonts.sans }]}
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
      <IconButton icon={<IconMoreHorizontal size={20} color={c.t3} />} label={t('common.moreActions')} onPress={onMenu} size={44} />
    </View>
  );
}

/** 24-pt gradient scroll edge under the logger header (spec 11.5: mask, no rule). */
export function LoggerScrollEdge() {
  const { c } = useTheme();
  return (
    <View style={styles.edge} pointerEvents="none">
      <Svg width="100%" height={24}>
        <Defs>
          <LinearGradient id="loggerEdge" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={c.bg} stopOpacity={1} />
            <Stop offset="1" stopColor={c.bg} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x={0} y={0} width="100%" height={24} fill="url(#loggerEdge)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: space.lg,
    paddingBottom: space.md,
  },
  centre: { flex: 1, gap: 2, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  titleText: { flexShrink: 1 },
  input: { fontSize: 17, borderWidth: 1, borderRadius: radius.sm, paddingVertical: space.xs, paddingHorizontal: space.sm },
  edge: { height: 24, marginBottom: -24, zIndex: 5 },
});
