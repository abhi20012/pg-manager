<p align="center">
  <img src="docs/logo.svg" alt="PG Manager logo" width="80" />
</p>

<h1 align="center">PG Manager</h1>

<p align="center">
  Manage buildings, rooms, tenants and monthly rent for your PG in one place.
</p>

<p align="center">
  <a href="https://github.com/YOUR_USERNAME/pg-manager/actions/workflows/ci.yml">
    <img src="https://github.com/YOUR_USERNAME/pg-manager/actions/workflows/ci.yml/badge.svg" alt="CI" />
  </a>
</p>

<p align="center">
  <img src="docs/dashboard.png" alt="PG Manager dashboard" width="900" />
</p>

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