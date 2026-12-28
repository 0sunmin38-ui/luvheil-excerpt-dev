#!/bin/bash
# 허브 CMS 시험 전부: node 단위 시험 + 저장 서버 unittest + agent-browser 회귀(매번 새 브라우저 세션)
# usage: bash tests/hub-cms/run.sh   (저장소 루트에서)
# 브라우저 시험은 주인 데이터(:8765)를 건드리지 않는다: hub-prototype 과 cms 코드를 임시 폴더로 복사하고
# (초안 폴더는 빈 채로) HUB_ROOT=<임시> 로 저장 서버를 :8766 에 직접 띄운 뒤, 끝나면 그 서버(PID)를 끄고 임시 폴더를 지운다.
set -eo pipefail
cd "$(dirname "$0")/../.."
PORT=8766
B=http://127.0.0.1:$PORT
out=$(node --test "tests/hub-cms/*.test.js" 2>&1) || { echo "$out"; exit 1; }
echo "node: ok"
out=$(python3 -m unittest tests/hub-cms/test_server.py tests/hub-cms/test_check.py tests/hub-cms/test_jpegmeta.py tests/hub-cms/test_build_static.py 2>&1) || { echo "$out"; exit 1; }
echo "python: ok"

TMP=$(mktemp -d "${TMPDIR:-/tmp}/hubcms-test.XXXXXX")
SRV=
cleanup() {
  agent-browser --session hcm close >/dev/null 2>&1 || true
  if [ -n "$SRV" ]; then kill "$SRV" 2>/dev/null || true; wait "$SRV" 2>/dev/null || true; fi
  case "$TMP" in */hubcms-test.*) rm -rf -- "$TMP" ;; esac
}
trap cleanup EXIT
rsync -a --exclude bike_final_package hub-prototype/ "$TMP/hub-prototype/"
# 데이터는 주인이 고치는 실제 값 대신 고정된 사본(fixtures)으로 — 내용을 바꿔도 시험이 깨지지 않게
rm -rf -- "$TMP/hub-prototype/data"
cp -R tests/hub-cms/fixtures/data "$TMP/hub-prototype/data"
mkdir -p "$TMP/hub-prototype/data/posts"
rsync -a --exclude drafts --exclude __pycache__ cms/ "$TMP/cms/"
mkdir -p "$TMP/cms/drafts"
if curl -s -o /dev/null "$B/cms/ping"; then echo "port $PORT is already in use"; exit 1; fi
HUB_ROOT="$TMP" python3 cms/server.py "$PORT" &
SRV=$!
for _ in $(seq 1 50); do curl -sf "$B/cms/ping" >/dev/null 2>&1 && break; sleep 0.1; done
curl -sf "$B/cms/ping" >/dev/null || { echo "test server did not start"; exit 1; }
echo "server: $B (HUB_ROOT=$TMP)"

run() {
  agent-browser --session hcm close >/dev/null 2>&1 || true
  agent-browser --session hcm set viewport ${3:-1440} ${4:-900} >/dev/null 2>&1 || true
  agent-browser --session hcm open "$1" >/dev/null 2>&1
  local out; out=$(agent-browser --session hcm eval --stdin < "$2" 2>&1 | grep -m1 -E 'Error|FAIL|✗|^"' || true)
  echo "$2: $out"; [ "$out" = '"ok"' ]
}
for f in tests/hub-cms/browser/*.js; do
  [ -f "$f" ] || continue
  case "$(basename "$f")" in
    admin-*) run "$B/cms/admin.html" "$f" ;;
    phone*) run "$B/" "$f" 390 844 ;;
    *) run "$B/" "$f" ;;
  esac
done
echo "all ok"
