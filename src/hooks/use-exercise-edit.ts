// Exercise edit helpers (F-009 §3): unsaved-changes guard + duplicate-name hint.

import { useEffect } from 'react'
import { useNavigation } from 'expo-router'
import { useTranslation } from 'react-i18next'

import { catalog } from '@/catalog/index'
import { db } from '@/db/client'
import { exercises } from '@/db/schema'
import { isNull } from 'drizzle-orm'
import { confirm } from '@/store/dialog'

/** beforeRemove guard: blocks navigation while the form is dirty, confirms discard. */
export function useBeforeRemoveGuard(dirty: boolean, saved: boolean) {
  const navigation = useNavigation()
  const { t } = useTranslation()
  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', (e) => {
      if (!dirty || saved) return
      e.preventDefault()
      confirm({ title: t('exercises.form.discardTitle'), body: t('exercises.form.discardBody'), confirmLabel: t('exercises.form.discard'), cancelLabel: t('common.cancel') }).then((ok) => {
        if (ok) navigation.dispatch(e.data.action)
      })
    })
    return unsub
  }, [navigation, dirty, saved, t])
}

/** True when another exercise (catalogue or custom) already uses this name. */
export function hasDuplicateName(name: string, excludeId?: string): boolean {
  const n = name.trim().toLowerCase()
  if (!n) return false
  if (catalog.exercises.some((e) => e.fr.toLowerCase() === n || e.en.toLowerCase() === n)) return true
  const rows = db.select().from(exercises).where(isNull(exercises.deletedAt)).all() as (typeof exercises.$inferSelect)[]
  return rows.some((e) => e.id !== excludeId && e.name.toLowerCase() === n)
}

/** Pick a photo (camera or gallery) and copy it into the app's exercises dir; null when cancelled. */
export async function pickExercisePhoto(prefix: string, fromCamera: boolean): Promise<string | null> {
  const picker = await import('expo-image-picker')
  const res = fromCamera
    ? await picker.launchCameraAsync({ allowsEditing: true, aspect: [1, 1], quality: 0.8 })
    : await picker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 })
  if (res.canceled) return null
  const uri = res.assets[0]!.uri
  try {
    const { File, Directory, Paths } = await import('expo-file-system')
    const dir = new Directory(Paths.document, 'exercises')
    if (!dir.exists) dir.create()
    const dest = new File(dir, `${prefix}.jpg`)
    new File(uri).copy(dest)
    return dest.uri
  } catch {
    return uri
  }
}