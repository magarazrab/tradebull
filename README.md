# TradeBULL 🐂

**Educational Trading Terminal** — безопасное обучение трейдингу на виртуальном счёте.

Никаких реальных денежных операций. Все сделки проходят в учебном симуляторе.

## Возможности

- Полноценный учебный trading terminal (свечи, ордера, SL/TP, позиции)
- Система обучения с 5 уровнями (Beginner → Professional)
- Курсы, уроки, тесты, XP и достижения
- AI Coach (образовательный помощник)
- Профессиональная статистика (Win Rate, Profit Factor, Drawdown)
- Admin Dashboard с управлением пользователями и контентом
- Responsive dark UI с glassmorphism

## Demo-аккаунты

| Роль  | Email                 | Пароль    |
|-------|-----------------------|-----------|
| User  | demo@tradebull.app    | demo1234  |
| Admin | admin@tradebull.app   | admin1234 |

## Локальный запуск

### Требования
- Node.js 18+
- PostgreSQL 14+

### 1. Backend

```bash
cd backend
cp .env.example .env
# Отредактируйте DATABASE_URL и JWT_SECRET
npm install
npx prisma db push
npm run db:seed
npm run dev
```

API: http://localhost:3001

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

UI: http://localhost:5173

## Деплой на Railway

1. Создайте проект на [Railway](https://railway.app)
2. Добавьте **PostgreSQL** плагин
3. Создайте сервис из этого репозитория (или загрузите ZIP)
4. Переменные окружения:

```
DATABASE_URL=${{Postgres.DATABASE_URL}}
JWT_SECRET=<длинный-случайный-секрет>
NODE_ENV=production
PORT=3001
FRONTEND_URL=https://your-frontend.up.railway.app
```

5. Build & Start команды для **backend-сервиса**:

- Build: `cd backend && npm install && npx prisma generate && npx prisma db push && npm run db:seed`
- Start: `cd backend && npm start`

6. Для **frontend** (отдельный сервис или static):

- Build: `cd frontend && npm install && npm run build`
- Можно раздавать `frontend/dist` через nginx / Railway static, либо добавить express static в backend.

### Рекомендуемая схема на Railway

**Вариант A (простой):** один сервис backend + отдача frontend/dist из Express.

**Вариант B:** Backend API + отдельный Static site для frontend.

После первого деплоя выполните seed (уже в build-команде выше).

## Структура проекта

```
TradeBULL/
├── backend/
│   ├── prisma/          # Schema + seed
│   ├── src/
│   │   ├── routes/      # API routes
│   │   ├── middleware/
│   │   └── utils/
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── pages/
│   │   ├── components/
│   │   ├── api/
│   │   └── store/
│   └── package.json
├── README.md
└── package.json
```

## API Overview

- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`
- `GET /api/instruments` · `GET /api/instruments/:symbol/history`
- `POST /api/trading/order` · `POST /api/trading/close/:id` · `GET /api/trading/stats`
- `GET /api/education/courses` · `POST /api/education/lessons/:id/complete`
- `POST /api/education/ai-coach`
- `GET /api/admin/dashboard` (Admin only)

## Важно

TradeBULL — **образовательная** платформа.  
Не является брокером и не проводит реальные сделки.  
AI Coach не даёт финансовых рекомендаций и не обещает прибыль.

---

© TradeBULL Educational Platform


## AI Coach (реальный LLM)

В Railway Variables добавьте:

```
AI_API_KEY=sk-...ваш_ключ...
AI_API_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

Для **xAI Grok**:
```
AI_API_BASE_URL=https://api.x.ai/v1
AI_MODEL=grok-2-latest
AI_API_KEY=xai-...
```

Без ключа работает встроенный fallback-тренер (правила + база знаний).
