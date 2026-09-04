import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as Label from '@rn-primitives/label';
import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { OnboardingShell } from '@/components/onboarding/OnboardingShell';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Text } from '@/components/ui/Text';
import { avatarVeil, normalizeUsername, profileInitials, validateUsername } from '@/domain/profile';
import { newId } from '@/lib/ids';
import { useSettings } from '@/store/settings';
import { useTheme } from '@/theme/ThemeProvider';
import { radius, space } from '@/theme/tokens';

/** Copy the gallery pick into Documents/avatars/<id>.jpg; null when cancelled. */
async function pickAvatarPhoto(): Promise<string | null> {
  const picker = await import('expo-image-picker');
  const res = await picker.launchImageLibraryAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 });
  if (res.canceled) return null;
  const asset = res.assets[0];
  if (!asset) return null;
  try {
    const { Directory, File, Paths } = await import('expo-file-system');
    const dir = new Directory(Paths.document, 'avatars');
    if (!dir.exists) dir.create();
    const dest = new File(dir, `${newId()}.jpg`);
    new File(asset.uri).copy(dest);
    return dest.uri;
  } catch {
    return asset.uri;
  }
}

/** Profile 0.7 adapted (spec 01 §0.7): local username + avatar, no availability check. */
export default function ProfileScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const { c } = useTheme();
  const set = useSettings((s) => s.set);
  const stored = useSettings.getState();

  const [username, setUsername] = useState(stored.username);
  const [displayName, setDisplayName] = useState(stored.displayName);
  const [avatarUri, setAvatarUri] = useState<string | null>(stored.avatarUri);
  const [touched, setTouched] = useState(false);
  const displayNameRef = useRef<TextInput>(null);

  useEffect(() => {
    set({ onboardingStep: 'profile' });
  }, [set]);

  const valid = validateUsername(username);
  const showError = touched && username !== '' && !valid;

  // G-074: same action as Continuer (no-op while invalid — the dock button is disabled then).
  const submit = () => {
    if (!valid) return;
    set({
      username: normalizeUsername(username),
      displayName: displayName.trim().slice(0, 40),
      avatarUri,
      onboardingStep: 'questionnaire',
      questionnaireStep: 1,
    });
    router.push({ pathname: '/onboarding/questionnaire', params: { step: '1' } });
  };

  return (
    <OnboardingShell
      primaryTitle={t('common.continue')}
      primaryDisabled={!valid}
      onPrimary={submit}
    >
      <Text variant="h" accessibilityRole="header">
        {t('onboarding.profile.title')}
      </Text>
      <Text variant="caption" tone="t3">
        {t('onboarding.profile.subtitle')}
      </Text>
      <View style={styles.avatarWrap}>
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={t('onboarding.profile.avatarA11y')}
          onPress={() => {
            void pickAvatarPhoto().then((uri) => {
              if (uri) setAvatarUri(uri);
            });
          }}
          style={styles.avatarHit}
        >
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} cachePolicy="disk" contentFit="cover" style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.tile, { backgroundColor: c.s2 }]}>
              <View style={[styles.veil, { backgroundColor: avatarVeil(username || '?') }]} />
              <Text variant="h">{profileInitials(username || '?')}</Text>
            </View>
          )}
        </Pressable>
        <Button
          title={t(avatarUri ? 'onboarding.profile.changePhoto' : 'onboarding.profile.addPhoto')}
          variant="ghost"
          size="sm"
          onPress={() => {
            void pickAvatarPhoto().then((uri) => {
              if (uri) setAvatarUri(uri);
            });
          }}
        />
      </View>
      <Label.Text nativeID="profile-username-label">
        <Text variant="micro" tone="t3">
          {t('onboarding.profile.username')}
        </Text>
      </Label.Text>
      <Field
        value={username}
        onChangeText={(v) => setUsername(v.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
        placeholder={t('onboarding.profile.usernamePlaceholder')}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={20}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => displayNameRef.current?.focus()}
        onBlur={() => setTouched(true)}
        error={showError ? t('onboarding.profile.usernameError') : undefined}
        left={
          <Text tone="t4" aria-hidden>
            @
          </Text>
        }
        aria-labelledby="profile-username-label"
        accessibilityLabel={t('onboarding.profile.username')}
      />
      {!showError ? (
        <Text variant="caption" tone="t4">
          {t('onboarding.profile.usernameHint')}
        </Text>
      ) : null}
      <Label.Text nativeID="profile-displayname-label">
        <Text variant="micro" tone="t3">
          {t('onboarding.profile.displayName')}
        </Text>
      </Label.Text>
      <Field
        value={displayName}
        onChangeText={setDisplayName}
        maxLength={40}
        inputRef={displayNameRef}
        returnKeyType="done"
        onSubmitEditing={submit}
        aria-labelledby="profile-displayname-label"
        accessibilityLabel={t('onboarding.profile.displayName')}
      />
    </OnboardingShell>
  );
}

const styles = StyleSheet.create({
  avatarWrap: { alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  avatarHit: { minWidth: 96, minHeight: 96, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 96, height: 96, borderRadius: radius.avatar },
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  veil: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius.avatar },
});
