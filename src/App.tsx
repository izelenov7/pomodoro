import { AppShell } from '@/app/layout/AppShell';
import { useThemeSync } from '@/shared/hooks/useThemeSync';
import { useTimerTicker } from '@/features/timer/hooks/useTimerTicker';

export default function App() {
  useThemeSync();
  useTimerTicker();

  return <AppShell />;
}
