import React from 'react';
import { Toaster } from 'sonner-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme/ThemeProvider';

export function ToastHost() {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Toaster
      position="bottom-center"
      theme={scheme === 'light' ? 'light' : 'dark'}
      offset={insets.bottom + 88}
      toastOptions={{
        style: { backgroundColor: c.s2, borderColor: c.line, borderWidth: 1, borderRadius: 16, padding: 16 },
        descriptionStyle: { color: c.t1 },
      }}
      richColors
      closeButton={false}
    />
  );
}
