// Tests for the Drive client (ticket T-082): mocked fetch covers find
// (found / not found), download (etag), create (POST multipart with
// `parents: ['appDataFolder']`), update (PATCH with `If-Match`), 412 →
// `DriveConflictError`, 401 → `DriveAuthError`.

import { describe, expect, test } from 'bun:test';

import {
  DriveAuthError,
  DriveConflictError,
  DriveError,
  deleteBackup,
  downloadBackup,
  findBackupFile,
  uploadBackup,
  type DriveFetch,
} from './drive';

interface SeenRequest {
  url: string;
  init?: RequestInit;
}

function mockResponse(opts: { status: number; jsonBody?: unknown; textBody?: string; etag?: string | null }): Response {
  const headers = new Headers();
  if (opts.etag !== undefined && opts.etag !== null) headers.set('ETag', opts.etag);
  const status = opts.status;
  const body = opts.jsonBody !== undefined ? JSON.stringify(opts.jsonBody) : (opts.textBody ?? '');
  return new Response(body, { status, headers });
}

function mockFetch(handler: (seen: SeenRequest) => Response): { fetchImpl: DriveFetch; seen: SeenRequest[] } {
  const seen: SeenRequest[] = [];
  const fetchImpl: DriveFetch = (input, init) => {
    seen.push({ url: input, init });
    return Promise.resolve(handler(seen[seen.length - 1] as SeenRequest));
  };
  return { fetchImpl, seen };
}

describe('findBackupFile', () => {
  test('returns the file ref when backup.json exists', async () => {
    const { fetchImpl, seen } = mockFetch(() =>
      mockResponse({ status: 200, jsonBody: { files: [{ id: 'file-1', modifiedTime: '2026-09-01T10:00:00.000Z' }] }, etag: null }),
    );
    const ref = await findBackupFile('token-abc', fetchImpl);
    expect(ref?.id).toBe('file-1');
    expect(ref?.modifiedTime).toBe('2026-09-01T10:00:00.000Z');
    expect(seen[0]?.url).toContain('spaces=appDataFolder');
    expect(seen[0]?.url).toContain("name%3D'backup.json'");
    expect((seen[0]?.init?.headers as Record<string, string>)['Authorization']).toBe('Bearer token-abc');
  });

  test('returns null when no backup exists', async () => {
    const { fetchImpl } = mockFetch(() => mockResponse({ status: 200, jsonBody: { files: [] }, etag: null }));
    expect(await findBackupFile('token-abc', fetchImpl)).toBeNull();
  });

  test('401 throws DriveAuthError', async () => {
    const { fetchImpl } = mockFetch(() => mockResponse({ status: 401, textBody: 'unauthorized' }));
    await expect(findBackupFile('token-abc', fetchImpl)).rejects.toBeInstanceOf(DriveAuthError);
  });
});

describe('downloadBackup', () => {
  test('returns the body JSON and the ETag version header', async () => {
    const { fetchImpl, seen } = mockFetch(() =>
      mockResponse({ status: 200, textBody: '{"schemaVersion":1}', etag: '"v42"' }),
    );
    const res = await downloadBackup('tok', 'file-1', fetchImpl);
    expect(res.json).toBe('{"schemaVersion":1}');
    expect(res.etag).toBe('"v42"');
    expect(seen[0]?.url).toBe('https://www.googleapis.com/drive/v3/files/file-1?alt=media');
  });
});

describe('uploadBackup', () => {
  test('creates with POST multipart (parents appDataFolder) when no ref exists', async () => {
    const { fetchImpl, seen } = mockFetch(() =>
      mockResponse({ status: 200, jsonBody: { id: 'new-id', modifiedTime: '2026-09-03T10:00:00.000Z' }, etag: '"v1"' }),
    );
    const ref = await uploadBackup('tok', '{"hello":1}', null, fetchImpl);
    expect(ref.id).toBe('new-id');
    expect(ref.etag).toBe('"v1"');
    expect(seen[0]?.url).toBe('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart');
    expect(seen[0]?.init?.method).toBe('POST');
    const headers = seen[0]?.init?.headers as Record<string, string>;
    expect(headers['Content-Type']).toContain('multipart/related');
    const body = seen[0]?.init?.body as string;
    expect(body).toContain('"backup.json"');
    expect(body).toContain('"appDataFolder"');
    expect(body).toContain('{"hello":1}');
  });

  test('updates with PATCH and If-Match when a ref exists', async () => {
    const { fetchImpl, seen } = mockFetch(() =>
      mockResponse({ status: 200, jsonBody: { id: 'file-1', modifiedTime: '2026-09-03T11:00:00.000Z' }, etag: '"v2"' }),
    );
    const ref = await uploadBackup('tok', '{"hello":2}', { id: 'file-1', modifiedTime: 'old', etag: '"v1"' }, fetchImpl);
    expect(ref.etag).toBe('"v2"');
    expect(seen[0]?.url).toBe('https://www.googleapis.com/upload/drive/v3/files/file-1?uploadType=media');
    expect(seen[0]?.init?.method).toBe('PATCH');
    expect((seen[0]?.init?.headers as Record<string, string>)['If-Match']).toBe('"v1"');
    expect(seen[0]?.init?.body).toBe('{"hello":2}');
  });

  test('412 throws DriveConflictError, 401 throws DriveAuthError, 500 throws DriveError', async () => {
    const conflict = mockFetch(() => mockResponse({ status: 412, textBody: 'precondition' }));
    await expect(
      uploadBackup('tok', '{}', { id: 'f', modifiedTime: 'm', etag: '"v9"' }, conflict.fetchImpl),
    ).rejects.toBeInstanceOf(DriveConflictError);

    const auth = mockFetch(() => mockResponse({ status: 401, textBody: 'unauthorized' }));
    await expect(uploadBackup('tok', '{}', null, auth.fetchImpl)).rejects.toBeInstanceOf(DriveAuthError);

    const server = mockFetch(() => mockResponse({ status: 500, textBody: 'boom' }));
    await expect(uploadBackup('tok', '{}', null, server.fetchImpl)).rejects.toBeInstanceOf(DriveError);
  });
});

describe('deleteBackup', () => {
  test('DELETEs the file; 404 resolves silently', async () => {
    const { fetchImpl, seen } = mockFetch(() => mockResponse({ status: 204, textBody: '' }));
    await deleteBackup('tok', 'file-1', fetchImpl);
    expect(seen[0]?.url).toBe('https://www.googleapis.com/drive/v3/files/file-1');
    expect(seen[0]?.init?.method).toBe('DELETE');

    const gone = mockFetch(() => mockResponse({ status: 404, textBody: 'not found' }));
    await deleteBackup('tok', 'file-1', gone.fetchImpl);
  });
});
