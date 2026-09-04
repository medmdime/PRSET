import { describe, expect, test } from 'bun:test';

import { explainerKeys } from './permissions';

describe('explainerKeys', () => {
  test('photos and camera map to their spec 09 P2 keys', () => {
    expect(explainerKeys('photos')).toEqual({
      title: 'permissions.photos.title',
      body: 'permissions.photos.body',
      cta: 'permissions.photos.cta',
    });
    expect(explainerKeys('camera')).toEqual({
      title: 'permissions.camera.title',
      body: 'permissions.camera.body',
      cta: 'permissions.camera.cta',
    });
  });

  test('notifications keeps its P1 keys', () => {
    expect(explainerKeys('notifications').title).toBe('permissions.notifications.title');
  });
});
