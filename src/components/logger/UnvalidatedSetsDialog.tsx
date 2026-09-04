import { confirm } from '@/store/dialog';
import i18n from '@/i18n';

export async function confirmUnvalidated(count: number): Promise<'validateAll' | 'removeThem' | 'continue'> {
  const title = i18n.t('workout.unvalidated.title', { count });
  const body = i18n.t('workout.unvalidated.body');
  const res = await confirm({
    title,
    body,
    confirmLabel: i18n.t('workout.unvalidated.validateAll'),
    cancelLabel: i18n.t('workout.unvalidated.continue'),
    // G-068: no dead onPress here — the finish flow (use-finish-workout)
    // owns the action: 'secondary' resolves to 'removeThem' below, which
    // sets dropUncompleted before continuing to the summary.
    secondary: { label: i18n.t('workout.unvalidated.removeThem') },
  });
  if (res === true) return 'validateAll';
  if (res === 'secondary') return 'removeThem';
  return 'continue';
}
