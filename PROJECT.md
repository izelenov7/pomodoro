# PROJECT.md — Pomodoro (перезапуск)

Этот файл — долговременная память агента и единственный источник правды по проекту.
Правила работы с ним:

1. Читать перед любым значимым действием (правки, команды, коммиты).
2. Обновлять при каждом критичном изменении: стек, архитектура, схема данных, конфигурация сборки/деплоя, состав функционала.
3. Не удалять и не переносить в другие каталоги.
4. Раздел «Журнал решений» — только дописывать, не переписывать историю.

Дата создания: 2026-12-14.

---

## 1. Суть проекта

Веб-приложение «Помодоро»: таймер с фазами и циклами, задачи на день, заметки, настройки.
Это осознанный перезапуск старого проекта `pomodoro-app` (React 19 + Vite 7 + Context API + localStorage,
демо: https://izelenov7.github.io/pomodoro-app/). Старый код используется как описание нужного функционала,
а не как образец реализации: пишем с нуля.

Цели перезапуска:

- Сохранить весь существующий функционал.
- Сделать продукт современным, уютным, с качественными анимациями и звуком.
- Динамический фон и темы, включая фон из пользовательских изображений.
- Референс визуала: https://izelenov7.github.io/dig-web/ (Tailwind v4, токены `@theme`, Inter + JetBrains Mono,
  чистые карточки, slate-палитра, синий primary).

Репозиторий: https://github.com/izelenov7/pomodoro.git (локально `E:\Code\pomodoro`), рабочая ветка `main`.
Коммиты осмысленные, на русском языке, атомарные по шагу.

---

## 2. Требования

### 2.1 Обязательный минимум (из старого проекта)

- Таймер: круговой прогресс-бар и оставшееся время, фазы «работа -> короткий перерыв -> длинный перерыв»,
  длинный перерыв после N циклов (по умолчанию 4), индикаторы пройденных циклов.
- Корректная работа таймера в фоновой вкладке и после сворачивания окна.
- Звуковые уведомления о завершении фазы, возможность отключить звук.
- Задачи: список дел на день, быстрое добавление (многострочный ввод, Ctrl+Enter), отметка выполнения, удаление.
- Заметки: заголовок + текст, автосохранение при вводе.
- Настройки: длительность фаз, число циклов до длинного перерыва, звук.
- Персистентность всех данных в браузере, без бэкенда и без регистрации.
- Адаптивная вёрстка (десктоп + мобильные).
- Уведомления о завершении фазы (Notification API + service worker).

### 2.2 Новое

- Динамический фон: анимированный слой под контентом (Canvas 2D), пресеты и пользовательские изображения.
- Темы: светлая/тёмная + пресеты; опциональная автосмена оформления по фазе (работа/перерыв).
- Оверлей поверх фона с регулируемой плотностью, чтобы текст всегда оставался читаемым.
- «Уютные» анимации таймера: переходы фаз, пульсация, микроанимации кнопок и списков.
- Расширенные настройки звука: громкость, выбор сигнала, разные сигналы для фаз.
- PWA: офлайн-режим, установка на устройство, иконки.
- Импорт/экспорт данных (резервная копия настроек, задач, заметок).

---

## 3. Стек

Выбран 2026-12-14 (вариант A из трёх предложенных). Версии проверены в npm-реестре в день выбора.

| Слой | Решение | Версия | Обоснование |
|---|---|---|---|
| UI-фреймворк | React | 19.3.1 | Тот же стек, что в dig-web: дизайн-перенос напрямую, максимальная экосистема |
| Язык | TypeScript | ~5.9.3 | `typescript-eslint@8.76.0` объявляет peer `>=4.8.4 <6.1.0`, TS 7.0.2 линтером ещё не поддерживается |
| Сборка | Vite | 8.4.3 | Быстрый dev-сервер, статический билд под GitHub Pages; Node 24 подходит под engines `>=22.12.0` |
| React-плагин | @vitejs/plugin-react | 6.3.1 | peer `vite ^8.0.0` |
| Стили | Tailwind CSS v4 + @tailwindcss/vite | 4.3.5 | Токены через `@theme`, как в dig-web; peer плагина `vite ^5.2 \|\| ^6 \|\| ^7 \|\| ^8` |
| Состояние | Zustand | 5.1.0 | Лёгкие slices по фичам, без бойлерплейта Context+useReducer |
| Анимации | Motion (бывш. Framer Motion) | 15.0.2 | Декларативные переходы фаз, layout-анимации списков, spring-физика |
| Данные | Dexie (IndexedDB), динамический импорт | 4.4.7 | Blob-хранилище изображений; в стартовый бандл не попадает (ленивый чанк ~31 КБ gzip) |
| UI-примитивы | radix-ui | 1.8.4 | Доступные модалки, селекты, свитчи, слайдеры без самодельной a11y |
| Иконки | lucide-react | 1.91.0 | Единый набор, tree-shaking |
| Утилиты | clsx + tailwind-merge | 2.1.1 / 3.7.3 | Хелпер `cn()` как в dig-web |
| Тесты | Vitest + @testing-library/react + jsdom + fake-indexeddb | 5.1.2 / 16.3.3 / 31.3.0 / 6.2.9 | Единый раннер с Vite; fake-indexeddb нужен для тестов Dexie |
| E2E (опционально) | @playwright/test | 1.66.0 | Подключать на шаге полировки, если потребуется |
| PWA | vite-plugin-pwa | 2.0.0 | peer поддерживает `vite ^8.0.0`; service worker, офлайн-кэш, манифест |
| Линт | ESLint (flat config) + typescript-eslint + eslint-plugin-react-hooks | 10.17.0 / 8.76.0 / 7.1.1 | Как в dig-web |
| Формат | Prettier | 3.10.3 | Единый стиль без ручных споров об отступах |
| CI/CD | GitHub Actions -> GitHub Pages | - | Автодеплой по push в `main` |

Не используем (осознанно):

- **React Router** — в v1 один экран с переключаемыми вьюхами через Zustand. Меньше проблем с base-path на Pages.
  Если понадобятся глубокие ссылки — `react-router@8.5.4` + fallback `404.html`.
- **TanStack Query** — нет серверных данных.
- **Redux Toolkit** — избыточен для объёма состояния.
- **three.js / ogl (WebGL)** — тяжёлый бандл и расход батареи; фон делаем на Canvas 2D.
- **Next.js / Nuxt** — SSR и бэкенд не нужны, на Pages работает только статический экспорт.
- **pnpm / bun** — не установлены на машине, npm 11.19.1 работает; не добавляем ради добавления.
- **Tone.js / Howler** — для коротких сигналов достаточно собственного Web Audio-движка.

Окружение разработки (проверено 2026-12-14): Windows 11, Node v24.22.0, npm 11.19.1, git 2.54.0.windows.1,
Windows PowerShell 5.1 (pwsh 7 не установлен), WSL2 доступен. npm-реестр достижим.

---

## 4. Архитектура

Принцип: фичевые модули с собственным store-slice, компонентами, логикой и тестами; общий слой — только то,
что используют две и более фичи.

