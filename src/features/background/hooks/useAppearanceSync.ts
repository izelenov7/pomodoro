import { useEffect } from 'react';
import { useUiStore } from '@/app/store/uiStore';
import { BACKGROUND_PRESETS } from '../lib/presets';
import { useBackgroundStore } from '../store/backgroundStore';

/**
 * Мост между темой (uiStore) и пресетом фона (backgroundStore). Пока на шаге 4B тема и пресет
 * не слились в одну сущность, схема пресета обязана совпадать со схемой темы: светлый текст
 * на светлом фоне не читается. Синхронизация односторонняя — тема ведёт, фон догоняет.
 */
export function useAppearanceSync(): void {
  const theme = useUiStore((state) => state.theme);
  const presetId = useBackgroundStore((state) => state.presetId);
  const applySchemeDefaults = useBackgroundStore((state) => state.applySchemeDefaults);

  useEffect(() => {
    if (BACKGROUND_PRESETS[presetId].scheme !== theme) {
      applySchemeDefaults(theme);
    }
  }, [theme, presetId, applySchemeDefaults]);
}
