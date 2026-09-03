// Drive client for the backup file (docs/ARCHITECTURE.md §5, ticket T-082).
// RN-free: every function takes an injectable `fetch` so `bun test` can mock
// it. The app passes the global `fetch`. Error messages carry status codes
// only — tokens and backup contents never appear in errors.

export interface DriveFileRef {
  id: string;
  modifiedTime: string;
  etag?: string;
}

/** Any Drive failure that is not auth (401/403) or a version conflict (412). */
export class DriveError extends Error {
  readonly status: number;
  constructor(status: number, action: string) {
    super(`drive ${action} failed (${status})`);
    this.name = 'DriveError';
    this.status = status;
  }
}

/** 412 Precondition Failed on update: someone else wrote since our etag. */
export class DriveConflictError extends DriveError {
  constructor(action: string) {
    super(412, action);
    this.name = 'DriveConflictError';
  }
}

/** 401/403: the Google grant is expired or revoked — reconnect. */
export class DriveAuthError extends DriveError {
  constructor(action: string) {
    super(401, action);
    this.name = 'DriveAuthError';
  }
}

export type DriveFetch = (input: string, init?: RequestInit) => Promise<Response>;

const MULTIPART_BOUNDARY = 'prset-backup-boundary';
export const BACKUP_FILE_NAME = 'backup.json';

function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

function throwForStatus(status: number, action: string): void {
  if (status === 412) throw new DriveConflictError(action);
  if (status === 401 || status === 403) throw new DriveAuthError(action);
  throw new DriveError(status, action);
}

interface DriveFileResource {
  id?: unknown;
  modifiedTime?: unknown;
  etag?: unknown;
}

function toRef(resource: DriveFileResource, etagHeader: string | null): DriveFileRef {
  const id = typeof resource.id === 'string' ? resource.id : '';
  const modifiedTime = typeof resource.modifiedTime === 'string' ? resource.modifiedTime : '';
  const bodyEtag = typeof resource.etag === 'string' ? resource.etag : undefined;
  return { id, modifiedTime, ...(etagHeader ?? bodyEtag ? { etag: (etagHeader ?? bodyEtag) as string } : {}) };
}

/**
 * Find `backup.json` in the app-data folder. Returns the first match or
 * `null` when the user never backed up. (spec: ARCHITECTURE §5 file layout)
 */
export async function findBackupFile(
  token: string,
  fetchImpl: DriveFetch = fetch,
): Promise<DriveFileRef | null> {
  const url =
    'https://www.googleapis.com/drive/v3/files' +
    "?spaces=appDataFolder&q=name%3D'backup.json'&fields=files(id,modifiedTime,etag,md5Checksum,size)";
  const res = await fetchImpl(url, { headers: authHeaders(token) });
  if (!res.ok) throwForStatus(res.status, 'find');
  const body = (await res.json()) as { files?: DriveFileResource[] };
  const first = body.files?.[0];
  if (!first) return null;
  return toRef(first, res.headers.get('ETag'));
}

/**
 * Download the backup content. The response `ETag` header is the version to
 * send back as `If-Match` on the next update.
 */
export async function downloadBackup(
  token: string,
  fileId: string,
  fetchImpl: DriveFetch = fetch,
): Promise<{ json: string; etag: string | null }> {
  const res = await fetchImpl(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: authHeaders(token),
  });
  if (!res.ok) throwForStatus(res.status, 'download');
  return { json: await res.text(), etag: res.headers.get('ETag') };
}

/** Multipart/related body with a fixed boundary (spec: create in §5). */
function multipartBody(json: string): string {
  const metadata = JSON.stringify({ name: BACKUP_FILE_NAME, parents: ['appDataFolder'] });
  return (
    `--${MULTIPART_BOUNDARY}\r\n` +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    `${metadata}\r\n` +
    `--${MULTIPART_BOUNDARY}\r\n` +
    'Content-Type: application/json\r\n\r\n' +
    `${json}\r\n` +
    `--${MULTIPART_BOUNDARY}--`
  );
}

/**
 * Create the backup (no ref) or update it (ref + `If-Match: <etag>`).
 * Throws `DriveConflictError` on 412 (caller pulls again and retries once),
 * `DriveAuthError` on 401/403, `DriveError` otherwise.
 */
export async function uploadBackup(
  token: string,
  json: string,
  ref: DriveFileRef | null,
  fetchImpl: DriveFetch = fetch,
): Promise<DriveFileRef> {
  if (!ref) {
    const res = await fetchImpl('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: { ...authHeaders(token), 'Content-Type': `multipart/related; boundary="${MULTIPART_BOUNDARY}"` },
      body: multipartBody(json),
    });
    if (!res.ok) throwForStatus(res.status, 'create');
    const body = (await res.json()) as DriveFileResource;
    return toRef(body, res.headers.get('ETag'));
  }
  const headers: Record<string, string> = { ...authHeaders(token), 'Content-Type': 'application/json' };
  if (ref.etag) headers['If-Match'] = ref.etag;
  const res = await fetchImpl(`https://www.googleapis.com/upload/drive/v3/files/${ref.id}?uploadType=media`, {
    method: 'PATCH',
    headers,
    body: json,
  });
  if (!res.ok) throwForStatus(res.status, 'update');
  const body = (await res.json()) as DriveFileResource;
  const next = toRef(body, res.headers.get('ETag'));
  return { id: next.id || ref.id, modifiedTime: next.modifiedTime || ref.modifiedTime, ...(next.etag ? { etag: next.etag } : {}) };
}

/** Delete the backup file. A 404 (already gone) resolves silently. */
export async function deleteBackup(
  token: string,
  fileId: string,
  fetchImpl: DriveFetch = fetch,
): Promise<void> {
  const res = await fetchImpl(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (res.ok || res.status === 404) return;
  throwForStatus(res.status, 'delete');
}
