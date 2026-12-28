import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "cms"))
import build_static as B  # noqa: E402


class BuildStatic(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.out = Path(self.tmp.name) / "hub"

    def test_has_everything_the_hub_calls(self):
        B.build(self.out)
        text = (self.out / B.PACK).read_text(encoding="utf-8")
        pack = json.loads(text[len("window.HUB_FILES="):].rstrip().rstrip(";"))
        for pid in pack["data/site.json"]["pairs"]:
            pair = pack["data/pairs/%s.json" % pid]
            self.assertTrue(pack[pair["cover"]].startswith("data:image/"))
            for po in pair["posts"]:
                self.assertIn("data/posts/%s/%s.json" % (pid, po["id"]), pack)
        for f in B.media(pack):
            self.assertTrue((self.out / f).is_file(), f)
        self.assertNotIn("avatarSrc", text)
        page = (self.out / "index.html").read_text(encoding="utf-8")
        self.assertLess(page.index(B.PACK), page.index("ds/hub-data.js"))  # 묶음을 먼저 읽어야 쓴다
        self.assertFalse((self.out / "tools").exists())

    def test_rebuild_replaces_only_its_own_folder(self):
        B.build(self.out)
        (self.out / "old.txt").write_text("x")
        B.build(self.out)
        self.assertFalse((self.out / "old.txt").exists())
        mine = Path(self.tmp.name) / "mine"
        mine.mkdir()
        (mine / "keep.txt").write_text("x")
        with self.assertRaises(SystemExit):
            B.build(mine)
        self.assertTrue((mine / "keep.txt").exists())
        with self.assertRaises(SystemExit):
            B.build(B.HUB / "x")


if __name__ == "__main__":
    unittest.main()