```
pomodoro/
├── .github/workflows/deploy.yml   # job quality (lint + typecheck + test) -> job deploy (build + Pages)
├── PROJECT.md                     # этот файл
├── README.md
├── index.html                     # инлайн-скрипт применения темы до загрузки бандла
├── package.json
├── vite.config.ts                 # условный base, алиас '@' -> src, блок test (Vitest + jsdom)
├── tsconfig.json                  # единый строгий конфиг, types: node + vite/client
├── eslint.config.js               # flat config: eslint 10 + typescript-eslint + react-hooks
├── .prettierrc.json / .prettierignore / .editorconfig
├── .gitattributes                 # * text=auto eol=lf (Windows нормализует LF -> CRLF)
├── scripts/
│   └── renderSounds.ts            # офлайн-рендер сигналов в WAV и спектральная проверка (npm run audio:verify)
├── public/
│   ├── favicon.svg
│   └── icons/                     # (шаг 8) PWA-иконки, maskable
└── src/
    ├── main.tsx
    ├── App.tsx                    # композиция: useThemeSync + AppShell
    ├── App.test.tsx
    ├── app/
    │   ├── store/                 # uiStore: активная вьюха, тема
    │   └── layout/                # AppShell, AppHeader, ViewNav, ViewOutlet, ThemeToggle
    ├── features/
    │   ├── timer/                 # готово (шаги 1-2): lib (движок, события, настройки, цвета фаз),
    │   │                          # store, hooks (тикер, хоткеи, заголовок), components (кольцо,
    │   │                          # бейдж фазы, точки циклов, управление, debug-панель), тесты
    │   ├── tasks/                 # (шаг 5)
    │   ├── notes/                 # (шаг 6)
    │   ├── settings/              # звук готов (шаг 3): lib/soundSettings, store/soundStore,
    │   │                          # hooks/usePhaseSounds, components/SoundSettingsCard;
    │   │                          # SettingsView собирает карточки темы, фона, галереи и звука
    │   └── background/            # готово (4A + 4B): lib (themes, themeStorage, effects, random,
    │                              # grain, backgroundSettings, imageStorage, imageDecode),
    │                              # store (backgroundStore, imageStore), hooks/useThemeSync,
    │                              # components (BackgroundCanvas, ThemeCard,
    │                              # BackgroundSettingsCard, ImageGalleryCard)
    ├── shared/
    │   ├── ui/                    # Button, Card, Placeholder; далее Modal, Switch, Slider, Select
    │   ├── audio/                 # готово (шаг 3): sounds (каталог), render (синтез), wav, audioEngine
    │   ├── db/                    # database.ts — Dexie, база `pomodoro`, таблица `images`
    │   ├── hooks/                 # useDebugMode
    │   ├── lib/                   # cn; далее formatTime, id
    │   └── types/
    ├── styles/
    │   └── index.css              # @import tailwindcss, переменные тем, @theme inline, base-слой
    └── test/
        ├── setup.ts               # cleanup, стабы matchMedia и canvas getContext
        └── fakeDrawingContext.ts  # стаб 2D-контекста: тесты рисования без jsdom-canvas
```

Каталоги с номером шага создаются на соответствующем шаге. `app/providers.tsx` появится, когда потребуется
инициализация Dexie и аудио-контекста.

Состояние: отдельные zustand-slices (`timer`, `tasks`, `notes`, `settings`, `background`) плюс общий `uiStore`
(активная вьюха, тема) с persist-прослойкой в Dexie. Никакой бизнес-логики в компонентах — только отображение
и вызовы действий.

---

## 5. Ключевые технические решения

### 5.1 Точность таймера (реализовано на шаге 1)

- Вся логика — чистые функции в `src/features/timer/lib/timerEngine.ts`: `phaseDurationMs`,
  `nextPhaseAfterCompletion`, `completePhase`, `tickState`, `startState`, `pauseState`, `skipState`,
  `resetState`, `applySettings`, `formatClock`, `remainingMsOf`. Каждая принимает `(state, settings, now)`
  и возвращает `{ state, events }`, поэтому тестируется без React и без реальных таймеров.
- Состояние хранит абсолютный `endsAt` (epoch ms), а не счётчик секунд; остаток = `endsAt - nowMs`.
- Тикер `useTimerTicker` (250 мс) смонтирован на уровне `App`, а не во вьюхе таймера: отсчёт продолжается,
  пока пользователь в задачах или заметках. Дополнительно состояние пересчитывается на `visibilitychange`
  и `focus`, поэтому троттлинг интервалов в фоновой вкладке и сон системы не «съедают» время.
- Один тик завершает максимум одну фазу: если вкладка или ноутбук спали дольше нескольких фаз, следующая
  фаза стартует от текущего момента, а не каскадом по истёкшим интервалам (иначе после пробуждения таймер
  прокручивал бы часы вхолостую).
- Пауза сохраняет `remainingMs` и обнуляет `endsAt`; продолжение пересчитывает `endsAt = now + remainingMs`.
- По завершении фазы автоматически начинается следующая (`autoStartNextPhase: true`, выбор пользователя
  от 2026-12-14). При выключенном флаге следующая фаза встаёт в `idle` и ждёт нажатия «Старт».
- Порядок фаз: фокус -> короткий перерыв -> ... -> длинный перерыв после `cyclesUntilLongBreak`
  завершённых фокусов (счётчик `completedFocusCycles` обнуляется при уходе в длинный перерыв), затем снова
  фокус. Отдельно считается `completedFocusTotal` — суммарно завершённые фокусы.
- Пропуск фазы (`skip`) цикл не засчитывает: после пропущенного фокуса всегда короткий перерыв,
  `completedFocusTotal` не растёт.
- События фаз (`phaseCompleted`, `phaseStarted`, `phaseSkipped`) рассылаются отдельным эмиттером
  `lib/timerEvents.ts`, а не через состояние: звук (шаг 3) и уведомления (шаг 8) подпишутся на них,
  не провоцируя лишние перерисовки React.
- Настройки таймера временно лежат в `localStorage['pomodoro:timer-settings']` (`lib/settingsStorage.ts`,
  с нормализацией и зажимом в диапазон: минуты 0.05-180, циклы 1-24); на шаге 4 перенесём в Dexie.

### 5.2 Данные (уточнено на шаге 4B)

Два хранилища с разными задачами:

- **localStorage** — все настройки: таймер `pomodoro:timer-settings`, звук `pomodoro:sound-settings`,
  фон `pomodoro:background-settings`, тема `pomodoro:theme`. Они мелкие и читаются синхронно,
  поэтому оформление применяется до первого кадра и не требует состояния «загрузка».
  Каждое чтение нормализуется: битые значения заменяются дефолтами, числа зажимаются в диапазон.
- **IndexedDB (Dexie 4)** — пользовательские изображения как `Blob`: база `pomodoro`, версия 1,
  таблица `images` (`++id, createdAt`). base64 в localStorage для картинок непригоден (лимит ~5 МБ).
  Задачи и заметки поедут в Dexie на шагах 5 и 6.
- Это осознанное отступление от первоначального плана (перенести в IndexedDB вообще все настройки),
  согласовано с пользователем 2026-12-14: асинхронная загрузка настроек усложнила бы старт,
  выигрыша не давая.
- Dexie импортируется динамически (`await import('@/shared/db/database')` внутри `imageStorage`),
  поэтому библиотека (~31 КБ gzip) уходит в отдельный ленивый чанк `database-*.js` и не попадает
  в стартовый бандл.
