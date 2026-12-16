import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from 'react';
import type { ToastItem, ToastType } from '@/core/types/common';
import { generateId } from '@/core/utils/validation';

interface ToastContextValue {
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info') => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3000);
    },
    [dismissToast]
  );

  const toastContainer =
    toasts.length > 0
      ? createElement(
          'div',
          {
            className:
              'fixed top-4 left-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none pt-safe',
          },
          toasts.map((toast) => {
            const bgClass =
              toast.type === 'success'
                ? 'bg-kasflow-navy text-white border-l-4 border-kasflow-emerald'
                : toast.type === 'error'
                  ? 'bg-kasflow-navy text-white border-l-4 border-kasflow-danger'
                  : toast.type === 'warning'
                    ? 'bg-kasflow-navy text-white border-l-4 border-kasflow-warning'
                    : 'bg-kasflow-navy text-white border-l-4 border-kasflow-accent';

            return createElement(
              'div',
              {
                key: toast.id,
                onClick: () => dismissToast(toast.id),
                className: `pointer-events-auto rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${bgClass}`,
              },
              toast.message
            );
          })
        )
      : null;

  return createElement(
    ToastContext.Provider,
    { value: { toasts, showToast, dismissToast } },
    children,
    toastContainer
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
