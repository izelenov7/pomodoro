import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CircleHelp, X } from 'lucide-react';
import { Button } from '@/shared/ui';

const SECTIONS: Array<{ title: string; text: string }> = [
  {
    title: 'Таймер',
    text: 'Нажмите «Старт» — начнётся фокус, потом перерывы приходят сами: короткий, а после нескольких циклов длинный. Длительность и число циклов меняются в настройках. Клавиши: Space — старт и пауза, R — сброс, S — пропуск фазы. Отсчёт продолжается, даже если вкладка закрыта.',
  },
  {
    title: 'Задачи',
    text: 'Пишите по одной задаче в строке и нажимайте Ctrl+Enter. Отмечайте галочкой сделанное. Закрепите задачу пином — завершённые фокусы будут считаться ей.',
  },
  {
    title: 'Заметки',
    text: 'Создайте заметку и пишите: текст сохраняется сам во время ввода и при закрытии вкладки.',
  },
  {
    title: 'Вид и звук',
    text: 'В настройках выберите тему, эффект фона или свою картинку фоном, сигналы о завершении фаз и громкость.',
  },
  {
    title: 'Уведомления',
    text: 'Включите их во вкладке «Звук» настроек — система сообщит о завершении фазы, даже когда вкладка не открыта.',
  },
  {
    title: 'Копия и офлайн',
    text: 'Вкладка «Данные» сохраняет настройки, задачи и заметки в файл и восстанавливает их на другом устройстве. Приложение работает без интернета и ставится как обычное приложение через меню браузера.',
  },
];

/** Кнопка справки в шапке: короткий диалог «как пользоваться» простым языком */
export function HelpButton() {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKey);

    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <Button
        variant="secondary"
        size="icon"
        aria-label="Как пользоваться приложением"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="rounded-2xl backdrop-blur-xl"
      >
        <CircleHelp size={18} />
      </Button>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <div
              className="absolute inset-0 bg-black/40"
              onClick={() => setOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="help-title"
              className="relative flex max-h-[80dvh] w-full max-w-md flex-col gap-4 overflow-hidden rounded-2xl border border-line bg-surface-solid p-5 shadow-[var(--shadow)]"
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 4 }}
              transition={{ duration: 0.18 }}
            >
              <div className="flex items-center justify-between gap-3">
                <h2 id="help-title" className="text-base font-semibold tracking-tight text-ink">
                  Как всё работает
                </h2>
                <button
                  ref={closeRef}
                  type="button"
                  aria-label="Закрыть справку"
                  onClick={() => setOpen(false)}
                  className="rounded-lg p-2 text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex flex-col gap-3 overflow-y-auto pr-1">
                {SECTIONS.map((section) => (
                  <div key={section.title} className="flex flex-col gap-1">
                    <h3 className="text-sm font-medium text-ink">{section.title}</h3>
                    <p className="text-sm leading-relaxed text-muted">{section.text}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
