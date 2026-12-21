import { useEffect } from 'react';
import { Reorder } from 'motion/react';
import { Button, Card } from '@/shared/ui';
import { formatDayLabel } from '@/shared/lib/day';
import { useTasksStore } from './store/tasksStore';
import { HistoryPanel } from './components/HistoryPanel';
import { TaskInput } from './components/TaskInput';
import { TaskItem } from './components/TaskItem';
import { TasksUndoToast } from './components/UndoToast';
import { useCurrentDay } from './hooks/useCurrentDay';

export function TasksView() {
  const day = useTasksStore((state) => state.day);
  const today = useTasksStore((state) => state.today);
  const items = useTasksStore((state) => state.items);
  const status = useTasksStore((state) => state.status);
  const error = useTasksStore((state) => state.error);
  const showHistory = useTasksStore((state) => state.showHistory);
  const load = useTasksStore((state) => state.load);
  const refreshToday = useTasksStore((state) => state.refreshToday);
  const reorder = useTasksStore((state) => state.reorder);
  const setShowHistory = useTasksStore((state) => state.setShowHistory);

  useCurrentDay();

  useEffect(() => {
    refreshToday();
    void load();
  }, [load, refreshToday]);

  if (showHistory) {
    return (
      <div className="flex flex-col gap-4">
        <HistoryPanel />
        <TasksUndoToast />
      </div>
    );
  }

  const doneCount = items.filter((task) => task.done).length;
  const progress = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-semibold tracking-tight text-ink">Задачи</h2>
            <p className="text-xs text-muted">
              {formatDayLabel(day, today)} · <span className="font-mono">{day}</span>
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void setShowHistory(true)}>
            История
          </Button>
        </div>

        <TaskInput />

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-phase-focus"
          >
            {error}
          </p>
        ) : null}

        {status === 'loading' ? (
          <p className="text-xs text-muted">Читаем задачи из хранилища браузера</p>
        ) : null}

        {items.length === 0 ? (
          <p className="text-sm text-muted">
            Задач на этот день пока нет. Напишите выше, что нужно сделать — каждая строка станет
            отдельной задачей.
          </p>
        ) : (
          <>
            <Reorder.Group
              axis="y"
              as="ul"
              values={items}
              onReorder={(next) => void reorder(next)}
              className="flex list-none flex-col gap-2 p-0"
            >
              {items.map((task, index) => (
                <TaskItem key={task.id} task={task} index={index} total={items.length} />
              ))}
            </Reorder.Group>

            <div className="flex flex-col gap-2 border-t border-line pt-3">
              <div className="flex items-center justify-between text-xs text-muted">
                <span>
                  Выполнено {doneCount} из {items.length}
                </span>
                <span className="font-mono">{progress}%</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </>
        )}
      </Card>

      <TasksUndoToast />
    </div>
  );
}
