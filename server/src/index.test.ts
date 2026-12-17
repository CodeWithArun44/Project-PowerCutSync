import { describe, expect, it } from 'vitest';
import { getServerStatus } from './index.js';

describe('server placeholder', () => {
  it('returns status string', () => {
    expect(getServerStatus()).toContain('PowerCut Sync');
  });
});
