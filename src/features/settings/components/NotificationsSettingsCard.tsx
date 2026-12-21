import { useState } from 'react';
import { Card } from '@/shared/ui';
import { loadNotificationsEnabled, saveNotificationsEnabled } from '../lib/notificationSettings';
import {
  isNotificationSupported,
  notificationPermission,
  requestNotificationPermission,
} from '../lib/notifications';

export function NotificationsSettingsCard() {
  const supported = isNotificationSupported();
  const [permission, setPermission] = useState(() => notificationPermission());
  const [enabled, setEnabled] = useState(() => loadNotificationsEnabled());

  const denied = permission === 'denied';

  const handleToggle = async (checked: boolean): Promise<void> => {
    if (!checked) {
      saveNotificationsEnabled(false);
      setEnabled(false);

      return;
    }

    let next = permission;

    if (next === 'default') {
      next = await requestNotificationPermission();
      setPermission(next);
    }

    if (next === 'granted') {
      saveNotificationsEnabled(true);
      setEnabled(true);
    }
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-base font-semibold tracking-tight text-ink">Уведомления</h2>
          <p className="text-xs text-muted">
            Системное уведомление о завершении фазы — полезно, когда вкладка в фоне или свёрнута
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={enabled}
            disabled={!supported || denied}
            onChange={(event) => void handleToggle(event.target.checked)}
            className="h-4 w-4 accent-[var(--accent)]"
          />
          Уведомления о завершении фазы
        </label>
      </div>

      {!supported ? (
        <p className="text-xs leading-relaxed text-muted">
          Браузер не поддерживает Notification API — останутся звуковой сигнал и визуальное
          оповещение в интерфейсе.
        </p>
      ) : null}

      {denied ? (
        <p className="text-xs leading-relaxed text-muted">
          Браузер запретил уведомления для этого сайта. Разрешите их в настройках сайта, чтобы
          включить переключатель.
        </p>
      ) : null}

      {supported && !denied && permission === 'default' ? (
        <p className="text-xs leading-relaxed text-muted">
          При включении браузер один раз спросит разрешение на показ уведомлений.
        </p>
      ) : null}
    </Card>
  );
}
