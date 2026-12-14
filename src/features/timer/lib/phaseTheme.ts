import type { TimerPhase } from './timerEngine';

/**
 * Цвета фаз берутся из CSS-токенов (src/styles/index.css), чтобы тема могла их переопределять.
 * Motion не умеет интерполировать var(), поэтому анимируем только числовые свойства
 * (прогресс, прозрачность, масштаб), а плавную смену цвета отдаём CSS-переходам.
 */
export const PHASE_COLOR_VARS: Record<TimerPhase, string> = {
  focus: 'var(--color-phase-focus)',
  shortBreak: 'var(--color-phase-short)',
  longBreak: 'var(--color-phase-long)',
};
