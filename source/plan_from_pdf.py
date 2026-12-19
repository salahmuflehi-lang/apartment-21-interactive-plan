"""Reads the apartment drawing (PDF) and writes plan.js: walls, openings, rooms and linework in metres.
Run: python plan_from_pdf.py "path to the PDF".  Needs pymupdf and shapely. Not needed to open or repack the app."""
import sys, json, math, pathlib
import pymupdf as fitz
from shapely.geometry import box, Polygon, Point, LineString, MultiPolygon
from shapely.ops import unary_union

S = 37.768 / 1000          # metres per PDF unit: puts every wall on a 5 cm grid and the CAD hatch at exactly 317.5 mm
X0, Y0 = 385.49, 154.54    # outer corner of the majlis
H = 3.0                    # ceiling height: ASSUMED, the drawing gives none
X = lambda v: (v - X0) * S
Z = lambda v: (v - Y0) * S
sn = lambda v: round(round(v / .05) * .05, 2)
page = fitz.open(sys.argv[1])[0]
dr = page.get_drawings()
tone = lambda c: None if c is None else round(c[0], 2)

# ---- walls and columns, from the filled shapes
rects = []
for d in dr:
    if d['type'] != 'fs': continue
    r = d['rect']; b = [X(r.x0), Z(r.y0), X(r.x1), Z(r.y1)]; c = tone(d['fill'])
    if not (-.4 < b[0] and b[2] < 13.6 and -.1 < b[1] and b[3] < 24.6): continue
    w, h = b[2] - b[0], b[3] - b[1]
    if c == .5 or (c == 0 and .19 < min(w, h) < .21 and max(w, h) > .55):
        q = [sn(v) for v in b]
        if q[2] > q[0] and q[3] > q[1]: rects.append(q)
rects = [r for r in rects if not (4.15 < r[0] < 4.25 and 18.35 < r[1] < 18.65 and r[3] < 18.65)]
rects = [[4.5, *r[1:]] if r[0] == 4.3 and r[1] == 18.2 else r for r in rects]   # this one has its corner cut off; the corner piece is added next
walls = [box(*r) for r in rects] + [Polygon([(4.2, 18.6), (4.2, 18.5), (4.5, 18.2), (4.7, 18.2), (4.7, 18.4), (4.58, 18.4), (4.4, 18.58), (4.4, 18.6)])]
solid = unary_union([w.buffer(.004, join_style=2) for w in walls]).buffer(-.004, join_style=2)

# ---- rooms, read between the walls
R = lambda a, b, c, d: [[a, c], [b, c], [b, d], [a, d]]
rooms = {
 'majlis': R(.2, 4.5, .2, 6.2), 'reception': R(2.15, 4.5, 6.4, 8.4), 'guestWc': [[1.15, 6.4], [2, 6.4], [2, 8.4], [.2, 8.4], [.2, 7.45], [1.15, 7.45]],
 'dining': R(4.7, 8.4, 1.2, 6.2), 'salon': R(8.6, 12.4, 2.4, 6.4), 'living': R(4.7, 12.8, 6.4, 10.2),
 'wc2': R(3.85, 5.45, 10.4, 11.8), 'wash': R(5.65, 6.8, 10.4, 11.8), 'maid': [[2.65, 12.1], [3.85, 12.1], [3.85, 12], [6.65, 12], [6.65, 13.9], [2.65, 13.9]],
 'kitchen': R(8.4, 12.8, 10.4, 14.2), 'corridor': [[6.8, 10.2], [8.2, 10.2], [8.2, 19.9], [6.95, 19.9], [6.95, 18.2], [6.4, 18.2], [6.4, 16.8], [6.6, 16.8], [6.6, 14.1], [6.8, 14.1]],
 'store': R(4.4, 6.45, 14.1, 16.6), 'dressing': R(.2, 4.2, 14.1, 17.1), 'lobby': [[2.85, 17.1], [4.2, 17.1], [4.2, 16.8], [6.2, 16.8], [6.2, 18.2], [4.5, 18.2], [4.2, 18.5], [4.2, 19.1], [2.85, 19.1]],
 'masterBath': R(.2, 2.7, 17.3, 18.9), 'master': R(.2, 4.2, 19.1, 23.9), 'bath2': [[4.58, 18.4], [6.8, 18.4], [6.8, 19.9], [4.4, 19.9], [4.4, 18.58]], 'bath1': R(9.85, 12.3, 18.4, 19.9),
 'bed3': R(8.4, 12.4, 14.4, 18.2), 'bed2': R(4.4, 8.2, 20.1, 23.9), 'bed1': [[8.4, 18.4], [9.65, 18.4], [9.65, 20.1], [12.4, 20.1], [12.4, 23.9], [8.4, 23.9]],
 'terrace': [[.2, -3.6], [4.6, -3.6], [4.6, -4.15], [8, -4.15], [8, -3.6], [12.4, -3.6], [12.4, .5], [12.3, .5], [12.3, 2.2], [8.6, 2.2], [8.6, 1], [4.7, 1], [4.7, 0], [.2, 0]]}
