import { MotionConfig } from 'motion/react';
import { AppShell } from '@/app/layout/AppShell';
import { useAppearanceSync } from '@/features/background/hooks/useAppearanceSync';
import { usePhaseSounds } from '@/features/settings/hooks/usePhaseSounds';
import { useTimerDocumentTitle } from '@/features/timer/hooks/useTimerDocumentTitle';
import { useTimerHotkeys } from '@/features/timer/hooks/useTimerHotkeys';
import { useTimerTicker } from '@/features/timer/hooks/useTimerTicker';
import { useThemeSync } from '@/shared/hooks/useThemeSync';

export default function App() {
  useThemeSync();
  useAppearanceSync();
  useTimerTicker();
  useTimerDocumentTitle();
  useTimerHotkeys();
  usePhaseSounds();

  return (
    <MotionConfig reducedMotion="user">
      <AppShell />
    </MotionConfig>
  );
}
