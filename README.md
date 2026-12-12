# «Питомец рядом» — монорепозиторий

Проект разделён на две независимые папки, каждую можно подключить к Render отдельным сервисом.

## Структура

```
backend/   FastAPI (Python) — API, авторизация, push-уведомления
frontend/  React + TypeScript + Tailwind (Vite) — SPA
```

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

API-адрес бэкенда зашит в `frontend/src/api.ts` (`API_BASE`).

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
