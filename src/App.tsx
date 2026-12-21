import { MotionConfig } from 'motion/react';
import { AppShell } from '@/app/layout/AppShell';
import { useThemeSync } from '@/features/background/hooks/useThemeSync';
import { usePhaseNotifications } from '@/features/settings/hooks/usePhaseNotifications';
import { usePhaseSounds } from '@/features/settings/hooks/usePhaseSounds';
import { useFocusCounting } from '@/features/tasks/hooks/useFocusCounting';
import { useTimerDocumentTitle } from '@/features/timer/hooks/useTimerDocumentTitle';
import { useTimerHotkeys } from '@/features/timer/hooks/useTimerHotkeys';
import { useTimerTicker } from '@/features/timer/hooks/useTimerTicker';

export default function App() {
  useThemeSync();
  useTimerTicker();
  useTimerDocumentTitle();
  useTimerHotkeys();
  usePhaseSounds();
  usePhaseNotifications();
  useFocusCounting();

  return (
    <MotionConfig reducedMotion="user">
      <AppShell />
    </MotionConfig>
  );
}
