# Block Blast

Браузерная головоломка в стиле Block Blast. Собирайте блоки на поле 8x8, очищайте линии и бейте рекорды.

## Стек технологий

- **Frontend:** React 18, Vite, Tailwind CSS, Lucide React
- **Backend:** Node.js, Express, SQLite (sqlite3 + sqlite), bcryptjs, uuid, cors
- **Особенности:** PWA (service worker), сохранение прогресса на сервере, система квестов и коинов, звуковые эффекты через Web Audio API

## Структура проекта

```
backend/
  server.js       — API сервер (Express)
  base.db         — файл базы данных SQLite
  package.json    — зависимости бэкенда

frontend/
  index.html      — точка входа
  public/         — статика (иконки, манифест, service worker)
  src/
    main.jsx          — рендер React-приложения
    App.jsx           — корневой компонент с роутингом страниц
    api.js            — HTTP-клиент и методы API
    index.css         — глобальные стили и Tailwind
    hooks/useSounds.js — генерация звуков
    components/
      Auth.jsx        — авторизация (гость / вход / регистрация)
      Game.jsx        — игровое поле, логика и управление
      Header.jsx      — шапка с меню и балансом
      Leaderboard.jsx — таблица лидеров
      Quests.jsx      — список квестов и награды
      Settings.jsx    — профиль и привязка аккаунта
```

## Установка

1. Установите зависимости бэкенда:
```bash
cd backend
npm install
```

2. Установите зависимости фронтенда:
```bash
cd ../frontend
npm install
```

## Запуск

1. Запустите сервер:
```bash
cd backend
npm start
```
Сервер поднимается на порту `45455`.

2. Запустите фронтенд (для разработки):
```bash
cd frontend
npm run dev
```
Или соберите для продакшена:
```bash
npm run build
```

## API endpoints

- `POST /tetris-api/auth/guest` — вход как гость
- `POST /tetris-api/auth/register` — регистрация
- `POST /tetris-api/auth/login` — вход по логину и паролю
- `POST /tetris-api/auth/link` — привязка гостевого аккаунта к логину
- `GET /tetris-api/me` — данные текущего игрока
- `POST /tetris-api/profile` — обновление отображаемого имени
- `GET /tetris-api/game-state` — загрузка состояния игры
- `POST /tetris-api/game-state` — сохранение состояния игры
- `DELETE /tetris-api/game-state` — сброс состояния
- `GET /tetris-api/leaderboard` — топ-20 игроков
- `GET /tetris-api/quests` — список квестов игрока
- `POST /tetris-api/quests/claim` — получить награду за квест
- `POST /tetris-api/revive` — возродиться за 50 коинов
- `POST /tetris-api/reroll` — сменить фигуры за 50 коинов

## Лицензия

Проект создан для себя, просто от скуки 

### Демо: https://timka20.ru/tetris/
