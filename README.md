# PG Manager

![CI](https://github.com/<your-username>/pg-manager/actions/workflows/ci.yml/badge.svg)

Web app for PG (paying guest) owners to manage buildings, rooms, tenants and monthly rent, with a live dashboard.

![Dashboard](docs/dashboard.png)

## Features
- Buildings, rooms and bed-level occupancy
- Tenant check-in and check-out with history
- Monthly rent dues, mark paid/undo, automatic overdue tracking
- Dashboard: occupancy, collections, overdue amount, revenue chart

## Tech stack
React (Vite) · Tailwind CSS · Node.js · Express · PostgreSQL · Prisma · Vitest · GitHub Actions · Docker

## Architecture
```mermaid
flowchart LR
  Browser --> Vite[React app]
  Vite -->|/api proxy| API[Express API]
  API --> DB[(PostgreSQL)]
```

## Security
- Passwords hashed with bcrypt; sessions in httpOnly, SameSite cookies (no tokens in localStorage)
- Every query is scoped to the logged-in owner (no cross-account access), covered by automated tests
- Input validated with zod; Prisma parameterised queries; helmet headers; rate-limited login
- Only the type of ID proof is stored, never the ID number

## Run locally
```bash
docker compose -f docker-compose.dev.yml up -d
cd backend && cp .env.example .env   # then fill in values
npm install && npx prisma migrate dev && npm run dev
cd ../frontend && npm install && npm run dev
```

## Tests
```bash
cd backend && npm test
```
The CI pipeline runs formatting, lint, backend tests (against a real Postgres) and a frontend build on every pull request.

## Roadmap
Docker images · container scanning · automated deploy · monitoring