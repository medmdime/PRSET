import { describe, expect, test } from 'bun:test';

import { stackAboveTabs } from './nav-state';

describe('stackAboveTabs', () => {
  test('finds the stack under expo-router\'s __root wrapper', () => {
    const stack = { key: 'stack-1', type: 'stack', routes: [{ name: '(tabs)' }, { name: 'logger' }] };
    const root = { key: 'root', type: 'stack', routes: [{ name: '__root', state: stack }] };
    expect(stackAboveTabs(root)).toEqual({ key: 'stack-1', routes: stack.routes });
  });

  test('accepts a root that is the stack itself', () => {
    const root = { key: 'stack-1', type: 'stack', routes: [{ name: '(tabs)' }] };
    expect(stackAboveTabs(root)?.key).toBe('stack-1');
  });

  test('does not stop at the tab navigator or at a stack without the tabs', () => {
    const tabs = { key: 'tabs', type: 'tab', routes: [{ name: '(workout)' }] };
    const root = { key: 'root', type: 'stack', routes: [{ name: '__root', state: tabs }] };
    expect(stackAboveTabs(root)).toBeUndefined();
    expect(stackAboveTabs(undefined)).toBeUndefined();
  });
});
