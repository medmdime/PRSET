// Folder row (spec 04.2): name, count via plural keys, chevron with spring
// rotation, animated expand/collapse (interruptible, reduce-motion aware),
// tap expand/collapse, long-press → native rename/delete menu.

import { MenuView, type MenuAction, type NativeActionEvent } from '@expo/ui/community/menu';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { Text } from '@/components/ui/Text';
import { IconChevronRight } from '@/components/ui/icons';
import { spring } from '@/theme/motion';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

// Interruptible layout animation for the expand/collapse (spring 'ui').
// Built once at module scope so it is not recreated every render.
const EXPAND_LAYOUT = LinearTransition.springify().dampingRatio(1).duration(320);

export function FolderRow({
  folder,
  count,
  expanded,
  onToggle,
  onRename,
  onDelete,
  children,
}: {
  folder: { id: string; name: string };
  count: number;
  expanded: boolean;
  onToggle: () => void;
  onRename: () => void;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const reduceMotion = useReducedMotion();
  const rotate = useSharedValue(expanded ? 90 : 0);
  React.useEffect(() => {
    rotate.set(withSpring(expanded ? 90 : 0, spring('snappy')));
  }, [expanded, rotate]);
  const animated = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotate.get()}deg` }] }));
  const actions: MenuAction[] = [
    { id: 'rename', title: t('routines.folders.rename'), image: 'pencil' },
    { id: 'delete', title: t('routines.folders.delete'), image: 'trash', attributes: { destructive: true } },
  ];
  const onPressAction = ({ nativeEvent }: NativeActionEvent) => {
    if (nativeEvent.event === 'rename') onRename();
    else if (nativeEvent.event === 'delete') onDelete();
  };
  // G-067: the wrapper is not an accessible element — only the header row is
  // a button, children stay separate accessible elements for VoiceOver.
  return (
    <View accessible={false}>
      <MenuView actions={actions} onPressAction={onPressAction} shouldOpenOnLongPress>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${folder.name}, ${t('routines.folders.count', { count })}`}
          onPress={onToggle}
          style={[styles.row, { backgroundColor: c.s1, borderColor: c.line }]}
        >
          <Animated.View style={animated}>
            <IconChevronRight size={16} color={c.t3} />
          </Animated.View>
          <Text variant="headline" style={styles.name} numberOfLines={1}>
            {folder.name}
          </Text>
          <Text variant="caption" tone="t3">
            {t('routines.folders.count', { count })}
          </Text>
        </Pressable>
      </MenuView>
      {expanded ? (
        <Animated.View
          layout={reduceMotion ? undefined : EXPAND_LAYOUT}
          entering={reduceMotion ? undefined : FadeIn.duration(150)}
          exiting={reduceMotion ? undefined : FadeOut.duration(150)}
          style={styles.content}
        >
          {children}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { height: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, borderWidth: StyleSheet.hairlineWidth, borderRadius: radius.md },
  name: { flex: 1 },
  // G-067: no indent — the DragList uses the parent width, cards are never shifted or clipped.
  content: { gap: space.md, paddingTop: space.sm },
});