poly = {k: Polygon(v) for k, v in rooms.items()}
indoor = unary_union([p for k, p in poly.items() if k != 'terrace'])
for k, p in poly.items():
    o = solid.intersection(p).area
    if o > .004: print('wall inside room', k, round(o, 3), [round(v, 2) for v in solid.intersection(p).bounds])
    assert o < .004 or k == 'maid'   # the maid's room has a 10 cm screen wall inside it

# ---- openings: name, x0, x1, z0, z1, bottom, top
HEAD = 2.2
openings = [
 ['guest', 3.25, 4.4, 8.4, 8.6, 0, HEAD], ['main', 4.5, 4.7, 8.95, 10.1, 0, HEAD], ['dining', 4.5, 4.7, 4.8, 5.85, 0, HEAD], ['guestWc', 2, 2.15, 7.35, 8.3, 0, HEAD], ['wc2', 5.45, 5.65, 10.75, 11.7, 0, HEAD],
 ['kitchen', 8.2, 8.4, 11.5, 12.55, 0, HEAD], ['maid', 6.65, 6.8, 12.1, 13.05, 0, HEAD], ['store', 6.45, 6.6, 14.7, 15.65, 0, HEAD], ['master', 6.2, 6.4, 16.9, 17.95, 0, HEAD], ['bed3', 8.2, 8.4, 17.05, 18.1, 0, HEAD],
 ['masterBath', 2.7, 2.85, 17.85, 18.8, 0, HEAD], ['bath2', 6.8, 6.95, 18.5, 19.45, 0, HEAD], ['bath1', 9.65, 9.85, 18.5, 19.45, 0, HEAD], ['bed1', 8.2, 8.4, 18.75, 19.8, 0, HEAD], ['bed2', 7.05, 8.1, 19.9, 20.1, 0, HEAD],
 ['terraceDoor', 8.6, 10.4, 2.2, 2.4, 0, 2.4], ['diningSlide', 5.3, 7.1, 6.2, 6.4, 0, 2.4], ['archMajlis', 3.1, 4.5, 6.2, 6.4, 0, 2.5],
 ['wMajlis', 1.55, 3.15, 0, .2, .9, 2.4], ['wDining', 5.75, 7.35, 1, 1.2, .9, 2.4], ['wSalon', 12.4, 12.6, 3.4, 5.2, .9, 2.4], ['wLiving', 12.8, 13, 7.5, 9.1, .9, 2.4], ['wKitchen', 12.8, 13, 11.5, 13.1, 1.1, 2.4], ['wBed3', 12.4, 12.6, 15.4, 17.2, .9, 2.4],
 ['wBath1', 12.3, 12.5, 18.4, 18.85, 1.6, 2.4], ['wBed1', 12.4, 12.6, 21.3, 22.7, .9, 2.4], ['wBed2', 5.7, 6.9, 23.9, 24.1, .9, 2.4], ['wMaster', 1.5, 2.9, 23.9, 24.1, .9, 2.4], ['wMaid', 2.45, 2.65, 13.1, 13.6, 1.6, 2.4], ['wGuest', 1, 1.15, 6.4, 6.9, 1.6, 2.4]]
obox = [box(o[1], o[3], o[2], o[4]) for o in openings]
for o, b in zip(openings, obox): assert solid.intersection(b).area < .003, (o, solid.intersection(b).area)
body = unary_union([indoor, solid] + obox).buffer(.01, join_style=2).buffer(-.01, join_style=2)

