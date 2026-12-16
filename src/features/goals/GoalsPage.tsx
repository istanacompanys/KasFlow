import { useCallback, useEffect, useState } from 'react';
import { Plus, Target } from 'lucide-react';
import type { Goal } from '@/core/types/debt';
import { ScopeToggle } from '@/shared/components/layout/ScopeToggle';
import { Button } from '@/shared/components/ui/Button';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { useScope } from '@/shared/hooks/useScope';
import { useToast } from '@/shared/hooks/useToast';
import { GoalCard } from './components/GoalCard';
import { GoalFormModal } from './components/GoalFormModal';
import { addGoalProgress, createGoal, deleteGoal, getGoals } from './services/goalRepo';

export function GoalsPage() {
  const { scopeFilter } = useScope();
  const { showToast } = useToast();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [modalOpen, setModalOpen] = useState(false);

  const refresh = useCallback(async () => {
    const data = await getGoals(scopeFilter);
    setGoals(data);
  }, [scopeFilter]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <div className="flex flex-col gap-3">
      <ScopeToggle />

      <Button type="button" fullWidth onClick={() => setModalOpen(true)}>
        <Plus size={18} />
        <span>Tambah Target Tabungan</span>
      </Button>

      {goals.length === 0 ? (
        <EmptyState
          icon={<Target size={22} />}
          title="Belum ada target tabungan"
          description="Buat target untuk Dana Darurat, modal usaha, atau barang impian."
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {goals.map((g) => (
            <GoalCard
              key={g.id}
              goal={g}
              onAddFund={async (id, amount) => {
                await addGoalProgress(id, amount);
                await refresh();
                showToast('Dana tabungan ditambahkan.', 'success');
              }}
              onDelete={async (id) => {
                await deleteGoal(id);
                await refresh();
                showToast('Target tabungan dihapus.', 'info');
              }}
            />
          ))}
        </div>
      )}

      <GoalFormModal
        open={modalOpen}
        defaultScope={scopeFilter === 'business' ? 'business' : 'personal'}
        onClose={() => setModalOpen(false)}
        onSave={async (input) => {
          await createGoal(input);
          await refresh();
          showToast('Target tabungan baru disimpan.', 'success');
        }}
      />
    </div>
  );
}
