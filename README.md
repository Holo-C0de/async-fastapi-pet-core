# Питомец рядом — монорепозиторий

Проект разделён на две независимые папки, каждую можно подключить к Render отдельным сервисом.

## Структура

```
backend/   FastAPI (Python) — API, авторизация, push-уведомления
frontend/  React + TypeScript + Tailwind (Vite) — SPA + PWA (iOS)
mobile/    React Native (Expo) — Android-приложение
```

## Push-уведомления

Уведомления о пропавшем питомце расходятся по радиусу по расписанию:

| Время после публикации | Радиус |
|---|---|
| через 30 секунд после публикации (первичная волна) | 2 км |
| через 15 минут | 4 км |
| через 30 минут | 7 км |
| через 45 минут | 10 км |
| через 1 час | 15 км |

Дальше радиус не расширяется. Начиная через неделю после публикации (и далее каждую неделю) подписчикам в радиусе 15 км приходит напоминание «Питомец всё ещё ищется», пока объявление не пометят найденным или не удалят.

Каналы доставки:

- **Web Push (браузеры)** — через VAPID. Требует `VAPID_*` и `FRONTEND_URL` на бэкенде.
- **Expo Push (Android-приложение)** — токены устройств регистрируются через `POST /api/push/expo-tokens`, отключение через `POST /api/push/expo-tokens/remove`. Дополнительные переменные окружения не нужны.

Для продакшн-пушей в standalone-сборке Android добавьте `extra.eas.projectId` в `mobile/app.json` (`eas init`).

## Автоподстановка улицы

Если при создании объявления пользователь не вписал улицу, она определяется по координатам, выбранным на карте (Nominatim/OpenStreetMap): мгновенно на фронтенде при клике по карте и как fallback на бэкенде при сохранении.

## Деплой на Render

### 1. Backend (Web Service)

- **Root Directory:** `backend`
- **Environment:** Python 3.12
- **Build Command:** `pip install -r requirements.txt`
- **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
- **Environment variables** (см. `backend/.env.example`):
  - `DATABASE_URL` — PostgreSQL (Supabase)
  - `SUPABASE_URL`, `SUPABASE_KEY` — Supabase Storage для фото
  - `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CLAIMS_SUB` — Web Push
  - `FRONTEND_URL` — URL фронтенда (для CORS). Без этой переменной браузер заблокирует запросы с сайта
  - `CORS_ORIGINS` — необязательно: список дополнительных доменов через запятую

### 2. Frontend (Static Site)

- **Root Directory:** `frontend`
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`

API-адрес бэкенда зашит в `frontend/src/api.ts` (`API_BASE`) и `mobile/src/lib/api.ts`.

## PWA (iOS)

Фронтенд является PWA: `manifest.json`, иконки и мета-теги Apple уже настроены. На iPhone откройте сайт в Safari → «Поделиться» → «На экран “Домой”». Приложение запустится в полноэкранном режиме с поддержкой Web Push (iOS 16.4+).

## Мобильное приложение (Expo, Android)

```bash
cd mobile
npm install
npx expo start        # запуск в Expo Go
npm run android       # сборка/запуск на устройстве или эмуляторе
npm run typecheck     # проверка типов
```

Продакшн-сборка: `eas build -p android` (нужен аккаунт EAS и `eas init` для push).

## Локальная разработка

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload

# Frontend (в другом терминале)
cd frontend
npm install
npm run dev
```
