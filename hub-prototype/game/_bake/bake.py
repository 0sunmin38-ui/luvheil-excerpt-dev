#!/usr/bin/env python3
"""bake.js 를 숨은 크롬으로 돌려 game/assets/ 의 그림을 만든다. 이름을 적으면 그것만 쓴다: bake.py bg-joy spin-bike"""
import base64, functools, http.server, re, subprocess, sys, tempfile, threading
from pathlib import Path
GAME = Path(__file__).resolve().parent.parent
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(GAME.parent)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
with tempfile.TemporaryDirectory() as tmp:
    dom = subprocess.run([CHROME, "--headless=new", "--use-angle=metal", f"--user-data-dir={tmp}/c", "--virtual-time-budget=90000", "--dump-dom",
        f"http://127.0.0.1:{srv.server_port}/game/_bake/index.html?only={','.join(sys.argv[1:])}"], capture_output=True, text=True, timeout=120).stdout
if "ERR " in dom: print(dom[dom.index("ERR "):][:1500])
for i in re.findall(r'INFO (.*?) END', dom): print(i)
for name, ext, data in re.findall(r'data-name="([\w-]+)">data:image/(png|webp);base64,([^<]+)', dom):
    if sys.argv[1:] and name not in sys.argv[1:]: continue
    (GAME / "assets" / f"{name}.{ext}").write_bytes(base64.b64decode(data)); print(name, len(data) * 3 // 4)
