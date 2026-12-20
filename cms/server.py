#!/usr/bin/env python3
"""Local-only save server for the hub CMS (127.0.0.1, Python 3.9 stdlib only)."""

import hashlib
import json
import mimetypes
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import jpegmeta  # noqa: E402  (같은 cms 폴더)

ROOT = Path(os.environ.get("HUB_ROOT") or Path(__file__).resolve().parent.parent)
HUB = ROOT / "hub-prototype"
CMS = ROOT / "cms"
MAX_BODY = 30 * 1024 * 1024
ID_RE = re.compile(r"^[A-Za-z0-9_-]+$")
LOCK = threading.Lock()


class HttpError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


def _inside(path, base):
    base = base.resolve()
    try:
        path.resolve().relative_to(base)
        return True
    except ValueError:
        return False


def resolve(kind, rel):
    """Map a client-supplied relative path to a Path inside an allowed root.

    kind: 'file' (data/*.json or drafts/*.json), 'dir' (data/... or drafts/...),
    'media' (media/...). Raises ValueError for anything outside.
    """
    if not isinstance(rel, str) or not rel or "\x00" in rel or "\\" in rel:
        raise ValueError("bad path")
    if rel.startswith("/") or re.match(r"^[A-Za-z]:", rel):
        raise ValueError("absolute path")
    parts = rel.split("/")
    if any(p in ("", ".", "..") for p in parts):
        raise ValueError("bad path segment")
    head, rest = parts[0], parts[1:]
    if kind in ("file", "dir"):
        base = {"data": HUB / "data", "drafts": CMS / "drafts"}.get(head)
        if base is None or not rest:
            raise ValueError("path not allowed")
        if kind == "file" and not rest[-1].endswith(".json"):
            raise ValueError("only .json files")
    elif kind == "media":
        base = HUB / "media"
        if head != "media" or not rest:
            raise ValueError("path not allowed")
    else:
        raise ValueError("bad kind")
    target = base.joinpath(*rest)
    if not _inside(target, base):
        raise ValueError("path escapes root")
    return target


