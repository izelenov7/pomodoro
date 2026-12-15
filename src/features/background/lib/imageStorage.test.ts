import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/shared/db/database';
import {
  MAX_IMAGE_BYTES,
  addImage,
  getImageBlob,
  listImages,
  removeImage,
  renameImage,
} from './imageStorage';

function imageFile(name = 'photo.png', size = 2048, type = 'image/png'): File {
  return new File([new Uint8Array(size)], name, { type });
}

describe('imageStorage', () => {
  beforeEach(async () => {
    await db.images.clear();
  });

  it('сохраняет изображение и возвращает метаданные', async () => {
    const meta = await addImage(imageFile('закат.png', 4096), 'закат.png');

    expect(meta.id).toBeGreaterThan(0);
    expect(meta.name).toBe('закат.png');
    expect(meta.width).toBe(800);
    expect(meta.height).toBe(600);
    expect(meta.sizeBytes).toBe(4096);
    expect(meta.createdAt).toBeGreaterThan(0);
  });

  it('без внятного имени подставляет запасное', async () => {
    const meta = await addImage(imageFile('x.png'), '   ');

    expect(meta.name).toBe('Изображение');
  });

  it('список отдаёт новые изображения первыми', async () => {
    const blob = new Blob(['1'], { type: 'image/png' });

    await db.images.add({
      name: 'старое',
      blob,
      width: 1,
      height: 1,
      sizeBytes: 1,
      createdAt: 1000,
    });
    await db.images.add({
      name: 'новое',
      blob,
      width: 1,
      height: 1,
      sizeBytes: 1,
      createdAt: 2000,
    });

    const items = await listImages();

    expect(items.map((item) => item.name)).toEqual(['новое', 'старое']);
    expect(items.every((item) => item.id > 0)).toBe(true);
  });

  it('возвращает сохранённое значение по идентификатору', async () => {
    const meta = await addImage(imageFile('x.png', 128));

    // fake-indexeddb клонирует Blob из jsdom в простой объект, поэтому размер и тип
    // здесь не проверяем: в браузере из хранилища достаётся настоящий Blob
    expect(await getImageBlob(meta.id)).toBeTruthy();
    expect(await getImageBlob(meta.id + 1000)).toBeUndefined();
  });

  it('переименовывает запись', async () => {
    const meta = await addImage(imageFile('a.png'));

    await renameImage(meta.id, 'новое имя');

    const items = await listImages();
    expect(items).toHaveLength(1);
    expect(items[0].name).toBe('новое имя');
  });

  it('пустое новое имя заменяется запасным', async () => {
    const meta = await addImage(imageFile('a.png'));

    await renameImage(meta.id, '   ');

    expect((await listImages())[0].name).toBe('Изображение');
  });

  it('удаляет запись вместе с blob', async () => {
    const meta = await addImage(imageFile('a.png'));

    await removeImage(meta.id);

    expect(await listImages()).toHaveLength(0);
    expect(await getImageBlob(meta.id)).toBeUndefined();
  });

  it('отклоняет не-изображения', async () => {
    await expect(addImage(imageFile('note.txt', 10, 'text/plain'))).rejects.toThrow(
      'Можно загружать только изображения',
    );
    expect(await listImages()).toHaveLength(0);
  });

  it('отклоняет файлы больше лимита', async () => {
    const big = new File([new Uint8Array(MAX_IMAGE_BYTES + 1)], 'big.png', { type: 'image/png' });

    await expect(addImage(big)).rejects.toThrow('больше');
    expect(await listImages()).toHaveLength(0);
  });

  it('отклоняет нечитаемое изображение', async () => {
    const original = globalThis.createImageBitmap;
    globalThis.createImageBitmap = (async () => {
      throw new Error('повреждённый файл');
    }) as unknown as typeof createImageBitmap;

    await expect(addImage(imageFile('broken.png'))).rejects.toThrow('Не удалось прочитать');

    globalThis.createImageBitmap = original;
    expect(await listImages()).toHaveLength(0);
  });
});