- Загрузка изображения: только `image/*`, не больше 12 МБ, размеры читаются через `createImageBitmap`,
  ошибки возвращаются готовым для показа текстом (`ImageValidationError`).
- Старое приложение `pomodoro-app` живёт на том же origin (`izelenov7.github.io`), то есть его
  localStorage технически доступен. Автоматическую миграцию не делаем: вместо неё на шаге 7 будет
  явный импорт/экспорт, а перенос данных из старой версии, если понадобится, сделаем отдельной
  осознанной функцией.

### 5.3 Динамический фон (реализовано на шагах 4A и 4B)

- Один `<canvas>` на весь экран под контентом: обёртка `fixed inset-0 -z-10 pointer-events-none`,
  учёт `devicePixelRatio` (ограничен сверху 2), `setTransform` для рисования в CSS-пикселях.
- Слои снизу вверх: базовый градиент темы **или** пользовательское изображение -> затемнение
  изображения -> анимированный эффект -> оверлей читаемости (цвет темы, прозрачность из настроек)
  -> зернистость.
- Три эффекта на выбор плюс «Без анимации»: **аврора** (три мягких пятна на радиальных градиентах,
  блуждают по разным синусоидам), **пыль** (частицы плывут вверх, покачиваются и расступаются
  перед курсором, окрашены в три акцента пресета), **волны** (три синусоидальных слоя снизу).
- Пять тем задают палитру фона и его фирменный эффект: светлые «Ясный день» (волны) и «Утро» (аврора);
  тёмные «Ночь» (пыль), «Лес» (аврора), «Закат» (волны). Эффект можно переопределить вручную.
- Вся физика и геометрия (`createDust`, `stepDust`, `auroraBlobCenter`, `waveY`, `hexToRgba`) — чистые
  функции в `lib/effects.ts`, отделённые от контекста рисования собственным интерфейсом `DrawingContext`.
  В jsdom `getContext('2d')` не реализован, поэтому рисование проверяется стабом
  (`src/test/fakeDrawingContext.ts`), считающим вызовы, градиенты и фигуры.
- Детерминированный ГПСЧ mulberry32 (`lib/random.ts`, зерно 20261214): фон одинаков между
  перезагрузками и воспроизводим в тестах, `Math.random` не используется.
- Зернистость — не canvas, а CSS-слой с SVG `feTurbulence` в data URI: не требует сети, не нагружает
  цикл рисования и одинаково выглядит при любой плотности пикселей.
- Производительность и доступность: `requestAnimationFrame` с ограничением dt (0.05 с), полная
  остановка цикла в скрытой вкладке (`visibilitychange`), статичный кадр вместо анимации при
  `prefers-reduced-motion: reduce` или выключенном флажке «Анимация фона».
- Настройки (`source`, `activeImageId`, `effect`, `overlayOpacity` 0-0.85, `speed` 0.25-2, `animate`,
  `imageDim` 0-0.9, `imageBlur` 0-20 px, `lastThemeByScheme`) живут в
  `localStorage['pomodoro:background-settings']` с нормализацией.
- Пользовательское изображение как фон (шаг 4B): источник переключается в карточке «Своё изображение»
  (`theme` | `image`), картинка берётся из IndexedDB, декодируется через `createImageBitmap`
  (запасной путь — object URL + `HTMLImageElement`) и рисуется в режиме cover (`coverRect`),
  затемняется (`drawDimLayer`), а размывается CSS-фильтром `blur()` на самом холсте с `scale(1.05)`,
  чтобы по краям не появлялось прозрачных полос.
- Галерея: несколько изображений с превью, переименованием, удалением и кнопкой «Сделать фоном»;
  свежезагруженное изображение сразу становится активным. Превью строится из object URL и отзывается
  при размонтировании, а создание URL обёрнуто в try/catch: в окружении с «чужим» Blob (тесты, где
  Blob из jsdom, а `URL.createObjectURL` из Node) интерфейс не должен падать.
- Если изображение недоступно или не декодировалось, фон молча возвращается к градиенту темы —
  пустого экрана не бывает.

### 5.4 Темы (реализовано на шаге 4B)

- Тема и пресет фона — теперь одна сущность. Пять именованных тем: «Ясный день» и «Утро» (светлые),
  «Ночь», «Лес», «Закат» (тёмные). Каталог — `features/background/lib/themes.ts`: метка, схема,
  фирменный эффект, градиент, три акцента, цвет оверлея и цвет для `meta[theme-color]`.
- На `<html>` выставляются два атрибута: `data-theme` (конкретная тема) и `data-scheme` (`light`/`dark`).
  В CSS объявлены светлые токены по умолчанию, один общий блок тёмных токенов для `[data-scheme='dark']`
  и точечные перекраски для «Утра», «Леса» и «Заката» — так тёмные токены не дублируются трижды.
- Переключатель в шапке меняет схему и возвращает последнюю тему этой схемы (`lastThemeByScheme`
  из настроек фона); полный выбор из пяти тем — в карточке «Тема» в настройках. Выбор темы ставит
  и её фирменный эффект, чтобы палитра и движение оставались согласованными.
- Выбор темы хранится в `localStorage['pomodoro:theme']`, инлайн-скрипт в `index.html` применяет его
  до загрузки бандла (без мигания), а старые значения `light`/`dark` мигрируют в `daylight`/`night`.
  При первом входе схема определяется по `prefers-color-scheme`.
- Мост `useAppearanceSync` из шага 4A удалён: рассинхрон темы и фона стал невозможен.
- Автосмена оформления по фазе таймера не делается (решение пользователя от 2026-12-14): фазу
  показывают цвет кольца и бейдж, фон остаётся на ручном управлении.
- Цвета фаз живут в токенах `--color-phase-focus/short/long` и отдаются компонентам как `var()`
  через `features/timer/lib/phaseTheme.ts`.

### 5.5 Звук (реализовано на шаге 3)

- Полный синтез, аудиофайлов в проекте нет: каталог из четырёх сигналов в `shared/audio/sounds.ts`
  (`bell` «Мягкий колокол», `chime` «Дин-дон», `harp` «Арпеджио», `drop` «Капля») описан декларативно —
  частоты, атака, время затухания, обертоны, длительность.
- `shared/audio/render.ts` — аддитивный синтез (основной тон + обертоны, линейная атака против щелчка,
  экспоненциальное затухание примерно на 60 дБ за `decay`, нормализация пика к 0.89, фейд в конце).
  Функция намеренно не знает про Web Audio API: один и тот же код рендерит звук и в браузере
  (через `AudioBuffer`), и в скрипте офлайн-проверки, поэтому измерено ровно то, что слышит пользователь.
- `shared/audio/audioEngine.ts` — ленивый `AudioContext`, кэш буферов по ключу `id@sampleRate`,
  громкость через `GainNode`, `resume()` при `suspended`, аккуратное отключение узлов по `onended`.
  Если Web Audio недоступен, `playSound` молча ничего не делает, а UI показывает предупреждение.
- Разблокировка звука: `usePhaseSounds` вешает одноразовые `pointerdown`/`keydown` и вызывает
  `unlockAudio()` — иначе браузер не даст начать воспроизведение.
