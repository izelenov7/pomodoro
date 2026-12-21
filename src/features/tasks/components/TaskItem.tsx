import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import type { TaskRecord } from '@/shared/db/database';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui';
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
      {dragHandle}

      <input
        type="checkbox"
        checked={task.done}
        onChange={() => void toggle(id)}
        aria-label={`Отметить выполнение: ${task.title}`}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {editing ? (
          <input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={commitEditing}
            onKeyDown={handleEditKeyDown}
            aria-label="Название задачи"
            className="w-full rounded-lg border border-line bg-surface-solid px-2 py-1 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
          />
        ) : (
          <button
            type="button"
            onClick={readOnly ? undefined : startEditing}
            aria-label={`Изменить название: ${task.title}`}
            className={cn(
              'truncate text-left text-sm',
              task.done ? 'text-muted line-through' : 'text-ink',
              readOnly ? 'cursor-default' : 'hover:text-accent',
            )}
          >
            {task.title}
          </button>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          {task.focusCount > 0 ? (
            <span className="font-mono">фокусов: {task.focusCount}</span>
          ) : null}

          {readOnly ? (
            task.day === today ? null : (
              <button
                type="button"
                onClick={() => void moveToToday(id)}
                className="underline underline-offset-2 hover:text-ink"
              >
                перенести на сегодня
              </button>
            )
          ) : task.done ? null : (
            <button
              type="button"
              onClick={() => void setActive(isActive ? null : id)}
              className={cn(
                'underline underline-offset-2 hover:text-ink',
                isActive && 'font-medium text-accent',
              )}
            >
              {isActive ? 'активная задача' : 'сделать активной'}
            </button>
          )}
        </div>
      </div>

      {readOnly ? null : (
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Переместить выше"
            disabled={index === 0}
            onClick={() => void moveByOffset(id, -1)}
            className="rounded-lg p-1.5 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-30"
          >
            <ChevronIcon direction="up" />
          </button>
          <button
            type="button"
            aria-label="Переместить ниже"
            disabled={index === total - 1}
            onClick={() => void moveByOffset(id, 1)}
            className="rounded-lg p-1.5 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] disabled:opacity-30"
          >
            <ChevronIcon direction="down" />
          </button>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`Удалить задачу: ${task.title}`}
            onClick={() => void remove(id)}
          >
            Удалить
          </Button>
        </div>
      )}
    </>
  );
}

const ROW_CLASS =
  'flex items-start gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 backdrop-blur-xl';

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
      className={cn(ROW_CLASS, 'transition-colors duration-200', isActive && 'border-accent')}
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
            className="mt-0.5 cursor-grab rounded-lg text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)] active:cursor-grabbing"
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
