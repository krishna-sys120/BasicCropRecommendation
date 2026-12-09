#!/usr/bin/env bash
# Start the CropSense API (port 8000) and the Vite dev server (port 5173) together.
# Usage: ./dev.sh      Stop both with Ctrl+C.
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$root"

python=""
for candidate in backend/.venv/Scripts/python.exe backend/.venv/bin/python; do
  if [ -x "$root/$candidate" ]; then
    python="$root/$candidate"
    break
  fi
done

if [ -z "$python" ]; then
  echo "Backend virtualenv not found in backend/.venv. Create it first:" >&2
  echo "  cd backend && python -m venv .venv" >&2
  echo "  .venv/Scripts/python.exe -m pip install -r requirements.txt" >&2
  exit 1
fi

if [ ! -d frontend/node_modules ]; then
  echo "Frontend dependencies not found. Run 'npm install' in frontend/ first." >&2
  exit 1
fi

# A server already on either port makes the app talk to the wrong thing.
port_busy() {
  curl -s -o /dev/null -m 2 "http://127.0.0.1:$1/"
}

for port in 8000 5173; do
  if port_busy "$port"; then
    echo "Port $port is already in use. Stop that server first, then run ./dev.sh again." >&2
    exit 1
  fi
done

# Stop a server and its children. On Windows a plain kill leaves the uvicorn
# reloader and the Vite process running, so use taskkill there.
stop_tree() {
  if command -v taskkill >/dev/null 2>&1; then
    taskkill //PID "$1" //T //F >/dev/null 2>&1 || true
  fi
  kill "$1" 2>/dev/null || true
}

# npm and uvicorn start their real process below a wrapper that taskkill can
# miss, so also free the two ports on the way out.
stop_listeners() {
  if ! command -v taskkill >/dev/null 2>&1; then
    return 0
  fi
  for port in 8000 5173; do
    for pid in $(netstat -ano | grep -E "127\.0\.0\.1:$port .*LISTENING" | awk '{print $NF}' | sort -u); do
      taskkill //PID "$pid" //T //F >/dev/null 2>&1 || true
    done
  done
}

pids=()
cleanup() {
  trap - EXIT
  for pid in "${pids[@]}"; do
    stop_tree "$pid"
  done
  stop_listeners
}
trap cleanup EXIT
trap 'exit 130' INT TERM

echo "Starting API on http://127.0.0.1:8000 ..."
( cd backend && exec "$python" -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload ) &
pids+=("$!")

# Start the app only after the API answers, so the first page load has data.
ready=""
for _ in $(seq 1 120); do
  if curl -sf -m 2 http://127.0.0.1:8000/api/health >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 0.5
done

if [ -z "$ready" ]; then
  echo "The API did not answer on port 8000 within 60 seconds. Read the uvicorn output above." >&2
  exit 1
fi

echo "Starting app on http://127.0.0.1:5173 ..."
echo "Press Ctrl+C to stop both."
( cd frontend && exec npm run dev ) &
pids+=("$!")

# When either server stops, the trap stops the other one.
wait -n
