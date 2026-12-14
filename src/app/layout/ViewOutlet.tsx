import type { ComponentType } from 'react';
import { useUiStore, type ViewId } from '@/app/store/uiStore';
import { NotesView } from '@/features/notes/NotesView';
import { SettingsView } from '@/features/settings/SettingsView';
import { TasksView } from '@/features/tasks/TasksView';
import { TimerView } from '@/features/timer/TimerView';

const VIEWS: Record<ViewId, ComponentType> = {
  timer: TimerView,
  tasks: TasksView,
  notes: NotesView,
  settings: SettingsView,
};

export function ViewOutlet() {
  const view = useUiStore((state) => state.view);
  const View = VIEWS[view];

  return (
    <section role="tabpanel" id={`panel-${view}`} aria-labelledby={`tab-${view}`} className="mt-5">
      <View />
    </section>
  );
}
