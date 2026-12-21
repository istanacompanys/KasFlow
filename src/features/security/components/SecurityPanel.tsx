import { useState, type FormEvent } from 'react';
import { Fingerprint, Lock, ShieldCheck } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { Modal } from '@/shared/components/ui/Modal';
import { useToast } from '@/shared/hooks/useToast';
import { useBiometrics } from '../hooks/useBiometrics';
import {
  disablePinLock,
  isBiometricEnabled,
  isLockEnabled,
  PIN_LENGTH,
  setBiometricEnabled,
  setupPin,
  verifyPin,
} from '../services/pinLock';

interface SecurityPanelProps {
  onLockNow?: () => void;
}

export function SecurityPanel({ onLockNow }: SecurityPanelProps) {
  const { showToast } = useToast();
  const { available: bioAvailable } = useBiometrics();

  const [enabled, setEnabled] = useState(() => isLockEnabled());
  const [bioOn, setBioOn] = useState(() => isBiometricEnabled());

  const [setupOpen, setSetupOpen] = useState(false);
  const [pin1, setPin1] = useState('');
  const [pin2, setPin2] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [disableOpen, setDisableOpen] = useState(false);
  const [currentPin, setCurrentPin] = useState('');

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!new RegExp(`^\\d{${PIN_LENGTH}}$`).test(pin1)) {
      setError(`PIN harus ${PIN_LENGTH} digit angka.`);
      return;
    }
    if (pin1 !== pin2) {
      setError('Konfirmasi PIN tidak cocok.');
      return;
    }
    try {
      await setupPin(pin1);
      setEnabled(true);
      setSetupOpen(false);
      setPin1('');
      setPin2('');
      showToast('Kunci PIN 6-digit diaktifkan.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan PIN.');
    }
  };

  const handleDisablePin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const ok = await verifyPin(currentPin);
    if (!ok) {
      setError('PIN saat ini salah.');
      return;
    }
    disablePinLock();
    setEnabled(false);
    setBioOn(false);
    setDisableOpen(false);
    setCurrentPin('');
    showToast('Kunci PIN dinonaktifkan.', 'info');
  };

  const handleToggleBio = () => {
    const next = !bioOn;
    setBiometricEnabled(next);
    setBioOn(next);
    showToast(next ? 'Biometrik diaktifkan.' : 'Biometrik dinonaktifkan.', 'info');
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className={enabled ? 'text-kasflow-emeraldText' : 'text-kasflow-muted'} />
          <div>
            <h3 className="text-sm font-bold text-kasflow-navy">Keamanan & Privasi</h3>
            <p className="text-xs text-kasflow-muted">
              {enabled ? 'Kunci PIN 6-digit aktif' : 'Belum dikunci'}
            </p>
          </div>
        </div>

        {enabled && onLockNow && (
          <button
            type="button"
            onClick={onLockNow}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-kasflow-surface px-2.5 text-xs font-semibold text-kasflow-navy hover:bg-slate-200"
          >
            <Lock size={13} />
            <span>Kunci</span>
          </button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {enabled ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setError(null);
                  setPin1('');
                  setPin2('');
                  setSetupOpen(true);
                }}
              >
                Ubah PIN
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="text-kasflow-danger hover:bg-red-50"
                onClick={() => {
                  setError(null);
                  setCurrentPin('');
                  setDisableOpen(true);
                }}
              >
                Matikan PIN
              </Button>
            </div>

            {bioAvailable && (
              <button
                type="button"
                onClick={handleToggleBio}
                className="flex min-h-[48px] items-center justify-between rounded-xl border border-kasflow-border px-3 text-left hover:bg-kasflow-surface"
              >
                <div className="flex items-center gap-2">
                  <Fingerprint size={18} className="text-kasflow-accent" />
                  <span className="text-sm font-semibold text-kasflow-navy">
                    Sidik Jari / Face Unlock
                  </span>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    bioOn
                      ? 'bg-emerald-100 text-kasflow-emeraldText'
                      : 'bg-kasflow-surface text-kasflow-muted'
                  }`}
                >
                  {bioOn ? 'Aktif' : 'Nonaktif'}
                </span>
              </button>
            )}
          </>
        ) : (
          <Button
            type="button"
            fullWidth
            onClick={() => {
              setError(null);
              setPin1('');
              setPin2('');
              setSetupOpen(true);
            }}
          >
            <Lock size={16} />
            <span>Aktifkan Kunci PIN 6-Digit</span>
          </Button>
        )}
      </div>

      <Modal
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        title={enabled ? 'Ubah PIN 6-Digit' : 'Buat PIN 6-Digit'}
      >
        <form onSubmit={handleSavePin} className="flex flex-col gap-3.5">
          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-kasflow-danger">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              PIN Baru ({PIN_LENGTH} angka)
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={PIN_LENGTH}
              value={pin1}
              onChange={(e) => setPin1(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))}
              placeholder="••••••"
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-center text-xl tracking-[0.4em] font-bold"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              Ulangi PIN Baru
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={PIN_LENGTH}
              value={pin2}
              onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))}
              placeholder="••••••"
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-center text-xl tracking-[0.4em] font-bold"
              required
            />
          </div>
          <Button type="submit" size="lg" fullWidth>
            Simpan PIN
          </Button>
        </form>
      </Modal>

      <Modal
        open={disableOpen}
        onClose={() => setDisableOpen(false)}
        title="Matikan Kunci PIN"
      >
        <form onSubmit={handleDisablePin} className="flex flex-col gap-3.5">
          {error && (
            <div className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-kasflow-danger">
              {error}
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-semibold text-kasflow-muted">
              Masukkan PIN Saat Ini
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={PIN_LENGTH}
              value={currentPin}
              onChange={(e) =>
                setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))
              }
              placeholder="••••••"
              className="min-h-[48px] w-full rounded-xl border border-kasflow-border px-3.5 text-center text-xl tracking-[0.4em] font-bold"
              required
            />
          </div>
          <Button type="submit" variant="danger" size="lg" fullWidth>
            Konfirmasi Matikan PIN
          </Button>
        </form>
      </Modal>
    </Card>
  );
}
