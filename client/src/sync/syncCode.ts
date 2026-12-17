const STORAGE_KEY = 'powercut-sync-code';
const CODE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const MIN_CODE_LENGTH = 24;
const DEFAULT_CODE_LENGTH = 32;

export function isValidSyncCode(code: string): boolean {
  const trimmed = code.trim();
  return /^[A-Za-z0-9_-]{24,128}$/.test(trimmed);
}

export function generateSyncCode(length = DEFAULT_CODE_LENGTH): string {
  const targetLength = Math.max(length, MIN_CODE_LENGTH);
  const bytes = new Uint8Array(targetLength);
  crypto.getRandomValues(bytes);
  let result = '';
  for (let i = 0; i < targetLength; i += 1) {
    const byte = bytes[i] ?? 0;
    result += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  }
  return result;
}

export function getOrCreateSyncCode(): string {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEY);
    if (existing && isValidSyncCode(existing)) {
      return existing;
    }
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  const fresh = generateSyncCode();
  saveSyncCode(fresh);
  return fresh;
}

export function saveSyncCode(code: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, code.trim());
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
}
