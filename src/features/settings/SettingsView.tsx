import { BackgroundSettingsCard } from '@/features/background/components/BackgroundSettingsCard';
import { ImageGalleryCard } from '@/features/background/components/ImageGalleryCard';
import { ThemeCard } from '@/features/background/components/ThemeCard';
import { DataSettingsCard } from './components/DataSettingsCard';
import { NotificationsSettingsCard } from './components/NotificationsSettingsCard';
import { SoundSettingsCard } from './components/SoundSettingsCard';
import { TimerSettingsCard } from './components/TimerSettingsCard';

export function SettingsView() {
  return (
    <div className="flex flex-col gap-4">
      <TimerSettingsCard />
      <ThemeCard />
      <BackgroundSettingsCard />
      <ImageGalleryCard />
      <SoundSettingsCard />
      <NotificationsSettingsCard />
      <DataSettingsCard />
    </div>
  );
}
