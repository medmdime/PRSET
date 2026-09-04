// Folder sheet: create / rename with inline empty-name validation
// (spec 04.2). Delete confirm lives in the caller (ConfirmDialog).

import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Sheet, type SheetHandle } from '@/components/ui/Sheet';
import { db } from '@/db/client';
import { createFolder, renameFolder } from '@/db/repo/routines';
import { showToast } from '@/store/toast';
import { space } from '@/theme/tokens';

export interface FolderSheetHandle {
  presentCreate: (onCreated?: (id: string) => void) => void;
  presentRename: (folder: { id: string; name: string }) => void;
  dismiss: () => void;
}

export const FolderSheet = forwardRef<FolderSheetHandle>(function FolderSheet(_, ref) {
  const { t } = useTranslation();
  const sheetRef = useRef<SheetHandle>(null);
  const [mode, setMode] = useState<'create' | 'rename'>('create');
  const [folderId, setFolderId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState(false);
  const createdCb = useRef<((id: string) => void) | null>(null);

  useImperativeHandle(ref, () => ({
    presentCreate: (onCreated) => {
      createdCb.current = onCreated ?? null;
      setMode('create');
      setFolderId(null);
      setName('');
      setError(false);
      sheetRef.current?.present();
    },
    presentRename: (folder) => {
      createdCb.current = null;
      setMode('rename');
      setFolderId(folder.id);
      setName(folder.name);
      setError(false);
      sheetRef.current?.present();
    },
    dismiss: () => sheetRef.current?.dismiss(),
  }));

  const onSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(true);
      return;
    }
    if (mode === 'create') {
      const folder = createFolder(db, trimmed.slice(0, 40));
      showToast({ message: t('routines.toast.folderCreated') });
      sheetRef.current?.dismiss();
      createdCb.current?.(folder.id);
    } else if (folderId) {
      renameFolder(db, folderId, trimmed.slice(0, 40));
      sheetRef.current?.dismiss();
    }
  };

  return (
    <Sheet ref={sheetRef} snapPoints={['40%']} title={t(mode === 'create' ? 'routines.folders.createTitle' : 'routines.folders.renameTitle')}>
      <View style={styles.content}>
        <Field label={t('routines.folders.namePlaceholder')} value={name} onChangeText={(v) => { setName(v); setError(false); }} placeholder={t('routines.folders.namePlaceholder')} maxLength={40} autoFocus inSheet returnKeyType="done" onSubmitEditing={onSave} error={error ? t('routines.folders.errorEmpty') : undefined} />
        <Button title={t(mode === 'create' ? 'routines.folders.create' : 'common.save')} variant="primary" size="lg" disabled={!name.trim()} haptic="light" onPress={onSave} />
        <Button title={t('common.cancel')} variant="ghost" size="md" onPress={() => sheetRef.current?.dismiss()} />
      </View>
    </Sheet>
  );
});

const styles = StyleSheet.create({
  content: { gap: space.md },
});
