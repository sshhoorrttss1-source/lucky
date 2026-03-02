# Lucky MVP (очень подробная инструкция для запуска с нуля)

Если коротко: нужно установить **Node.js**, открыть **терминал в папке проекта** и выполнить:

```bash
npm start
```

Потом открыть в браузере: http://localhost:3000

---


## Хочу оформить красиво и выложить в интернет

Смотрите пошаговый гайд: **`BEAUTIFUL_LAUNCH_GUIDE_RU.md`**

- как улучшить UI/UX быстро,
- как выложить на Railway,
- как подключить Telegram/VK Mini App,
- что подготовить перед первым трафиком.

---

## 0) Что вообще нужно скачать

Вам нужно установить только **Node.js LTS** (вместе с ним ставится `npm`).

- Официальный сайт: https://nodejs.org
- Ставьте версию **LTS**.

Проверка, что установилось:

```bash
node -v
npm -v
```

Если команды показывают версии (например `v20...` и `10...`) — всё ок.

---

## 1) Куда писать `npm start` (самый частый вопрос)

Команду `npm start` нужно писать в **терминале**, находясь в папке проекта `lucky`.

Папка проекта должна содержать файлы:
- `package.json`
- `src/server.js`
- `public/index.html`

### Как открыть терминал в нужной папке

#### Вариант A (Linux / macOS)
1. Откройте Terminal.
2. Выполните:
   ```bash
   cd /workspace/lucky
   ```
3. Проверьте, что вы в нужной папке:
   ```bash
   pwd
   ```
   Должно быть: `/workspace/lucky`

#### Вариант B (Windows PowerShell)
1. Откройте PowerShell.
2. Перейдите в папку проекта (пример):
   ```powershell
   cd C:\path\to\lucky
   ```
3. Проверьте:
   ```powershell
   dir
   ```
   В списке должен быть `package.json`.

---

## 2) Установка зависимостей

В этом проекте внешних зависимостей нет, но обычно делают так:

```bash
npm install
```

Если команда прошла — отлично.

---

## 3) Запуск сервера

В папке проекта выполните:

```bash
npm start
```

Ожидаемый лог:

`Lucky MVP server started on http://localhost:3000`

**Не закрывайте это окно терминала**, пока тестируете приложение.

---

## 4) Проверка через браузер (самый простой способ)

1. Откройте в браузере: http://localhost:3000
2. В блоке "Идентификация пользователя":
   - Платформа: `telegram` (или `vk`)
   - ID пользователя: например `demo-user-1`
3. Нажимайте по порядку:
   - `Обновить статус дня`
   - `Отправить попытку`
   - `Показать базовую статистику`
4. Проверка доната:
   - `Сделать донат (демо)`
   - `Показать расширенную статистику`

---

## 5) Проверка через команды (если хотите убедиться как разработчик)

Откройте **второй** терминал (первый с `npm start` не трогаем).

### 5.1 Health-check

```bash
curl -s http://localhost:3000/api/health
```

Ожидаемо:
```json
{"ok":true,"service":"lucky-mvp"}
```

### 5.2 Статус текущего дня

```bash
curl -s -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  http://localhost:3000/api/game/today
```

### 5.3 Отправка числа

```bash
curl -s -X POST -H 'Content-Type: application/json' \
  -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  -d '{"guessNumber":42}' \
  http://localhost:3000/api/game/guess
```

### 5.4 Базовая статистика

```bash
curl -s -H 'x-platform: telegram' -H 'x-platform-user-id: demo-1' \
  http://localhost:3000/api/stats/basic
```

### 5.5 Донат + расширенная статистика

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

## 6) Частые ошибки (очень простыми словами)

### Ошибка: `npm: command not found`
Значит не установлен Node.js/npm. Установите Node.js LTS с nodejs.org.

### Ошибка: `EADDRINUSE: address already in use :::3000`
Порт 3000 уже занят другой программой.
Запустите на другом порту:

```bash
PORT=3001 npm start
```

И открывайте http://localhost:3001

### Ошибка: `curl: (7) Failed to connect`
Сервер не запущен. Сначала запустите `npm start`.

### Ошибка при второй попытке угадывания в один день
Это нормально. По правилам MVP: только **1 попытка в сутки** на пользователя.

---

## 7) Как остановить сервер

В окне терминала, где работает `npm start`, нажмите:

- `Ctrl + C`

---

## 8) Что это сейчас и что дальше

Сейчас это демо-MVP ядро:
- локальное хранение в `data/db.json`,
- демо-авторизация через заголовки,
- демо-донат.

Следующий шаг для реального продакшена:
- заменить авторизацию на подпись Telegram/VK,
- подключить реальный платежный провайдер,
- перенести хранение в Supabase/Postgres.
