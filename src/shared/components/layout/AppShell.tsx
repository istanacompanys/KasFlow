import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { AppTab, SubView } from '@/core/types/common';
import { BottomNav } from './BottomNav';

interface AppShellProps {
  title: string;
  activeTab: AppTab;
  activeSubView: SubView;
  dompetHubOpen: boolean;
  headerRight?: ReactNode;
  onBack?: () => void;
  onSelectTab: (tab: AppTab) => void;
  onOpenDompetHub: () => void;
  onCloseDompetHub: () => void;
  onSelectHubModule: (subView: Exclude<SubView, null>) => void;
  onOpenQuickAdd: () => void;
  children: ReactNode;
}

export function AppShell({
  title,
  activeTab,
  activeSubView,
  dompetHubOpen,
  headerRight,
  onBack,
  onSelectTab,
  onOpenDompetHub,
  onCloseDompetHub,
  onSelectHubModule,
  onOpenQuickAdd,
  children,
}: AppShellProps) {
  return (
    <div className="min-h-screen bg-kasflow-surface text-kasflow-navy pt-safe">
      <header className="sticky top-0 z-30 border-b border-kasflow-border bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
          <div className="flex items-center gap-2">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Kembali"
                className="flex h-12 w-12 -ml-3 items-center justify-center rounded-full text-kasflow-navy hover:bg-kasflow-surface"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <h1 className="text-[20px] font-bold tracking-tight text-kasflow-navy">{title}</h1>
            {!onBack && title === 'KasFlow' && (
              <img
                src="/logo.png"
                alt="Logo KasFlow"
                className="h-8 w-8 rounded-lg object-contain"
              />
            )}
          </div>
          {headerRight && <div className="flex items-center gap-2">{headerRight}</div>}
        </div>
      </header>

      <main className="mx-auto max-w-lg px-4 pt-4 pb-28">{children}</main>

      <BottomNav
        activeTab={activeTab}
        activeSubView={activeSubView}
        dompetHubOpen={dompetHubOpen}
        onSelectTab={onSelectTab}
        onOpenDompetHub={onOpenDompetHub}
        onCloseDompetHub={onCloseDompetHub}
        onSelectHubModule={onSelectHubModule}
        onOpenQuickAdd={onOpenQuickAdd}
      />
    </div>
  );
}
