import http.client
import importlib.util
import json
import os
import shutil
import struct
import subprocess
import tempfile
import threading
import unittest
import urllib.parse
import zlib
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent


def load_dirty():
    """메타데이터가 든 시험용 JPEG 만들기 (test_jpegmeta 와 같은 것)"""
    import importlib.util
    spec = importlib.util.spec_from_file_location("test_jpegmeta", Path(__file__).with_name("test_jpegmeta.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.dirty


def load_server(root):
    os.environ["HUB_ROOT"] = str(root)
    spec = importlib.util.spec_from_file_location("hub_cms_server", REPO / "cms" / "server.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def png(w, h):
    raw = b"".join(b"\x00" + b"\x80\x40\x20" * w for _ in range(h))
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


class ServerTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.root = self.tmp / "문서 repo"
        (self.root / "hub-prototype" / "data" / "pairs").mkdir(parents=True)
        (self.root / "hub-prototype" / "media").mkdir()
        (self.root / "cms" / "drafts").mkdir(parents=True)
        (self.root / "hub-prototype" / "index.html").write_text("<h1>hub</h1>")
        (self.root / "cms" / "index.html").write_text("<h1>cms</h1>")
        (self.root / "cms" / "server.py").write_text("secret")
        for p in ("cloud9", "joy"):
            (self.root / "hub-prototype" / "data" / "pairs" / (p + ".json")).write_text(
                json.dumps({"id": p, "posts": []}))
        mod = load_server(self.root)
        self.srv = mod.make_server(0)
        self.port = self.srv.server_address[1]
        self.thread = threading.Thread(target=self.srv.serve_forever, daemon=True)
        self.thread.start()

    def tearDown(self):
        self.srv.shutdown()
        self.srv.server_close()
        shutil.rmtree(self.tmp, ignore_errors=True)

    def req(self, method, path, body=None, raw=False, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.port)
        data = body if isinstance(body, (bytes, type(None))) else json.dumps(body).encode()
        hdrs = {"X-Hub-CMS": "1"} if headers is None else headers
        c.request(method, path, body=data, headers=hdrs)
        r = c.getresponse()
        b = r.read()
        c.close()
        if raw:
            return r.status, b, r
        try:
            return r.status, json.loads(b), r
        except ValueError:
            return r.status, b, r

    def put(self, path, obj):
        return self.req("PUT", "/api/file?path=" + urllib.parse.quote(path),
                        json.dumps(obj, ensure_ascii=False).encode())

    def post(self, rel_pair, pid, title="제목", date="2026-12-01"):
        return {"id": pid, "title": title, "date": date, "public": False,
                "notice": False, "type": "text", "blocks": []}

    def test_put_get_roundtrip(self):
        obj = {"title": "안녕", "n": [1, 2]}
        s, _, _ = self.put("drafts/cloud9/p1.json", obj)
        self.assertEqual(s, 200)
        s, got, r = self.req("GET", "/api/file?path=drafts/cloud9/p1.json")
        self.assertEqual(got, obj)
        self.assertEqual(r.getheader("Cache-Control"), "no-store")
        text = (self.root / "cms/drafts/cloud9/p1.json").read_text(encoding="utf-8")
        self.assertIn("안녕", text)
        self.assertIn('\n  "title"', text)
        self.assertTrue(text.endswith("\n"))

    def test_put_invalid_json(self):
        s, _, _ = self.req("PUT", "/api/file?path=drafts/a.json", b"{nope")
        self.assertEqual(s, 400)

    def test_rejects_escape(self):
        for p in ("data/../../etc/x.json", "/tmp/x.json", "media/x.json", "data/a.txt",
                  "drafts/../../x.json", "data/%2e%2e/%2e%2e/x.json", "drafts/a\x00.json"):
            q = "/api/file?path=" + (p if "%" in p else urllib.parse.quote(p))
            for m in ("GET", "DELETE"):
                s, _, _ = self.req(m, q)
                self.assertEqual(s, 400, (m, p))
            s, _, _ = self.req("PUT", q, b"{}")
            self.assertEqual(s, 400, p)
        self.assertFalse((self.tmp / "x.json").exists())

    def test_rejects_symlink_escape(self):
        outside = self.tmp / "outside"
        outside.mkdir()
        (outside / "s.json").write_text("{}")
        os.symlink(outside, self.root / "cms" / "drafts" / "link")
        s, _, _ = self.req("GET", "/api/file?path=drafts/link/s.json")
        self.assertEqual(s, 400)
        s, _, _ = self.put("drafts/link/new.json", {})
        self.assertEqual(s, 400)
        self.assertFalse((outside / "new.json").exists())

    def test_list_and_delete(self):
        self.put("drafts/cloud9/p3.json", {})
        self.put("drafts/cloud9/p2.json", {})
        s, got, _ = self.req("GET", "/api/list?dir=drafts/cloud9")
        self.assertEqual(got, ["p2.json", "p3.json"])
        s, got, _ = self.req("GET", "/api/list?dir=drafts/joy")
        self.assertEqual((s, got), (200, []))
        s, _, _ = self.req("GET", "/api/list?dir=drafts/../..")
        self.assertEqual(s, 400)
        s, _, _ = self.req("DELETE", "/api/file?path=drafts/cloud9/p3.json")
        self.assertEqual(s, 200)
        s, _, _ = self.req("DELETE", "/api/file?path=drafts/cloud9/p3.json")
        self.assertEqual(s, 404)

    def pair(self, p):
        return json.loads((self.root / "hub-prototype/data/pairs" / (p + ".json")).read_text(encoding="utf-8"))

    def test_publish_moves_and_lists(self):
        self.put("drafts/cloud9/p1.json", self.post("cloud9", "p1", "하나", "2026-12-01"))
        self.put("drafts/cloud9/p2.json", self.post("cloud9", "p2", "둘", "2026-12-05"))
        s, _, _ = self.req("POST", "/api/publish", {"pair": "cloud9", "id": "p1"})
        self.assertEqual(s, 200)
        self.req("POST", "/api/publish", {"pair": "cloud9", "id": "p2"})
        pub = self.root / "hub-prototype/data/posts/cloud9/p1.json"
        self.assertTrue(pub.exists())
        self.assertTrue(json.loads(pub.read_text(encoding="utf-8"))["public"])
        self.assertFalse((self.root / "cms/drafts/cloud9/p1.json").exists())
        self.assertEqual([x["id"] for x in self.pair("cloud9")["posts"]], ["p2", "p1"])
        self.assertEqual(self.pair("cloud9")["posts"][1],
                         {"id": "p1", "title": "하나", "date": "2026-12-01"})
        # republish already-public with edited file: refreshes entry
        d = json.loads(pub.read_text(encoding="utf-8"))
        d["title"] = "바뀜"
        pub.write_text(json.dumps(d, ensure_ascii=False))
        s, _, _ = self.req("POST", "/api/publish", {"pair": "cloud9", "id": "p1"})
        self.assertEqual(s, 200)
        self.assertEqual(self.pair("cloud9")["posts"][1]["title"], "바뀜")
        self.assertEqual(len(self.pair("cloud9")["posts"]), 2)
        # unpublish
        s, _, _ = self.req("POST", "/api/unpublish", {"pair": "cloud9", "id": "p1"})
        self.assertEqual(s, 200)
        self.assertFalse(pub.exists())
        dr = json.loads((self.root / "cms/drafts/cloud9/p1.json").read_text(encoding="utf-8"))
        self.assertFalse(dr["public"])
        self.assertEqual([x["id"] for x in self.pair("cloud9")["posts"]], ["p2"])
        # already draft: no-op success
        s, _, _ = self.req("POST", "/api/unpublish", {"pair": "cloud9", "id": "p1"})
        self.assertEqual(s, 200)
        s, _, _ = self.req("POST", "/api/unpublish", {"pair": "cloud9", "id": "nope"})
        self.assertEqual(s, 404)
        s, _, _ = self.req("POST", "/api/publish", {"pair": "cloud9", "id": "nope"})
        self.assertEqual(s, 404)

    def test_publish_bad_ids(self):
        for body in ({"pair": "zzz", "id": "p1"}, {"pair": "cloud9", "id": "../x"},
                     {"pair": "../cloud9", "id": "p1"}, {"pair": "cloud9"}):
            s, _, _ = self.req("POST", "/api/publish", body)
            self.assertEqual(s, 400, body)

    def sips_width(self, p):
        out = subprocess.run(["sips", "-g", "pixelWidth", str(p)], capture_output=True, text=True).stdout
        return int(out.split(":")[-1])

    def test_media_resizes(self):
        s, got, _ = self.req("POST", "/api/media?pair=cloud9&name=" + urllib.parse.quote("내 사진 1.PNG"),
                             png(3000, 1000))
        self.assertEqual(s, 200, got)
        self.assertTrue(got["path"].startswith("media/cloud9/"))
        self.assertTrue(got["path"].endswith(".jpg"))
        f = self.root / "hub-prototype" / got["path"]
        self.assertEqual(self.sips_width(f), 2000)
        s, _, _ = self.req("DELETE", "/api/media?path=" + urllib.parse.quote(got["path"]))
        self.assertEqual(s, 200)
        self.assertFalse(f.exists())

    def test_media_small_not_enlarged_and_ascii_slug(self):
        s, got, _ = self.req("POST", "/api/media?pair=cloud9&name=" + urllib.parse.quote("My Photo.png"),
                             png(100, 50))
        self.assertEqual(s, 200, got)
        self.assertRegex(got["path"], r"^media/cloud9/my-photo-[0-9a-f]{6}\.jpg$")
        self.assertEqual(self.sips_width(self.root / "hub-prototype" / got["path"]), 100)
        s, got, _ = self.req("POST", "/api/media?pair=cloud9&name=" + urllib.parse.quote("사진 컷.PNG"),
                             png(100, 50))
        self.assertRegex(got["path"], r"^media/cloud9/img-[0-9a-f]{6}\.jpg$")

    def test_static_py_case_variants(self):
        for p in ("/cms/server.PY", "/cms/server.Py", "/cms/server.py"):
            self.assertEqual(self.req("GET", p, raw=True)[0], 404, p)

    def test_media_strips_metadata(self):
        dirty = load_dirty()
        s, got, _ = self.req("POST", "/api/media?pair=cloud9&name=a.jpg", dirty())
        self.assertEqual(s, 200, got)
        saved = (self.root / "hub-prototype" / got["path"]).read_bytes()
        self.assertNotIn(b"secret prompt", saved)
        self.assertNotIn(b"Exif", saved)

    def test_media_rejects_non_image(self):
        s, _, _ = self.req("POST", "/api/media?pair=cloud9&name=a.txt", b"hello not an image")
        self.assertEqual(s, 400)
        self.assertEqual(list((self.root / "hub-prototype/media").rglob("*.*")), [])
        s, _, _ = self.req("POST", "/api/media?pair=nope&name=a.png", png(10, 10))
        self.assertEqual(s, 400)
        s, _, _ = self.req("DELETE", "/api/media?path=media/../data/site.json")
        self.assertEqual(s, 400)

    def test_body_limit(self):
        c = http.client.HTTPConnection("127.0.0.1", self.port)
        c.putrequest("POST", "/api/media?pair=cloud9&name=a.png")
        c.putheader("X-Hub-CMS", "1")
        c.putheader("Content-Length", str(31 * 1024 * 1024))
        c.endheaders()
        self.assertEqual(c.getresponse().status, 413)
        c.close()

    def test_static(self):
        s, b, r = self.req("GET", "/", raw=True)
        self.assertEqual((s, b), (200, b"<h1>hub</h1>"))
        self.assertEqual(r.getheader("Cache-Control"), "no-store")
        s, b, _ = self.req("GET", "/cms/", raw=True)
        self.assertEqual(s, 200)
        self.assertEqual(self.req("GET", "/cms/ping")[1], {"ok": True})
        self.assertEqual(self.req("GET", "/cms/server.py", raw=True)[0], 404)
        self.assertEqual(self.req("GET", "/%2e%2e/cms/index.html", raw=True)[0], 404)

    def test_drafts_not_served_static(self):
        self.put("drafts/cloud9/p1.json", {})
        for p in ("/cms/drafts/cloud9/p1.json", "/cms/drafts/", "/cms/%64rafts/cloud9/p1.json",
                  "/cms/./drafts/cloud9/p1.json", "/cms/x/../drafts/cloud9/p1.json"):
            self.assertEqual(self.req("GET", p, raw=True)[0], 404, p)

    def test_api_rejects_foreign_host(self):
        for host in ("evil.example:%d" % self.port, "127.0.0.1:1", "localhost", ""):
            s, got, _ = self.req("GET", "/api/list?dir=data/pairs", headers={"Host": host})
            self.assertEqual(s, 403, host)
        s, got, _ = self.req("GET", "/api/list?dir=data/pairs", headers={"Host": "localhost:%d" % self.port})
        self.assertEqual(s, 200)

    def test_api_write_needs_header(self):
        s, _, _ = self.req("PUT", "/api/file?path=drafts/cloud9/x.json", {"a": 1}, headers={})
        self.assertEqual(s, 403)
        self.assertFalse((self.root / "cms/drafts/cloud9/x.json").exists())
        s, _, _ = self.req("POST", "/api/publish", {"pair": "cloud9", "id": "x"}, headers={})
        self.assertEqual(s, 403)
        s, _, _ = self.req("POST", "/api/media?pair=cloud9&name=a.png", png(10, 10), headers={})
        self.assertEqual(s, 403)
        s, _, _ = self.req("GET", "/api/list?dir=data/pairs", headers={})
        self.assertEqual(s, 200)

    def test_api_rejects_foreign_origin(self):
        s, _, _ = self.req("PUT", "/api/file?path=drafts/cloud9/x.json", {"a": 1},
                           headers={"X-Hub-CMS": "1", "Origin": "https://evil.example"})
        self.assertEqual(s, 403)
        s, _, _ = self.req("GET", "/api/list?dir=data/pairs", headers={"Origin": "null"})
        self.assertEqual(s, 403)
        s, _, _ = self.req("PUT", "/api/file?path=drafts/cloud9/x.json", {"a": 1},
                           headers={"X-Hub-CMS": "1", "Origin": "http://127.0.0.1:%d" % self.port})
        self.assertEqual(s, 200)

    def test_static_not_guarded(self):
        s, _, _ = self.req("GET", "/", raw=True, headers={"Host": "other:1"})
        self.assertEqual(s, 200)

    def test_binds_localhost(self):
        self.assertEqual(self.srv.server_address[0], "127.0.0.1")


if __name__ == "__main__":
    unittest.main()
