#!/bin/sh
TAG="${1:-run}"
QA_OUT="${QA_OUT:-${TMPDIR:-/tmp}/mail-visual-qa}"
export QA_OUT
mkdir -p "$QA_OUT"
cd "$(dirname "$0")" || exit 1
PROGRESS="$QA_OUT/area-$TAG-progress.log"
STARTED_AT=$(date +%s)
RESULT=0
: > "$PROGRESS"

for AREA in shell list detail ai-settings; do
    node "checks-$AREA.mjs" --tag "$TAG" > "$QA_OUT/checks-$AREA-$TAG.log" 2>&1
    STATUS=$?
    [ "$STATUS" -eq 0 ] || RESULT=1
    echo "[$AREA] exit=$STATUS $(($(date +%s) - STARTED_AT))s" >> "$PROGRESS"
done

cat "$PROGRESS"
exit "$RESULT"
