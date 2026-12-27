import json
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent


def load_dirty():
    """메타데이터가 든 시험용 JPEG 만들기 (test_jpegmeta 와 같은 것)"""
    import importlib.util
    spec = importlib.util.spec_from_file_location("test_jpegmeta", Path(__file__).with_name("test_jpegmeta.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.dirty
CHECK = REPO / "cms" / "check.py"


def write(p, obj):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(obj, ensure_ascii=False), encoding="utf-8")


class CheckTest(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, True)
        self.hub = self.tmp / "hub-prototype"
        d = self.hub / "data"
        write(d / "site.json", {"pairs": ["p1"], "about": {"name": "x"}, "type": {}})
        write(d / "pairs" / "p1.json", {
            "id": "p1", "name": "P", "a": "A", "b": "B", "owner": "o", "since": "2026-01-01",
            "grad": ["#000000", "#ffffff"], "pal": [], "rel": "", "radio": [],
            "cover": "media/p1/c.jpg",
            "photos": [{"src": "media/p1/c.jpg", "by": "@o"}],
            "posts": [{"id": "a1", "title": "T", "date": "2026-01-02"}],
            "talk": {"status": "", "date": "", "avatar": "",
                     "lines": [{"who": "A", "text": "hi"}, {"who": "B", "text": "yo"}]},
        })
        self.post = {"id": "a1", "title": "T", "date": "2026-01-02",
                     "public": True, "notice": False, "type": "",
                     "blocks": [{"t": "line", "who": "A", "text": "**굵게** ok"},
                                {"t": "image", "src": "media/p1/c.jpg", "alt": ""}]}
        write(d / "posts" / "p1" / "a1.json", self.post)
        m = self.hub / "media" / "p1"
        m.mkdir(parents=True)
        (m / "c.jpg").write_bytes(b"\xff\xd8\xff\xd9")

    def run_check(self):
        r = subprocess.run(["python3", str(CHECK), str(self.hub)], capture_output=True, text=True)
        return r.returncode, r.stdout + r.stderr

    def test_ok(self):
        code, out = self.run_check()
        self.assertEqual(code, 0, out)

    def test_metadata_left_is_error(self):
        dirty = load_dirty()
        (self.hub / "media" / "p1" / "c.jpg").write_bytes(dirty())
        code, out = self.run_check()
        self.assertEqual(code, 1)
        self.assertIn("메타데이터", out)

    def test_missing_cover(self):
        (self.hub / "media" / "p1" / "c.jpg").unlink()
        code, out = self.run_check()
        self.assertEqual(code, 1)
        self.assertIn("media/p1/c.jpg", out)

    def test_unpaired_bold(self):
        self.post["blocks"][0]["text"] = "**굵게"
        write(self.hub / "data" / "posts" / "p1" / "a1.json", self.post)
        code, out = self.run_check()
        self.assertEqual(code, 1)
        self.assertIn("a1.json", out)

    def set_text(self, t):
        self.post["blocks"][0]["text"] = t
        write(self.hub / "data" / "posts" / "p1" / "a1.json", self.post)

    def test_literal_markers_only_warn(self):
        self.set_text("5*3 은 15 그래~~ a == b a ++ b")
        code, out = self.run_check()
        self.assertEqual(code, 0, out)
        self.assertIn("경고 · ", out)

    def test_stray_bold_still_error(self):
        self.set_text("5*3 그리고 **굵게")
        self.assertEqual(self.run_check()[0], 1)

    def test_cover_outside_hub(self):
        d = self.hub / "data" / "pairs" / "p1.json"
        o = json.loads(d.read_text(encoding="utf-8"))
        o["cover"] = "../secret.jpg"
        write(d, o)
        code, out = self.run_check()
        self.assertEqual(code, 1)
        self.assertIn("../secret.jpg", out)

    def test_missing_data_dir(self):
        shutil.rmtree(self.hub / "data")
        self.assertEqual(self.run_check()[0], 1)

    def test_unpaired_color(self):
        self.post["blocks"][0]["text"] = "[#FF0000]빨강"
        write(self.hub / "data" / "posts" / "p1" / "a1.json", self.post)
        self.assertEqual(self.run_check()[0], 1)

    def test_unused_media_warns(self):
        (self.hub / "media" / "p1" / "extra.jpg").write_bytes(b"\xff\xd8\xff\xd9")
        code, out = self.run_check()
        self.assertEqual(code, 0, out)
        self.assertIn("경고 · ", out)
        self.assertIn("extra.jpg", out)

    def test_bad_json(self):
        (self.hub / "data" / "pairs" / "p1.json").write_text("{", encoding="utf-8")
        self.assertEqual(self.run_check()[0], 1)

    def test_pair_post_mismatch(self):
        (self.hub / "data" / "posts" / "p1" / "a1.json").unlink()
        code, out = self.run_check()
        self.assertEqual(code, 1)
        self.assertIn("a1", out)

    def pair(self, **kw):
        p = self.hub / "data" / "pairs" / "p1.json"
        o = json.loads(p.read_text(encoding="utf-8"))
        for k, v in kw.items():
            if v is None:
                o.pop(k, None)
            else:
                o[k] = v
        write(p, o)
        return o

    def test_ok_has_no_warning(self):
        code, out = self.run_check()
        self.assertEqual(code, 0, out)
        self.assertNotIn("경고", out)

    def test_since_required_and_valid(self):
        for v in (None, "", "2026-13-01", "2026/01/01"):
            self.setUp()
            self.pair(since=v)
            code, out = self.run_check()
            self.assertEqual(code, 1, (v, out))
            self.assertIn("since", out)

    def test_pair_keys_required(self):
        for k in ("pal", "grad", "radio"):
            self.setUp()
            self.pair(**{k: None})
            code, out = self.run_check()
            self.assertEqual(code, 1, k)
            self.assertIn(k, out)

    def test_talk_date(self):
        o = self.pair()
        o["talk"]["date"] = "어제"
        write(self.hub / "data" / "pairs" / "p1.json", o)
        self.assertEqual(self.run_check()[0], 1)
        o["talk"]["date"] = "2026-12-16"
        write(self.hub / "data" / "pairs" / "p1.json", o)
        self.assertEqual(self.run_check()[0], 0)

    def test_code_block_and_inline_code_skip_markers(self):
        self.post["blocks"].append({"t": "code", "text": "a ** b\n[#FF0000] **"})
        self.set_text("`**` 는 굵게 기호")
        code, out = self.run_check()
        self.assertEqual(code, 0, out)

    def test_space_and_rule_ok(self):
        self.post["blocks"] += [{"t": "space"}, {"t": "rule"}]
        write(self.hub / "data" / "posts" / "p1" / "a1.json", self.post)
        code, out = self.run_check()
        self.assertEqual(code, 0, out)

    def test_unknown_block_kind_is_error(self):
        self.post["blocks"].append({"t": "video", "src": "x"})
        write(self.hub / "data" / "posts" / "p1" / "a1.json", self.post)
        code, out = self.run_check()
        self.assertEqual(code, 1, out)
        self.assertIn("종류", out)

    def test_unpaired_small_warns(self):
        self.set_text("<small>작게")
        code, out = self.run_check()
        self.assertEqual(code, 0, out)
        self.assertIn("small", out)

    def test_post_date_and_kind(self):
        for k, v in (("date", ""), ("date", "2026-02-30")):
            self.setUp()
            post = dict(self.post, **{k: v})
            write(self.hub / "data" / "posts" / "p1" / "a1.json", post)
            code, out = self.run_check()
            self.assertEqual(code, 1, (k, v, out))
            self.assertIn(k, out)
        # 예전 kind 값이 남아 있어도 검사는 무시한다
        for kind in ("로그", "일상", ""):
            write(self.hub / "data" / "posts" / "p1" / "a1.json", dict(self.post, kind=kind))
            self.assertEqual(self.run_check()[0], 0, kind)

    def test_no_a_lines_warns(self):
        # 대화의 오른쪽("나")은 페소 a. a 의 줄이 하나도 없으면 경고 (b 만 바뀐 건 괜찮다)
        self.pair(b="Bee")
        code, out = self.run_check()
        self.assertEqual(code, 0, out)
        self.assertNotIn("경고", out)
        self.pair(a="Ay")
        code, out = self.run_check()
        self.assertEqual(code, 0, out)
        self.assertIn("경고 · ", out)
        self.assertIn("Ay", out)

    def test_talk_avatar_path_checked(self):
        o = self.pair()
        o["talk"]["avatar"] = "media/p1/nope.jpg"
        write(self.hub / "data" / "pairs" / "p1.json", o)
        code, out = self.run_check()
        self.assertEqual(code, 1, out)
        self.assertIn("nope.jpg", out)

    def test_tmp_file_error(self):
        (self.hub / "data" / "pairs" / "p1.json.tmp").write_text("{}", encoding="utf-8")
        code, out = self.run_check()
        self.assertEqual(code, 1)
        self.assertIn(".tmp", out)

    def test_draft_inside_hub(self):
        write(self.hub / "drafts" / "p1" / "z.json", {})
        self.assertEqual(self.run_check()[0], 1)


if __name__ == "__main__":
    unittest.main()
