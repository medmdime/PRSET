import { Alert } from 'react-native';

export interface ConfirmOptions {
  title: string;
  body?: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  // G-068: onPress is optional — callers that resolve via the return value
  // (e.g. UnvalidatedSetsDialog) pass no handler.
  secondary?: { label: string; onPress?: () => void };
}

/**
 * Native confirmation alert (K-009). Same promise contract as the former
 * JS overlay so no call site changes: resolves `true` on confirm,
 * `'secondary'` on the optional third button, `false` on cancel/dismiss.
 */
export function confirm(opts: ConfirmOptions): Promise<boolean | 'secondary'> {
  return new Promise<boolean | 'secondary'>((resolve) => {
    Alert.alert(
      opts.title,
      opts.body,
      [
        { text: opts.cancelLabel ?? 'Annuler', style: 'cancel', onPress: () => resolve(false) },
        ...(opts.secondary
          ? [
              {
                text: opts.secondary.label,
                onPress: () => {
                  opts.secondary?.onPress?.();
                  resolve('secondary' as const);
                },
              },
            ]
          : []),
        {
          text: opts.confirmLabel,
          style: opts.destructive ? 'destructive' : 'default',
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
