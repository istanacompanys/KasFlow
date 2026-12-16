import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Upload } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { useToast } from '@/shared/hooks/useToast';
import { exportBackupJson } from '../services/backupJson';
import { restoreBackupJson } from '../services/restoreJson';

interface BackupPanelProps {
  onRestored?: () => void;
}

export function BackupPanel({ onRestored }: BackupPanelProps) {
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    setBusy(true);
    try {
      await exportBackupJson();
      showToast('File backup .json berhasil dibuat.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal membuat backup.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const summary = await restoreBackupJson(text);
      showToast(
        `Restore sukses (${summary.restoredCounts.transactions} transaksi dipulihkan).`,
        'success'
      );
      onRestored?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memulihkan backup.', 'error');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <Card className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-bold text-kasflow-navy">Cadangkan & Pulihkan Data (.json)</h3>
        <p className="mt-0.5 text-xs text-kasflow-muted">
          Simpan salinan database lokal ke perangkat Anda atau pulihkan dari file backup KasFlow.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="secondary" disabled={busy} onClick={handleExport}>
          <Download size={16} />
          <span>Backup JSON</span>
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
        >
          <Upload size={16} />
          <span>Restore JSON</span>
        </Button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
      />
    </Card>
  );
}
