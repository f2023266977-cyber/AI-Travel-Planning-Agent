#!/usr/bin/env bash
# One-command launcher for local development.
# Uses the bundled Node in .tooling/node (no global install needed) and starts
# the backend (:5050) and frontend (:5173). If the Python ML service is running
# on :8000 the backend uses it; otherwise it falls back to the built-in Node
# recommender so everything works without Python.
#
# The optional Python Random-Forest service is started separately (see README):
#   cd ml-service && source venv/bin/activate && uvicorn app:app --port 8000
set -e
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
export PATH="$ROOT/.tooling/node/bin:$PATH"

if ! command -v node >/dev/null 2>&1; then
  echo "Bundled Node not found in .tooling/node — falling back to system node/npm." >&2
fi

cleanup() { echo "Stopping…"; kill 0; }
trap cleanup EXIT INT TERM

echo "Node: $(node --version)"
echo "Starting backend on :5050"
( cd "$ROOT/backend" && [ -f .env ] || cp .env.example .env; cd "$ROOT/backend" && node server.js ) &

echo "Starting frontend on :5173"
( cd "$ROOT/frontend" && npm run dev ) &

echo ""
echo "→ Open http://localhost:5173 once Vite is ready. Ctrl-C to stop."
wait
