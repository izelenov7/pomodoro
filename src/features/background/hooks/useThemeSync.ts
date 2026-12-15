import { useEffect } from 'react';
import { THEMES } from '../lib/themes';
import { useBackgroundStore } from '../store/backgroundStore';

/**
 * Выставляет data-theme и data-scheme на <html> и обновляет meta[theme-color].
 * До загрузки приложения то же самое делает инлайн-скрипт в index.html, поэтому мигания нет.
 */
export function useThemeSync(): void {
  const themeId = useBackgroundStore((state) => state.themeId);

  useEffect(() => {
    const theme = THEMES[themeId];
    const root = document.documentElement;

    root.dataset.theme = themeId;
    root.dataset.scheme = theme.scheme;

    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

    if (meta) {
      meta.content = theme.metaColor;
    }
  }, [themeId]);
}
