import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Reorder, motion, useDragControls } from 'motion/react';
import type { TaskRecord } from '@/shared/db/database';
import { cn } from '@/shared/lib/utils';
import { useTasksStore } from '../store/tasksStore';

function GripIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="3" r="1.4" />
      <circle cx="11" cy="3" r="1.4" />
      <circle cx="5" cy="8" r="1.4" />
      <circle cx="11" cy="8" r="1.4" />
      <circle cx="5" cy="13" r="1.4" />
      <circle cx="11" cy="13" r="1.4" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: 'up' | 'down' }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={direction === 'up' ? { transform: 'rotate(180deg)' } : undefined}
    >
      <path d="M4 6l4 4 4-4" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2.5 4h11M6.5 4V2.8h3V4M4 4l.7 9.2h6.6L12 4M6.6 6.5v4.2M9.4 6.5v4.2" />
    </svg>
  );
}

export function PinIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9.8 2.2 13.8 6.2 11.6 7.3 11 10.4 5.6 5 8.7 4.4Z" />
      <path d="M5.6 5 2.5 13.5 8 8.6" />
    </svg>
  );
}

const ICON_BUTTON_CLASS =
  'rounded-lg p-1.5 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-30';

/** Круглый чекбокс с пружинной галочкой: отметка не меняет раскладку ряда */
function CheckButton({
  done,
  title,
  onToggle,
}: {
  done: boolean;
  title: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`Отметить выполнение: ${title}`}
      onClick={onToggle}
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-300',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
        done ? 'border-accent bg-accent text-accent-contrast' : 'border-muted hover:border-ink',
      )}
    >
      <motion.svg
        viewBox="0 0 12 12"
        width="12"
        height="12"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        initial={false}
        animate={{ scale: done ? 1 : 0, opacity: done ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 520, damping: 32 }}
      >
        <path d="M2.5 6.2 4.8 8.5 9.5 3.8" />
      </motion.svg>
    </button>
  );
}

interface TaskRowProps {
  task: TaskRecord;
  index: number;
  total: number;
  /** Режим истории: без перетаскивания, удаления и выбора активной задачи */
  readOnly?: boolean;
  dragHandle?: ReactNode;
}

export function TaskRow({ task, index, total, readOnly = false, dragHandle }: TaskRowProps) {
  const activeTaskId = useTasksStore((state) => state.activeTaskId);
  const today = useTasksStore((state) => state.today);
  const toggle = useTasksStore((state) => state.toggle);
  const remove = useTasksStore((state) => state.remove);
  const rename = useTasksStore((state) => state.rename);
  const setActive = useTasksStore((state) => state.setActive);
  const moveByOffset = useTasksStore((state) => state.moveByOffset);
  const moveToToday = useTasksStore((state) => state.moveToToday);

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  const id = task.id ?? 0;
  const isActive = id === activeTaskId;

  const startEditing = (): void => {
    setDraft(task.title);
    setEditing(true);
  };

  const commitEditing = (): void => {
    setEditing(false);

    if (draft.trim() && draft.trim() !== task.title) {
      void rename(id, draft);
    }
  };

  const handleEditKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      commitEditing();
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      setEditing(false);
    }
  };

  return (
    <>
      <CheckButton done={task.done} title={task.title} onToggle={() => void toggle(id)} />

      {editing ? (
        <input
          autoFocus
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitEditing}
          onKeyDown={handleEditKeyDown}
          aria-label="Название задачи"
          className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-surface-solid px-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
        />
      ) : (
        <button
          type="button"
          onClick={readOnly ? undefined : startEditing}
          aria-label={`Изменить название: ${task.title}`}
          className={cn(
            'min-w-0 flex-1 truncate text-left text-sm transition-colors duration-300',
            task.done ? 'text-muted line-through' : 'text-ink',
            readOnly ? 'cursor-default' : 'hover:text-accent',
          )}
        >
          {task.title}
        </button>
      )}

      {task.focusCount > 0 ? (
        <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] leading-none text-muted">
          фокусов: {task.focusCount}
        </span>
      ) : null}

      {readOnly ? (
        task.day === today ? null : (
          <button
            type="button"
            onClick={() => void moveToToday(id)}
            className="shrink-0 rounded-lg text-xs underline underline-offset-2 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          >
            перенести на сегодня
          </button>
        )
      ) : (
        <button
          type="button"
          aria-pressed={isActive}
          aria-label={
            isActive ? `Снять активную задачу: ${task.title}` : `Сделать активной: ${task.title}`
          }
          onClick={() => void setActive(isActive ? null : id)}
          className={cn(
            'shrink-0 rounded-lg p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
            isActive ? 'text-accent' : 'text-muted hover:text-ink',
          )}
        >
          <PinIcon filled={isActive} />
        </button>
      )}

      {readOnly ? null : (
        <div
          className={cn(
            'flex shrink-0 items-center gap-0.5 transition-opacity duration-150',
            'md:opacity-0 md:group-focus-within:opacity-100 md:group-hover:opacity-100',
          )}
        >
          {dragHandle}
          <button
            type="button"
            aria-label="Переместить выше"
            disabled={index === 0}
            onClick={() => void moveByOffset(id, -1)}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronIcon direction="up" />
          </button>
          <button
            type="button"
            aria-label="Переместить ниже"
            disabled={index === total - 1}
            onClick={() => void moveByOffset(id, 1)}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronIcon direction="down" />
          </button>
          <button
            type="button"
            aria-label={`Удалить задачу: ${task.title}`}
            onClick={() => void remove(id)}
            className={ICON_BUTTON_CLASS}
          >
            <TrashIcon />
          </button>
        </div>
      )}
    </>
  );
}

/** Ряд фиксированной высоты: отметка выполнения не меняет структуру и не деформирует список */
const ROW_CLASS =
  'flex h-12 items-center gap-2.5 rounded-xl border border-line bg-surface px-3 backdrop-blur-xl';

interface TaskItemProps {
  task: TaskRecord;
  index: number;
  total: number;
}

/** Элемент списка сегодняшнего дня: перетаскиваемый, поэтому обёрнут в Reorder.Item */
export function TaskItem({ task, index, total }: TaskItemProps) {
  const controls = useDragControls();
  const activeTaskId = useTasksStore((state) => state.activeTaskId);
  const isActive = task.id === activeTaskId;

  return (
    <Reorder.Item
      value={task}
      as="li"
      dragListener={false}
      dragControls={controls}
      className={cn(ROW_CLASS, 'group transition-colors duration-200', isActive && 'border-accent')}
    >
      <TaskRow
        task={task}
        index={index}
        total={total}
        dragHandle={
          <button
            type="button"
            aria-label="Перетащить задачу"
            onPointerDown={(event) => controls.start(event)}
            className={cn(ICON_BUTTON_CLASS, 'cursor-grab active:cursor-grabbing')}
          >
            <GripIcon />
          </button>
        }
      />
    </Reorder.Item>
  );
}

/** Тот же ряд задачи, но обычным элементом списка — для просмотра истории */
export function StaticTaskItem({ task, index, total }: TaskItemProps) {
  return (
    <li className={ROW_CLASS}>
      <TaskRow task={task} index={index} total={total} readOnly />
    </li>
  );
}
