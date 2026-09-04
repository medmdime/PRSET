import { expect, test } from 'bun:test';

import { registerWipeHook, runWipeHooks } from './wipe-hooks';

test('runWipeHooks runs every registered hook and survives throwing or rejecting ones', async () => {
  const calls: string[] = [];
  const off1 = registerWipeHook(() => {
    calls.push('sync');
  });
  const off2 = registerWipeHook(() => {
    throw new Error('boom');
  });
  const off3 = registerWipeHook(() => Promise.reject(new Error('later')));
  const off4 = registerWipeHook(async () => {
    calls.push('async');
  });
  expect(runWipeHooks()).toBe(3);
  await Promise.resolve();
  expect(calls).toEqual(['sync', 'async']);
  off1();
  off2();
  off3();
  off4();
  expect(runWipeHooks()).toBe(0);
});