- Отдельные сигналы для окончания фокуса и окончания перерыва (по умолчанию `chime` и `harp`);
  выбор звучит при событии `phaseCompleted` из движка таймера.
- Настройки (`enabled`, `volume` 0..1, `focusEndSound`, `breakEndSound`) живут в
  `localStorage['pomodoro:sound-settings']` с нормализацией; перенос в Dexie — на шаге 4.
- Кнопки «Прослушать» работают даже при выключенных уведомлениях, иначе сигнал не подобрать.
- Объективная проверка: `npm run audio:verify` собирает `scripts/renderSounds.ts` через `vite build --ssr`
  и запускает в Node. Скрипт рендерит каждый сигнал на 44100 Гц, пишет WAV в `scripts/out/` (их можно
  прослушать), затем сверяет: отсутствие NaN/Infinity, длину, пик 0.89 без клиппинга, основную частоту
  по наивному ДПФ с окном Хэнна (допуск 2%), затухание хвоста (tail/head RMS < 2%), нулевой первый
  отсчёт, уровень RMS и размер WAV. При любом провале — ненулевой код возврата.

### 5.6 PWA

- `vite-plugin-pwa`: precache статики, манифест, иконки (включая maskable), offline-fallback.
- Уведомления о завершении фазы — Notification API, при недоступности — звуковой сигнал и визуальное оповещение.

### 5.7 Деплой

- GitHub Pages, адрес https://izelenov7.github.io/pomodoro/.
- `base` условный: `'/pomodoro/'` для `vite build`, `'/'` для dev-сервера — поэтому локально приложение живёт
  на http://localhost:5173/, а не на `/pomodoro/`.
- GitHub Actions (`.github/workflows/deploy.yml`) по push в `main` и вручную: job `quality`
  (lint -> typecheck -> test), затем job `deploy` (build -> configure-pages -> upload-pages-artifact -> deploy-pages).
- Версии экшенов проверены по последним релизам 2026-12-14: `actions/checkout@v7`, `actions/setup-node@v7`
  (инпуты `node-version`, `cache`), `actions/configure-pages@v6`, `actions/upload-pages-artifact@v5` (инпут `path`),
  `actions/deploy-pages@v5` (выход `page_url`).
- Ветка `main` (переименована из `master`).
- Действие на стороне пользователя (однократно): Settings -> Pages -> Build and deployment -> Source: **GitHub Actions**.
  Без этого автодеплой не публикует сайт.

### 5.8 Заголовок вкладки и горячие клавиши (реализовано на шаге 2)

- `useTimerDocumentTitle` пишет в `document.title` остаток и фазу: `25:00 · Фокус — Помодоро`,
  на паузе добавляется `(пауза)`, в покое заголовок возвращается к `Помодоро`. Зависимость эффекта —
  уже отформатированная строка, поэтому перезапись раз в секунду, а не на каждый тик.
- `useTimerHotkeys`: Space — старт/пауза, R — сброс, S — пропуск фазы. Слушатель висит на `window`,
  поэтому работает из любого раздела. Хоткеи не перехватываются, когда фокус в `input`/`textarea`/`select`
  или в `contenteditable`, когда нажаты Ctrl/Cmd/Alt, когда событие уже `defaultPrevented`, а пробел
  дополнительно игнорируется на кнопках, ссылках и вкладках — иначе срабатывали бы и нативный клик, и хоткей.
- Оба хука смонтированы в `App`, а не во вьюхе таймера: отсчёт, заголовок и управление должны работать,
  пока пользователь в задачах или заметках.

---

## 6. Соглашения по разработке

### 6.1 Windows / PowerShell 5.1

- Операторов `&&` и `||` нет: цепочки через `;` либо `cmd /c "a && b"`.
- Внутри `package.json`-скриптов `&&` работает: `npm config get script-shell` = null, то есть npm запускает
  скрипты через cmd.exe (проверено 2026-12-14). Поэтому `"build": "tsc --noEmit && vite build"` безопасен.
- npm вызывать как `& 'C:\Program Files\nodejs\npm.cmd' <команда>` (иначе резолвится `npm.ps1` и падает).
- Прогресс git в stderr PowerShell помечает как ошибку (`NativeCommandError`) — это не падение, смотреть
  нужно на `$LASTEXITCODE` и содержимое вывода.
- Файлы писать в UTF-8 без BOM; `Set-Content`/`Out-File` по умолчанию пишут UTF-16LE и ломают кириллицу.
  Для гарантированного результата:
  `[System.IO.File]::WriteAllText($path, $text, (New-Object System.Text.UTF8Encoding($false)))`.
- Сообщения коммитов передавать через `git commit -F <файл>` (длинные кириллические сообщения в `-m` ломаются).
- `cmd.exe`, `netstat`, `taskkill` напрямую отклоняются — только через `cmd /c "..."`.

### 6.2 Код

- `.gitattributes` с `* text=auto eol=lf` — обязателен, иначе git на Windows переписывает LF в CRLF.
- Строгий TypeScript (`strict: true`), никаких `any` без письменной причины.
- Компоненты — функциональные, именованный экспорт; файлы компонентов в PascalCase, модули логики в camelCase.
- Комментарии только там, где нельзя передать смысл названием (скрытые ограничения, обходные решения).
- Литеральный контент из ТЗ (тексты интерфейса, кириллица, спецсимволы) копировать дословно, без «улучшений».

### 6.3 Проверка и коммиты

- Перед коммитом обязательно выполнить и показать результат: `npm run lint`, `npm run typecheck`, `npm test`,
  `npm run build`, а также `npm run format:check`.
- При любых правках рецептов сигналов (`shared/audio/sounds.ts`, `shared/audio/render.ts`) дополнительно
  выполнять `npm run audio:verify` и приводить его вывод: он ловит регрессии, которые не слышно в тестах.
- Не коммитить непроверенный код и не выдавать незавершённую работу за готовую.
- Один шаг плана = один осмысленный коммит (или несколько атомарных).
- Следующий шаг начинать только после явного одобрения пользователя; после каждого шага — отчёт и код на тестирование.

### 6.4 Тесты

- Раннер — Vitest 5 (конфигурация в `vite.config.ts`, блок `test`), окружение jsdom, `src/test/setup.ts`
  делает `cleanup()` после каждого теста.
- Глобалы Vitest не включены: `describe/it/expect/beforeEach` импортируются явно из `vitest`.
- `@testing-library/jest-dom` не подключён — хватает обычных утверждений (`textContent`, `getAttribute`,
  `toBeTruthy`); если на поздних шагах понадобятся матчеры доступности, добавим осознанно.
- Тесты состояния и чистой логики (движок таймера, миграции, форматирование) важнее тестов вёрстки.
- В тестах с Motion (`TimerView.test.tsx`) фейковые таймеры не используются: бесконечная пульсация
  индикатора фазы вместе с `userEvent.setup({ advanceTimers })` уводит тест в таймаут 5 с. Время передаём
  в `tick(endsAt)` явно, а появление нового текста после AnimatePresence ждём через `findByText`.
- В `src/test/setup.ts` живёт стаб `window.matchMedia`: jsdom его не реализует, а он нужен Motion
  (`reducedMotion`) и определению системной темы. Там же `HTMLCanvasElement.prototype.getContext`
  подменён на `() => null`, чтобы jsdom не печатал «Not implemented» в каждом тесте.
