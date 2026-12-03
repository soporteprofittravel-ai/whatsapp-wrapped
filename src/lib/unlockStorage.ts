const UNLOCKED_CODE_KEY = 'chatwrapped_pro_code';
const PENDING_CODE_KEY = 'chatwrapped_pending_code';

export function getStoredUnlockedCode(): string | null {
  try {
    return localStorage.getItem(UNLOCKED_CODE_KEY);
  } catch {
    return null;
  }
}

export function setStoredUnlockedCode(code: string): void {
  try {
    localStorage.setItem(UNLOCKED_CODE_KEY, code.trim().toUpperCase());
    localStorage.removeItem(PENDING_CODE_KEY);
  } catch {
    // ignore
  }
}

export function clearStoredUnlockedCode(): void {
  try {
    localStorage.removeItem(UNLOCKED_CODE_KEY);
  } catch {
    // ignore
  }
}

export function getStoredPendingCode(): string | null {
  try {
    return localStorage.getItem(PENDING_CODE_KEY);
  } catch {
    return null;
  }
}

export function setStoredPendingCode(code: string): void {
  try {
    localStorage.setItem(PENDING_CODE_KEY, code.trim().toUpperCase());
  } catch {
    // ignore
  }
}

export function clearStoredPendingCode(): void {
  try {
    localStorage.removeItem(PENDING_CODE_KEY);
  } catch {
    // ignore
  }
}
