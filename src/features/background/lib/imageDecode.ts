export interface DecodedImage {
  drawable: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
}

/**
 * object URL доступен не везде и бросает исключение на «чужих» Blob (например, в тестах, где
 * Blob из jsdom, а URL.createObjectURL из Node). Возвращаем null вместо падения.
 */
export function createObjectUrl(blob: Blob): string | null {
  if (typeof URL?.createObjectURL !== 'function') {
    return null;
  }

  try {
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

export function revokeObjectUrl(url: string): void {
  if (typeof URL?.revokeObjectURL !== 'function') {
    return;
  }

  try {
    URL.revokeObjectURL(url);
  } catch {
    // URL уже отозван или создан в другом окружении — не критично
  }
}

/**
 * Превращает blob в то, что можно нарисовать на canvas. Сначала пробуем ImageBitmap
 * (быстрее и живёт вне DOM), при его отсутствии или ошибке — object URL и HTMLImageElement.
 * В окружениях без обеих возможностей возвращает null, и фон остаётся градиентом темы.
 */
export async function decodeImage(blob: Blob): Promise<DecodedImage | null> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob);

      return {
        drawable: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      // переходим к запасному пути
    }
  }

  if (typeof Image !== 'function') {
    return null;
  }

  const url = createObjectUrl(blob);

  if (!url) {
    return null;
  }

  try {
    const image = new Image();

    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Не удалось загрузить изображение'));
      image.src = url;
    });

    return {
      drawable: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => revokeObjectUrl(url),
    };
  } catch {
    revokeObjectUrl(url);

    return null;
  }
}
