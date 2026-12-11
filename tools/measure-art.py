"""Measure the System UI PNGs in docs/ui/art (no dependencies: pure-Python PNG decode).

For every PNG (or only names starting with --prefix, e.g. --prefix Menu_) prints:
  size      PNG size in px
  any       bounding box of pixels with alpha > 8   (everything, faint glow included)
  body      bounding box of pixels with alpha >= THRESH (default 9, i.e. alpha > 8) -> Assets.ts body
  solid     slabs, selection/tab boxes and bar tracks: bounding box of alpha >= 128 -> Assets.ts solid
  lineY     bars only: centre of the bright line band (most common near-white run per column)
Usage: python tools/measure-art.py [art_dir] [--thresh 9] [--prefix Menu_]
"""
import json, os, struct, sys, zlib

def read_png(path):
    data = open(path, "rb").read()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", path
    pos, idat, w = 8, b"", None
    while pos < len(data):
        n, kind = struct.unpack(">I4s", data[pos:pos + 8])
        body = data[pos + 8:pos + 8 + n]
        pos += 12 + n
        if kind == b"IHDR":
            w, h, depth, ctype, _, _, interlace = struct.unpack(">IIBBBBB", body)
            assert depth == 8 and interlace == 0, f"{path}: depth {depth} interlace {interlace}"
        elif kind == b"PLTE":
            plte = body
        elif kind == b"tRNS":
            trns = body
        elif kind == b"IDAT":
            idat += body
    ch = {6: 4, 2: 3, 0: 1, 4: 2, 3: 1}[ctype]
    raw = zlib.decompress(idat)
    stride = w * ch
    rows, prev, i = [], bytearray(stride), 0
    for _ in range(h):
        f = raw[i]; line = bytearray(raw[i + 1:i + 1 + stride]); i += 1 + stride
        for x in range(stride):
            a = line[x - ch] if x >= ch else 0
            b = prev[x]
            c = prev[x - ch] if x >= ch else 0
            if f == 1: line[x] = (line[x] + a) & 255
            elif f == 2: line[x] = (line[x] + b) & 255
            elif f == 3: line[x] = (line[x] + (a + b) // 2) & 255
            elif f == 4:
                p = a + b - c; pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                line[x] = (line[x] + (a if pa <= pb and pa <= pc else b if pb <= pc else c)) & 255
        rows.append(line); prev = line
    def rgba(line, x):
        if ctype == 6: return tuple(line[x * 4:x * 4 + 4])
        if ctype == 2: return (*line[x * 3:x * 3 + 3], 255)
        if ctype == 0: return (line[x],) * 3 + (255,)
        if ctype == 4: return (line[x * 2],) * 3 + (line[x * 2 + 1],)
        k = line[x]; r, g, bb = plte[k * 3:k * 3 + 3]
        return (r, g, bb, trns[k] if 'trns' in locals() and k < len(trns) else 255)
    return w, h, [[rgba(r, x) for x in range(w)] for r in rows]

def bbox(px, w, h, test):
    xs = [x for y in range(h) for x in range(w) if test(px[y][x])]
    ys = [y for y in range(h) for x in range(w) if test(px[y][x])]
    if not xs: return None
    return [min(xs), min(ys), max(xs) + 1, max(ys) + 1]

def interior(px, box, inset=0.2):
    """Slab interior: the visible-art box shrunk by `inset` of its width/height on every side,
    so the thin bright edges are excluded. Returns mean alpha, solid/empty share, mean RGB."""
    x0, y0, x1, y1 = box
    dx, dy = int((x1 - x0) * inset), int((y1 - y0) * inset)
    ix0, iy0, ix1, iy1 = x0 + dx, y0 + dy, x1 - dx, y1 - dy
    n = asum = solid = empty = 0
    rgb = [0.0, 0.0, 0.0]
    for y in range(iy0, iy1):
        for x in range(ix0, ix1):
            r, g, b, a = px[y][x]
            n += 1; asum += a
            solid += a >= 128; empty += a <= 8
            for k, v in enumerate((r, g, b)): rgb[k] += v * a
    mid = (y0 + y1) // 2
    profile = " ".join(f"{x}:{px[mid][x][3]}" for x in range(x0, x1, 4))
    return {"box": [ix0, iy0, ix1, iy1], "alpha": asum / n, "solid": solid / n, "empty": empty / n,
            "rgb": [round(c / asum) if asum else 0 for c in rgb], "profile": profile}

def line_row(px, w, h):
    """Bars: the bright line is a flat near-white band several rows tall, with decorations above and
    below in places (a single brightest row is arbitrary and differs between halves by 1-2 px).
    Per column, take the longest run of rows within 97% of the column's peak; the line band is the
    most common run over all columns with a strong peak. Returns (band centre, [top row, bottom row])."""
    from collections import Counter
    bands = Counter()
    for x in range(w):
        col = [(px[y][x][0] + px[y][x][1] + px[y][x][2]) / 3 * px[y][x][3] / 255 for y in range(h)]
        peak = max(col)
        if peak < 200: continue
        best, y = None, 0
        while y < h:
            if col[y] >= 0.97 * peak:
                y0 = y
                while y < h - 1 and col[y + 1] >= 0.97 * peak: y += 1
                if best is None or y - y0 > best[1] - best[0]: best = (y0, y)
            y += 1
        bands[best] += 1
    (y0, y1), _ = bands.most_common(1)[0]
    return (y0 + y1) / 2, [y0, y1]

# Images whose solid (alpha >= 128) box is the element box the layout places them by.
SOLID = ("Shared_Side", "Menu_Select", "Menu_TabOn", "Menu_BarTrack",
         "HUD_Slot", "HUD_Bar", "HUD_Chip.", "HUD_CardFrame")

def main():
    args = sys.argv[1:]
    thresh = 9
    if "--thresh" in args:
        i = args.index("--thresh"); thresh = int(args[i + 1]); del args[i:i + 2]
    prefixes = ("Shared_", "Notification_", "Menu_", "Status_", "HUD_")
    if "--prefix" in args:
        i = args.index("--prefix"); prefixes = (args[i + 1],); del args[i:i + 2]
    art = args[0] if args else os.path.join(os.path.dirname(__file__), "..", "docs", "ui", "art")
    out = {}
    for name in sorted(os.listdir(art)):
        if not (name.startswith(prefixes) and name.endswith(".png")): continue
        w, h, px = read_png(os.path.join(art, name))
        r = {"size": [w, h],
             "any": bbox(px, w, h, lambda p: p[3] > 8),
             "body": bbox(px, w, h, lambda p: p[3] >= thresh)}
        if name.startswith("Shared_Bar"):
            r["lineY"], r["lineBand"] = line_row(px, w, h)
        if name.startswith(SOLID):
            # Solid slab (alpha >= 128): what the eye reads as the slab; layout places slabs by it.
            r["solid"] = bbox(px, w, h, lambda p: p[3] >= 128)
            print(f"{name[:-4]:<22} solid(a>=128) {r['solid']}  -> Assets.ts solid")
        if name.startswith("Shared_Side") and r["any"]:
            r["interior"] = interior(px, r["any"])
        out[name[:-4]] = r
        if "interior" in r:
            i = r["interior"]
            print(f"{name[:-4]:<20} interior {i['box']}: mean alpha {i['alpha']:.1f}/255, "
                  f"alpha>=128 {i['solid']*100:.0f}%, alpha<=8 {i['empty']*100:.0f}%, "
                  f"mean RGB (alpha-weighted) {i['rgb']}")
            print(f"{'':<20} mid-row alpha profile (x: alpha): {i['profile']}")
        print(f"{name[:-4]:<22} size {w}x{h}  any {r['any']}  body(a>={thresh}) {r['body']}" +
              (f"  lineY {r['lineY']} (band {r['lineBand']})" if "lineY" in r else ""))
    print(json.dumps(out))

main()