# ---- which way each wall faces the outside: N S E W, or P for a partition
def facing(b):
    x0, z0, x1, z1 = b.bounds; out = {}
    for n, pts, L in (('N', [(x0 + (x1 - x0) * t, z0 - .06) for t in (.1, .3, .5, .7, .9)], x1 - x0), ('S', [(x0 + (x1 - x0) * t, z1 + .06) for t in (.1, .3, .5, .7, .9)], x1 - x0), ('W', [(x0 - .06, z0 + (z1 - z0) * t) for t in (.1, .3, .5, .7, .9)], z1 - z0), ('E', [(x1 + .06, z0 + (z1 - z0) * t) for t in (.1, .3, .5, .7, .9)], z1 - z0)):
        f = sum(not body.contains(Point(p)) for p in pts) / 5
        if f > .5 and L > max(x1 - x0, z1 - z0) * .9: out[n] = f * L   # only a long side counts
    return max(out, key=out.get) if out else 'P'
grp = [facing(w) for w in walls]
for i, w in enumerate(walls):  # a pier beside a longer outside wall belongs to it
    x0, z0, x1, z1 = w.bounds
    if max(x1 - x0, z1 - z0) < .35:
        near = [(walls[j].area, grp[j]) for j in range(len(walls)) if j != i and walls[j].distance(w) < .01 and walls[j].area > w.area * 1.5]
        if near and grp[i] != 'P': grp[i] = max(near)[1] if max(near)[1] != 'P' else grp[i]
for i, w in enumerate(walls):  # the short return by the guest WC is lowered with the inner walls, or it hides the room
    if abs(w.bounds[1] - 7.3) < .02 and abs(w.bounds[3] - 7.45) < .02 and w.bounds[2] < 1.2: grp[i] = 'P'
def group_at(x, z):
    p = Point(x, z)
    for w, g in zip(walls, grp):
        if w.buffer(.004).contains(p): return g
ogrp = []
for o, b in zip(openings, obox): ogrp.append(facing(b))
out_walls = {}
for g in 'NSEWP':
    u = unary_union([w.buffer(.004, join_style=2) for w, q in zip(walls, grp) if q == g]).buffer(-.004, join_style=2).simplify(.003)
    out_walls[g] = [[[round(a, 3), round(b, 3)] for a, b in q.exterior.coords[:-1]] + [] for q in (u.geoms if isinstance(u, MultiPolygon) else [u])]
    for q in (u.geoms if isinstance(u, MultiPolygon) else [u]): assert not q.interiors, 'ring in walls ' + g

# ---- the face of every wall inside every room, for paint, tile and skirting: room, ax, az, bx, bz, y0, y1, side
faces = []
for k, pts in rooms.items():
    if k == 'terrace': continue
    pg = poly[k]; n = len(pts)
    for i in range(n):
        a, b = pts[i], pts[(i + 1) % n]; L = math.dist(a, b); ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nx, nz = uz, -ux
        if pg.contains(Point((a[0] + b[0]) / 2 + nx * .03, (a[1] + b[1]) / 2 + nz * .03)): nx, nz = -nx, -nz   # n points into the wall
        N = max(1, round(L / .05)); run = None
        def flush(run):
            if run and run[1] - run[0] > .005: faces.append([k, *[round(v, 3) for v in (a[0] + ux * run[0], a[1] + uz * run[0], a[0] + ux * run[1], a[1] + uz * run[1])], run[2][1], run[2][2], run[2][0], round(-nx, 3), round(-nz, 3)])
        kinds = []
        for j in range(N):
            t = (j + .5) / N * L; q = (a[0] + ux * t + nx * .03, a[1] + uz * t + nz * .03); g = group_at(*q); s = []
            if g: s = [(g, 0, H)]
            else:
                for o, bb, og in zip(openings, obox, ogrp):
                    if bb.contains(Point(q)):
                        if o[5] > 0: s.append((og, 0, o[5]))
                        s.append((og, o[6], H))
            kinds.append(s)
        for lay in (0, 1):
            run = None
            for j in range(N):
                s = kinds[j][lay] if len(kinds[j]) > lay else None
                if run and s == run[2]: run[1] = (j + 1) / N * L
                else:
                    flush(run); run = [j / N * L, (j + 1) / N * L, s] if s else None
            flush(run)

