import {
  BarChart3,
  CalendarClock,
  ChevronRight,
  Clock,
  HandCoins,
  Home,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import type { AppTab, SubView } from '@/core/types/common';
import { Badge } from '../ui/Badge';
import { Modal } from '../ui/Modal';

interface BottomNavProps {
  activeTab: AppTab;
  activeSubView: SubView;
  dompetHubOpen: boolean;
  onSelectTab: (tab: AppTab) => void;
  onOpenDompetHub: () => void;
  onCloseDompetHub: () => void;
  onSelectHubModule: (subView: Exclude<SubView, null>) => void;
  onOpenQuickAdd: () => void;
}

const HUB_ITEMS: {
  id: Exclude<SubView, null>;
  title: string;
  subtitle: string;
  icon: typeof Wallet;
  phase3?: boolean;
}[] = [
  {
    id: 'wallets',
    title: 'Dompet & Rekening',
    subtitle: 'Saldo Tunai, Bank, E-Wallet, Kartu Kredit & Transfer',
    icon: Wallet,
  },
  {
    id: 'debts',
    title: 'Utang & Piutang',
    subtitle: 'Pantau pinjaman aktif, cicilan bertahap & pelunasan',
    icon: HandCoins,
  },
  {
    id: 'recurring',
    title: 'Tagihan Rutin',
    subtitle: 'Listrik, WiFi, sewa & langganan dengan pengingat H-3/H-1',
    icon: CalendarClock,
  },
  {
    id: 'investments',
    title: 'Investasi & Aset',
    subtitle: 'Portofolio aset & multi-mata uang terisolasi dari kas harian',
    icon: TrendingUp,
    phase3: true,
  },
];

export function BottomNav({
  activeTab,
  activeSubView,
  dompetHubOpen,
  onSelectTab,
  onOpenDompetHub,
  onCloseDompetHub,
  onSelectHubModule,
  onOpenQuickAdd,
}: BottomNavProps) {
  const isDompetActive =
    activeTab === 'dompet' ||
    activeSubView === 'wallets' ||
    activeSubView === 'debts' ||
    activeSubView === 'recurring' ||
    activeSubView === 'investments';

  const navButtonClass = (active: boolean) =>
    `flex flex-1 flex-col items-center justify-center gap-1 min-h-[48px] transition-colors ${
      active ? 'text-kasflow-accent font-semibold' : 'text-kasflow-muted hover:text-kasflow-navy'
    }`;

  return (
    <>
      <nav
        aria-label="Navigasi Utama"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-kasflow-border bg-white/95 backdrop-blur pb-safe"
      >
        <div className="mx-auto flex h-[72px] max-w-lg items-center justify-between px-2">
          <button
            type="button"
            onClick={() => onSelectTab('beranda')}
            className={navButtonClass(activeTab === 'beranda' && !activeSubView)}
          >
            <Home size={20} />
            <span className="text-[11px] leading-none">Beranda</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('riwayat')}
            className={navButtonClass(
              (activeTab === 'riwayat' && !activeSubView) || activeSubView === 'calendar'
            )}
          >
            <Clock size={20} />
            <span className="text-[11px] leading-none">Riwayat</span>
          </button>

          <div className="relative flex items-center justify-center px-2">
            <button
              type="button"
              onClick={onOpenQuickAdd}
              aria-label="Catat Cepat"
              className="-mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-kasflow-accent text-white shadow-lg ring-4 ring-white transition-transform active:scale-95"
            >
              <Plus size={28} strokeWidth={2.5} />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenDompetHub}
            className={navButtonClass(isDompetActive || dompetHubOpen)}
          >
            <Wallet size={20} />
            <span className="text-[11px] leading-none">Dompet</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('laporan')}
            className={navButtonClass(
              (activeTab === 'laporan' && !activeSubView) ||
                activeSubView === 'budgets' ||
                activeSubView === 'goals'
            )}
          >
            <BarChart3 size={20} />
            <span className="text-[11px] leading-none">Laporan</span>
          </button>
        </div>
      </nav>

      <Modal open={dompetHubOpen} onClose={onCloseDompetHub} title="Hub Dompet & Aset">
        <div className="flex flex-col gap-3">
          {HUB_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onCloseDompetHub();
                  onSelectHubModule(item.id);
                }}
                className="flex min-h-[64px] w-full items-center gap-3 rounded-card border border-kasflow-border bg-white p-3.5 text-left transition-colors hover:bg-kasflow-surface active:scale-[0.99]"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-kasflow-badgeBg text-kasflow-badgeText">
                  <Icon size={20} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-kasflow-navy">{item.title}</span>
                    {item.phase3 && <Badge variant="neutral">Fase 3</Badge>}
                  </div>
                  <p className="mt-0.5 text-xs text-kasflow-muted line-clamp-2">{item.subtitle}</p>
                </div>
                <ChevronRight size={18} className="shrink-0 text-kasflow-muted" />
              </button>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
