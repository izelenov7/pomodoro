import { MotionConfig } from 'motion/react';
import { AppShell } from '@/app/layout/AppShell';
import { useTimerDocumentTitle } from '@/features/timer/hooks/useTimerDocumentTitle';
import { useTimerHotkeys } from '@/features/timer/hooks/useTimerHotkeys';
import { useTimerTicker } from '@/features/timer/hooks/useTimerTicker';
import { useThemeSync } from '@/shared/hooks/useThemeSync';

export default function App() {
  useThemeSync();
  useTimerTicker();
  useTimerDocumentTitle();
  useTimerHotkeys();

  return (
    <MotionConfig reducedMotion="user">
      <AppShell />
    </MotionConfig>
  );
}
