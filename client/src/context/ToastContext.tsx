import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  notify: (message: string, variant?: ToastVariant) => void;
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  notify: () => {},
  success: () => {},
  error: () => {},
  info: () => {}
});

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, variant: ToastVariant = 'info') => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const success = useCallback((m: string) => notify(m, 'success'), [notify]);
  const error = useCallback((m: string) => notify(m, 'error'), [notify]);
  const info = useCallback((m: string) => notify(m, 'info'), [notify]);

  return (
    <ToastContext.Provider value={{ notify, success, error, info }}>
      {children}
      {/* Floating Toast Container */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 sm:top-5 sm:bottom-auto sm:right-5 z-[100] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const styles =
              t.variant === 'success'
                ? 'bg-emerald-600 text-white border-emerald-500'
                : t.variant === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-pryce-navy text-white border-blue-400/30';

            const Icon =
              t.variant === 'success'
                ? CheckCircle2
                : t.variant === 'error'
                ? AlertCircle
                : Info;

            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className={`pointer-events-auto rounded-2xl px-4 py-3.5 shadow-2xl border flex items-start space-x-3 text-xs sm:text-sm font-semibold ${styles}`}
              >
                <Icon className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5" />
                <span className="flex-1 leading-snug">{t.message}</span>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="text-white/75 hover:text-white shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
