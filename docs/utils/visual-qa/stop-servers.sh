#!/bin/sh
RUN_DIR="${QA_RUN_DIR:-${TMPDIR:-/tmp}/gumyo-visual-qa}"
TARGET="${1:-all}"

descendants() {
    for child in $(pgrep -P "$1"); do
        echo "$child"
        descendants "$child"
    done
}

stop_tree() {
    pid_file="$RUN_DIR/$1.pid"
    [ -f "$pid_file" ] || { echo "$1 은 떠 있지 않다"; return; }
    pid="$(cat "$pid_file")"
    tree="$pid $(descendants "$pid")"
    for process in $tree; do kill "$process" 2>/dev/null; done
    i=0
    while kill -0 "$pid" 2>/dev/null && [ $i -lt 20 ]; do i=$((i + 1)); sleep 0.25; done
    for process in $tree; do kill -9 "$process" 2>/dev/null; done
    rm -f "$pid_file"
    echo "$1 을 끝냈다"
}

case "$TARGET" in
    all) stop_tree mock; stop_tree app ;;
    mock | app) stop_tree "$TARGET" ;;
    *) echo "사용법: sh stop-servers.sh [mock|app]" >&2; exit 1 ;;
esac
