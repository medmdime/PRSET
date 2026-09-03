// RN-only CSV file picking (expo-document-picker + expo-file-system).
// Never imported by bun tests — the pure parsers take the text.

import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';

export interface PickedCsv {
  fileName: string;
  text: string;
}

/** System file picker → CSV text. Null when the user cancels. */
export async function pickCsvFile(): Promise<PickedCsv | null> {
  const res = await getDocumentAsync({
    type: ['text/csv', 'text/comma-separated-values', 'public.comma-separated-values-text', '*/*'],
    copyToCacheDirectory: true,
  });
  if (res.canceled) return null;
  const asset = res.assets[0];
  if (!asset) return null;
  const text = await new File(asset.uri).text();
  return { fileName: asset.name || asset.uri.split('/').pop() || 'import.csv', text };
}
