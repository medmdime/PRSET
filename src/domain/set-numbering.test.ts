import { describe, expect, test } from 'bun:test';
import { displayNumbers } from './set-numbering';

describe('displayNumbers', () => {
  test('W excluded', () => {
    expect(displayNumbers([{ setType: 'W' }, { setType: 'N' }, { setType: 'N' }, { setType: 'F' }])).toEqual(['W', 1, 2, 3]);
  });
});
