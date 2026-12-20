#!/usr/bin/env python3
"""JPEG 메타데이터 지우기. 그림은 다시 압축하지 않고 메타데이터 조각만 뺀다 (화질 그대로).

지우는 것: EXIF(AI 프롬프트·카메라·GPS·날짜), XMP, 포토샵/IPTC, 주석, 그 밖의 APP 조각.
남기는 것: JFIF(APP0), 색 프로필(ICC, APP2), Adobe 색 정보(APP14) — 색이 바뀌지 않게.
사진 방향(Orientation)이 1 이 아니면 그 값 하나만 든 작은 EXIF 를 다시 넣는다 (폰 사진이 눕지 않게).

usage: python3 cms/jpegmeta.py <폴더나 파일>...   # 메타데이터가 있는 JPEG 를 그 자리에서 정리
"""
import struct
import sys
from pathlib import Path

KEEP_APP = {0xE0, 0xE2, 0xEE}  # JFIF, ICC, Adobe


def _segments(data):
    """(marker, 조각 전체 bytes) 를 SOS 직전까지. JPEG 가 아니거나 깨졌으면 None."""
    if data[:2] != b"\xff\xd8":
        return None
    i, out = 2, []
    while i + 4 <= len(data):
        if data[i] != 0xFF:
            return None
        m = data[i + 1]
        if m == 0xFF:  # 채움 바이트
            i += 1
            continue
        if m == 0xDA:  # SOS: 여기부터는 그림 데이터
            return out, i
        if m == 0xD9 or 0xD0 <= m <= 0xD7 or m == 0x01:  # 길이 없는 표식: 그림 데이터 전에 나오면 이상한 파일
            return None
        n = struct.unpack(">H", data[i + 2:i + 4])[0]
        out.append((m, data[i:i + 2 + n]))
        i += 2 + n
    return None


def _orientation(app1):
    body = app1[4:]
    if not body.startswith(b"Exif\x00\x00"):
        return 1
    t = body[6:]
    try:
        e = "<" if t[:2] == b"II" else ">"
        off = struct.unpack(e + "I", t[4:8])[0]
        cnt = struct.unpack(e + "H", t[off:off + 2])[0]
        for k in range(cnt):
            p = off + 2 + 12 * k
            tag, typ = struct.unpack(e + "HH", t[p:p + 4])
            if tag == 0x0112 and typ == 3:
                return struct.unpack(e + "H", t[p + 8:p + 10])[0]
    except (struct.error, IndexError):
        pass
    return 1


def _orientation_app1(o):
    tiff = b"MM\x00\x2a" + struct.pack(">I", 8) + struct.pack(">H", 1) + \
        struct.pack(">HHIHH", 0x0112, 3, 1, o, 0) + struct.pack(">I", 0)
    body = b"Exif\x00\x00" + tiff
    return b"\xff\xe1" + struct.pack(">H", len(body) + 2) + body


def is_meta(m):
    return (0xE0 <= m <= 0xEF and m not in KEEP_APP) or m == 0xFE


def has_meta(data):
    """지울 메타데이터가 있으면 True. JPEG 가 아니면 False."""
    seg = _segments(data)
    return bool(seg) and any(is_meta(m) for m, _ in seg[0])


def strip(data):
    """메타데이터를 뺀 JPEG bytes. JPEG 가 아니거나 읽을 수 없으면 그대로 돌려준다."""
    seg = _segments(data)
    if not seg:
        return data
    parts, sos = seg
    o = max([_orientation(s) for m, s in parts if m == 0xE1] or [1])
    head = [s for m, s in parts if not is_meta(m)]
    if o != 1:
        head.insert(1 if head and head[0][1] == 0xE0 else 0, _orientation_app1(o))
    return b"\xff\xd8" + b"".join(head) + data[sos:]


def main(args):
    files = []
    for a in args:
        p = Path(a)
        files += sorted(x for x in p.rglob("*") if x.suffix.lower() in (".jpg", ".jpeg")) if p.is_dir() else [p]
    n = 0
    for f in files:
        d = f.read_bytes()
        if has_meta(d):
            f.write_bytes(strip(d))
            n += 1
            print("정리 · %s" % f)
    print("메타데이터 지움: %d / %d 개" % (n, len(files)))


if __name__ == "__main__":
    main(sys.argv[1:] or ["hub-prototype/media"])
