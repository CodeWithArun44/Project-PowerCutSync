import { describe, expect, it } from 'vitest';
import { isValidSyncCode, verifySyncAuth } from './auth.js';
import { createSyncServer } from './index.js';

describe('sync code authentication', () => {
  it('accepts valid 24+ char URL-safe codes matching documentName', () => {
    const code = 'AbCdEfGhIjKlMnOpQrStUvWxYz012345';
    expect(isValidSyncCode(code)).toBe(true);
    expect(verifySyncAuth(code, code)).toEqual({ syncCode: code });
  });

  it('rejects short, empty, or malformed sync codes', () => {
    expect(isValidSyncCode('')).toBe(false);
    expect(isValidSyncCode('too-short')).toBe(false);
    expect(isValidSyncCode('invalid!@#$%^&*()_+=1234567890')).toBe(false);
    expect(() => verifySyncAuth('short', 'short')).toThrow(/Invalid sync code/);
  });

  it('rejects mismatched token and documentName', () => {
    const a = 'AbCdEfGhIjKlMnOpQrStUvWxYz012345';
    const b = 'ZyXwVuTsRqPoNmLkJiHgFeDcBa987654';
    expect(() => verifySyncAuth(a, b)).toThrow(/does not match/);
  });
});

describe('Hocuspocus server', () => {
  it('starts and stops cleanly with in-memory SQLite', async () => {
    const server = createSyncServer({ port: 0, database: ':memory:' });
    await server.listen();
    await server.destroy();
  });
});