- Рисование на canvas проверяется через `src/test/fakeDrawingContext.ts` — стаб 2D-контекста,
  который считает вызовы, градиенты, дуги, заливки и `drawImage`. Так эффекты фона покрыты тестами
  без пакета `canvas`. В тестах, где есть `waitFor`, анимацию нужно выключать: иначе кадры rAF
  между проверками меняют счётчики вызовов.
- Тесты, работающие с IndexedDB, начинаются с `import 'fake-indexeddb/auto'`. Помнить про два
  ограничения среды: Blob после structured clone теряет тип и размер (не проверять их), а
  `URL.createObjectURL` из Node не принимает Blob из jsdom (в коде обёрнуто в try/catch).

---

## 7. Команды

```powershell
& 'C:\Program Files\nodejs\npm.cmd' install
& 'C:\Program Files\nodejs\npm.cmd' run dev          # http://localhost:5173/
& 'C:\Program Files\nodejs\npm.cmd' run build        # tsc --noEmit && vite build
& 'C:\Program Files\nodejs\npm.cmd' run preview
& 'C:\Program Files\nodejs\npm.cmd' run lint
& 'C:\Program Files\nodejs\npm.cmd' run lint:fix
& 'C:\Program Files\nodejs\npm.cmd' run typecheck
& 'C:\Program Files\nodejs\npm.cmd' test             # vitest run
& 'C:\Program Files\nodejs\npm.cmd' run audio:verify # офлайн-рендер сигналов в WAV и спектральная проверка
& 'C:\Program Files\nodejs\npm.cmd' run test:watch
& 'C:\Program Files\nodejs\npm.cmd' run format
& 'C:\Program Files\nodejs\npm.cmd' run format:check
```

---

## 8. Дорожная карта

После каждого шага — сборка, тесты, коммит и передача пользователю на тестирование.

| Шаг | Содержание | Статус |
|---|---|---|
| 0 | Скелет: Vite + React + TS + Tailwind v4, ESLint/Prettier, `.gitattributes`, токены темы, базовый layout, CI-деплой на Pages, README | Готово 2026-12-14 |
| 1 | Движок таймера без UI: фазы, циклы, `endsAt`, точность в фоне, unit-тесты | Готово 2026-12-14 |
| 2 | UI таймера: SVG-прогресс, анимации переходов, управление, индикаторы циклов | Готово 2026-12-14 |
| 3 | Звук: синтез Web Audio (без аудиофайлов), карточка «Звук», офлайн-проверка спектром | Готово 2026-12-14 |
| 4A | Динамический фон: Canvas-слой, пресеты палитр, эффекты (аврора, пыль, волны), оверлей, карточка «Фон» | Готово 2026-12-14 |
| 4B | Dexie (IndexedDB) для изображений, галерея своих картинок как фон, именованные темы | Готово 2026-12-14 |
| 5 | Задачи: список на день, добавление (Ctrl+Enter), выполнение, удаление, персистентность | Ожидает одобрения |
| 6 | Заметки: заголовок + текст, автосохранение, персистентность | Не начат |
| 7 | Настройки: полный экран, все параметры, импорт/экспорт данных | Не начат |
| 8 | PWA: офлайн, установка, иконки, уведомления | Не начат |
| 9 | Полировка: a11y, горячие клавиши, мобильная адаптация, e2e, финальный деплой | Не начат |

### Шаг 0 — итог (2026-12-14)

Создано: `package.json`, единый `tsconfig.json`, `vite.config.ts` (условный `base`, алиас `@` -> `src`,
блок `test`), `eslint.config.js` (flat), `.prettierrc.json`, `.prettierignore`, `.editorconfig`,
`.gitattributes`, `.gitignore`, `index.html` (инлайн-скрипт темы до загрузки бандла), `public/favicon.svg`,
`.github/workflows/deploy.yml`, `README.md`, а также `src/`: `main.tsx`, `App.tsx`, `styles/index.css`
(токены тем), `app/store/uiStore.ts`, `app/layout/` (AppShell, AppHeader, ViewNav, ViewOutlet, ThemeToggle),
`shared/hooks/useThemeSync.ts`, `shared/lib/utils.ts` (+ тест), `shared/ui/` (Button, Card, Placeholder),
заглушки четырёх разделов в `features/`, `test/setup.ts`, `App.test.tsx`.

Темы: переменные на `:root` и `[data-theme='dark']`, проброшены в Tailwind v4 через `@theme inline`
(утилиты `bg-surface`, `text-ink`, `border-line`, `text-muted`, `bg-accent` и т.д.), переключатель в шапке,
выбор сохраняется в `localStorage['pomodoro:theme']`, при первом входе — по `prefers-color-scheme`.

Проверки (все выполнены локально, вывод показан пользователю): `lint` — 0 ошибок, `typecheck` — 0 ошибок,
`test` — 5 тестов в 2 файлах, все прошли, `build` — успешно (`dist/index.html` 1.73 КБ,
CSS 16.60 КБ / gzip 4.10 КБ, JS 257.40 КБ / gzip 80.93 КБ), `format:check` — чисто, dev-сервер отдаёт
`/`, `/src/main.tsx` и `/src/styles/index.css` со статусом 200. В `dist/index.html` пути корректно
префиксированы `/pomodoro/`.

CI (run 49394640980, коммит `c59f2e0`): job «Линт, типы, тесты» — успех (Lint, Typecheck, Test),
job «Сборка и деплой на Pages» — Build успех, **Configure Pages — failure**, дальше шаги пропущены.
Причина: в репозитории ещё не включён GitHub Pages. Авто-включение через `enablement: true` невозможно —
по документации `actions/configure-pages` этот инпут требует токен не-GITHUB_TOKEN.
Требуется однократное действие владельца репозитория: Settings -> Pages -> Build and deployment ->
Source: **GitHub Actions**, затем Re-run failed jobs. Логи шагов по API без авторизации недоступны (403),
диагноз поставлен по упавшему шагу и документации экшена.

### Шаг 1 — итог (2026-12-14)

Движок таймера без чистового UI. Создано: `features/timer/lib/timerEngine.ts` (типы, дефолты, чистые
функции переходов), `lib/timerEvents.ts` (эмиттер событий фаз), `lib/settingsStorage.ts` (чтение,
нормализация и запись настроек в localStorage), `store/timerStore.ts` (zustand-slice: `start`, `pause`,
`resume`, `reset`, `skip`, `tick`, `updateSettings`), `hooks/useTimerTicker.ts` (интервал 250 мс +
ресинк на `visibilitychange`/`focus`), временная `TimerDebugPanel.tsx` и тесты: `timerEngine.test.ts`,
`settingsStorage.test.ts`, `timerStore.test.ts`, `useTimerTicker.test.tsx`. `App.tsx` монтирует тикер.

Debug-панель (временная, будет заменена на шаге 2) показывает фазу, статус, остаток в mm:ss и миллисекундах,
`endsAt`/`nowMs`, счётчик цикла и общее число фокусов, полосу прогресса, кнопки управления
(Старт/Продолжить, Пауза, Пропустить фазу, Сброс, Тик вручную), редактируемые настройки с пресетами
«Турбо-режим» (6/3/9 секунд, длинный перерыв после 2 фокусов) и «25 / 5 / 15 / 4», а также журнал
последних 8 событий — по нему видно, что фазы переключаются и что события долетают до подписчиков.

