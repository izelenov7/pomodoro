import { useState } from 'react';
import { BackgroundSettingsCard } from '@/features/background/components/BackgroundSettingsCard';
import { ImageGalleryCard } from '@/features/background/components/ImageGalleryCard';
import { ThemeCard } from '@/features/background/components/ThemeCard';
import { TabList } from '@/shared/ui';
import { DataSettingsCard } from './components/DataSettingsCard';
import { NotificationsSettingsCard } from './components/NotificationsSettingsCard';
import { SoundSettingsCard } from './components/SoundSettingsCard';
import { TimerSettingsCard } from './components/TimerSettingsCard';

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

  return (
    <div className="flex flex-col gap-4">
      <TabList
        ariaLabel="Разделы настроек"
        ids={SETTINGS_TABS}
        labels={TAB_LABELS}
        active={tab}
        idPrefix="settings-tab-"
        panelIdFor={(id) => `settings-panel-${id}`}
        onSelect={setTab}
      />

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
