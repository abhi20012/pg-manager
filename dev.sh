#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
docker compose -f docker-compose.dev.yml up -d
(cd backend && npm run dev) &
(cd frontend && npm run dev) &
wait