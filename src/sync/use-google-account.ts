// Google account state for the settings card (ticket T-080): thin wrapper
// around `src/sync/google.ts` with a `Toast` on errors. Cancelling the native
// sheet resolves `null` (no toast, the card stays in state A).

import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';

import { GoogleAuthError, signIn, signOut, type GoogleAuthCode } from './google';

function errorKey(code: GoogleAuthCode): string {
  switch (code) {
    case 'play_services':
      return 'google.error.playServices';
    case 'network':
      return 'google.error.network';
    case 'not_signed_in':
    case 'unknown':
      return 'google.error.unknown';
    case 'cancelled':
      return 'google.error.cancelled';
  }
}

export interface GoogleAccount {
  email: string | null;
  connected: boolean;
  connecting: boolean;
  /** True on success, false on cancel / error. */
  connect: () => Promise<boolean>;
  disconnect: () => Promise<void>;
}

export function useGoogleAccount(): GoogleAccount {
  const { t } = useTranslation();
  const email = useSettings((s) => s.googleAccountEmail);
  const [connecting, setConnecting] = useState(false);
  const busy = useRef(false);

  const connect = useCallback(async (): Promise<boolean> => {
    if (busy.current) return false;
    busy.current = true;
    setConnecting(true);
    try {
      const res = await signIn();
      return res !== null;
    } catch (e) {
      const code: GoogleAuthCode = e instanceof GoogleAuthError ? e.code : 'unknown';
      if (code !== 'cancelled') showToast({ message: t(errorKey(code)) });
      return false;
    } finally {
      busy.current = false;
      setConnecting(false);
    }
  }, [t]);

  const disconnect = useCallback(async (): Promise<void> => {
    if (busy.current) return;
    busy.current = true;
    setConnecting(true);
    try {
      await signOut();
    } finally {
      busy.current = false;
      setConnecting(false);
    }
  }, []);

  return { email, connected: email != null, connecting, connect, disconnect };
}
