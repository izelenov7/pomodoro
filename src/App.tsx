import { AppShell } from '@/app/layout/AppShell';
import { useThemeSync } from '@/shared/hooks/useThemeSync';

export default function App() {
  useThemeSync();

  return <AppShell />;
}
