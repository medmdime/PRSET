import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { IconButton } from '@/components/ui/IconButton';
import { IconChevronLeft } from '@/components/ui/icons';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * Back button for settings screens. New code should use `Screen back`
 * (left slot) instead; this stays as a thin wrapper for screens not yet
 * migrated (G-050 §9). Falls back to `/settings` when nothing is on top.
 */
export function SettingsBack({ fallback = '/settings' }: { fallback?: '/settings' | '/(tabs)/profile' }) {
  const router = useRouter();
  const { t } = useTranslation();
  const { c } = useTheme();
  return (
    <IconButton
      icon={<IconChevronLeft size={24} color={c.t1} />}
      label={t('common.back')}
      size={44}
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace(fallback);
      }}
    />
  );
}
