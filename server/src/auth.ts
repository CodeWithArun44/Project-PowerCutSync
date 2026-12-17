const SYNC_CODE_REGEX = /^[A-Za-z0-9_-]{24,128}$/;

export function isValidSyncCode(code: unknown): code is string {
  if (typeof code !== 'string') return false;
  return SYNC_CODE_REGEX.test(code.trim());
}

export function verifySyncAuth(token: unknown, documentName: string): { syncCode: string } {
  if (!isValidSyncCode(token)) {
    throw new Error('Invalid sync code: must be 24-128 URL-safe characters.');
  }
  const normalized = token.trim();
  if (normalized !== documentName) {
    throw new Error('Sync code does not match document.');
  }
  return { syncCode: normalized };
}
