const STORAGE_KEYS = {
  PIN_HASH: 'kasflow_pin_hash',
  PIN_SALT: 'kasflow_pin_salt',
  LOCK_ENABLED: 'kasflow_lock_enabled',
  BIOMETRIC_ENABLED: 'kasflow_biometric_enabled',
} as const;

export const PIN_LENGTH = 6;

function bufferToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return bufferToHex(bytes.buffer);
}

async function hashPin(pin: string, salt: string): Promise<string> {
  const encoded = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return bufferToHex(digest);
}

export function isLockEnabled(): boolean {
  return (
    localStorage.getItem(STORAGE_KEYS.LOCK_ENABLED) === '1' &&
    Boolean(localStorage.getItem(STORAGE_KEYS.PIN_HASH))
  );
}

export function isBiometricEnabled(): boolean {
  return localStorage.getItem(STORAGE_KEYS.BIOMETRIC_ENABLED) === '1';
}

export function setBiometricEnabled(enabled: boolean): void {
  localStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, enabled ? '1' : '0');
}

export async function setupPin(pin: string): Promise<void> {
  if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin)) {
    throw new Error(`PIN harus terdiri dari ${PIN_LENGTH} angka.`);
  }
  const salt = generateSalt();
  const hash = await hashPin(pin, salt);
  localStorage.setItem(STORAGE_KEYS.PIN_SALT, salt);
  localStorage.setItem(STORAGE_KEYS.PIN_HASH, hash);
  localStorage.setItem(STORAGE_KEYS.LOCK_ENABLED, '1');
}

export async function verifyPin(pin: string): Promise<boolean> {
  const savedSalt = localStorage.getItem(STORAGE_KEYS.PIN_SALT);
  const savedHash = localStorage.getItem(STORAGE_KEYS.PIN_HASH);
  if (!savedSalt || !savedHash) return false;
  const candidate = await hashPin(pin, savedSalt);
  return candidate === savedHash;
}

export function disablePinLock(): void {
  localStorage.removeItem(STORAGE_KEYS.PIN_HASH);
  localStorage.removeItem(STORAGE_KEYS.PIN_SALT);
  localStorage.setItem(STORAGE_KEYS.LOCK_ENABLED, '0');
  localStorage.setItem(STORAGE_KEYS.BIOMETRIC_ENABLED, '0');
}
