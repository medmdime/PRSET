import * as Application from 'expo-application';
import Constants from 'expo-constants';
import React, { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { Text } from '@/components/ui/Text';
import { kv } from '@/lib/mmkv';
import { showToast } from '@/store/toast';

const DEBUG_KEY = 'debug';
const TAPS = 7;

/** "PRSET x.y.z (build)" footer — 7 taps toggle the debug flag (spec 08 S0/S9). Hidden when no version is known. */
export function VersionFooter() {
  const { t } = useTranslation();
  const taps = useRef(0);
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version;
  const build = Application.nativeBuildVersion ?? '';
  if (version == null) return null;
  const onPress = () => {
    taps.current += 1;
    if (taps.current >= TAPS) {
      taps.current = 0;
      const on = !kv().getBoolean(DEBUG_KEY);
      kv().set(DEBUG_KEY, on);
      showToast({ message: t(on ? 'settings.debugOn' : 'settings.debugOff') });
    }
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={t('settings.version', { version, build })} onPress={onPress}>
      <Text variant="caption" tone="t4" align="center">
        {t('settings.version', { version, build })}
      </Text>
    </Pressable>
  );
}
