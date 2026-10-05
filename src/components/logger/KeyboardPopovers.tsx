// The two menus of the numeric keyboard's toolbar: the set type and the RPE.
//
// Both open above the toolbar, in the root portal host, so they are drawn over
// the keyboard and over the session sheet. Their surface is `c.sheet` — the
// opaque equivalent of the `s2` veil. `s2` itself is white at 12 % in the dark
// register: used as a background here it let the keys show through the menu.

import * as PopoverPrimitive from '@rn-primitives/popover';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { Text, type TextTone } from '@/components/ui/Text';
import { IconCheck } from '@/components/ui/icons';
import type { SetType } from '@/domain/enums';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space, withAlpha } from '@/theme/tokens';

/** Order of the menu: the default first, then the three marked types. */
const SET_TYPE_ORDER: readonly SetType[] = ['N', 'W', 'F', 'D'];
const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;

const TYPE_TONE: Record<SetType, TextTone> = { N: 't3', W: 'warm', F: 'fail', D: 'drop' };

const formatRpe = (v: number) => String(v).replace('.', ',');

/** The pill of the toolbar that opens a menu. */
function ToolbarChip({ label, a11yLabel, ...rest }: { label: string; a11yLabel: string } & React.ComponentProps<typeof Pressable>) {
  const { c } = useTheme();
  return (
    <Pressable
      {...rest}
      accessibilityRole="button"
      accessibilityLabel={a11yLabel}
      hitSlop={8}
      style={({ pressed }) => [styles.chip, { borderColor: c.line, backgroundColor: pressed ? withAlpha(c.t1, 0.12) : 'transparent' }]}
    >
      <Text variant="caption">{label}</Text>
    </Pressable>
  );
}

/** Opaque, themed surface of a toolbar menu, placed above its trigger. */
function PopoverSurface({ title, children }: { title: string; children: React.ReactNode }) {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Overlay style={StyleSheet.absoluteFill} />
      <PopoverPrimitive.Content
        side="top"
        align="start"
        sideOffset={space.sm}
        insets={{ top: insets.top + space.sm, bottom: insets.bottom + space.sm, left: space.md, right: space.md }}
        // One plain object: the primitive's `style` does not take an array.
        style={{ ...styles.surface, backgroundColor: c.sheet, borderColor: c.line, shadowColor: scheme === 'light' ? c.t1 : c.bg }}
      >
        <Text variant="caption" tone="t3" style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        {children}
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
}

/** Set type of the focused set: Normale · Échauffement · Échec · Drop set. */
export function SetTypePopover({ current, onSelect }: { current: SetType | null; onSelect: (type: SetType) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const title = t('workout.setTypeSheetTitle');
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger asChild>
        <ToolbarChip label={t('workout.keyboard.setType')} a11yLabel={current ? `${title} : ${t(`workout.setTypes.${current}`)}` : title} />
      </PopoverPrimitive.Trigger>
      <PopoverSurface title={title}>
        {SET_TYPE_ORDER.map((k) => {
          const selected = current === k;
          return (
            <PopoverPrimitive.Close key={k} asChild>
              <Pressable
                accessibilityRole="menuitem"
                accessibilityLabel={`${t(`workout.setTypes.${k}`)}, ${t(`workout.setTypes.${k}Desc`)}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  haptics.selection();
                  onSelect(k);
                }}
                style={({ pressed }) => [styles.row, { backgroundColor: pressed ? withAlpha(c.t1, 0.14) : selected ? withAlpha(c.t1, 0.07) : 'transparent' }]}
              >
                <View style={[styles.badge, { borderColor: c.line }]}>
                  <Text variant="caption" tone={TYPE_TONE[k]}>
                    {t(`setTypes.short.${k}`)}
                  </Text>
                </View>
                <View style={styles.rowLabel}>
                  <Text variant="bodySm" numberOfLines={1}>
                    {t(`workout.setTypes.${k}`)}
                  </Text>
                  <Text variant="caption" tone="t3" numberOfLines={1}>
                    {t(`workout.setTypes.${k}Desc`)}
                  </Text>
                </View>
                <View style={styles.check}>{selected ? <IconCheck size={18} /> : null}</View>
              </Pressable>
            </PopoverPrimitive.Close>
          );
        })}
      </PopoverSurface>
    </PopoverPrimitive.Root>
  );
}

/** RPE of the focused set: 6 to 10 by halves, or none. */
export function RpePopover({ current, onSelect }: { current: number | null; onSelect: (rpe: number | null) => void }) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const title = t('workout.keyboard.rpeTitle');
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger asChild>
        <ToolbarChip label={t('workout.rpe')} a11yLabel={current != null ? `${title} : ${formatRpe(current)}` : title} />
      </PopoverPrimitive.Trigger>
      <PopoverSurface title={title}>
        <View style={styles.rpeGrid}>
          {RPE_VALUES.map((v) => {
            const selected = current === v;
            return (
              <PopoverPrimitive.Close key={v} asChild>
                <Pressable
                  accessibilityRole="menuitem"
                  accessibilityLabel={formatRpe(v)}
                  accessibilityState={{ selected }}
                  onPress={() => {
                    haptics.selection();
                    onSelect(v);
                  }}
                  style={({ pressed }) => [
                    styles.rpeChip,
                    { borderColor: selected ? c.primary : c.line, backgroundColor: selected ? c.primary : pressed ? withAlpha(c.t1, 0.14) : 'transparent' },
                  ]}
                >
                  <Text variant="caption" tabular tone={selected ? 'ink' : 't1'}>
                    {formatRpe(v)}
                  </Text>
                </Pressable>
              </PopoverPrimitive.Close>
            );
          })}
        </View>
        <PopoverPrimitive.Close asChild>
          <Pressable
            accessibilityRole="menuitem"
            onPress={() => {
              haptics.selection();
              onSelect(null);
            }}
            style={({ pressed }) => [styles.clear, { backgroundColor: pressed ? withAlpha(c.t1, 0.14) : 'transparent' }]}
          >
            <Text variant="bodySm" tone="t2">
              {t('common.clear')}
            </Text>
          </Pressable>
        </PopoverPrimitive.Close>
      </PopoverSurface>
    </PopoverPrimitive.Root>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: space.md, height: 32, borderWidth: 1, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  surface: {
    // Five RPE chips to a row: 5 × 48 + 4 × 6, inside the paddings.
    width: 292,
    padding: space.xs,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.lg,
    shadowOpacity: 0.24,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  title: { paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: space.xs },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.s6, borderRadius: radius.md },
  badge: { width: 28, height: 28, borderRadius: radius.sm, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { flex: 1, minWidth: 0 },
  check: { width: 18, alignItems: 'center' },
  rpeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s6, paddingHorizontal: space.sm, paddingVertical: space.xs },
  rpeChip: { width: 48, height: 44, borderWidth: 1, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  clear: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
});
