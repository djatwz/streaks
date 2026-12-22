import { useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { colorVars } from '../colors';
import { Confirm } from '../components/Confirm';
import { HabitIcon, IconArchive, IconDown, IconEdit, IconGrip, IconPlus, IconTrash, IconUp } from '../components/Icons';
import { PageHeader } from '../components/PageHeader';
import type { Habit } from '../lib/types';
import { navigate } from '../router';
import { useStore } from '../store';
import { scheduleLabel } from './HabitDetail';

type Pending = { id: string; action: 'archive' | 'delete' } | null;

export function HabitsView() {
  const { data, t, locale, today, moveHabit, setArchived, deleteHabit, showToast } = useStore();
  const active = data.habits.filter((h) => !h.archived);
  const archived = data.habits.filter((h) => h.archived);
  const [pending, setPending] = useState<Pending>(null);
  const [drag, setDrag] = useState<{ id: string; dy: number } | null>(null);
  const start = useRef<{ y: number; h: number; index: number } | null>(null);

  const moveTo = (id: string, activeIndex: number) => {
    const target = active[Math.max(0, Math.min(active.length - 1, activeIndex))];
    if (!target || target.id === id) return;
    moveHabit(id, data.habits.findIndex((h) => h.id === target.id));
  };

  const onGripDown = (e: RPointerEvent<HTMLButtonElement>, id: string, index: number) => {
    const li = e.currentTarget.closest('li');
    if (!li) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    start.current = { y: e.clientY, h: li.getBoundingClientRect().height + 12, index };
    setDrag({ id, dy: 0 });
  };
  const onGripMove = (e: RPointerEvent<HTMLButtonElement>) => {
    if (!drag || !start.current) return;
    setDrag({ id: drag.id, dy: e.clientY - start.current.y });
  };
  const onGripUp = () => {
    if (drag && start.current) {
      const shift = Math.round(drag.dy / start.current.h);
      if (shift !== 0) moveTo(drag.id, start.current.index + shift);
    }
    start.current = null;
    setDrag(null);
  };

  const row = (h: Habit, index: number, isArchived: boolean) => {
    const dragging = drag?.id === h.id;
    const confirming = pending?.id === h.id;
    return (
      <li
        key={h.id}
        style={{
          ...colorVars(h.color),
          transform: dragging ? `translateY(${drag.dy}px) scale(1.02)` : undefined,
          zIndex: dragging ? 10 : undefined,
          transition: dragging ? 'none' : 'transform 200ms',
        }}
        className={`card relative p-3 ${dragging ? 'shadow-lift' : ''} ${isArchived ? 'opacity-75' : ''}`}
      >
        <div className="flex items-center gap-2">
          {!isArchived && (
            <button
              type="button"
              className="icon-btn h-10 w-8 cursor-grab touch-none text-muted active:cursor-grabbing"
              aria-label={`${t.habits.reorder}: ${h.name}`}
              title={t.habits.dragHint}
              onPointerDown={(e) => onGripDown(e, h.id, index)}
              onPointerMove={onGripMove}
              onPointerUp={onGripUp}
              onPointerCancel={onGripUp}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp') { e.preventDefault(); moveTo(h.id, index - 1); }
                if (e.key === 'ArrowDown') { e.preventDefault(); moveTo(h.id, index + 1); }
              }}
            >
              <IconGrip size={20} />
            </button>
          )}
          <button type="button" onClick={() => navigate(`habit/${h.id}`)} className="flex min-w-0 flex-1 items-center gap-3 rounded-xl text-left">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--c)] text-[var(--c-ink)]">
              <HabitIcon icon={h.icon} size={22} />
            </span>
            <span className="min-w-0">
              <span className="block truncate font-display font-semibold">{h.name}</span>
              <span className="block truncate text-[13px] text-muted">{scheduleLabel(h, t, locale, today)}</span>
            </span>
          </button>
          {!isArchived && (
            <div className="flex">
              <button type="button" className="icon-btn h-10 w-10" disabled={index === 0} onClick={() => moveTo(h.id, index - 1)} aria-label={`${t.habits.moveUp}: ${h.name}`}><IconUp size={20} /></button>
              <button type="button" className="icon-btn h-10 w-10" disabled={index === active.length - 1} onClick={() => moveTo(h.id, index + 1)} aria-label={`${t.habits.moveDown}: ${h.name}`}><IconDown size={20} /></button>
            </div>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2 pl-1">
          {!isArchived && (
            <button type="button" className="chip gap-1.5" onClick={() => navigate(`edit/${h.id}`)}><IconEdit size={16} />{t.habits.edit}</button>
          )}
          <button
            type="button"
            className="chip gap-1.5"
            onClick={() => {
              if (isArchived) {
                setArchived(h.id, false);
                showToast(`${h.name}: ${t.habits.unarchive}`, () => setArchived(h.id, true));
              } else setPending({ id: h.id, action: 'archive' });
            }}
          >
            <IconArchive size={16} />{isArchived ? t.habits.unarchive : t.habits.archive}
          </button>
          <button type="button" className="chip gap-1.5 text-[#D33A40]" onClick={() => setPending({ id: h.id, action: 'delete' })}>
            <IconTrash size={16} />{t.habits.delete}
          </button>
        </div>
        {confirming && pending && (
          <div className="mt-3">
            <Confirm
              message={pending.action === 'delete' ? t.habits.confirmDelete(h.name) : t.habits.confirmArchive(h.name)}
              confirmLabel={pending.action === 'delete' ? t.habits.delete : t.habits.archive}
              cancelLabel={t.habits.cancel}
              danger={pending.action === 'delete'}
              onCancel={() => setPending(null)}
              onConfirm={() => {
                if (pending.action === 'delete') deleteHabit(h.id);
                else {
                  setArchived(h.id, true);
                  showToast(`${h.name}: ${t.habits.archive}`, () => setArchived(h.id, false));
                }
                setPending(null);
              }}
            />
          </div>
        )}
      </li>
    );
  };

  return (
    <section>
      <PageHeader
        title={t.habits.title}
        actions={
          <button type="button" className="btn-primary px-4" onClick={() => navigate('new')}>
            <IconPlus size={20} /> <span className="hidden sm:inline">{t.today.addHabit}</span>
          </button>
        }
      />
      {active.length === 0 && archived.length === 0 && <p className="card p-6 text-center text-muted">{t.today.empty}</p>}
      {active.length > 1 && <p className="mb-3 text-[13px] text-muted">{t.habits.dragHint}</p>}
      <ul className="space-y-3">{active.map((h, i) => row(h, i, false))}</ul>
      {archived.length > 0 && (
        <>
          <h2 className="label mt-8">{t.habits.archived}</h2>
          <ul className="space-y-3">{archived.map((h, i) => row(h, i, true))}</ul>
        </>
      )}
    </section>
  );
}
