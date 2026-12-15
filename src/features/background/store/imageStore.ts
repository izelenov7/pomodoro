import { create } from 'zustand';
import {
  addImage,
  getImageBlob,
  listImages,
  removeImage,
  renameImage,
  type StoredImageMeta,
} from '../lib/imageStorage';
import { useBackgroundStore } from './backgroundStore';

export type ImageListStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface ImageStore {
  items: StoredImageMeta[];
  status: ImageListStatus;
  error: string | null;
  load: () => Promise<void>;
  add: (file: File) => Promise<number | null>;
  remove: (id: number) => Promise<void>;
  rename: (id: number, name: string) => Promise<void>;
  getBlob: (id: number) => Promise<Blob | undefined>;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Хранилище браузера недоступно';
}

export const useImageStore = create<ImageStore>((set, get) => ({
  items: [],
  status: 'idle',
  error: null,

  load: async () => {
    set({ status: 'loading', error: null });

    try {
      const items = await listImages();

      set({ items, status: 'ready' });
    } catch (error) {
      set({ items: [], status: 'error', error: describeError(error) });
    }
  },

  add: async (file) => {
    set({ error: null });

    try {
      const meta = await addImage(file, file.name);

      set({ items: [meta, ...get().items], status: 'ready' });
      useBackgroundStore.getState().setActiveImage(meta.id);

      return meta.id;
    } catch (error) {
      set({ error: describeError(error) });

      return null;
    }
  },

  remove: async (id) => {
    try {
      await removeImage(id);

      set({ items: get().items.filter((item) => item.id !== id) });

      const background = useBackgroundStore.getState();

      if (background.activeImageId === id) {
        background.setActiveImage(null);
        background.setSource('theme');
      }
    } catch (error) {
      set({ error: describeError(error) });
    }
  },

  rename: async (id, name) => {
    try {
      await renameImage(id, name);

      set({
        items: get().items.map((item) =>
          item.id === id ? { ...item, name: name.trim() || item.name } : item,
        ),
      });
    } catch (error) {
      set({ error: describeError(error) });
    }
  },

  getBlob: (id) => getImageBlob(id),
}));
