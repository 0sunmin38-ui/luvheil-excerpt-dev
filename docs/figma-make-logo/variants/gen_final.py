"""오천원 로고 생성기 — 최종본 두 개만 만든다.

    f2-apple-bang-compact.svg : 오천원주면 [사과]! / 발췌해주는   (넓은 화면, 상단바 아래로 넘쳐 띄움)
    f2-apple-bang-mini.svg    : [사과]!                            (모바일 폭)

앱 index.html 의 .brand 안에 두 SVG 를 그대로 붙여 쓴다. 고치면 이 파일을 돌려 다시 만들고 붙여 넣는다.
    python3 -I gen_final.py <출력 폴더>
"""
import sys, os, math

DG = '#00592B'   # 진초록 — 오천원, 장식
LG = '#5FA04E'   # 연두 — 주면·발췌해주는·!, 사과 테두리·잎
CR = '#F4F0C6'   # 사과 속살 크림
BR = '#7A4A2E'   # 꼭지·씨

# 큰 글자 '오천원' (t4 손맛 글씨, 천의 ㅅ 은 고리). 글자 상자 약 26x30, 원점은 글자 왼쪽 위
BIG = {'오': ['M12.5 3.2c-5.2-.4-8.6 3-8.5 7.3.1 4.3 3.6 7 8 6.9 4.6-.1 7.6-3.2 7.4-7.3C19.2 6 16.6 3.5 12.5 3.2Z',
       'M12 18.5q.3 3.6.1 7',
       'M1.8 26.6q10.5-1.3 21.6-.4'],
 '원': ['M9.6 2.2c-3.4-.1-5.4 1.9-5.3 4.6.1 2.6 2.3 4.3 5.1 4.2 2.9-.1 4.8-2 4.7-4.6-.1-2.4-1.8-4.1-4.5-4.2Z',
       'M1.6 15.4q7.5-1.1 14.8-.2',
       'M9.2 15.6q.4 2.6.1 5.4',
       'M22.2 1.4q.6 10.2 0 21',
       'M17.4 11.8q2.2.4 4.6 0',
       'M5.2 23.2q-.2 4.4.5 7q8.3.7 17.3-.5'],
 '천': ['M8.6 2.4q1 1.4 1.4 3.1',
       'M2.6 8.4q6.6-.9 12.6-.3',
       'M9.4 9C6 12.4.4 17.2 2.4 20.2 4.4 23 10.4 18.8 10 13.2c1.8 3.6 4 5.6 6.6 6.2',
       'M21.8 1.8q.5 9.6.1 19.8',
       'M16.8 11.6q2.4.2 4.8-.2',
       'M5.4 23.6q-.4 3.4.4 5.8q8 .6 17-.6']}

# 작은 글자: 꺾은선 점 목록(그릴 때 살짝 휘게), ('c', cx, cy, r) 동그라미, ('p', d) 경로 그대로
HAND = {'!': [[(10.6, 2), (11.6, 19)], [(11.4, 26.6), (11.6, 26.8)]],
 '는': [[(4, 2), (4.2, 10.4), (20.4, 10)], [(1, 17.4), (23, 17)], [(4, 21), (4.4, 28.4), (21.4, 28)]],
 '면': [[(2.4, 3), (2.2, 13.6), (12.4, 13.4), (12.2, 2.8), (2.4, 3)],
       [(20.4, 1), (20.6, 22)],
       [(15.4, 7.2), (20.2, 7)],
       [(15.4, 13.2), (20.2, 13)],
       [(4.4, 19), (4.6, 28.4), (21.6, 28)]],
 '발': [[(3, 2), (3, 12), (11, 12), (11, 2)],
       [(3, 7), (11, 7)],
       [(18, 1), (18, 17)],
       [(18, 8.5), (22, 8.5)],
       ('p', 'M4 19.6Q19 17.6 18.6 21.4 18.2 24 11 24.2 19.4 24.4 19 27.4 18.4 30 4.4 29')],
 '주': [[(4, 3.2), (19.6, 2.8)],
       ('p', 'M12 3.8C9 7 4 11 5.6 13c1.8 2.2 5.6-2.6 6.4-6.6 1.6 3 4.6 5.6 8.4 6.2'),
       [(1, 18.4), (23, 17.8)],
       [(12, 18.4), (12.4, 28.6)]],
 '췌': [[(6, 1), (7.4, 3.2)],
       [(2, 5.4), (11.5, 5)],
       [(7, 6), (2.4, 12)],
       [(7, 7.6), (11.4, 11.4)],
       [(1, 15.6), (13, 15)],
       [(7, 15.4), (7.2, 23)],
       [(13.6, 12.6), (16, 12.4)],
       [(16, 3), (16.2, 24.5)],
       [(22, 1), (22.2, 28.5)]],
 '해': [[(6.4, 1), (7.8, 3)],
       [(2, 5.6), (12.4, 5.2)],
       ('c', 7.2, 12.6, 4.4),
       [(16.2, 2), (16, 26.5)],
       [(16.4, 13), (19.6, 12.8)],
       [(22, 1), (22.4, 28.5)]]}


