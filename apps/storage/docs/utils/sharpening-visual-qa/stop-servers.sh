#!/bin/sh
# Stops only the processes this harness started (pids in mock.pid / dev.pid and all their descendants).
# Usage: sh stop-servers.sh [mock|dev]   (default: both)
QA_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$QA_DIR" || exit 1
TARGET="${1:-all}"

descendants() {
    for child in $(pgrep -P "$1"); do
        echo "$child"
        descendants "$child"
    done
}

stop_tree() {
    pid_file="$1"
    [ -f "$pid_file" ] || { echo "$pid_file missing"; return; }
    pid="$(cat "$pid_file")"
    if kill -0 "$pid" 2>/dev/null; then
        tree="$(descendants "$pid")"
        kill "$pid" 2>/dev/null
        for extra in $tree; do kill "$extra" 2>/dev/null; done
        i=0
        while kill -0 "$pid" 2>/dev/null && [ $i -lt 20 ]; do i=$((i + 1)); /bin/sleep 0.25; done
        for extra in $pid $tree; do kill -0 "$extra" 2>/dev/null && kill -9 "$extra" 2>/dev/null; done
        echo "stopped $pid_file pid=$pid descendants=$(echo $tree)"
    else
        echo "$pid_file pid=$pid not running"
    fi
    rm -f "$pid_file"
}

if [ "$TARGET" = "all" ] || [ "$TARGET" = "mock" ]; then stop_tree mock.pid; fi
if [ "$TARGET" = "all" ] || [ "$TARGET" = "dev" ]; then stop_tree dev.pid; fi
/bin/sleep 1
lsof -iTCP:3977 -iTCP:3978 -sTCP:LISTEN -P -n
exit 0
