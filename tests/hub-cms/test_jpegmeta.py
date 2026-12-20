import importlib.util
import struct
import subprocess
import tempfile
import unittest
import zlib
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent.parent
spec = importlib.util.spec_from_file_location("jpegmeta", REPO / "cms" / "jpegmeta.py")
jm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(jm)


def png(w, h):
    raw = b"".join(b"\x00" + b"\x80\x40\x20" * w for _ in range(h))
    def chunk(t, d):
        c = struct.pack(">I", len(d)) + t + d
        return c + struct.pack(">I", zlib.crc32(t + d) & 0xFFFFFFFF)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(raw)) + chunk(b"IEND", b""))


def jpeg(w=40, h=20):
    with tempfile.TemporaryDirectory() as t:
        src, out = Path(t) / "a.png", Path(t) / "a.jpg"
        src.write_bytes(png(w, h))
        subprocess.run(["sips", "-s", "format", "jpeg", str(src), "--out", str(out)], capture_output=True, check=True)
        return out.read_bytes()


def seg(marker, body):
    return b"\xff" + bytes([marker]) + struct.pack(">H", len(body) + 2) + body


def exif(orientation, comment):
    """IFD0: Orientation, ExifIFD 포인터 → UserComment (AI 프롬프트가 들어가는 자리)"""
    uc = b"ASCII\x00\x00\x00" + comment
    ifd0 = struct.pack(">H", 2) + struct.pack(">HHIHH", 0x0112, 3, 1, orientation, 0) + \
        struct.pack(">HHII", 0x8769, 4, 1, 8 + 2 + 24 + 4) + struct.pack(">I", 0)
    sub = struct.pack(">H", 1) + struct.pack(">HHII", 0x9286, 7, len(uc), 8 + 2 + 24 + 4 + 2 + 12 + 4) + struct.pack(">I", 0)
    return seg(0xE1, b"Exif\x00\x00" + b"MM\x00\x2a" + struct.pack(">I", 8) + ifd0 + sub + uc)


def dirty(orientation=1):
    j = jpeg()
    return j[:2] + exif(orientation, b'{"prompt": "secret prompt"}') + \
        seg(0xE1, b"http://ns.adobe.com/xap/1.0/\x00<x:xmpmeta/>") + seg(0xED, b"Photoshop 3.0\x00x") + \
        seg(0xFE, b"made by tool") + seg(0xE2, b"ICC_PROFILE\x00\x01\x01fake") + j[2:]


class JpegMetaTest(unittest.TestCase):
    def test_strips_prompt_xmp_iptc_comment_keeps_icc_and_image(self):
        d = dirty()
        self.assertTrue(jm.has_meta(d))
        out = jm.strip(d)
        self.assertFalse(jm.has_meta(out))
        for s in (b"secret prompt", b"xmpmeta", b"Photoshop", b"made by tool", b"Exif"):
            self.assertNotIn(s, out)
        self.assertIn(b"ICC_PROFILE", out)
        self.assertTrue(out.endswith(jpeg()[-200:]))  # 그림 데이터는 그대로
        self.assertEqual(jm.strip(out), out)

    def test_keeps_only_orientation_when_rotated(self):
        out = jm.strip(dirty(6))
        self.assertNotIn(b"secret prompt", out)
        app1 = [s for m, s in jm._segments(out)[0] if m == 0xE1]
        self.assertEqual(len(app1), 1)
        self.assertEqual(jm._orientation(app1[0]), 6)
        self.assertFalse(jm.has_meta(out) and b"secret" in out)

    def test_non_jpeg_untouched(self):
        for d in (b"", b"\xff\xd8\xff\xd9", png(2, 2), b"\xff\xd8\xff\xe1\x00"):
            self.assertEqual(jm.strip(d), d)
            self.assertFalse(jm.has_meta(d))


if __name__ == "__main__":
    unittest.main()
