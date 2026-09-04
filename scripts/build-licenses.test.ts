import { describe, expect, test } from 'bun:test';

import { toLicenseRows } from './build-licenses';

describe('toLicenseRows', () => {
  test('sorts by name and keeps the declared version spec', () => {
    const rows = toLicenseRows({ zod: '^4.5.4', expo: '~57.0.19' }, () => 'MIT');
    expect(rows.map((r) => r.name)).toEqual(['expo', 'zod']);
    expect(rows[0]).toEqual({ name: 'expo', version: '~57.0.19', license: 'MIT' });
  });

  test('falls back to Unknown when the licence cannot be resolved', () => {
    const rows = toLicenseRows({ expo: '~57.0.19' }, () => null);
    expect(rows).toEqual([{ name: 'expo', version: '~57.0.19', license: 'Unknown' }]);
  });
});
