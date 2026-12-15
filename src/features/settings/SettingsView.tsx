import { BackgroundSettingsCard } from '@/features/background/components/BackgroundSettingsCard';
import { ImageGalleryCard } from '@/features/background/components/ImageGalleryCard';
import { ThemeCard } from '@/features/background/components/ThemeCard';
import { Card } from '@/shared/ui';
import { SoundSettingsCard } from './components/SoundSettingsCard';

export function SettingsView() {
  return (
    <div className="flex flex-col gap-4">
      <ThemeCard />
      <BackgroundSettingsCard />
      <ImageGalleryCard />
      <SoundSettingsCard />

      <Card className="flex flex-col gap-2">
        <h2 className="text-base font-semibold tracking-tight text-ink">Остальные настройки</h2>
        <p className="text-sm leading-relaxed text-muted">
          Длительность фаз и число циклов, офлайн-режим, импорт и экспорт данных появятся на шагах 7
          и 8. Параметры таймера пока можно поменять в отладочной панели — откройте страницу с{' '}
          <span className="font-mono">?debug=1</span>.
        </p>
      </Card>
    </div>
  );
}
