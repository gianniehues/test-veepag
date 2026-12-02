#!/usr/bin/env bash
# Checagem de antes da entrevista: ferramentas, Docker, Postgres e leitura/escrita.
set -euo pipefail
cd "$(dirname "$0")/.."

echo "Node $(node -v) · npm $(npm -v) · $(git --version)"

if ! docker info >/dev/null 2>&1; then
  echo "Abrindo o Docker Desktop..."
  for _ in $(seq 1 90); do
    docker info >/dev/null 2>&1 && break
    # Reabre se o app não estiver rodando (ex.: ainda estava fechando no primeiro `open`).
    if ! pgrep -f "Docker.app/Contents/MacOS" >/dev/null; then
      open -a Docker
    fi
    sleep 2
  done
  docker info >/dev/null 2>&1 || { echo "❌ Docker não subiu em 3 min"; exit 1; }
fi

[ -f .env ] || cp .env.example .env

npm run -s db:up
npx prisma generate >/dev/null
npx prisma migrate deploy
npm run -s db:check