def write_json(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(obj, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, path)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def pair_path(pair):
    if not isinstance(pair, str) or not ID_RE.match(pair):
        raise HttpError(400, "bad pair")
    p = HUB / "data" / "pairs" / (pair + ".json")
    if not p.is_file():
        raise HttpError(400, "unknown pair")
    return p


def check_id(pid):
    if not isinstance(pid, str) or not ID_RE.match(pid):
        raise HttpError(400, "bad id")
    return pid


def summary(post):
    return {k: post.get(k) for k in ("id", "title", "date")}


def set_pair_posts(pair_file, entry, remove_id=None):
    data = read_json(pair_file)
    posts = [p for p in data.get("posts", []) if p.get("id") not in (remove_id, entry["id"] if entry else None)]
    if entry:
        posts.append(entry)
    posts.sort(key=lambda p: str(p.get("id", "")))
    posts.sort(key=lambda p: str(p.get("date", "")), reverse=True)
    data["posts"] = posts
    write_json(pair_file, data)


def do_publish(pair, pid):
    pf = pair_path(pair)
    check_id(pid)
    draft = CMS / "drafts" / pair / (pid + ".json")
    pub = HUB / "data" / "posts" / pair / (pid + ".json")
    if draft.is_file():
        post = read_json(draft)
        post["public"] = True
        write_json(pub, post)
        draft.unlink()
    elif pub.is_file():
        post = read_json(pub)
    else:
        raise HttpError(404, "no such post")
    set_pair_posts(pf, summary(post))


def do_unpublish(pair, pid):
    pf = pair_path(pair)
    check_id(pid)
    draft = CMS / "drafts" / pair / (pid + ".json")
    pub = HUB / "data" / "posts" / pair / (pid + ".json")
    if pub.is_file():
        post = read_json(pub)
        post["public"] = False
        write_json(draft, post)
        pub.unlink()
        set_pair_posts(pf, None, remove_id=pid)
    elif draft.is_file():
        set_pair_posts(pf, None, remove_id=pid)
    else:
        raise HttpError(404, "no such post")


def slugify(name):
    stem = Path(name).stem.lower()
    slug = re.sub(r"[^a-z0-9]+", "-", stem).strip("-")
    return slug[:40] or "img"


def do_media(pair, name, data):
    pair_path(pair)
    if not data:
        raise HttpError(400, "empty upload")
    suffix = Path(name).suffix.lower()
    if not re.match(r"^\.[a-z0-9]{1,5}$", suffix):
        suffix = ""
    tmpdir = Path(tempfile.mkdtemp(prefix="hubcms-"))
    try:
        src = tmpdir / ("in" + suffix)
        out = tmpdir / "out.jpg"
        src.write_bytes(data)
        try:
            probe = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", str(src)],
                                   capture_output=True, text=True, timeout=60)
            dims = [int(x) for x in re.findall(r"pixel(?:Width|Height):\s*(\d+)", probe.stdout)]
            if probe.returncode != 0 or len(dims) != 2:
                raise HttpError(400, "not an image")
            cmd = ["sips", "-s", "format", "jpeg", "-s", "formatOptions", "82"]
            if max(dims) > 2000:
                cmd += ["-Z", "2000"]
            r = subprocess.run(cmd + [str(src), "--out", str(out)], capture_output=True, timeout=120)
        except (OSError, subprocess.TimeoutExpired):
            raise HttpError(500, "image conversion unavailable")
        if r.returncode != 0 or not out.is_file() or out.stat().st_size == 0:
            raise HttpError(400, "not an image")
        # 메타데이터(AI 프롬프트·GPS·카메라 정보 등)는 공개 사이트에 올리지 않는다
        out.write_bytes(jpegmeta.strip(out.read_bytes()))
        digest = hashlib.sha1(out.read_bytes()).hexdigest()[:6]
        rel = "media/%s/%s-%s.jpg" % (pair, slugify(name), digest)
        dest = resolve("media", rel)
        with LOCK:  # only the final move into media/ is serialized; sips runs unlocked
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(out), str(dest))
        return {"path": rel}
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)


