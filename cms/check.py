#!/usr/bin/env python3
"""허브 데이터 올리기 전 검사. usage: python3 cms/check.py [hub-prototype 경로]
문제마다 `파일: 문제` 한 줄. 경고는 `경고 · ` 접두사. 오류가 하나라도 있으면 종료 코드 1."""
import json
import re
from datetime import date
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jpegmeta  # noqa: E402  (같은 cms 폴더)

MAX_SIDE = 2000
MAX_BYTES = 1_500_000  # 1.5MB
IMG_EXT = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
SITE_KEYS = ["pairs", "about", "type"]
PAIR_KEYS = ["id", "name", "a", "b", "since", "pal", "grad", "radio", "cover", "photos", "posts", "talk"]
POST_KEYS = ["id", "title", "date", "blocks"]
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

ID_RE = re.compile(r"^[A-Za-z0-9_-]+$")
errors, warnings = [], []


def err(f, msg):
    errors.append("%s: %s" % (f, msg))


def load(hub, path):
    rel = path.relative_to(hub).as_posix()
    try:
        return rel, json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        err(rel, "JSON 을 읽을 수 없음 (%s)" % e)
        return rel, None


def need(rel, obj, keys):
    if not isinstance(obj, dict):
        err(rel, "객체가 아님")
        return False
    for k in keys:
        if k not in obj:
            err(rel, "필수 키 없음 · %s" % k)
    return True


def marker_problems(text):
    """(오류, 경고) 목록. 렌더러는 짝 없는 * ~~ ++ == 를 그대로 글자로 두므로 경고만."""
    errs, warns = [], []
    text = re.sub(r"`[^`\n]+`", "", text)  # `코드` 안은 글자 그대로라 서식 기호를 세지 않는다
    if len(re.findall(r"<small>", text, re.I)) != len(re.findall(r"</small>", text, re.I)):
        warns.append("`<small>` 과 `</small>` 개수가 다름 — 짝 없는 건 글자 그대로 보여요")
    if text.count("**") % 2:
        errs.append("`**` 짝이 안 맞음")
    rest = text.replace("**", "")
    if rest.count("*") % 2:
        warns.append("`*` 짝이 안 맞음 — 의도한 거면 괜찮아요")
    for m in ("++", "~~", "=="):
        if text.count(m) % 2:
            warns.append("`%s` 짝이 안 맞음 — 의도한 거면 괜찮아요" % m)
    if len(re.findall(r"\[#[0-9A-Fa-f]{6}\]", text)) != text.count("[/]"):
        errs.append("`[#색]` 과 `[/]` 개수가 다름")
    return errs, warns


def bad_date(v):
    """True unless v is a real YYYY-MM-DD date."""
    if not isinstance(v, str) or not DATE_RE.match(v):
        return True
    try:
        date.fromisoformat(v)
        return False
    except ValueError:
        return True


def inside(hub, p):
    try:
        return (hub / p).resolve().is_relative_to(hub.resolve())
    except (OSError, ValueError):
        return False


