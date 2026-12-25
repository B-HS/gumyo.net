#!/bin/sh
QA_DIR="$(cd "$(dirname "$0")" && pwd)"
SITE="${1:-}"
APP_DIR="$(cd "${APP_DIR:-$QA_DIR/../../..}" && pwd)" || exit 1
RUN_DIR="${QA_RUN_DIR:-${TMPDIR:-/tmp}/gumyo-visual-qa}"
APP_PORT="${APP_PORT:-3987}"
MOCK_PORT="${MOCK_PORT:-3988}"

case "$SITE" in
    calendar) SITE_ENV_PREFIX=CALENDAR ;;
    storage) SITE_ENV_PREFIX=STORAGE ;;
    *) echo "사용법: sh start-servers.sh calendar|storage" >&2; exit 1 ;;
esac

is_alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }

require_free_port() {
    if lsof -iTCP:"$1" -sTCP:LISTEN -P -n >&2; then
        echo "포트 $1 을 다른 프로세스가 쓰고 있어 아무것도 띄우지 않는다" >&2
        exit 1
    fi
}

mkdir -p "$RUN_DIR" || exit 1
RUN_DIR="$(cd "$RUN_DIR" && pwd)"
for name in mock app; do
    if is_alive "$RUN_DIR/$name.pid"; then
        echo "이미 떠 있다($name). stop-servers.sh 를 먼저 실행한다" >&2
        exit 1
    fi
done
require_free_port "$MOCK_PORT"
require_free_port "$APP_PORT"

cd "$QA_DIR" || exit 1
MOCK_PORT="$MOCK_PORT" APP_PORT="$APP_PORT" nohup bun --watch --no-env-file mock-api/server.ts > "$RUN_DIR/mock.log" 2>&1 &
echo $! > "$RUN_DIR/mock.pid"

cd "$APP_DIR" || exit 1
env \
    NEXT_PUBLIC_HUB_API_URL="http://hub.$SITE.localhost:$MOCK_PORT" \
    NEXT_PUBLIC_HUB_UPLOAD_URL="http://hub.$SITE.localhost:$MOCK_PORT" \
    HUB_API_URL="http://localhost:$MOCK_PORT" \
    "${SITE_ENV_PREFIX}_SITE_URL=http://$SITE.localhost:$APP_PORT" \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS="--require \"$QA_DIR/../local-hub/outbound-guard.cjs\"" \
    nohup node_modules/.bin/next dev -p "$APP_PORT" -H localhost > "$RUN_DIR/app.log" 2>&1 &
echo $! > "$RUN_DIR/app.pid"

wait_for() {
    i=0
    until curl -s -o /dev/null "$2"; do
        i=$((i + 1))
        if [ $i -gt 240 ] || ! is_alive "$RUN_DIR/$1.pid"; then
            echo "$1 이 뜨지 않았다. $RUN_DIR/$1.log 를 본다" >&2
            exit 1
        fi
        sleep 0.5
    done
}

wait_for mock "http://localhost:$MOCK_PORT/__mock/health"
wait_for app "http://$SITE.localhost:$APP_PORT/"
echo "앱 http://$SITE.localhost:$APP_PORT, 모의 API http://localhost:$MOCK_PORT, 기록 $RUN_DIR"
