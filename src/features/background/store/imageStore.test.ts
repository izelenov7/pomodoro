import 'fake-indexeddb/auto';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import { DEFAULT_BACKGROUND_SETTINGS } from '../lib/backgroundSettings';
import { useBackgroundStore } from './backgroundStore';
import { useImageStore } from './imageStore';

function imageFile(name = 'photo.png'): File {
  return new File([new Uint8Array(1024)], name, { type: 'image/png' });
}

function textFile(name = 'note.txt'): File {
  return new File(['текст'], name, { type: 'text/plain' });
}

describe('imageStore', () => {
  beforeEach(async () => {
    await db.images.clear();
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS, themeId: 'daylight' });
    useImageStore.setState({ items: [], status: 'idle', error: null });
  });

  it('загружает список из IndexedDB', async () => {
    await db.images.add({
      name: 'a.png',
      blob: new Blob(['1'], { type: 'image/png' }),
      width: 10,
      height: 10,
      sizeBytes: 1,
      createdAt: 5,
    });

    const { result } = renderHook(() => useImageStore());

    await act(async () => {
      await result.current.load();
    });

    expect(result.current.status).toBe('ready');
    expect(result.current.items.map((item) => item.name)).toEqual(['a.png']);
  });

  it('добавление файла делает его активным фоном', async () => {
    const { result } = renderHook(() => useImageStore());

    let id: number | null = null;

    await act(async () => {
      id = await result.current.add(imageFile('sunset.png'));
    });

    expect(id).not.toBeNull();
    expect(result.current.items).toHaveLength(1);
    expect(result.current.items[0].name).toBe('sunset.png');
    expect(useBackgroundStore.getState().source).toBe('image');
    expect(useBackgroundStore.getState().activeImageId).toBe(id);
  });

  it('некорректный файл попадает в error и не добавляется', async () => {
    const { result } = renderHook(() => useImageStore());

    let id: number | null = 0;

    await act(async () => {
      id = await result.current.add(textFile());
    });

    expect(id).toBeNull();
    expect(result.current.items).toHaveLength(0);
    expect(result.current.error).toMatch(/только изображения/);
  });

  it('удаление активного изображения возвращает фон темы', async () => {
    const { result } = renderHook(() => useImageStore());

    let id = 0;

    await act(async () => {
      id = (await result.current.add(imageFile())) ?? 0;
    });
    expect(useBackgroundStore.getState().source).toBe('image');

    await act(async () => {
      await result.current.remove(id);
    });

    expect(result.current.items).toHaveLength(0);
    expect(useBackgroundStore.getState().source).toBe('theme');
    expect(useBackgroundStore.getState().activeImageId).toBeNull();
  });

  it('удаление неактивного изображения не трогает источник фона', async () => {
    const { result } = renderHook(() => useImageStore());

    let first = 0;
    let second = 0;

    await act(async () => {
      first = (await result.current.add(imageFile('a.png'))) ?? 0;
      second = (await result.current.add(imageFile('b.png'))) ?? 0;
    });

    await act(async () => {
      await result.current.remove(first);
    });

    expect(result.current.items.map((item) => item.id)).toEqual([second]);
    expect(useBackgroundStore.getState().source).toBe('image');
    expect(useBackgroundStore.getState().activeImageId).toBe(second);
  });

  it('переименование обновляет список', async () => {
    const { result } = renderHook(() => useImageStore());

    let id = 0;

    await act(async () => {
      id = (await result.current.add(imageFile('a.png'))) ?? 0;
    });

    await act(async () => {
      await result.current.rename(id, 'лесное озеро');
    });

    expect(result.current.items[0].name).toBe('лесное озеро');
    expect((await db.images.get(id))?.name).toBe('лесное озеро');
  });
});
