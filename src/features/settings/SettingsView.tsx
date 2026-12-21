import { useState } from 'react';
import { BackgroundSettingsCard } from '@/features/background/components/BackgroundSettingsCard';
import { ImageGalleryCard } from '@/features/background/components/ImageGalleryCard';
import { ThemeCard } from '@/features/background/components/ThemeCard';
import { DataSettingsCard } from './components/DataSettingsCard';
import { NotificationsSettingsCard } from './components/NotificationsSettingsCard';
import { SoundSettingsCard } from './components/SoundSettingsCard';
import { TimerSettingsCard } from './components/TimerSettingsCard';
import { cn } from '@/shared/lib/utils';
import { useRovingTablist } from '@/shared/hooks/useRovingTablist';

const SETTINGS_TABS = ['timer', 'sound', 'appearance', 'data'] as const;

type SettingsTab = (typeof SETTINGS_TABS)[number];

const TAB_LABELS: Record<SettingsTab, string> = {
  timer: 'Таймер',
  sound: 'Звук',
  appearance: 'Оформление',
  data: 'Данные',
};

export function SettingsView() {
  const [tab, setTab] = useState<SettingsTab>('timer');
  const { onKeyDown, refFor, tabIndexFor } = useRovingTablist(SETTINGS_TABS, tab, setTab);

  return (
    <div className="flex flex-col gap-4">
      <div
        role="tablist"
        aria-label="Разделы настроек"
        onKeyDown={onKeyDown}
        className="flex gap-1 rounded-2xl border border-line bg-surface p-1 shadow-[var(--shadow)] backdrop-blur-xl"
      >
        {SETTINGS_TABS.map((id) => {
          const active = id === tab;

          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`settings-tab-${id}`}
              ref={refFor(id)}
              aria-selected={active}
              aria-controls={`settings-panel-${id}`}
              tabIndex={tabIndexFor(id)}
              onClick={() => setTab(id)}
              className={cn(
                'flex-1 whitespace-nowrap rounded-xl px-1.5 py-2 text-xs font-medium transition-all duration-200 sm:px-2 sm:text-sm',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                active
                  ? 'bg-surface-solid text-ink shadow-sm'
                  : 'text-muted hover:bg-surface-muted hover:text-ink',
              )}
            >
              {TAB_LABELS[id]}
            </button>
          );
        })}
      </div>

      <section
        role="tabpanel"
        id={`settings-panel-${tab}`}
        aria-labelledby={`settings-tab-${tab}`}
        className="flex flex-col gap-4"
      >
        {tab === 'timer' ? <TimerSettingsCard /> : null}
        {tab === 'sound' ? (
          <>
            <SoundSettingsCard />
            <NotificationsSettingsCard />
          </>
        ) : null}
        {tab === 'appearance' ? (
          <>
            <ThemeCard />
            <BackgroundSettingsCard />
            <ImageGalleryCard />
          </>
        ) : null}
        {tab === 'data' ? <DataSettingsCard /> : null}
      </section>
    </div>
  );
}
