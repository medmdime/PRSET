import { useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { confirmUnvalidated } from '@/components/logger/UnvalidatedSetsDialog';
import { runFinishFlow } from '@/lib/finish-flow';
import { showToast } from '@/store/toast';

/**
 * « Terminer » (spec 03 §3.10): the unvalidated-sets dialog, then the summary.
 * The flow itself is `runFinishFlow` — re-entrant safe, and it opens the
 * summary at most once however many times the button is pressed.
 *
 * The dialog is imported statically: loaded on demand, the first press waited
 * for the module while nothing showed, and every extra press queued one more
 * dialog and one more summary.
 */
export function useFinishWorkout() {
  const router = useRouter();
  const { t } = useTranslation();
  return useCallback(() => {
    runFinishFlow({
      ask: confirmUnvalidated,
      openSummary: () => router.push('/logger/summary'),
    }).catch(() => {
      showToast({ message: t('common.error') });
    });
  }, [router, t]);
}
