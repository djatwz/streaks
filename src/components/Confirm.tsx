import { useEffect, useRef } from 'react';

interface Props {
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** In-page confirmation panel (no window.confirm). Renders inline where it is placed. */
export function Confirm({ message, confirmLabel, cancelLabel, danger, onConfirm, onCancel }: Props) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div role="alertdialog" aria-label={message} className="animate-rise rounded-2xl bg-sunk p-4">
      <p className="text-[15px] leading-snug">{message}</p>
      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button ref={cancelRef} type="button" className="btn bg-card text-ink ring-1 ring-line" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </div>
  );
}
