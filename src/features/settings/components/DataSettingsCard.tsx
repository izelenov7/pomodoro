import { useRef, useState, type ChangeEvent } from 'react';
import { Button, Card } from '@/shared/ui';
import {
  applyBackup,
  backupFileName,
  buildBackup,
  downloadBackup,
  parseBackup,
  serializeBackup,
  type BackupFile,
} from '../lib/backup';

type Phase = { kind: 'idle' } | { kind: 'confirm'; backup: BackupFile; fileName: string };

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : 'Не удалось выполнить операцию';
}

export function DataSettingsCard() {
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' });
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async (): Promise<void> => {
    setMessage(null);
    setError(null);

    try {
      const backup = await buildBackup();
      const fileName = backupFileName(backup.exportedAt);

      downloadBackup(serializeBackup(backup), fileName);
      setMessage(`Файл ${fileName} сохранён`);
    } catch (caught) {
      setError(describeError(caught));
    }
  };

  const handleFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];

    // Поле очищается сразу, чтобы повторный выбор того же файла снова вызвал change
    event.target.value = '';

    if (!file) {
      return;
    }

    setMessage(null);
    setError(null);

    try {
      const backup = parseBackup(await file.text());

      setPhase({ kind: 'confirm', backup, fileName: file.name });
    } catch (caught) {
      setPhase({ kind: 'idle' });
      setError(describeError(caught));
    }
  };

  const handleConfirm = async (): Promise<void> => {
    if (phase.kind !== 'confirm') {
      return;
    }

    setBusy(true);

    try {
      const summary = await applyBackup(phase.backup);

      setPhase({ kind: 'idle' });
      setMessage(`Импортировано — задач: ${summary.tasks}, заметок: ${summary.notes}`);
    } catch (caught) {
      setError(describeError(caught));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = (): void => {
    setPhase({ kind: 'idle' });
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold tracking-tight text-ink">Данные</h2>
        <p className="text-xs text-muted">
          Резервная копия настроек, задач и заметок в JSON-файле. Изображения фонов в файл не входят
          — на новом устройстве их нужно загрузить заново.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void handleExport()} disabled={busy}>
          Экспорт
        </Button>
        <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={busy}>
          Импорт
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          aria-label="Файл резервной копии"
          onChange={(event) => void handleFile(event)}
        />
      </div>

      {phase.kind === 'confirm' ? (
        <div className="flex flex-col gap-3 rounded-xl border border-line bg-surface-muted px-3 py-2.5">
          <p className="text-sm leading-relaxed text-ink">
            Файл «{phase.fileName}» от {new Date(phase.backup.exportedAt).toLocaleString('ru-RU')}:
            задач {phase.backup.tasks.length}, заметок {phase.backup.notes.length}. Текущие задачи,
            заметки и настройки будут заменены данными из файла.
          </p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void handleConfirm()} disabled={busy}>
              Заменить
            </Button>
            <Button size="sm" variant="ghost" onClick={handleCancel} disabled={busy}>
              Отмена
            </Button>
          </div>
        </div>
      ) : null}

      {message ? (
        <p role="status" className="text-xs text-muted">
          {message}
        </p>
      ) : null}

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-line bg-surface-muted px-3 py-2 text-xs text-phase-focus"
        >
          {error}
        </p>
      ) : null}
    </Card>
  );
}
