import { useState } from 'react';
import { Button, Card } from '@/shared/ui';
import { formatDayLabel } from '@/shared/lib/day';
import { useTasksStore } from '../store/tasksStore';
import { StaticTaskItem } from './TaskItem';

export function HistoryPanel() {
  const summaries = useTasksStore((state) => state.summaries);
  const items = useTasksStore((state) => state.items);
  const day = useTasksStore((state) => state.day);
  const today = useTasksStore((state) => state.today);
  const selectDay = useTasksStore((state) => state.selectDay);
  const setShowHistory = useTasksStore((state) => state.setShowHistory);

  const [opened, setOpened] = useState(false);

  const openDay = async (value: string): Promise<void> => {
    setOpened(true);
    await selectDay(value);
  };

  const backToList = (): void => {
    setOpened(false);
  };

  const closeHistory = async (): Promise<void> => {
    setOpened(false);
    await setShowHistory(false);
    await selectDay(today);
  };

  if (opened) {
    return (
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-base font-semibold tracking-tight text-ink">
              {formatDayLabel(day, today)}
            </h2>
            <p className="font-mono text-xs text-muted">{day}</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={backToList}>
              К списку дней
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void closeHistory()}>
              К сегодняшним
            </Button>
          </div>
        </div>

        {items.length === 0 ? (
          <p className="text-sm text-muted">В этот день задач не было</p>
        ) : (
          <ul className="flex list-none flex-col gap-2 p-0">
            {items.map((task, index) => (
              <StaticTaskItem key={task.id} task={task} index={index} total={items.length} />
            ))}
          </ul>
        )}
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-base font-semibold tracking-tight text-ink">История</h2>
          <p className="text-xs text-muted">Дни, в которые были задачи</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => void closeHistory()}>
          К сегодняшним
        </Button>
      </div>

      {summaries.length === 0 ? (
        <p className="text-sm text-muted">Истории пока нет</p>
      ) : (
        <ul className="flex list-none flex-col gap-2 p-0">
          {summaries.map((summary) => (
            <li key={summary.day}>
              <button
                type="button"
                onClick={() => void openDay(summary.day)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-surface-muted px-3 py-2.5 text-left transition-colors duration-200 hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
              >
                <span className="flex flex-col">
                  <span className="text-sm text-ink">{formatDayLabel(summary.day, today)}</span>
                  <span className="font-mono text-xs text-muted">{summary.day}</span>
                </span>
                <span className="font-mono text-xs text-muted">
                  выполнено {summary.done} из {summary.total}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