Проверки: `typecheck` — 0 ошибок, `lint` — 0 ошибок, `test` — 53 теста в 6 файлах, все прошли,
`build` — успешно (JS 267.00 КБ / gzip 83.73 КБ, CSS 19.59 КБ / gzip 4.68 КБ), `format:check` — чисто,
dev-сервер отдаёт `/`, `TimerDebugPanel.tsx` и `timerStore.ts` со статусом 200.

### Шаг 2 — итог (2026-12-14)

Чистовой UI таймера на Motion 15. Создано: `features/timer/components/` — `TimerRing.tsx` (SVG-кольцо
320x320 c viewBox-масштабированием, `strokeDashoffset` анимируется Motion, мягкое цветовое гало,
aria-label с остатком), `PhaseBadge.tsx` (название фазы с crossfade через AnimatePresence и пульсирующая
точка в такт отсчёту), `CycleDots.tsx` (точки цикла с пружинным появлением и счётчик «всего фокусов»),
`TimerControls.tsx` (крупная кнопка Старт/Пауза/Продолжить с crossfade подписи, Пропустить, Сброс);
`lib/phaseTheme.ts` (цвета фаз из CSS-токенов), `hooks/useTimerDocumentTitle.ts`,
`hooks/useTimerHotkeys.ts`, `shared/hooks/useDebugMode.ts`. `TimerDebugPanel.tsx` перенесён в `components/`
и теперь открывается только при `?debug=1`, оставаясь рядом с основным UI. `TimerView.tsx` переписан,
`App.tsx` обёрнут в `MotionConfig reducedMotion="user"` и монтирует хуки заголовка и хоткеев.
В `src/test/setup.ts` добавлен стаб `window.matchMedia` — в jsdom его нет, а Motion его использует.

Проверки: `typecheck` — 0 ошибок, `lint` — 0 ошибок, `test` — 72 теста в 9 файлах, все прошли
(добавились TimerView 7, useTimerHotkeys 6, useTimerDocumentTitle 6), `format:check` — чисто,
`build` — успешно: JS 373.67 КБ / gzip 122.65 КБ (плюс отдельные чанки Motion: layout-fetched 36.61 КБ,
drag-measure 14.74 КБ, measure 2.84 КБ, rolldown-runtime 0.59 КБ), CSS 22.95 КБ / gzip 5.11 КБ.
Рост gzip на ~39 КБ относительно шага 1 — это цена Motion; при необходимости на шаге 9 можно перейти
на более лёгкий экспорт `motion/react-mini`. Dev-сервер отдаёт `/`, `TimerView.tsx` и `TimerRing.tsx`
со статусом 200.

### Шаг 3 — итог (2026-12-14)

Звук и карточка «Звук» в настройках. Создано: `shared/audio/` — `sounds.ts` (каталог из четырёх рецептов),
`render.ts` (аддитивный синтез, независимый от Web Audio), `wav.ts` (кодер WAV 16 бит моно),
`audioEngine.ts` (ленивый AudioContext, кэш буферов, громкость, разблокировка); `features/settings/` —
`lib/soundSettings.ts` (нормализация и localStorage), `store/soundStore.ts` (zustand),
`hooks/usePhaseSounds.ts` (подписка на `phaseCompleted` + снятие блокировки звука первым жестом),
`components/SoundSettingsCard.tsx` (включение, громкость, два набора сигналов, кнопки «Прослушать»),
`SettingsView.tsx` переписан под реальную карточку; `scripts/renderSounds.ts` — офлайн-проверка.
`App.tsx` монтирует `usePhaseSounds`. Конфигурация: `scripts` добавлены в `tsconfig.json` (include)
и в блок node-глобалов ESLint, `scripts/.build` и `scripts/out` — в `.gitignore`, в `package.json`
появился скрипт `audio:verify`.

Результат `npm run audio:verify` (44100 Гц, 32 утверждения, все ok): пик каждого сигнала 0.8900,
основная частота совпала с рецептом — bell 659.3 -> 664.4 Гц (0.8%), chime 784.0 -> 783.3 Гц (0.1%),
harp 523.3 -> 519.0 Гц (0.8%), drop 392.0 -> 392.2 Гц (0.1%); хвосты затухают (tail/head RMS 0.0000),
первый отсчёт нулевой, RMS 0.119-0.149. WAV записаны в `scripts/out/` (bell 224 КБ, chime 207 КБ,
harp 207 КБ, drop 112 КБ) — их можно прослушать и сравнить с браузерным звучанием.

Проверка нашла настоящий баг: рендерер прерывал цикл на первом же отсчёте, потому что огибающая атаки
в нуле равна 0 и попадала под порог тишины — на выходе была полная тишина. Исправлено условием
прерываться только после окончания атаки.

Проверки: `typecheck` — 0 ошибок, `lint` — 0 ошибок, `test` — 112 тестов в 15 файлах, все прошли
(добавились render 10, wav 4, soundSettings 7, soundStore 5, usePhaseSounds 8, SoundSettingsCard 6),
`build` — успешно: JS 382.19 КБ / gzip 125.20 КБ (звук добавил ~2.5 КБ gzip — файлов нет),
CSS 23.16 КБ / gzip 5.16 КБ, `format:check` — чисто, dev-сервер отдаёт `SoundSettingsCard.tsx`
и `audioEngine.ts` со статусом 200.

### Шаг 4A — итог (2026-12-14)

Динамический фон. Создано: `features/background/lib/` — `presets.ts` (5 пресетов палитр со схемой
и эффектом по умолчанию), `effects.ts` (интерфейс `DrawingContext`, физика пыли, геометрия авроры
и волн, `hexToRgba`, отрисовка), `random.ts` (mulberry32), `grain.ts` (SVG-зерно как data URI),
`backgroundSettings.ts` (нормализация и localStorage); `store/backgroundStore.ts`,
`hooks/useAppearanceSync.ts` (односторонняя синхронизация темы и пресета),
`components/BackgroundCanvas.tsx` (rAF-цикл, DPR, пауза в скрытой вкладке, reduced-motion) и
`components/BackgroundSettingsCard.tsx` (пресет, эффект, плотность оверлея, скорость, анимация).
`AppShell` рендерит фон, `App` монтирует `useAppearanceSync`, `SettingsView` показывает карточку «Фон».
В `src/test/` добавлен `fakeDrawingContext.ts`, а в `setup.ts` — заглушка `getContext` (jsdom печатает
«Not implemented»), чтобы рисование можно было проверять по существу.

Проверки: `typecheck` — 0 ошибок, `lint` — 0 ошибок, `test` — 170 тестов в 23 файлах, все прошли
(добавились effects 18, presets 7, backgroundSettings 7, random 6, backgroundStore 5,
useAppearanceSync 4, BackgroundCanvas 5, BackgroundSettingsCard 6), `build` — успешно:
JS 394.41 КБ / gzip 129.20 КБ (фон добавил ~4 КБ gzip, новых зависимостей нет), CSS 23.49 КБ /
gzip 5.21 КБ, `format:check` — чисто, dev-сервер отдаёт `BackgroundCanvas.tsx` и `SettingsView.tsx`
со статусом 200.

