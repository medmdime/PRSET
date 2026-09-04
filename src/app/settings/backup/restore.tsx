import { useRouter } from 'expo-router';
import React from 'react';
import { useTranslation } from 'react-i18next';

import { RestoreFlow } from '@/components/backup/RestoreFlow';
import { Screen } from '@/components/ui/Screen';
import { useSettings } from '@/store/settings';
import { showToast } from '@/store/toast';

/** R1 · Restaurer depuis Drive (spec 09): the shared `RestoreFlow`.
 * `src/app/settings/_layout.tsx` lists no screens, so nothing to register. */
export default function BackupRestoreScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const set = useSettings((s) => s.set);
  return (
    <Screen title={t('backup.restoreTitle')} back>
      <RestoreFlow
        onDone={() => {
          showToast({ message: t('settings.pages.backup.done') });
          router.back();
        }}
        onKeepLocal={() => {
          set({ syncEnabled: true });
          router.back();
        }}
      />
    </Screen>
  );
}
