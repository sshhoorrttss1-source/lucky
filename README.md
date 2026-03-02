# Lucky MVP (первый рабочий вариант)

Это уже не просто стратегия, а стартовая реализация MVP:
- бесплатная игра «угадай число дня» (1 попытка/день),
- акцент на Telegram + VK (в демо через заголовки платформы),
- донат открывает расширенную статистику,
- backend на Node.js (без внешних серверных фреймворков).

## Что реализовано

### Игра
- `GET /api/game/today` — статус текущего дня, таймер, проверка «играл ли сегодня».
- `POST /api/game/guess` — отправка попытки (1..100), ограничение 1 попытка в день.
- `GET /api/game/result?date=YYYY-MM-DD` — результат по дате.

### Статистика
- `GET /api/stats/basic` — бесплатная статистика.
- `GET /api/stats/extended` — расширенная статистика (после доната).
- `POST /api/donate` — демо доната, включает расширенную статистику на 30 дней.

### UI
- Простая web-страница `public/index.html` для ручной проверки.

---

## Как запустить (очень коротко)

```bash
npm start
```

После этого открыть:
- http://localhost:3000

> Важно: в этом проекте нет внешних зависимостей в `package.json`, поэтому `npm install` не обязателен.

---

## Как проверить, что всё работает (пошагово, через терминал)

### 1) Проверка синтаксиса сервера

```bash
npm run check
```

Ожидаемо: команда завершается без ошибок.

### 2) Запустить сервер

```bash
npm start
```

Ожидаемо в логах:
`Lucky MVP server started on http://localhost:3000`

### 3) Проверка health endpoint (в новом окне терминала)

```bash
curl -s http://localhost:3000/api/health
```

Ожидаемый ответ:
```json
{"ok":true,"service":"lucky-mvp"}
```

### 4) Проверка статуса сегодняшней игры

```bash
curl -s -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  http://localhost:3000/api/game/today
```

### 5) Отправить попытку

```bash
curl -s -X POST -H 'Content-Type: application/json' \
  -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  -d '{"guessNumber":42}' \
  http://localhost:3000/api/game/guess
```

### 6) Проверить базовую статистику

```bash
curl -s -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  http://localhost:3000/api/stats/basic
```

### 7) Проверить донат и расширенную статистику

```bash
curl -s -X POST -H 'Content-Type: application/json' \
  -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  -d '{"amount":100,"currency":"RUB"}' \
  http://localhost:3000/api/donate
```

```bash
curl -s -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  http://localhost:3000/api/stats/extended
```

---

## Как проверить через браузер (UI)

1. Откройте http://localhost:3000
2. Выберите платформу (`telegram` или `vk`) и `ID пользователя`.
3. Нажмите:
   - «Обновить статус дня»
   - «Отправить попытку»
   - «Показать базовую статистику»
4. Для проверки доната:
   - «Сделать донат (демо)»
   - «Показать расширенную статистику»

---

## Частые проблемы

### `EADDRINUSE: address already in use :::3000`
Порт 3000 уже занят. Завершите старый процесс или запустите на другом порту:

```bash
PORT=3001 npm start
```

### `curl: (7) Failed to connect`
Сервер не запущен — сначала выполните `npm start`.

### Повторная попытка за день даёт ошибку
Это нормально: по правилам MVP доступна только 1 попытка в сутки на пользователя.

---

## Как это связано с Telegram/VK

Сейчас это MVP-ядро. Для прод-интеграции нужно:
1. На входе заменить демо-заголовки на реальную проверку подписи Telegram WebApp / VK Bridge.
2. Развернуть фронт как Mini App URL.
3. Добавить реальный платежный провайдер в `POST /api/donate`.

## Ограничения демо-версии

- Хранилище — `data/db.json` (файл), без PostgreSQL.
- Нет real-time push/уведомлений.
- Нет продовой антифрод-логики.

Это сделано специально, чтобы можно было быстро стартовать и проверить механику, затем заменить хранение на Supabase/Postgres.
