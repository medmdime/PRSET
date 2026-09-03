import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { Text } from '@/components/ui/Text';
import { Button } from '@/components/ui/Button';
import { IconChevronDown } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';
import { fonts } from '@/theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function LoggerHeader({
  title,
  onTitleChange,
  chrono,
  subtitle,
  onClose,
  onFinish,
  onMenu,
}: {
  title: string;
  onTitleChange: (t: string) => void;
  chrono: string;
  subtitle?: string | null;
  onClose: () => void;
  onFinish: () => void;
  onMenu: () => void;
}) {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  return (
    <View style={[styles.container, { paddingTop: insets.top, backgroundColor: c.chrome, borderBottomColor: c.line }]}>
      <BlurView tint={scheme === 'light' ? 'light' : 'dark'} intensity={30} style={StyleSheet.absoluteFill} />
      <View style={styles.row1}>
        <IconButton icon="close" label={t('common.close')} onPress={onClose} size={44} variant="ghost" />
        {editing ? (
          <TextInput
            value={draft}
            onChangeText={setDraft}
            autoFocus
            selectTextOnFocus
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
          <Pressable onPress={() => { setDraft(title); setEditing(true); }} style={styles.titleWrap} hitSlop={8}>
            <Text variant="hSm">{title}</Text>
            <IconChevronDown size={14} color={c.t3} />
          </Pressable>
        )}
        <Button title={t('workout.finish')} variant="success" size="sm" onPress={onFinish} />
      </View>
      <View style={styles.row2}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="num" tabular>
            {chrono}
          </Text>
          {subtitle ? (
            <Text variant="caption" tone="t3" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <IconButton icon="more-horizontal" label={t('common.moreActions')} onPress={onMenu} size={44} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 8, gap: 4, borderBottomWidth: StyleSheet.hairlineWidth, paddingBottom: 4 },
  row1: { height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  titleWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, textAlign: 'center', fontSize: 18, borderWidth: 1, borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 },
  row2: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, minHeight: 32 },
});