def star(cx, cy, r, fill, rot=0, sk=.45):
    import math
    pts = []
    for k in range(10):
        a = math.radians(rot - 90 + k * 36)
        rr = r if k % 2 == 0 else r * sk
        # 손그림처럼 꼭짓점마다 조금씩 어긋나게
        rr *= (1, .93, 1.08, .96, .9, 1.05, 1.02, .94, .97, 1.04)[k]
        pts.append(f'{cx + rr * math.cos(a):.1f} {cy + rr * math.sin(a):.1f}')
    return f'<path d="M{" L".join(pts)}Z" fill="{fill}" stroke="{fill}" stroke-width=".8" stroke-linejoin="round"/>'


def apple(cx, cy, w, h, seeds=True):
    sx, sy = w / 40, h / 36
    T = f'translate({cx} {cy}) scale({sx:.3f} {sy:.3f}) translate(-20 -18)'
    return (f'<g transform="{T}">'
            # 반 자른 사과: 꼭지 쪽이 살짝 파이고 아래는 둥근 손그림 윤곽
            '<path d="M20 5.2c-4-2.6-11.8-2.4-15.6 3.6C.6 15 1.8 25 8.4 30.6c4.4 3.8 9.6 3.6 12 2.2 2.6 1.4 7.8 1.2 11.6-2.6C38.6 24 39.2 14 35 8.4 31 3.2 23.8 3 20 5.2Z" '
            f'fill="{CR}" stroke="{LG}" stroke-width="3" stroke-linejoin="round"/>'
            '<path d="M7.4 13.6c-1 6.4 1.4 12.6 6.8 15.6" fill="none" stroke="#D98B7A" stroke-width=".9" stroke-linecap="round" opacity=".7"/>'
            + (f'<ellipse cx="15.8" cy="19.4" rx="1.5" ry="2.3" fill="{BR}" transform="rotate(-12 15.8 19.4)"/>'
            f'<ellipse cx="23.4" cy="19" rx="1.5" ry="2.3" fill="{BR}" transform="rotate(10 23.4 19)"/>' if seeds else '')
            + 
            f'<path d="M20 5.6q-.6-3.6 1.2-5.4" fill="none" stroke="{BR}" stroke-width="1.8" stroke-linecap="round"/>'
            '</g>')


def svg(vb, body, title, extra_defs=''):
    return ('<?xml version="1.0" encoding="UTF-8"?>\n'
            f'<svg viewBox="{vb}" role="img" xmlns="http://www.w3.org/2000/svg">\n'
            f'<title>{title}</title>{extra_defs}\n{body}\n</svg>\n')


def _wobble(pts, seed):
    """꺾은선 각 구간에 수직으로 ±0.7 휘는 2차 곡선을 넣어 자로 그은 티를 없앤다."""
    d = f'M{pts[0][0]} {pts[0][1]}'
    for i, ((x1, y1), (x2, y2)) in enumerate(zip(pts, pts[1:])):
        dx, dy = x2 - x1, y2 - y1
        L = (dx * dx + dy * dy) ** .5 or 1
        k = .7 * (1 if (seed + i) % 2 else -1) * min(1, L / 8)
        mx, my = (x1 + x2) / 2 - dy / L * k, (y1 + y2) / 2 + dx / L * k
        d += f'Q{mx:.1f} {my:.1f} {x2} {y2}'
    return d


def leaf(x, y, s=1.0):
    """사과 꼭지 옆 잎 하나."""
    return (f'<path d="M{x} {y}c{2.6*s:.2f} {-3.6*s:.2f} {7.4*s:.2f} {-4.2*s:.2f} {10*s:.2f} {-2.2*s:.2f}'
            f'c{-2.2*s:.2f} {3.6*s:.2f} {-6.6*s:.2f} {4.4*s:.2f} {-10*s:.2f} {2.2*s:.2f}Z" '
            f'fill="{LG}" stroke="{DG}" stroke-width="1.1" stroke-linejoin="round"/>')


