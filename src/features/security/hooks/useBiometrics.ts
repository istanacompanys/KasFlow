import { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

/**
 * Wrapper biometrik (Fingerprint / Face Unlock).
 * Menggunakan WebAuthn platform authenticator bila tersedia;
 * jika belum didukung di perangkat/browser, otomatis fallback ke PIN 6-digit.
 */
export function useBiometrics() {
  const [available, setAvailable] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const checkSupport = async () => {
      try {
        if (
          typeof window !== 'undefined' &&
          'PublicKeyCredential' in window &&
          typeof PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
        ) {
          const ok =
            await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          if (active) setAvailable(ok);
        } else if (active) {
          setAvailable(false);
        }
      } catch {
        if (active) setAvailable(false);
      } finally {
        if (active) setChecking(false);
      }
    };
    void checkSupport();
    return () => {
      active = false;
    };
  }, []);

  const authenticate = useCallback(async (): Promise<{ ok: boolean; message?: string }> => {
    if (!available) {
      return {
        ok: false,
        message: Capacitor.isNativePlatform()
          ? 'Biometrik belum tersedia di perangkat ini. Gunakan PIN 6-digit.'
          : 'Biometrik tidak tersedia di browser. Gunakan PIN 6-digit.',
      };
    }

    try {
      const challenge = new Uint8Array(32);
      crypto.getRandomValues(challenge);
      const userId = new Uint8Array(16);
      crypto.getRandomValues(userId);

      const cred = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: 'KasFlow' },
          user: {
            id: userId,
            name: 'kasflow-local',
            displayName: 'Pengguna KasFlow',
          },
          pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 30000,
        },
      });

      return cred ? { ok: true } : { ok: false, message: 'Verifikasi biometrik dibatalkan.' };
    } catch {
      return { ok: false, message: 'Verifikasi biometrik gagal. Silakan masukkan PIN.' };
    }
  }, [available]);

  return { available, checking, authenticate };
}
