import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { haptics } from '@/lib/haptics';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export interface RadioOption {
  key: string;
  label: string;
}

interface RadioSheetProps {
  title: string;
  options: RadioOption[];
  value: string;
  onChange: (key: string) => void;
}

/**
 * A settings radio list in a sheet (week start, language, rest, sound).
 * Used when > 4 options or labels are too long for a SegmentedControl.
 */
export const RadioSheet = React.forwardRef<SheetHandle, RadioSheetProps>(function RadioSheet({ title, options, value, onChange }, ref) {
  const { c } = useTheme();
  return (
    <Sheet ref={ref} title={title} snapPoints={['50%']}>
      <View style={styles.list}>
        {options.map((opt) => {
          const selected = opt.key === value;
          return (
            <Pressable
              key={opt.key}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={opt.label}
              onPress={() => {
                haptics.selection();
                onChange(opt.key);
              }}
              style={[styles.row, selected ? { backgroundColor: c.s1, borderRadius: radius.md } : null]}
            >
              <Text variant="body" style={styles.label}>
                {opt.label}
              </Text>
              {selected ? (
                <Text variant="body" tone="t1">
                  ✓
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  list: { gap: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: space.md },
  label: { flex: 1 },
});
