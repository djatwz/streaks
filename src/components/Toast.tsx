import { useEffect } from 'react';
import { useStore } from '../store';

export function ToastHost() {
  const { toast, dismissToast, t } = useStore();

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(dismissToast, toast.undo ? 5000 : 3000);
    return () => window.clearTimeout(id);
  }, [toast, dismissToast]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 88px)' }}
      role="status"
      aria-live="polite"
    >
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-auto flex max-w-md animate-rise items-center gap-3 rounded-full bg-ink py-2 pl-5 pr-2 text-sm font-medium text-paper shadow-lift"
        >
          <span className="truncate">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              className="min-h-[36px] rounded-full bg-paper/15 px-4 font-display font-semibold hover:bg-paper/25"
              onClick={() => {
                toast.undo?.();
                dismissToast();
              }}
            >
              {t.today.undo}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
