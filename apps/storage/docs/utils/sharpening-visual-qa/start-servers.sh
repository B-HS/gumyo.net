#!/bin/sh
# Starts the mock API (3978) and the storage Next dev server (3977) unless they are already running.
# Leaves mock.pid / dev.pid next to this script. Safe to re-run.
QA_DIR="$(cd "$(dirname "$0")" && pwd)"
STORAGE_REPO="${STORAGE_REPO:-/Users/hyunseokbyun/development/Storage}"
MOCK_PORT=3978
DEV_PORT=3977

is_alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }

cd "$QA_DIR" || exit 1

if is_alive mock.pid; then
    echo "mock already running pid=$(cat mock.pid)"
else
    if lsof -iTCP:$MOCK_PORT -sTCP:LISTEN -P -n >/dev/null 2>&1; then
        echo "port $MOCK_PORT is taken by another process; not starting mock" >&2
        exit 1
    fi
    MOCK_PORT=$MOCK_PORT nohup bun mock-api.ts > mock.log 2>&1 &
    echo $! > mock.pid
    echo "mock started pid=$(cat mock.pid)"
fi

if is_alive dev.pid; then
    echo "dev already running pid=$(cat dev.pid)"
else
    if lsof -iTCP:$DEV_PORT -sTCP:LISTEN -P -n >/dev/null 2>&1; then
        echo "port $DEV_PORT is taken by another process; not starting dev" >&2
        exit 1
    fi
    cd "$STORAGE_REPO" || exit 1
    NEXT_PUBLIC_API_BASE_URL=http://localhost:$MOCK_PORT NEXT_PUBLIC_UPLOAD_SERVER_URL=http://localhost:$MOCK_PORT NEXT_TELEMETRY_DISABLED=1 nohup node_modules/.bin/next dev --turbopack -p $DEV_PORT -H localhost > "$QA_DIR/dev.log" 2>&1 &
    echo $! > "$QA_DIR/dev.pid"
    cd "$QA_DIR" || exit 1
    echo "dev started pid=$(cat dev.pid)"
fi

i=0
until curl -s -o /dev/null "http://localhost:$MOCK_PORT/__mock/health"; do
    i=$((i + 1)); [ $i -gt 40 ] && { echo "mock not ready (see mock.log)" >&2; exit 1; }; /bin/sleep 0.25
done
echo "mock ready: $(curl -s http://localhost:$MOCK_PORT/__mock/health)"

i=0
until grep -q "Ready in" dev.log 2>/dev/null; do
    i=$((i + 1)); [ $i -gt 240 ] && { echo "dev not ready (see dev.log)" >&2; exit 1; }; /bin/sleep 0.5
done
echo "dev ready: $(grep -m1 'Ready in' dev.log)"
