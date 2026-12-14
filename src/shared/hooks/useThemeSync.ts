import { useEffect } from 'react';
import { useUiStore, type ThemeId } from '@/app/store/uiStore';

const THEME_COLOR: Record<ThemeId, string> = {
  light: '#f8fafc',
  dark: '#0b1120',
};

/**
 * Держит data-theme на <html> и meta[theme-color] в синхроне с состоянием темы.
 * До загрузки приложения тему выставляет инлайн-скрипт в index.html, поэтому мигания нет.
 */
export function useThemeSync(): void {
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) {
      meta.content = THEME_COLOR[theme];
    }
  }, [theme]);
}
