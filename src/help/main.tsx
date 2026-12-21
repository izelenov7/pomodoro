import { createRoot } from 'react-dom/client';
import { BackgroundCanvas } from '@/features/background/components/BackgroundCanvas';
import '../styles/index.css';
import { HelpPage } from './HelpPage';

const container = document.getElementById('root');

if (!container) {
  throw new Error('Не найден контейнер #root в help.html');
}

createRoot(container).render(
  <>
    <BackgroundCanvas />
    <HelpPage />
  </>,
);
