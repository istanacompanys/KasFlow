import { useCallback, useEffect, useState } from 'react';
import { Delete, Fingerprint, Lock } from 'lucide-react';
import { useBiometrics } from './hooks/useBiometrics';
import { isBiometricEnabled, PIN_LENGTH, verifyPin } from './services/pinLock';

interface LockScreenProps {
  onUnlock: () => void;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function LockScreen({ onUnlock }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const { available: bioAvailable, authenticate } = useBiometrics();
  const showBioButton = bioAvailable && isBiometricEnabled();

  const handleDigit = useCallback(
    (digit: string) => {
      if (verifying || pin.length >= PIN_LENGTH) return;
      setError(null);
      setPin((prev) => `${prev}${digit}`);
    },
    [pin.length, verifying]
  );

  const handleDelete = () => {
    if (verifying) return;
    setError(null);
    setPin((prev) => prev.slice(0, -1));
  };

  const handleBiometric = async () => {
    setError(null);
    const result = await authenticate();
    if (result.ok) {
      onUnlock();
    } else if (result.message) {
      setError(result.message);
    }
  };

  useEffect(() => {
    if (pin.length !== PIN_LENGTH) return;
    let active = true;
    setVerifying(true);
    verifyPin(pin)
      .then((ok) => {
        if (!active) return;
        if (ok) {
          onUnlock();
        } else {
          setError('PIN salah. Silakan coba lagi.');
          setPin('');
        }
      })
      .finally(() => {
        if (active) setVerifying(false);
      });
    return () => {
      active = false;
    };
  }, [pin, onUnlock]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-between bg-kasflow-navy px-6 py-10 text-white pt-safe pb-safe">
      <div className="flex flex-col items-center text-center pt-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-kasflow-slate border border-slate-700 text-kasflow-accent">
          <Lock size={26} />
        </div>
        <h1 className="mt-4 text-xl font-bold tracking-tight">KasFlow Terkunci</h1>
        <p className="mt-1 text-xs text-slate-300">
          Masukkan PIN {PIN_LENGTH}-digit untuk melanjutkan
        </p>

        <div className="mt-6 flex items-center gap-3">
          {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
            const filled = idx < pin.length;
            return (
              <span
                key={idx}
                className={`h-3.5 w-3.5 rounded-full border-2 transition-all ${
                  filled
                    ? 'border-kasflow-accent bg-kasflow-accent scale-110'
                    : 'border-slate-500 bg-transparent'
                }`}
              />
            );
          })}
        </div>

        <p className="mt-4 min-h-[18px] text-xs font-medium text-red-400">
          {error ?? ''}
        </p>
      </div>

      <div className="grid w-full max-w-[280px] grid-cols-3 gap-3 pb-4">
        {DIGITS.map((d) => (
          <button
            key={d}
            type="button"
            disabled={verifying}
            onClick={() => handleDigit(d)}
            className="flex h-16 items-center justify-center rounded-2xl bg-kasflow-slate text-2xl font-bold text-white transition-transform active:scale-95 hover:bg-slate-700 disabled:opacity-50"
          >
            {d}
          </button>
        ))}

        {showBioButton ? (
          <button
            type="button"
            disabled={verifying}
            onClick={() => void handleBiometric()}
            aria-label="Buka dengan Biometrik"
            className="flex h-16 items-center justify-center rounded-2xl bg-kasflow-slate/60 text-kasflow-accent transition-transform active:scale-95 hover:bg-slate-700 disabled:opacity-50"
          >
            <Fingerprint size={26} />
          </button>
        ) : (
          <div className="h-16" />
        )}

        <button
          type="button"
          disabled={verifying}
          onClick={() => handleDigit('0')}
          className="flex h-16 items-center justify-center rounded-2xl bg-kasflow-slate text-2xl font-bold text-white transition-transform active:scale-95 hover:bg-slate-700 disabled:opacity-50"
        >
          0
        </button>

        <button
          type="button"
          disabled={verifying || pin.length === 0}
          onClick={handleDelete}
          aria-label="Hapus digit"
          className="flex h-16 items-center justify-center rounded-2xl bg-kasflow-slate/60 text-slate-200 transition-transform active:scale-95 hover:bg-slate-700 disabled:opacity-30"
        >
          <Delete size={22} />
        </button>
      </div>
    </div>
  );
}