Что осталось на шаг 4B (выполнен в тот же день): Dexie и пользовательские изображения как фон,
именованные темы вместо light/dark. Настройки решено оставить в localStorage.

### Шаг 4B — итог (2026-12-14)

IndexedDB, галерея изображений и именованные темы. Создано: `shared/db/database.ts` (Dexie, база
`pomodoro`, таблица `images`), `features/background/lib/themes.ts` (каталог пяти тем вместо пресетов),
`lib/themeStorage.ts` (чтение/запись темы с миграцией `light`/`dark`), `lib/imageStorage.ts`
(добавление, список, чтение blob, удаление, переименование, валидация типа и размера, динамический
импорт Dexie), `lib/imageDecode.ts` (`createImageBitmap` с запасным путём через object URL и
защищённые `createObjectUrl`/`revokeObjectUrl`), `store/imageStore.ts`,
`components/ThemeCard.tsx`, `components/ImageGalleryCard.tsx`, `hooks/useThemeSync.ts` (переехал
из `shared/hooks`). Переписаны: `backgroundSettings` (источник фона, активное изображение,
затемнение, размытие, запомненные темы схем), `backgroundStore` (тема, `toggleScheme`),
`BackgroundCanvas` (рисование изображения cover + затемнение + CSS-blur), `BackgroundSettingsCard`
(без выбора пресета — он переехал в карточку «Тема»), `SettingsView`, `AppShell`, `ThemeToggle`,
`uiStore` (тема из него ушла), `index.html` (инлайн-скрипт под пять тем) и `styles/index.css`
(токены пяти тем через `data-theme` и `data-scheme`). Удалены `presets.ts` и мост `useAppearanceSync`.

Проверки: `typecheck` — 0 ошибок, `lint` — 0 ошибок, `test` — **214 тестов в 27 файлах**, все прошли
(добавились themes 10, themeStorage 5, imageStorage 10, imageStore 6, ThemeCard 4,
ImageGalleryCard 9; переписаны backgroundSettings 10, backgroundStore 7, BackgroundCanvas 9, App 4;
effects выросли с 18 до 21 за счёт cover/dim), `format:check` — чисто, `build` — успешно: стартовый JS
405.13 КБ / gzip 132.21 КБ, отдельный ленивый чанк `database-*.js` 97.78 КБ / gzip 31.31 КБ (Dexie),
CSS 25.21 КБ / gzip 5.64 КБ. Dev-сервер отдаёт `/`, `ImageGalleryCard.tsx` и `database.ts` со
статусом 200.

Тесты для Dexie идут на `fake-indexeddb` (devDependency), который импортируется в начале тестовых
файлов. По ходу шага исправлены три проблемы, найденные тестами, а не глазами:
`URL.createObjectURL` в Node отказывается принимать Blob из jsdom (обёрнуто в try/catch — превью
просто не появляется, интерфейс не падает); счётчики вызовов рисования в тестах canvas плыли,
потому что `waitFor` пропускал кадры rAF (в этих тестах анимация выключается); fake-indexeddb
клонирует Blob в простой объект, поэтому размеры и тип после чтения из хранилища в тестах не
проверяются — это ограничение тестовой среды, а не кода.

---

## 9. Журнал решений

