#!/bin/bash
# 통합 회귀: 사진 추가 → 크롭 → 테마 왕복 → 새로고침 → PNG → 사진 제거 → 새로고침 → 허브 세 카드가 같은 문서
cd "$(dirname "$0")"
U="http://127.0.0.1:8766/hub-prototype/tools/profile-maker/index.html"; H="http://127.0.0.1:8766/hub-prototype/index.html"
ab() { agent-browser --session pme "$@" 2>&1; }
step() { local out; out=$(ab eval --stdin < "$1" | grep -m1 -E 'Error|FAIL|^"'); echo "$1: $out"; [ "$out" = '"ok"' ] || exit 1; }
ab close >/dev/null; ab open "$U" >/dev/null
step 1-add-crop-switch.js
ab reload >/dev/null; sleep 1
step 2-reload-png.js
ab reload >/dev/null; sleep 1
step 3-after-remove.js
for t in rider mac album; do
  ab open "$H#/tools/profile-maker/$t" >/dev/null; sleep 2
  n=$(ab eval "(async()=>{const f=document.querySelector('.workspace iframe');for(let i=0;i<100&&!(f.contentWindow.PM&&f.contentWindow.PM.editor&&f.contentWindow.PM.editor.doc&&f.contentDocument.querySelector('.pm-sheet'));i++)await new Promise(r=>setTimeout(r,50));const w=f.contentWindow;return w.PM.editor.doc.theme+'|'+w.PM.editor.doc.profile.name+'|'+!!f.contentDocument.querySelector('.theme-$t')})()" | tail -1)
  echo "hub $t: $n"; [ "$n" = "\"$t|E2E 이름|true\"" ] || exit 1
done
echo "e2e ok"
