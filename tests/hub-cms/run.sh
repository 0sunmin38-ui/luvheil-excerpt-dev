#!/bin/bash
# 허브 CMS 시험 전부: node 단위 시험 + 저장 서버 unittest + agent-browser 회귀(매번 새 브라우저 세션)
# usage: bash tests/hub-cms/run.sh   (저장소 루트에서. 서버는 미리 ./serve.sh 8765 로 켜 둔다)
set -eo pipefail
cd "$(dirname "$0")/../.."
B=http://127.0.0.1:8765
out=$(node --test "tests/hub-cms/*.test.js" 2>&1) || { echo "$out"; exit 1; }
echo "node: ok"
out=$(python3 -m unittest tests/hub-cms/test_server.py tests/hub-cms/test_check.py 2>&1) || { echo "$out"; exit 1; }
echo "python: ok"
run() {
  agent-browser --session hcm close >/dev/null 2>&1 || true
  agent-browser --session hcm set viewport 1440 900 >/dev/null 2>&1 || true
  agent-browser --session hcm open "$1" >/dev/null 2>&1
  local out; out=$(agent-browser --session hcm eval --stdin < "$2" 2>&1 | grep -m1 -E 'Error|FAIL|✗|^"' || true)
  echo "$2: $out"; [ "$out" = '"ok"' ]
}
for f in tests/hub-cms/browser/*.js; do
  [ -f "$f" ] || continue
  case "$(basename "$f")" in
    admin-*) run "$B/cms/admin.html" "$f" ;;
    *) run "$B/" "$f" ;;
  esac
done
agent-browser --session hcm close >/dev/null 2>&1 || true
echo "all ok"