| Дата | Решение | Причина |
|---|---|---|
| 2026-12-14 | Стек: React 19.3 + TS 5.9 + Vite 8 + Tailwind v4 + Zustand 5 + Motion 15 | Совпадает со стеком dig-web (референс дизайна), максимальная экосистема, статический билд под Pages; выбран пользователем из трёх вариантов |
| 2026-12-14 | TypeScript ~5.9.3, не 7.0.2 | `typescript-eslint@8.76.0` peer `>=4.8.4 <6.1.0`: линтер TS 7 ещё не поддерживает |
| 2026-12-14 | Фон — Canvas 2D, не WebGL | Эффекты достаточны для задачи, без +150-600 КБ бандла и лишнего расхода батареи |
| 2026-12-14 | Хранилище — Dexie (IndexedDB) + миграция из localStorage | Пользовательские изображения как blob не помещаются в лимит localStorage ~5 МБ |
| 2026-12-14 | Деплой — GitHub Pages + Actions, base `/pomodoro/` | Бесплатно, без внешних сервисов, как в старом проекте |
| 2026-12-14 | Без роутера в v1, вьюхи через состояние | Проще деплой на Pages; глубокие ссылки не требуются |
| 2026-12-14 | Ветка `main` вместо `master` | Конвенция Actions/Pages |
| 2026-12-14 | Один `tsconfig.json` вместо связки `tsconfig.app/node` с project references | `tsc -b` требует `composite: true` у referenced-проектов — лишний риск и лишние файлы; один конфиг покрывает `src` и `vite.config.ts` (`types: ["node", "vite/client"]`) |
| 2026-12-14 | `base` условный: `/pomodoro/` только для `vite build`, в dev — `/` | Локально удобнее корень, на деплой не влияет |
| 2026-12-14 | Шрифты пока через Google Fonts `<link>`; на шаге 8 переходим на self-hosted (`@fontsource-variable`) | Внешний CDN несовместим с офлайн-PWA; менять в конце, чтобы не плодить сущности раньше времени |
| 2026-12-14 | Тесты без `@testing-library/jest-dom`, с явным импортом `describe/it/expect` из `vitest` | Достаточно стандартных утверждений, меньше зависимостей и неопределённости с экспортами |
| 2026-12-14 | Prettier игнорирует `*.md` | Иначе автоформат каждый раз перекраивает таблицы PROJECT.md и шумит в диффах |
| 2026-12-14 | В CI взяты фактические последние мажоры экшенов (checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5) | Шаблоны из памяти ссылаются на устаревшие теги — workflow падает; версии и инпуты проверены по релизам и `action.yml` |
| 2026-12-14 | По завершении фазы следующая начинается автоматически (`autoStartNextPhase: true`) | Выбор пользователя на шаге 1; флаг уже поддержан движком и тестами, настройка появится в UI на шаге 7 |
| 2026-12-14 | Один тик завершает максимум одну фазу, без каскада | После сна ноутбука таймер не должен прокручивать часы вхолостую: следующая фаза стартует от текущего момента |
| 2026-12-14 | Пропуск фазы не засчитывает цикл и ведёт в короткий перерыв | Длинный перерыв должен зарабатываться, а не получаться пропуском |
| 2026-12-14 | Настройки таймера временно в `localStorage['pomodoro:timer-settings']` | Dexie появляется на шаге 4 вместе с изображениями; миграция уже заложена в план |
| 2026-12-14 | События фаз — отдельный эмиттер, не часть состояния | Звук и уведомления подпишутся без лишних перерисовок React |
| 2026-12-14 | Тикер смонтирован в `App`, а не во вьюхе таймера | Отсчёт должен идти, пока пользователь в задачах или заметках |
| 2026-12-14 | На шаге 1 вместо чистового UI временная debug-панель | Пользователь выбрал вариант «движок + debug-панель»: точность можно проверить руками до появления красивого UI |
| 2026-12-14 | Анимации таймера на Motion 15 | Выбор пользователя на шаге 2; цена — плюс ~39 КБ gzip, при необходимости перейдём на `motion/react-mini` |
| 2026-12-14 | Цвета фаз меняются CSS-переходами, Motion анимирует только числовые свойства | Motion не умеет интерполировать `var()`; цвета остаются единым источником в CSS-токенах темы |
| 2026-12-14 | `MotionConfig reducedMotion="user"` в `App` | Наш CSS-медиазапрос `prefers-reduced-motion` на JS-анимации Motion не действует |
| 2026-12-14 | Заголовок вкладки с остатком и горячие клавиши Space/R/S на уровне окна | Выбор пользователя; работают из любого раздела и не мешают вводу текста |
| 2026-12-14 | Debug-панель сохранена и открывается по `?debug=1` | Выбор пользователя; пригодится для проверки звука (шаг 3) и уведомлений (шаг 8) на коротких фазах |
| 2026-12-14 | Тесты UI таймера без фейковых таймеров | Бесконечная пульсация Motion в связке с `userEvent` и `advanceTimers` давала таймаут |
| 2026-12-14 | Звук — только синтез, аудиофайлов в проекте нет | Выбор пользователя: плюс 2.5 КБ gzip вместо сотен КБ ассетов и нет вопросов с лицензиями |
| 2026-12-14 | Рендерер сигналов не зависит от Web Audio API | Один и тот же код рендерит звук в браузере и в скрипте проверки: измерено ровно то, что слышно |
| 2026-12-14 | Офлайн-проверка: `vite build --ssr scripts/renderSounds.ts`, затем `node` | Vite собирает TS-скрипт в один ESM-файл без новых зависимостей; tsc с CommonJS упирался в `"type": "module"` |
| 2026-12-14 | Отдельные сигналы для окончания фокуса и перерыва, по умолчанию `chime` и `harp` | Выбор пользователя: на слух понятно, работа началась или закончилась |
| 2026-12-14 | Кнопки «Прослушать» работают при выключенных уведомлениях | Иначе сигнал невозможно подобрать |
| 2026-12-14 | Настройки звука в `localStorage['pomodoro:sound-settings']` | Та же схема, что у настроек таймера; общий перенос в Dexie на шаге 4 |
| 2026-12-14 | `AudioContext` разблокируется первым `pointerdown`/`keydown` | Требование autoplay-политики браузеров |
| 2026-12-14 | `buffer.getChannelData(0).set(samples)` вместо `copyToChannel` | В TS 5.9 `copyToChannel` ждёт `Float32Array<ArrayBuffer>`, а рендерер возвращает `Float32Array<ArrayBufferLike>` |
| 2026-12-14 | Шаг 4 разбит на 4A (фон) и 4B (Dexie, изображения, именованные темы) | Выбор пользователя: каждый подшаг можно протестировать отдельно |
| 2026-12-14 | Три эффекта фона сразу — аврора, пыль, волны — плюс режим «Без анимации» | Выбор пользователя |
| 2026-12-14 | Фон не меняется автоматически по фазам таймера | Выбор пользователя: фазу уже показывают цвет кольца и бейдж |
| 2026-12-14 | Логика эффектов отделена от canvas собственным интерфейсом `DrawingContext` | В jsdom `getContext('2d')` не реализован — рисование проверяется стабом, а не на глаз |
| 2026-12-14 | Детерминированный ГПСЧ mulberry32 с зерном 20261214 | Фон одинаков между перезагрузками и воспроизводим в тестах, `Math.random` не используется |
| 2026-12-14 | Зернистость — CSS-слой с SVG `feTurbulence`, а не canvas | Дешевле по CPU и не зависит от devicePixelRatio |
| 2026-12-14 | `useAppearanceSync` односторонне подтягивает пресет фона под тему | Светлый текст на светлом фоне не читается; мост до слияния темы и пресета на шаге 4B |
| 2026-12-14 | rAF останавливается в скрытой вкладке, при reduced-motion рисуется статичный кадр | Экономия батареи и уважение системных настроек доступности |
| 2026-12-14 | Настройки фона в `localStorage['pomodoro:background-settings']` | Единый подход с настройками таймера и звука; общий перенос в Dexie на шаге 4B |
| 2026-12-14 | В Dexie хранятся только изображения, настройки остались в localStorage | Отступление от первоначального плана раздела 5.2, согласовано с пользователем: настройки мелкие, читаются синхронно и не требуют состояния загрузки |
| 2026-12-14 | Dexie подключается динамическим импортом внутри `imageStorage` | ~31 КБ gzip уходят в ленивый чанк и не увеличивают стартовый бандл |
| 2026-12-14 | Тема и пресет фона слиты в одну сущность: пять именованных тем | Выбор пользователя; мост `useAppearanceSync` удалён, рассинхрон темы и фона стал невозможен |
| 2026-12-14 | На `<html>` два атрибута — `data-theme` и `data-scheme` | Тёмные токены объявлены один раз для всех тёмных тем, а конкретная тема лишь подкрашивает поверхности и акцент |
| 2026-12-14 | Изображение рисуется cover, затемняется в canvas и размывается CSS-фильтром с `scale(1.05)` | Выбор пользователя (cover + затемнение + blur); CSS-blur заметно дешевле попиксельного размытия в цикле рисования |
| 2026-12-14 | Галерея из нескольких изображений, свежее сразу становится активным фоном | Выбор пользователя |
| 2026-12-14 | `createObjectUrl`/`revokeObjectUrl` обёрнуты в try/catch | В тестах Blob приходит из jsdom, а `URL.createObjectURL` из Node: без обёртки неотловленное исключение валило прогон |
| 2026-12-14 | Тесты с Dexie идут на `fake-indexeddb` (devDependency) | Проверяется настоящая работа с IndexedDB, а не заглушка хранилища |
| 2026-12-14 | Автоматическая миграция данных старого `pomodoro-app` не делается | Origin у проектов общий, но перенос чужих настроек без запроса был бы неожиданностью; вместо неё явный импорт/экспорт на шаге 7 |

---

## 10. Открытые вопросы

- Нужна ли статистика (история сессий, графики продуктивности)? В старом проекте её не было.
  В схеме Dexie сейчас только таблица `images`; таблица статистики будет добавлена версией 2,
  если решение будет положительным.
- Сохранять ли состояние идущего таймера между перезагрузками страницы? Сейчас `endsAt` и счётчики
  циклов живут только в памяти: перезагрузка во время фокуса сбрасывает фазу. Предлагалось решить
  на шаге 4B вместе с Dexie, но хранилище ушло только под изображения — вопрос открыт.
- Нужны ли глубокие ссылки и роутинг (например, отдельная страница настроек)?
- Формат экспорта/импорта на шаге 7: файл JSON, буфер обмена или и то, и другое?
- Нужен ли явный перенос задач и заметок из старого `pomodoro-app` (origin общий, данные доступны)?
- Домен: остаёмся на `izelenov7.github.io/pomodoro/` или планируется собственный домен (влияет на `base`)?
- GitHub Pages до сих пор не включён в настройках репозитория (Source: GitHub Actions) — без этого
  job деплоя падает на шаге Configure Pages при зелёных проверках качества.