def main():
    hub = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent / "hub-prototype"
    used = set()
    images = []  # (file, path)

    def img(rel, p):
        if isinstance(p, str) and p:
            images.append((rel, p))

    for d in hub.rglob("drafts"):
        if d.is_dir():
            err(d.relative_to(hub).as_posix(), "초안 폴더가 공개 폴더 안에 있음 (cms/drafts 로 옮길 것)")

    data = hub / "data"
    if not data.is_dir():
        err("data", "data 폴더가 없음")
    pair_posts = {}
    if data.is_dir():
        for t in sorted(data.rglob("*.tmp")):
            err(t.relative_to(hub).as_posix(), "저장하다 남은 임시 파일 (.tmp) — 지울 것")
    site_rel, site = load(hub, data / "site.json") if (data / "site.json").is_file() else ("data/site.json", None)
    if site is None and not (data / "site.json").is_file():
        err(site_rel, "파일이 없음")
    elif site is not None and need(site_rel, site, SITE_KEYS):
        for pid in site.get("pairs", []):
            if not ID_RE.match(str(pid)):
                err(site_rel, "페어 id 가 올바르지 않음 · %s" % pid)
            elif not (data / "pairs" / (str(pid) + ".json")).is_file():
                err(site_rel, "pairs 에 있는 %s 의 data/pairs/%s.json 이 없음" % (pid, pid))

    for path in sorted(data.rglob("*.json")):
        if path.name in ("site.json",) and path.parent == data:
            continue
        rel, obj = load(hub, path)
        if obj is None:
            continue
        if path.parent == data / "pairs":
            if not need(rel, obj, PAIR_KEYS):
                continue
            pair_posts[path.stem] = obj
            if bad_date(obj.get("since")):
                err(rel, "since 가 YYYY-MM-DD 날짜가 아님 · %r" % (obj.get("since"),))
            img(rel, obj.get("cover"))
            img(rel, obj.get("coverSrc"))  # 표지 원본 (관리 페이지가 다시 자를 때 쓴다)
            for ph in obj.get("photos") or []:
                if need(rel, ph, ["src"]):
                    img(rel, ph["src"])
                    if "gift" in ph and not isinstance(ph["gift"], bool):
                        err(rel, "photos 의 gift 는 true/false 여야 함 · %s" % ph.get("src"))
            prompts = obj.get("prompts")
            if prompts is not None and not isinstance(prompts, list):
                err(rel, "prompts 가 목록이 아님")
            seen = set()
            for q in prompts if isinstance(prompts, list) else []:
                if not need(rel, q, ["id", "title", "body"]):
                    continue
                if not ID_RE.match(str(q["id"])):
                    err(rel, "프롬프트 id 가 올바르지 않음 · %r" % (q["id"],))
                elif q["id"] in seen:
                    err(rel, "프롬프트 id 가 겹침 · %s" % q["id"])
                seen.add(q["id"])
                if not str(q["title"]).strip() or not str(q["body"]).strip():
                    err(rel, "프롬프트 제목이나 본문이 비어 있음 · %s" % q["id"])
                if q.get("date") not in (None, "") and bad_date(q.get("date")):
                    err(rel, "프롬프트 date 가 YYYY-MM-DD 날짜가 아님 · %r" % (q.get("date"),))
            talk = obj.get("talk")
            if isinstance(talk, dict):
                img(rel, talk.get("avatar"))
                img(rel, talk.get("avatarSrc"))  # 프로필 원본
                for old in ("avatarA", "avatarB"):  # 예전 키: 남아 있으면 그 경로도 확인 (관리 페이지가 저장할 때 avatar 로 옮긴다)
                    img(rel, talk.get(old))
                if talk.get("date") not in (None, "") and bad_date(talk.get("date")):
                    err(rel, "talk.date 가 YYYY-MM-DD 날짜가 아님 · %r" % (talk.get("date"),))
                lines = [l for l in talk.get("lines") or [] if isinstance(l, dict)]
                if lines and not any(l.get("who") == obj.get("a") for l in lines):
                    warnings.append("경고 · %s: 대화 줄 중 페소 a(%s) 의 줄이 없음 — 이름을 바꿨다면 대화의 이름도 확인" % (rel, obj.get("a")))
        elif path.parent.parent == data / "posts":
            if not need(rel, obj, POST_KEYS):
                continue
            if bad_date(obj.get("date")):
                err(rel, "date 가 YYYY-MM-DD 날짜가 아님 · %r" % (obj.get("date"),))
            for i, b in enumerate(obj.get("blocks") or []):
                if not isinstance(b, dict):
                    err(rel, "블록 %d 이 객체가 아님" % (i + 1))
                elif b.get("t") == "line":
                    es, ws = marker_problems(str(b.get("text", "")))
                    for pr in es:
                        err(rel, "줄 %d · %s" % (i + 1, pr))
                    for pr in ws:
                        warnings.append("경고 · %s: 줄 %d · %s" % (rel, i + 1, pr))
                elif b.get("t") == "image":
                    img(rel, b.get("src"))
                elif b.get("t") in ("code", "space", "rule"):
                    pass  # 코드 블록(글자 그대로) · 여백 · 구분선: 검사할 서식 없음
                else:
                    err(rel, "블록 %d 의 종류를 모름 · %r" % (i + 1, b.get("t")))

    # 페어 posts <-> data/posts 파일
    for pid, obj in pair_posts.items():
        ids = [p.get("id") for p in obj.get("posts") or [] if isinstance(p, dict)]
        for pid2 in ids:
            if not ID_RE.match(str(pid2)):
                err("data/pairs/%s.json" % pid, "글 id 가 올바르지 않음 · %s" % pid2)
                continue
            if not (data / "posts" / pid / (str(pid2) + ".json")).is_file():
                err("data/pairs/%s.json" % pid, "글 %s 의 파일 data/posts/%s/%s.json 이 없음" % (pid2, pid, pid2))
        pdir = data / "posts" / pid
        if pdir.is_dir():
            for f in pdir.glob("*.json"):
                if f.stem not in [str(i) for i in ids]:
                    err("data/posts/%s/%s" % (pid, f.name), "페어 %s 의 posts 목록에 없음" % pid)
    postsdir = data / "posts"
    if postsdir.is_dir():
        for d in postsdir.iterdir():
            if d.is_dir() and d.name not in pair_posts:
                err("data/posts/%s" % d.name, "해당 페어 파일이 없음")

    # 이미지 파일 존재
    for rel, p in images:
        if not inside(hub, p):
            err(rel, "이미지 경로가 공개 폴더 밖 · %s" % p)
            continue
        f = hub / p
        if not f.is_file():
            err(rel, "이미지 파일이 없음 · %s" % p)
        else:
            used.add(f.resolve())

    # media 크기 · 미사용
    media = hub / "media"
    have_sips = True
    if media.is_dir():
        for f in sorted(media.rglob("*")):
            if not f.is_file() or f.suffix.lower() not in IMG_EXT:
                continue
            rel = f.relative_to(hub).as_posix()
            if f.stat().st_size > MAX_BYTES:
                err(rel, "파일이 1.5MB 보다 큼 (%.1fMB)" % (f.stat().st_size / 1e6))
            if f.suffix.lower() in (".jpg", ".jpeg") and jpegmeta.has_meta(f.read_bytes()):
                err(rel, "메타데이터(AI 프롬프트·GPS 등)가 남아 있음 — python3 cms/jpegmeta.py hub-prototype/media 로 지우기")
            if have_sips:
                try:
                    pr = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(f)],
                                        capture_output=True, text=True, timeout=60)
                    dims = [int(x) for x in re.findall(r"pixel(?:Width|Height):\s*(\d+)", pr.stdout)]
                    if len(dims) == 2 and max(dims) > MAX_SIDE:
                        err(rel, "긴 변이 %dpx (최대 %d)" % (max(dims), MAX_SIDE))
                except (OSError, subprocess.TimeoutExpired):
                    have_sips = False
                    warnings.append("경고 · sips 가 없어 사진 크기(긴 변) 검사를 건너뜀")
            if f.resolve() not in used:
                warnings.append("경고 · %s: 어디서도 쓰지 않는 파일" % rel)

    for line in warnings + errors:
        print(line)
    if errors:
        print("실패 · 문제 %d건" % len(errors))
        return 1
    print("통과")
    return 0


if __name__ == "__main__":
    sys.exit(main())
