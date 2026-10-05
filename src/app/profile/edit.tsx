import { ids } from '@/testing/ids';
import { headerActions } from '@/components/navigation/header-actions';
import { SheetBackground } from '@/components/navigation/sheet';
import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { format } from 'date-fns';
import { enUS, fr } from 'date-fns/locale';
import { useRouter, Stack } from 'expo-router';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/profile/Avatar';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Text } from '@/components/ui/Text';
import { isValidProfileLink } from '@/domain/profile';
import { isValidUsername, normalizeUsername } from '@/domain/username';
import { useLocale } from '@/lib/locale';
import { showToast } from '@/store/toast';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Edit profile 5.2 (spec 06.2 adapted — no « compte privé »). Ticket T-053. */
export default function EditProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const locale = useLocale();
  const dateLocale = locale === 'en' ? enUS : fr;
  const set = useSettings((s) => s.set);
  const s = useSettings.getState();

  const [username, setUsername] = useState(s.username);
  const [displayName, setDisplayName] = useState(s.displayName);
  const [bio, setBio] = useState(s.bio);
  const [link, setLink] = useState(s.link);
  const [sex, setSex] = useState<'m' | 'f' | 'other' | null>(s.sex);
  const [birthDate, setBirthDate] = useState<Date | null>(s.birthDate ? new Date(s.birthDate) : null);
  const [showPicker, setShowPicker] = useState(false);

  const usernameBad = username.trim() !== '' && !isValidUsername(username);
  const linkBad = link.trim() !== '' && !isValidProfileLink(link);
  const canSave = !usernameBad && !linkBad;

  const onSave = () => {
    if (!canSave) return;
    set({
      username: normalizeUsername(username),
      displayName: displayName.trim().slice(0, 40),
      bio: bio.slice(0, 150),
      link: link.trim(),
      sex,
      birthDate: birthDate ? birthDate.toISOString().slice(0, 10) : null,
    });
    showToast({ message: t('profile.edit.toastSaved') });
    router.back();
  };

  return (
    <>
    {/* H-013: compact editor header — Annuler / Enregistrer live in the
        native header instead of the content. */}
    <Stack.Screen
      options={{
        title: t('profile.edit.title'),
        ...headerActions({
          left: [{ kind: 'text', label: t('common.cancel'), onPress: () => router.back(), testID: ids.sheet.cancel }],
          right: [{ kind: 'text', role: 'confirm', label: t('common.save'), disabled: !canSave, onPress: onSave, testID: ids.sheet.save }],
        }),
      }}
    />
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <View style={styles.avatar}>
          <Avatar name={displayName.trim() || username.trim() || '?'} size={96} />
        </View>
        <Field
          label={t('profile.edit.username')}
          value={username}
          onChangeText={(v) => setUsername(v.toLowerCase())}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={20}
          error={usernameBad ? t('profile.edit.usernameError') : undefined}
        />
        {!usernameBad ? (
          <Text variant="caption" tone="t3">
            {t('profile.edit.usernameHint')}
          </Text>
        ) : null}
        <Field label={t('profile.edit.name')} value={displayName} onChangeText={setDisplayName} maxLength={40} />
        <Field label={t('profile.edit.bio')} value={bio} onChangeText={setBio} multiline maxLength={150} />
        <Text variant="caption" tone="t3">
          {t('common.charCount', { count: bio.length, max: 150 })}
        </Text>
        <Field
          label={t('profile.edit.link')}
          value={link}
          onChangeText={setLink}
          autoCapitalize="none"
          autoCorrect={false}
          error={linkBad ? t('profile.edit.linkError') : undefined}
        />
        <Text variant="micro" tone="t3">
          {t('profile.edit.privateSection')}
        </Text>
        <Text variant="caption" tone="t3">
          {t('profile.edit.privateHint')}
        </Text>
        <Text variant="caption" tone="t2">
          {t('profile.edit.sex.label')}
        </Text>
        <SegmentedControl
          options={[
            { key: 'm', label: t('profile.edit.sex.m') },
            { key: 'f', label: t('profile.edit.sex.f') },
            { key: 'other', label: t('profile.edit.sex.other') },
            { key: 'unset', label: t('profile.edit.sex.unset') },
          ]}
          value={sex ?? 'unset'}
          onChange={(key) => setSex(key === 'unset' ? null : (key as 'm' | 'f' | 'other'))}
        />
        <Text variant="caption" tone="t2">
          {t('profile.edit.birthDate')}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.edit.birthDate')}
          onPress={() => setShowPicker(true)}
          style={[styles.dateRow, { backgroundColor: c.s1, borderColor: c.line }]}
        >
          <Text variant="body" tone={birthDate ? 't1' : 't3'}>
            {birthDate ? format(birthDate, 'dd/MM/yyyy', { locale: dateLocale }) : '—'}
          </Text>
        </Pressable>
        {showPicker ? (
          <DateTimePicker
            value={birthDate ?? new Date()}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            maximumDate={new Date()}
            onValueChange={(_, d) => {
              if (Platform.OS === 'android') setShowPicker(false);
              setBirthDate(d);
            }}
            onDismiss={() => setShowPicker(false)}
          />
        ) : null}
        {showPicker && Platform.OS === 'ios' ? (
          <Button title={t('common.done')} variant="ghost" size="sm" onPress={() => setShowPicker(false)} />
        ) : null}
        <Text variant="caption" tone="t3">
          {t('profile.edit.birthDateHint')}
        </Text>
      </KeyboardAvoidingView>
    </Screen>
    <SheetBackground />
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: space.md },
  avatar: { alignItems: 'center', gap: space.sm },
  dateRow: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
  },
});
