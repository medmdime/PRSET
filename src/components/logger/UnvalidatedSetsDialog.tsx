import { confirm } from '@/store/dialog';
import i18n from '@/i18n';
import type { UnvalidatedChoice } from '@/lib/finish-flow';

/**
 * Unvalidated-sets dialog (spec 03 §3.10a). `count` is the number of sets
 * that "validate all" would save — blank rows are not counted.
 */
export async function confirmUnvalidated(count: number): Promise<UnvalidatedChoice> {
  const title = i18n.t('workout.unvalidated.title', { count });
  const body = i18n.t('workout.unvalidated.body');
  const res = await confirm({
    title,
    body,
    confirmLabel: i18n.t('workout.unvalidated.validateAll'),
    cancelLabel: i18n.t('workout.unvalidated.continue'),
    // G-068: no dead onPress here — the finish flow (`runFinishFlow`) owns
    // the actions: it validates or drops the sets, then opens the summary.
    secondary: { label: i18n.t('workout.unvalidated.removeThem') },
  });
  if (res === true) return 'validateAll';
  if (res === 'secondary') return 'removeThem';
  return 'continue';
}
