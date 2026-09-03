// « Partager » sheet (spec 04 §4.5, ticket T-034 §5): two rows —
// « Envoyer le fichier » (`.prset-routine.json` through the system share
// sheet) and « Copier le lien » (`prset://routine/import?d=…`, disabled
// above the 2 KB budget). Presented from `RoutineMenuSheet`.

import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { Text } from '@/components/ui/Text';
import { db } from '@/db/client';
import { canShareAsLink } from '@/share/routine-file';
import { copyRoutineLink, getRoutineFile, shareRoutine } from '@/share/routine-export';
import { space } from '@/theme/tokens';

export interface RoutineShareSheetHandle {
  present: (routineId: string) => void;
  dismiss: () => void;
}

export const RoutineShareSheet = forwardRef<RoutineShareSheetHandle>(function RoutineShareSheet(_props: object, ref) {
  const { t } = useTranslation();
  const sheetRef = useRef<SheetHandle>(null);
  const [routineId, setRoutineId] = useState<string | null>(null);

  useImperativeHandle(ref, () => ({
    present: (id) => {
      setRoutineId(id);
      sheetRef.current?.present();
    },
    dismiss: () => sheetRef.current?.dismiss(),
  }));

  let linkable = false;
  if (routineId) {
    try {
      linkable = canShareAsLink(getRoutineFile(db, routineId));
    } catch {
      linkable = false;
    }
  }

  const close = () => sheetRef.current?.dismiss();

  return (
    <Sheet ref={sheetRef} snapPoints={['40%']} title={t('routines.share.title')}>
      <View style={styles.content}>
        <Button
          title={t('routines.share.file')}
          variant="ghost"
          onPress={() => {
            if (routineId) void shareRoutine(db, routineId).then(close);
          }}
        />
        <Button
          title={t('routines.share.link')}
          variant="ghost"
          disabled={!linkable}
          onPress={() => {
            if (routineId) void copyRoutineLink(db, routineId).then(close);
          }}
        />
        {!linkable && routineId ? (
          <Text variant="caption" tone="t3">
            {t('routines.share.tooLarge')}
          </Text>
        ) : null}
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  content: { gap: space.sm },
});
