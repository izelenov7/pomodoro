import { useState } from 'react';

/**
 * Отладочный режим включается параметром ?debug=1 в адресе. Значение читается один раз при
 * монтировании: роутера в проекте нет, а менять флаг на лету не требуется.
 */
export function useDebugMode(): boolean {
  const [enabled] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('debug') === '1';
    } catch {
      return false;
    }
  });

  return enabled;
}
