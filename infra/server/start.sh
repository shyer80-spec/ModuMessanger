#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"
docker compose up -d --build
docker compose ps
echo "웹  http://192.168.86.220:8080"
echo "번역 http://192.168.86.220:8092/health"
