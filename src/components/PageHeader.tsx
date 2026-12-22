import type { ReactNode } from 'react';
import { goBack } from '../router';
import { useStore } from '../store';
import { IconBack } from './Icons';

interface Props {
  title: string;
  eyebrow?: string;
  back?: string; // fallback route for the back button
  actions?: ReactNode;
}

export function PageHeader({ title, eyebrow, back, actions }: Props) {
  const { t } = useStore();
  return (
    <header className="mb-5 flex items-end gap-2">
      {back !== undefined && (
        <button type="button" className="icon-btn -ml-2 mb-0.5 bg-card shadow-soft" onClick={() => goBack(back)} aria-label={t.detail.back}>
          <IconBack size={22} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        {eyebrow && <p className="mb-0.5 text-sm font-medium text-muted">{eyebrow}</p>}
        <h1 className="truncate text-[30px] font-bold leading-tight">{title}</h1>
      </div>
      {actions}
    </header>
  );
}
