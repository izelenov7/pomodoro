import { Card } from '@/shared/ui';

const APP_SECTIONS: Array<{ title: string; text: string }> = [
  {
    title: 'Таймер',
    text: 'Нажмите «Старт» — начнётся фокус. Перерывы приходят сами: короткий между фокусами, длинный после нескольких циклов. Отсчёт продолжается, даже если вкладка закрыта, а завершённые фокусы запоминаются.',
  },
  {
    title: 'Задачи',
    text: 'Список дел на день. Закрепите самую важную задачу значком булавки — завершённые фокусы будут считаться ей. Выполненное уходит в историю по дням.',
  },
  {
    title: 'Заметки',
    text: 'Блокнот, который всегда под рукой: текст сохраняется сам во время ввода.',
  },
  {
    title: 'Оформление',
    text: 'Пять тем, эффекты фона или своя картинка фоном. Всё хранится только на вашем устройстве.',
  },
  {
    title: 'Звук и уведомления',
    text: 'В конце фазы приложение подаёт сигнал, а с включёнными уведомлениями — сообщает система, даже когда вкладка закрыта.',
  },
  {
    title: 'Резервная копия',
    text: 'Раздел «Данные» сохраняет настройки, задачи и заметки в файл и восстанавливает их из файла — удобно при переезде на другое устройство.',
  },
];

export function HelpPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto w-full max-w-3xl px-4 pt-8 pb-2 sm:px-6">
        <h1 className="text-center text-2xl font-semibold tracking-tight text-ink">
          Как всё работает
        </h1>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-4 pb-12 sm:px-6">
        <Card className="flex flex-col gap-3">
          <h2 className="text-center text-base font-semibold tracking-tight text-ink">
            Техника помодоро
          </h2>
          <p className="text-sm leading-relaxed text-muted">
            Помодоро — способ работать отрезками: время сосредоточенной работы, затем перерыв.
            Обычно это 25 минут фокуса и 5 минут отдыха, а после нескольких таких кругов — длинный
            перерыв. Ритм не даёт усталости накопиться и держит внимание на одном деле.
          </p>
          <p className="text-sm leading-relaxed text-muted">
            Приложение ведёт этот ритм за вас: само считает фазы и перерывы. Вам остаётся нажать
            «Старт» и работать, а в перерыв — действительно отдыхать.
          </p>
        </Card>

        {APP_SECTIONS.map((section) => (
          <Card key={section.title} className="flex flex-col gap-2">
            <h2 className="text-center text-base font-semibold tracking-tight text-ink">
              {section.title}
            </h2>
            <p className="text-sm leading-relaxed text-muted">{section.text}</p>
          </Card>
        ))}
      </main>
    </div>
  );
}
