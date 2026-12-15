import { Button } from '@/shared/ui/Button';
import { THEMES } from '@/features/background/lib/themes';
import { useBackgroundStore } from '@/features/background/store/backgroundStore';

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.5 13.2A8.5 8.5 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7z" />
    </svg>
  );
}

export function ThemeToggle() {
  const themeId = useBackgroundStore((state) => state.themeId);
  const toggleScheme = useBackgroundStore((state) => state.toggleScheme);
  const theme = THEMES[themeId];
  const isDark = theme.scheme === 'dark';

  return (
    <Button
      variant="secondary"
      size="icon"
      onClick={toggleScheme}
      aria-label={isDark ? 'Включить светлую тему' : 'Включить тёмную тему'}
      title={`Тема «${theme.label}» — переключить на ${isDark ? 'светлую' : 'тёмную'}`}
      className="rounded-2xl backdrop-blur-xl"
    >
      {isDark ? <SunIcon /> : <MoonIcon />}
    </Button>
  );
}
