#!/usr/bin/env python3
"""허브를 정적 폴더로 뽑는다. usage: python3 cms/build_static.py <만들 폴더>
index.html 을 더블클릭해도 열리고, 폴더째 웹 호스팅에 올려도 된다.
허브가 실제로 부르는 파일만 담는다 (CMS · 도구 복제본 · 실험 · 카탈로그 · 안 쓰는 사진은 빠진다).
이미 있는 폴더는 이 도구가 만든 것(hub-files.js 가 있음)일 때만 새로 바꾼다."""
import base64
import json
import mimetypes
import re
import shutil
import sys
import tempfile
from pathlib import Path

HUB = Path(__file__).resolve().parent.parent / "hub-prototype"
PACK = "hub-files.js"
MARK = '<script src="ds/hub-data.js'
CMS_ONLY = {"avatarSrc", "avatarCrop", "coverSrc", "coverCrop"}  # CMS 가 프로필 · 표지를 다시 자를 때만 쓰는 값
REF = re.compile(r"""(?:src|href)=["']([^"'$]+)["']|url\(\s*["']?([^"')$]+)|@import\s+["']([^"']+)|css:\s*'([^']+)'|img:\s*'([^']+)'""")
SKIP = ("http:", "https:", "data:", "blob:", "#", "/")


def refs(path):
    """이 파일이 부르는 허브 안의 파일들. js 가 부르는 경로는 화면(index.html) 기준이다."""
    base = HUB if path.suffix in (".js", ".html") else path.parent
    for groups in REF.findall(path.read_text(encoding="utf-8")):
        u = next(g for g in groups if g).split("?")[0].split("#")[0]
        if u and not u.startswith(SKIP):
            yield (base / u).resolve()


def crawl():
    found, todo = set(), [HUB / "index.html"]
    while todo:
        f = todo.pop()
        if f in found or not f.is_file() or HUB not in f.parents:
            continue
        found.add(f)
        if f.suffix in (".html", ".css", ".js"):
            todo += refs(f)
        elif f.suffix == ".webmanifest":
            todo += [HUB / i["src"] for i in json.loads(f.read_text(encoding="utf-8")).get("icons", [])]
    return found


def strip(o):
    if isinstance(o, dict):
        return {k: strip(v) for k, v in o.items() if k not in CMS_ONLY}
    return [strip(v) for v in o] if isinstance(o, list) else o


def media(o):
    if isinstance(o, str):
        return {o} if o.startswith("media/") else set()
    return set().union(*map(media, o.values() if isinstance(o, dict) else o)) if isinstance(o, (dict, list)) else set()


def data_url(src):
    f = HUB / src.split("?")[0]
    return "data:%s;base64,%s" % (mimetypes.guess_type(f.name)[0] or "image/webp", base64.b64encode(f.read_bytes()).decode())


def build(out):
    out = Path(out).expanduser().absolute()
    if out == HUB or HUB in out.parents or out in HUB.parents:
        raise SystemExit("허브 폴더와 겹치지 않는 곳을 골라 주세요: %s" % out)
    if out.exists() and not (out / PACK).is_file():
        raise SystemExit("이미 있는 폴더라 건드리지 않았어요: %s" % out)

    read = lambda p: strip(json.loads((HUB / p).read_text(encoding="utf-8")))
    site = read("data/site.json")
    pack = {"data/site.json": site}
    art = re.findall(r"img:'([^']+)'", (HUB / "ds/pair-art.js").read_text(encoding="utf-8"))
    for pid in site["pairs"]:
        pair = pack["data/pairs/%s.json" % pid] = read("data/pairs/%s.json" % pid)
        for po in pair.get("posts", []):
            p = "data/posts/%s/%s.json" % (pid, po["id"])
            pack[p] = read(p)
        if pair.get("cover"):
            art.append(pair["cover"])
    files = {f.relative_to(HUB).as_posix() for f in crawl()} | media(pack)
    # 도트 방 게임: 그림 만드는 재료(_bake)만 빼고 통째로 담는다
    files |= {f.relative_to(HUB).as_posix() for f in (HUB / "game").rglob("*") if f.is_file() and "_bake" not in f.parts and not f.name.startswith(".")}
    missing = sorted(f for f in files if not (HUB / f).is_file())
    if missing:
        raise SystemExit("파일이 없어요: " + ", ".join(missing))
    for src in art:
        pack[src] = data_url(src)

    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix=".hub-static-", dir=out.parent))
    try:
        for f in files:
            (tmp / f).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(HUB / f, tmp / f)
        (tmp / PACK).write_text("window.HUB_FILES=" + json.dumps(pack, ensure_ascii=False, separators=(",", ":")) + ";\n", encoding="utf-8")
        page = (tmp / "index.html").read_text(encoding="utf-8")
        if page.count(MARK) != 1:
            raise SystemExit("index.html 에서 hub-data.js 를 부르는 줄을 찾지 못했어요")
        (tmp / "index.html").write_text(page.replace(MARK, '<script src="%s"></script>\n%s' % (PACK, MARK)), encoding="utf-8")
        tmp.chmod(0o755)
        if out.exists():
            shutil.rmtree(out)
        tmp.rename(out)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    return out, len(files) + 1


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    where, n = build(sys.argv[1])
    size = sum(f.stat().st_size for f in where.rglob("*") if f.is_file())
    print("%s · 파일 %d개 · %.1fMB" % (where, n, size / 1e6))
