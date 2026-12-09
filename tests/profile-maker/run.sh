#!/bin/bash
# 프로필 메이커 시험 전부: node 단위 시험 + agent-browser 회귀(매번 새 브라우저 세션 — 로컬 서버가 캐시 헤더를 안 보내서)
# usage: bash tests/profile-maker/run.sh   (서버: 127.0.0.1:8766, 저장소 루트에서)
set -eo pipefail
cd "$(dirname "$0")/../.."
B=http://127.0.0.1:8766
node --test "tests/profile-maker/*.test.js" > /dev/null && echo "node: ok"
run() {
  agent-browser --session pmt close >/dev/null 2>&1 || true
  agent-browser --session pmt open "$1" >/dev/null 2>&1
  local out; out=$(agent-browser --session pmt eval --stdin < "$2" 2>&1 | grep -m1 -E 'Error|FAIL|^"')
  echo "$2: $out"; [ "$out" = '"ok"' ]
}
run "$B/tests/profile-maker/browser/store.html" tests/profile-maker/browser/store.js
for t in render editor themes color fixes; do
  [ -f "tests/profile-maker/browser/$t.js" ] && run "$B/hub-prototype/tools/profile-maker/index.html" "tests/profile-maker/browser/$t.js"
done
bash tests/profile-maker/e2e/run.sh | tail -1
echo "all ok"
