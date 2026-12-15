import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import { DEFAULT_BACKGROUND_SETTINGS } from '../lib/backgroundSettings';
import { useBackgroundStore } from '../store/backgroundStore';
import { useImageStore } from '../store/imageStore';
import { ImageGalleryCard } from './ImageGalleryCard';

function imageFile(name = 'photo.png'): File {
  return new File([new Uint8Array(1024)], name, { type: 'image/png' });
}

function uploadInput(): HTMLElement {
  return screen.getByLabelText('Загрузить изображение');
}

async function renderCard() {
  const view = render(<ImageGalleryCard />);

  await waitFor(() => expect(useImageStore.getState().status).toBe('ready'));

  return view;
}

describe('ImageGalleryCard', () => {
  beforeEach(async () => {
    await db.images.clear();
    window.localStorage.clear();
    useBackgroundStore.setState({ ...DEFAULT_BACKGROUND_SETTINGS, themeId: 'daylight' });
    useImageStore.setState({ items: [], status: 'idle', error: null });
  });

  it('показывает переключатель источника фона', async () => {
    await renderCard();

    const group = screen.getByRole('radiogroup', { name: 'Источник фона' });

    expect(
      within(group).getByRole('radio', { name: 'Фон темы' }).getAttribute('aria-checked'),
    ).toBe('true');
    expect(
      within(group).getByRole('radio', { name: 'Своё изображение' }).getAttribute('aria-checked'),
    ).toBe('false');
  });

  it('при монтировании читает хранилище и показывает пустой список', async () => {
    await renderCard();

    expect(screen.getByText(/Изображений пока нет/)).toBeTruthy();
    expect(useImageStore.getState().status).toBe('ready');
  });

  it('загрузка файла добавляет его в галерею и делает активным фоном', async () => {
    const user = userEvent.setup();
    await renderCard();

    await user.upload(uploadInput(), imageFile('ozero.png'));

    expect(await screen.findByDisplayValue('ozero.png')).toBeTruthy();
    expect(screen.getByText(/активный фон/)).toBeTruthy();
    expect(useBackgroundStore.getState().source).toBe('image');
    expect(useImageStore.getState().items).toHaveLength(1);
  });

  it('показывает ошибку для файла, который не является изображением', async () => {
    await renderCard();

    fireEvent.change(uploadInput(), {
      target: { files: [new File(['текст'], 'note.txt', { type: 'text/plain' })] },
    });

    const alert = await screen.findByRole('alert');

    expect(alert.textContent).toMatch(/только изображения/);
    expect(useImageStore.getState().items).toHaveLength(0);
  });

  it('кнопка «Сделать фоном» переключает источник', async () => {
    await db.images.add({
      name: 'gora.png',
      blob: new Blob(['1'], { type: 'image/png' }),
      width: 1920,
      height: 1080,
      sizeBytes: 1,
      createdAt: 10,
    });

    await renderCard();

    expect(await screen.findByDisplayValue('gora.png')).toBeTruthy();
    expect(screen.queryAllByRole('slider')).toHaveLength(0);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Сделать фоном' }));
    });

    expect(useBackgroundStore.getState().source).toBe('image');
    expect(screen.getAllByRole('slider')).toHaveLength(2);
  });

  it('удаление убирает элемент и возвращает фон темы', async () => {
    const user = userEvent.setup();
    await renderCard();

    await user.upload(uploadInput(), imageFile('a.png'));
    expect(await screen.findByDisplayValue('a.png')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Удалить' }));

    await waitFor(() => expect(useImageStore.getState().items).toHaveLength(0));
    expect(screen.getByText(/Изображений пока нет/)).toBeTruthy();
    expect(useBackgroundStore.getState().source).toBe('theme');
    expect(useBackgroundStore.getState().activeImageId).toBeNull();
  });

  it('переименование по потере фокуса сохраняется', async () => {
    await renderCard();

    await act(async () => {
      await useImageStore.getState().add(imageFile('a.png'));
    });

    const input = await screen.findByDisplayValue('a.png');

    fireEvent.change(input, { target: { value: 'лесное озеро' } });
    fireEvent.blur(input);

    await waitFor(() => expect(useImageStore.getState().items[0].name).toBe('лесное озеро'));
    expect((await db.images.toCollection().first())?.name).toBe('лесное озеро');
  });

  it('ползунки затемнения и размытия меняют настройки изображения', async () => {
    await renderCard();

    act(() => {
      useBackgroundStore.getState().setSource('image');
    });

    const [dim, blur] = screen.getAllByRole('slider');

    fireEvent.change(dim, { target: { value: '60' } });
    expect(useBackgroundStore.getState().imageDim).toBe(0.6);

    fireEvent.change(blur, { target: { value: '8' } });
    expect(useBackgroundStore.getState().imageBlur).toBe(8);
    expect(screen.getByText('8 px')).toBeTruthy();
  });

  it('предупреждает, если источник — изображение, но оно не выбрано', async () => {
    await renderCard();

    act(() => {
      useBackgroundStore.getState().setSource('image');
    });

    expect(screen.getByText(/Изображение не выбрано/)).toBeTruthy();
  });
});
