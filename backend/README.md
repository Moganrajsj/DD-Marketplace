# DealsDouble.AI Backend (Express + Prisma + PostgreSQL)

## Overview
Read-only API scaffold for DealsDouble.AI with Express.js, Prisma ORM, and PostgreSQL. Designed for future expansion (auth, AI services, write APIs) while keeping the current surface simple.

## Stack
- Node.js
- Express.js
- Prisma ORM
- PostgreSQL
- CORS + JSON middleware

## Setup
1) Install dependencies
```bash
cd backend
npm install
```

2) Configure environment
- Copy `env.example` to `.env` and set `DATABASE_URL` and `PORT` (default 4000).
- Optionally set `AI_SERVICE_URL` (FastAPI ML service); backend falls back to rules if unreachable.
```bash
cp env.example .env
```

3) Database & Prisma
- Generate client: `npm run prisma:generate`
- Run migrations: `npm run prisma:migrate` (creates initial schema)
- Seed data (suppliers/products/orders): `npm run prisma:seed`

4) Run server
```bash
npm run dev   # with nodemon
# or
npm start     # plain node
```
Server listens on `PORT` (default 4000). Startup logs include AI reachability and ML boost status; backend remains healthy even if AI is down.

## AI Service (optional, ML boost)
```
cd ai-service
python -m venv .venv && source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn main:app --port 8000
```
Set `AI_SERVICE_URL=http://localhost:8000` for ML boost. If offline, rule-based ranking continues.

## Phase 6 verification (stability)
```
BACKEND_URL=http://localhost:4000/api node scripts/verify-phase6.js
```
Checks:
- Trust API returns trust_score/level and disclosure.
- Buyer supplier list includes rank score/band and is sorted by rank then trust.
- Works with or without AI service; fallback is safe.

## API (read-only)
- GET `/api/health`
- GET `/api/suppliers`
- GET `/api/suppliers/:id`
- GET `/api/products`
  - query: `supplierId`, `category`
- GET `/api/products/:id`
- GET `/api/orders`
- GET `/api/orders/:id`

## Project structure
```
backend/
 ├── prisma/
 │   ├── schema.prisma
 │   ├── seed.js
 │   └── migrations/
 ├── src/
 │   ├── app.js
 │   ├── server.js
 │   ├── routes/
 │   ├── controllers/
 │   ├── services/
 │   └── utils/
 ├── env.example
 ├── package.json
 └── README.md
```

## Notes
- No auth yet; ready to add JWT/headers middleware later.
- Read-only for now; write APIs can extend controllers/services.
- Seed data is B2B-focused: suppliers, mapped products, and sample orders with varied statuses.

