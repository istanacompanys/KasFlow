import { useCallback, useEffect, useState } from 'react';
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';

export function useBiometrics() {
  const [available, setAvailable] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const checkSupport = async () => {
      if (!Capacitor.isNativePlatform()) {
        if (active) {
          setAvailable(false);
          setChecking(false);
        }
        return;
      }

      try {
        const info = await BiometricAuth.checkBiometry();
        if (active) setAvailable(info.isAvailable);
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
        message: 'Biometrik belum tersedia di perangkat ini. Gunakan PIN 6-digit.',
      };
    }

    try {
      await BiometricAuth.authenticate({
        reason: 'Verifikasi identitas untuk membuka KasFlow',
        cancelTitle: 'Gunakan PIN',
        allowDeviceCredential: false,
        androidTitle: 'Kunci KasFlow',
        androidSubtitle: 'Sentuh sensor sidik jari atau gunakan pengenalan wajah',
      });
      return { ok: true };
    } catch {
      return { ok: false, message: 'Verifikasi biometrik dibatalkan. Silakan masukkan PIN.' };
    }
  }, [available]);

  return { available, checking, authenticate };
}
