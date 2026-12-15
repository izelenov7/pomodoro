import { cn } from '@/shared/lib/utils';
import { Card } from '@/shared/ui';
import { EFFECT_LABELS, THEME_IDS, THEMES } from '../lib/themes';
import { useBackgroundStore } from '../store/backgroundStore';

export function ThemeCard() {
  const themeId = useBackgroundStore((state) => state.themeId);
  const setTheme = useBackgroundStore((state) => state.setTheme);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold tracking-tight text-ink">Тема</h2>
        <p className="text-xs text-muted">
          Тема задаёт цвета интерфейса, палитру фона и его фирменный эффект
        </p>
      </div>

      <div role="radiogroup" aria-label="Тема оформления" className="grid gap-2 sm:grid-cols-2">
        {THEME_IDS.map((id) => {
          const theme = THEMES[id];
          const selected = id === themeId;

          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setTheme(id)}
              className={cn(
                'flex items-center gap-3 rounded-xl border p-2 text-left transition-all duration-200',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
                selected ? 'border-accent shadow-sm' : 'border-line hover:border-muted',
              )}
            >
              <span
                aria-hidden="true"
                className="h-11 w-16 shrink-0 rounded-lg border border-line"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${theme.gradient[0]}, ${theme.gradient[1]}, ${theme.gradient[2]})`,
                }}
              />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-ink">{theme.label}</span>
                <span className="text-xs text-muted">
                  {theme.scheme === 'dark' ? 'тёмная' : 'светлая'} · {EFFECT_LABELS[theme.effect]}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
