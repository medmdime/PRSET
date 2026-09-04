import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { IconCheck } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

export function EnumPicker<T extends string>({
  title,
  options,
  labels,
  value,
  multi,
  onChange,
  helper,
  required,
}: {
  title: string;
  options: T[];
  labels: (v: T) => string;
  value: T | T[];
  multi?: boolean;
  onChange: (v: T | T[]) => void;
  helper?: (v: T) => string | undefined;
  required?: boolean;
}) {
  const { t } = useTranslation();
  const { c } = useTheme();
  const ref = React.useRef<SheetHandle>(null);
  const [query, setQuery] = useState('');
  const selected = (o: T) => (multi ? (value as T[]).includes(o) : value === o);
  const display = multi
    ? ((value as T[]).length ? (value as T[]).map(labels).join(', ') : t('common.none'))
    : labels(value as T);
  const q = query.trim().toLowerCase();
  const visible = q ? options.filter((o) => labels(o).toLowerCase().includes(q)) : options;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityValue={{ text: display }}
        accessibilityHint={required ? t('common.required') : undefined}
        onPress={() => ref.current?.present()}
        style={[styles.trigger, { backgroundColor: c.s2, borderColor: c.line, borderRadius: radius.md }]}
      >
        <Text variant="bodySm">{title}</Text>
        <Text variant="bodySm" tone="t3" numberOfLines={1} style={styles.value}>
          {display}
        </Text>
      </Pressable>
      <Sheet ref={ref} title={title} snapPoints={['70%']} onDismiss={() => setQuery('')}>
        {options.length > 10 ? (
          <Field
            value={query}
            onChangeText={setQuery}
            placeholder={t('common.search')}
            accessibilityLabel={t('common.search')}
            inSheet
          />
        ) : null}
        <View style={styles.content}>
          {visible.map((o) => (
            <Pressable
              key={o}
              accessibilityRole={multi ? 'checkbox' : 'radio'}
              accessibilityState={{ checked: selected(o) }}
              accessibilityLabel={labels(o)}
              onPress={() => {
                if (multi) {
                  const arr = value as T[];
                  const next = arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o];
                  onChange(next as never);
                } else {
                  onChange(o as never);
                  ref.current?.dismiss();
                }
              }}
              style={styles.row}
            >
              <View style={styles.labelCol}>
                <Text variant="bodySm">{labels(o)}</Text>
                {helper?.(o) ? (
                  <Text variant="caption" tone="t3">
                    {helper(o)}
                  </Text>
                ) : null}
              </View>
              {multi ? (
                selected(o) ? <IconCheck size={20} /> : <View style={[styles.checkEmpty, { borderColor: c.t4 }]} />
              ) : (
                <View style={[styles.radio, { borderColor: selected(o) ? c.t1 : c.t4 }]}>
                  {selected(o) ? <View style={[styles.radioDot, { backgroundColor: c.t1 }]} /> : null}
                </View>
              )}
            </Pressable>
          ))}
        </View>
        {multi ? <Button title={t('common.validate')} onPress={() => ref.current?.dismiss()} /> : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    paddingHorizontal: space.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  value: { flex: 1, textAlign: 'right' },
  content: { gap: space.xs },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  labelCol: { flex: 1, gap: space.xxs },
  radio: {
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioDot: { width: 10, height: 10, borderRadius: radius.pill },
  checkEmpty: { width: 20, height: 20, borderRadius: radius.check, borderWidth: 1.5 },
});
