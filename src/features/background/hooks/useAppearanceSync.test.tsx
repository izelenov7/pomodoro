import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/app/store/uiStore';
import { DEFAULT_BACKGROUND_SETTINGS } from '../lib/backgroundSettings';
import { BACKGROUND_PRESETS } from '../lib/presets';
import { useBackgroundStore } from '../store/backgroundStore';
import { useAppearanceSync } from './useAppearanceSync';

describe('useAppearanceSync', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useUiStore.setState({ theme: 'light', view: 'timer' });
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS });
  });

  it('не трогает пресет, пока схема совпадает с темой', () => {
    useBackgroundStore.setState({ presetId: 'morning', effect: 'aurora' });

    renderHook(() => useAppearanceSync());

    expect(useBackgroundStore.getState().presetId).toBe('morning');
    expect(useBackgroundStore.getState().effect).toBe('aurora');
  });

  it('подбирает тёмный пресет, когда тема тёмная', () => {
    useUiStore.setState({ theme: 'dark' });

    renderHook(() => useAppearanceSync());

    const state = useBackgroundStore.getState();
    expect(BACKGROUND_PRESETS[state.presetId].scheme).toBe('dark');
    expect(state.effect).toBe(BACKGROUND_PRESETS[state.presetId].effect);
  });

  it('возвращает светлый пресет при переключении темы обратно', () => {
    useBackgroundStore.setState({ presetId: 'forest', effect: 'aurora' });
    useUiStore.setState({ theme: 'light' });

    renderHook(() => useAppearanceSync());

    const state = useBackgroundStore.getState();
    expect(BACKGROUND_PRESETS[state.presetId].scheme).toBe('light');
    expect(state.overlayOpacity).toBe(DEFAULT_BACKGROUND_SETTINGS.overlayOpacity);
  });

  it('сохраняет выбранный пресет своей схемы при смене эффекта', () => {
    useBackgroundStore.setState({ presetId: 'morning', effect: 'dust' });

    renderHook(() => useAppearanceSync());

    expect(useBackgroundStore.getState().presetId).toBe('morning');
    expect(useBackgroundStore.getState().effect).toBe('dust');
  });
});