def _inner(text, x, y, scale, gap, rots, dys, big, glyphs, deco=None, colors=None, wobble=True):
    """글자 경로만 만든다(스타일 없음). deco[i] 는 i번째 글자 좌표계에 들어갈 장식, colors[i] 는 글자별 색."""
    g = []
    for i, ch in enumerate(text):
        parts = []
        for j, s in enumerate(glyphs[ch]):
            if big:
                parts.append(f'<path d="{s}"/>')
            elif s[0] == 'p':
                parts.append(f'<path d="{s[1]}"/>')
            elif s[0] == 'c':
                _, cx, cy, r = s
                parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}"/>')
            else:
                d = _wobble(s, i + j) if wobble else 'M' + 'L'.join(f'{a} {b}' for a, b in s)
                parts.append(f'<path d="{d}"/>')
        col = f' stroke="{colors[i]}"' if colors else ''
        dec = (deco or {}).get(i, '')
        g.append(f'<g transform="translate({x + i * gap * scale:.2f} {y + dys[i] * scale:.2f}) scale({scale}) '
                 f'rotate({rots[i]} 12 15)"><g{col}>{"".join(parts)}</g>{dec}</g>')
    return ''.join(g)


def stroked(inner, layers):
    """같은 글자를 여러 겹 그어 테두리·그림자를 만든다. layers = [(색, 굵기, dx, dy, 끝모양), ...] 아래부터."""
    out = []
    for color, sw, dx, dy, cap in layers:
        join = 'miter' if cap == 'butt' or cap == 'square' else 'round'
        col = '' if color is None else f' stroke="{color}"'
        out.append(f'<g fill="none"{col} stroke-width="{sw}" stroke-linecap="{cap}" stroke-linejoin="{join}" '
                   f'transform="translate({dx} {dy})">{inner}</g>')
    return ''.join(out)


BY = 3
DS = 1.42
DY = 4.5
AY, AW, AH = 27, 46, 43



def build_compact(tag):
    """모바일 폭용: 오천원을 줄이고(.82) 주면·발췌해주는을 키운다(.56). 상단바 안(높이 36px)에 들어가는 판."""
    ob, ss = .82, .56
    big3 = _inner('오천원', 1, 3, ob, 27, (-4, 3, -2), (0, -1.2, .6), True, BIG)
    jx = 1 + 2 * 27 * ob + 24 * ob + 3.2          # 오천원 바로 뒤
    jm3 = _inner('주면', jx, 12, ss, 25, (3, -2), (0, .6), False, HAND)
    right = jx + (25 + 24) * ss                    # 주면 오른쪽 끝 — 발췌해주는도 여기에 맞춘다
    sw = (4 * 25.5 + 24) * ss
    sm3 = _inner('발췌해주는', right - sw, 32.5, ss, 25.5, (-3, 2, -1, 3, -2), (0, -.8, .5, -.4, .7), False, HAND)
    ax, ay, aw, ah = right + 26, 28, 47, 45
    bang = _inner('!', ax + 14.5, 5, DS, 19, (8,), (0,), False, HAND)
    # 장식은 상단바 크기에서도 보이게 약 1.5배
    deco = (star(jx + 3.5, 5.6, 4.3, LG, rot=10) + star(jx + 14.5, 5, 2.6, DG, rot=-12)
            + f'<path d="M{ax+39.5} 9h7.6M{ax+43.3} 5.2v7.6" stroke="{LG}" stroke-width="2.1" stroke-linecap="round"/>'
            + f'<circle cx="{ax+43}" cy="46" r="2.5" fill="{DG}"/>'
            + star(5, 45.5, 4.6, LG, rot=-14))
    body = (stroked(big3, [(DG, 4.4, 0, 0, 'round')])
            + stroked(jm3, [(tag, 4.0, 0, 0, 'round')])
            + stroked(sm3, [(tag, 4.0, 0, 0, 'round')])
            + apple(ax, ay, aw, ah) + leaf(ax + 1.5, ay - ah / 2 + 1.6, 1.3)
            + stroked(bang, [(LG, 3.6, 0, 0, 'round')])
            + deco)
    return body, round(ax + 49)


def build_mini():
    """좁은 화면용: 오른쪽 사과와 ! 만."""
    ax = 125
    bang = _inner('!', ax + 14.5, DY, DS, 19, (8,), (0,), False, HAND)
    body = (apple(ax, AY, AW, AH) + leaf(ax + 1.5, AY - AH / 2 + 1.6, 1.3)
            + stroked(bang, [(LG, 3.6, 0, 0, 'round')])
            + f'<path d="M164.5 9h7.6M168.3 5.2v7.6" stroke="{LG}" stroke-width="2.1" stroke-linecap="round"/>'
            + f'<circle cx="168" cy="44" r="2.5" fill="{DG}"/>')
    return body


V = {'f2-apple-bang-mini': svg('100 0 74 52', build_mini(), '사과!')}
_b, _w = build_compact(LG)
V['f2-apple-bang-compact'] = svg(f'0 0 {_w} 54', _b, '오천원주면 사과! 발췌해주는 (모바일)')

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for k, v in V.items():
        open(os.path.join(out, k + '.svg'), 'w', encoding='utf-8').write(v)
    print('ok', list(V))