# ---- linework: [x0,z0,x1,z1,kind] in mm; 0 walls and openings, 1 hatch, 2 furniture
lines = []; keep = body.union(poly['terrace'].buffer(.25, join_style=2)).buffer(.06).union(box(12.4, 2.1, 13.5, 6.4)).union(box(12.4, 14.3, 13.5, 18.5))
plants = [(.6, .55), (4.1, .55), (.48, 4.55), (4.21, 4.55), (10.11, 6.95), (12.43, 6.95), (12.43, 9.73), (12.1, 5.78)]
def add(a, b, k):
    a, b = (X(a.x), Z(a.y)), (X(b.x), Z(b.y))
    if math.dist(a, b) < .004 or not keep.contains(Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)): return
    if any(math.dist(a, q) < .23 and math.dist(b, q) < .23 and math.dist(a, b) < .2 for q in plants): return
    lines.append((*[round(v * 1000) for v in (*a, *b)], k))
for d in dr:
    if d['type'] != 's' or d['color'] is None: continue
    grey = abs(d['color'][0] - .5) < .05; k = 1 if grey else 0 if round(d['width'], 2) > .4 else 2
    if not grey and round(d['width'], 2) == .25: continue
    for it in d['items']:
        if it[0] == 'l':
            a, b = it[1], it[2]
            if grey and (min(abs(a.x - q) for q in (421.43, 587.09, 689.51)) < 2.2 and abs(a - b) < 400 and (abs(a.x - b.x) < .02 and min(abs(a.x - q) for q in (421.43, 587.09, 689.51)) < .05 or abs(a.x - b.x) > .02 and abs(a.y - b.y) > .02)): continue   # unlabelled dimension arrows
            add(a, b, k)
        elif it[0] == 'c':
            p0, p1, p2, p3 = it[1:5]; L = abs(p0 - p1) + abs(p1 - p2) + abs(p2 - p3); n = max(2, min(12, round(L * S / .09))); prev = p0
            for i in range(1, n + 1):
                t = i / n; q = p0 * (1 - t) ** 3 + p1 * 3 * t * (1 - t) ** 2 + p2 * 3 * t * t * (1 - t) + p3 * t ** 3; add(prev, q, k); prev = q
        elif it[0] == 'qu':
            q = it[1]; c = [q.ul, q.ur, q.lr, q.ll, q.ul]
            for i in range(4): add(c[i], c[i + 1], k)
def ring(q):
    c = list(q.coords)
    for a, b in zip(c, c[1:]): lines.append((*[round(v * 1000) for v in (*a, *b)], 0))
for q in (solid.geoms if isinstance(solid, MultiPolygon) else [solid]):
    ring(q.exterior); [ring(i) for i in q.interiors]
for i in range(-260, 300):  # wall hatch
    c = i * .14; hit = LineString([(-1, c - 1), (14, c + 14)]).intersection(solid)
    for s in getattr(hit, 'geoms', [hit]):
        if s.length > .05: a, b = s.coords[0], s.coords[-1]; lines.append((*[round(v * 1000) for v in (*a, *b)], 1))
seen = set(); uniq = []
for l in lines:
    key = (min(l[:2], l[2:4]), max(l[:2], l[2:4]))
    if key in seen: continue
    seen.add(key); uniq.append(list(l))

area = {k: round(p.area, 1) for k, p in poly.items()}
out = dict(H=H, walls=out_walls, rects=[[r[0], r[2], r[1], r[3]] for r in rects] + [[4.2, 4.5, 18.2, 18.6]], rooms=rooms, area=area, inside=round(indoor.area, 1),
           openings={o[0]: [*o[1:], g] for o, g in zip(openings, ogrp)}, faces=faces, footprint=[[round(a, 3), round(b, 3)] for a, b in (body.exterior.coords[:-1] if body.geom_type == 'Polygon' else max(body.geoms, key=lambda q: q.area).exterior.coords[:-1])])
js = '// Written by plan_from_pdf.py from the apartment drawing. Metres; x to the right of the sheet, z down the sheet.\nwindow.PLAN=' + json.dumps(out, separators=(',', ':')) + ';\n// Linework in millimetres: [x0,z0,x1,z1,kind] kind 0 walls and openings, 1 hatch, 2 furniture\nwindow.PLAN_LINES=' + json.dumps(uniq, separators=(',', ':')) + ';\n'
(pathlib.Path(__file__).resolve().parent / 'plan.js').write_text(js, encoding='utf-8', newline='\n')
print('lines', len(uniq), 'faces', len(faces), 'KB', len(js) // 1024); print(area, 'inside', out['inside']); print({o[0]: g for o, g in zip(openings, ogrp)}); print({g: len(v) for g, v in out_walls.items()}); print('footprint', body.geom_type, len(out['footprint']), 'gross', round(body.area, 1))
