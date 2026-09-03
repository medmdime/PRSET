// App-document file helpers (spec 07.4, T-061): progress photos are copied
// into the documents directory so the row URI stays valid after the picker
// cache is cleared. Drive upload of the binaries is T-083 (never here).

/** Copy a picked image to `documentDirectory/<subdir>/<id>.jpg`; returns the stored URI. */
export async function copyToDocuments(sourceUri: string, subdir: string, id: string): Promise<string> {
  const { Directory, File, Paths } = await import('expo-file-system');
  const dir = new Directory(Paths.document, subdir);
  if (!dir.exists) dir.create();
  const dest = new File(dir, `${id}.jpg`);
  new File(sourceUri).copy(dest);
  return dest.uri;
}

/** Delete a stored file; never throws (the row is the source of truth). */
export async function deleteFile(uri: string): Promise<void> {
  try {
    const { File } = await import('expo-file-system');
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    return;
  }
}
