import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  variant?: 'bottom-sheet' | 'center';
}

export function Modal({
  open,
  onClose,
  title,
  children,
  variant = 'bottom-sheet',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const isSheet = variant === 'bottom-sheet';

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        isSheet ? 'items-end justify-center' : 'items-center justify-center p-4'
      }`}
    >
      <div
        className="fixed inset-0 bg-kasflow-navy/60 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative z-10 w-full bg-white shadow-xl ${
          isSheet
            ? 'max-w-lg rounded-t-[24px] pb-safe max-h-[90vh] flex flex-col'
            : 'max-w-md rounded-card max-h-[85vh] flex flex-col'
        }`}
      >
        {isSheet && (
          <div className="flex justify-center pt-3 pb-1">
            <div className="h-1.5 w-10 rounded-full bg-slate-300" />
          </div>
        )}
        {title && (
          <div className="flex items-center justify-between border-b border-kasflow-border px-4 py-3">
            <h2 className="text-base font-bold text-kasflow-navy">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="flex h-12 w-12 -mr-2 items-center justify-center rounded-full text-kasflow-muted hover:bg-kasflow-surface"
            >
              <X size={20} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto px-4 py-4">{children}</div>
      </div>
    </div>
  );
}