class Handler(BaseHTTPRequestHandler):
    server_version = "HubCMS"

    def log_message(self, fmt, *args):
        pass

    # -- plumbing
    def send_bytes(self, status, body, ctype):
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_json(self, status, obj):
        self.send_bytes(status, json.dumps(obj, ensure_ascii=False).encode("utf-8"),
                        "application/json; charset=utf-8")

    def read_body(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            raise HttpError(400, "bad Content-Length")
        if n < 0:
            raise HttpError(400, "bad Content-Length")
        if n > MAX_BODY:
            self.close_connection = True
            raise HttpError(413, "body too large")
        return self.rfile.read(n)

    def read_json_body(self):
        try:
            return json.loads(self.read_body().decode("utf-8"))
        except (ValueError, UnicodeDecodeError):
            raise HttpError(400, "invalid JSON")

    def dispatch(self):
        try:
            url = urlsplit(self.path)
            q = {k: v[0] for k, v in parse_qs(url.query, keep_blank_values=True).items()}
            path = url.path
            if path.startswith("/api/"):
                self.api(path, q)
            elif self.command in ("GET", "HEAD"):
                self.static(path)
            else:
                raise HttpError(405, "method not allowed")
        except HttpError as e:
            if e.status == 403:
                self.close_connection = True  # the body was not read; don't reuse the connection
            self.send_json(e.status, {"error": e.message})
        except Exception as e:  # keep the server alive
            self.send_json(500, {"error": "server error: %s" % e})

    do_GET = do_PUT = do_POST = do_DELETE = do_HEAD = dispatch

    # -- api
    def guard(self):
        """Refuse cross-site and DNS-rebinding requests to the save API."""
        port = self.server.server_address[1]
        allowed = ("127.0.0.1:%d" % port, "localhost:%d" % port)
        if (self.headers.get("Host") or "").lower() not in allowed:
            raise HttpError(403, "forbidden host")
        origin = self.headers.get("Origin")
        if origin is not None and origin.lower() not in tuple("http://" + a for a in allowed):
            raise HttpError(403, "forbidden origin")
        if self.command not in ("GET", "HEAD") and self.headers.get("X-Hub-CMS") != "1":
            raise HttpError(403, "missing X-Hub-CMS header")

    def api(self, path, q):
        self.guard()
        m = self.command

        def rp(kind, key):
            try:
                return resolve(kind, q.get(key, ""))
            except ValueError as e:
                raise HttpError(400, str(e))

        if path == "/api/file":
            if m == "GET":
                f = rp("file", "path")
                if not f.is_file():
                    raise HttpError(404, "not found")
                return self.send_bytes(200, f.read_bytes(), "application/json; charset=utf-8")
            if m == "PUT":
                f = rp("file", "path")
                body = self.read_json_body()
                with LOCK:
                    write_json(f, body)
                return self.send_json(200, {"ok": True})
            if m == "DELETE":
                f = rp("file", "path")
                if not f.is_file():
                    raise HttpError(404, "not found")
                with LOCK:
                    f.unlink()
                return self.send_json(200, {"ok": True})
        elif path == "/api/list" and m == "GET":
            d = rp("dir", "dir")
            names = sorted(p.name for p in d.iterdir() if p.is_file() and p.suffix == ".json") if d.is_dir() else []
            return self.send_json(200, names)
        elif path == "/api/media":
            if m == "POST":
                data = self.read_body()
                return self.send_json(200, do_media(q.get("pair", ""), q.get("name", ""), data))
            if m == "DELETE":
                f = rp("media", "path")
                if not f.is_file():
                    raise HttpError(404, "not found")
                with LOCK:
                    f.unlink()
                return self.send_json(200, {"ok": True})
        elif path in ("/api/publish", "/api/unpublish") and m == "POST":
            body = self.read_json_body()
            if not isinstance(body, dict):
                raise HttpError(400, "invalid body")
            fn = do_publish if path == "/api/publish" else do_unpublish
            with LOCK:
                fn(body.get("pair"), body.get("id"))
            return self.send_json(200, {"ok": True})
        else:
            raise HttpError(404, "no such endpoint")
        raise HttpError(405, "method not allowed")

    # -- static
    def static(self, raw_path):
        path = unquote(raw_path)
        if "\x00" in path or "\\" in path:
            raise HttpError(404, "not found")
        if path == "/cms/ping":
            return self.send_json(200, {"ok": True})
        segs = [s for s in path.split("/")[1:]]
        if any(s in (".", "..") for s in segs):
            raise HttpError(404, "not found")
        if path == "/cms" or path.startswith("/cms/"):
            base, rest = CMS, segs[1:]
            if rest and rest[0].casefold() == "drafts":
                raise HttpError(404, "not found")
        else:
            base, rest = HUB, segs
        rest = [s for s in rest if s != ""] if rest and rest[-1] == "" else rest
        target = base.joinpath(*rest) if rest else base
        if target.is_dir():
            target = target / "index.html"
        try:
            real = target.resolve()
            rel = real.relative_to(base.resolve())
        except (ValueError, OSError):
            raise HttpError(404, "not found")
        if base == CMS and (rel.parts[:1] and rel.parts[0].casefold() == "drafts"):
            raise HttpError(404, "not found")
        if not real.is_file() or real.suffix.lower() in (".py", ".pyc"):
            raise HttpError(404, "not found")
        ctype = mimetypes.guess_type(real.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/json", "application/javascript"):
            ctype += "; charset=utf-8"
        self.send_bytes(200, real.read_bytes(), ctype)


def make_server(port=8765):
    return ThreadingHTTPServer(("127.0.0.1", port), Handler)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    make_server(port).serve_forever()
