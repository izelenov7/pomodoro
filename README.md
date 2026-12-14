# Помодоро

Уютный таймер Помодоро для браузера: фазы фокуса и перерывов, задачи на день, заметки, темы
и динамический фон. Осознанный перезапуск проекта
[pomodoro-app](https://github.com/izelenov7/pomodoro-app) — функционал сохраняется, реализация пишется с нуля.

Демо: https://izelenov7.github.io/pomodoro/ (заработает после первого успешного деплоя).

Полный контекст проекта — стек, архитектура, технические решения, дорожная карта и журнал решений —
ведётся в [PROJECT.md](./PROJECT.md). Этот README — только короткая справка по запуску.

## Текущий статус

Шаг 0: каркас проекта (сборка, темы, навигация по разделам, CI-деплой). Разделы «Таймер», «Задачи»,
«Заметки» и «Настройки» пока показывают заглушки с описанием будущих возможностей.

## Стек

React 19, TypeScript 5.9, Vite 8, Tailwind CSS v4, Zustand 5. Дальше по плану добавляются
Motion, Dexie (IndexedDB), Web Audio и vite-plugin-pwa — см. дорожную карту в PROJECT.md.

## Запуск

Нужен Node.js 22.12+ (проверено на 24.22.0).

```powershell
npm install
npm run dev
```

Приложение откроется на http://localhost:5173/. В production-сборке используется базовый путь
`/pomodoro/` (для GitHub Pages), в dev-режиме — корень.

## Скрипты

| Команда | Назначение |
| --- | --- |
| `npm run dev` | dev-сервер Vite |
| `npm run build` | проверка типов и production-сборка в `dist/` |
| `npm run preview` | локальный просмотр production-сборки |
| `npm run lint` | ESLint (flat config) |
| `npm run lint:fix` | ESLint с автоисправлением |
| `npm run typecheck` | только проверка типов TypeScript |
| `npm test` | однократный прогон тестов Vitest |
| `npm run test:watch` | тесты в watch-режиме |
| `npm run format` | форматирование Prettier |
| `npm run format:check` | проверка форматирования |

## Деплой

Push в ветку `main` запускает GitHub Actions: линт, проверка типов, тесты, сборка и публикация
на GitHub Pages. Для первого деплоя в настройках репозитория нужно один раз включить
Settings -> Pages -> Build and deployment -> Source: **GitHub Actions**.

## Лицензия

MIT
