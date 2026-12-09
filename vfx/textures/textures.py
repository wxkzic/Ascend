"""Draws every particle/trail texture used by src/client/Fx. Run: python vfx/textures/textures.py
Output goes to vfx/textures/out/. All textures are white with the shape in alpha; Color tints them in game."""
import os, sys
import numpy

SKILL = os.environ.get("VFX_SKILL_SCRIPTS", os.path.expanduser(
    "~/.claude/skills/synced/dd1e0b0a-6dbe-4f3c-93ab-7ce5a63b5ab3_425ee24c-d1d3-4bb9-a5f9-291fd1a62420/roblox-vfx/scripts"))
sys.path.insert(0, SKILL)
import vfxtex as vt  # noqa: E402

vt.OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
NOISE = vt.tex_noise(256, scale=6, seed=1)
STREAKS = vt.tex_noise(256, scale=10, octaves=2, seed=4)


def arc_field(x, y, radius, half_span, width, taper=1.0):
    """Crescent along a circle of `radius`, centred on +y, spanning +-half_span radians.
    Fat in the middle, sharp at both tips. Positive inside."""
    r, a = vt.tex_polar(x, y)
    d = a - numpy.pi / 2  # 0 at the top of the image
    d = (d + numpy.pi) % (2 * numpy.pi) - numpy.pi
    u = numpy.clip(1 - numpy.abs(d) / half_span, 0, 1)  # 1 at middle, 0 at tips
    w = width * u ** taper
    # Crescent bulges outward: inner edge hugs the circle, thickness grows outward.
    field = numpy.minimum(w - (r - radius), (r - radius) + w * 0.35)
    return numpy.where(u > 0.02, field, -1.0) - 0.003


def crescent(size):
    """Main slash body: fat middle, sharp tips, streaks cut into the trailing (inner) edge."""
    x, y = vt.tex_coords(size)
    wx, wy = vt.tex_warp(x, y, amount=0.025, scale=3, seed=3)
    body = arc_field(wx, wy, 0.62, 1.5, 0.17, taper=1.5)
    r, a = vt.tex_polar(wx, wy)
    # Thin dark lines that run along the arc, denser toward the inner (trailing) rim.
    lines = vt.tex_sample(STREAKS, a / (2 * numpy.pi) * 1.2, (r - 0.62) * 9)
    inner = numpy.clip((r - 0.62) / 0.16, 0, 1)  # 0 at the inner rim, 1 toward the outer edge
    cut = lines - 0.42 + inner * 0.6
    return vt.tex_edge(body, soft=0.006) * vt.tex_edge(cut, soft=0.015)


def crescent_core(size):
    """Thin hot line on the outer edge of the crescent."""
    x, y = vt.tex_coords(size)
    body = arc_field(x, y, 0.75, 1.3, 0.045, taper=1.2)
    return vt.tex_edge(body, soft=0.008)


def glint(size):
    x, y = vt.tex_coords(size)
    r = numpy.hypot(x, y)

    def arm(along, across, length, width):
        fade = numpy.clip(1 - numpy.abs(along) / length, 0, 1)
        return numpy.exp(-(across / (width * fade + 1e-4)) ** 2) * fade ** 1.5

    rays = numpy.maximum(arm(y, x, 0.95, 0.035), arm(x, y, 0.95, 0.035))
    core = numpy.exp(-(r / 0.07) ** 2)
    halo = 0.3 * numpy.exp(-(r / 0.3) ** 2)
    return numpy.clip(rays + core + halo, 0, 1)


def spark(size):
    """Vertical needle streak: hot head at the top, fading tail (VelocityParallel, Rotation -90)."""
    x, y = vt.tex_coords(size)
    along = numpy.clip((y + 0.95) / 1.85, 0, 1)  # 0 tail .. 1 head
    width = 0.02 + 0.07 * along ** 2
    return numpy.clip(numpy.exp(-(x / width) ** 2) * along ** 1.4 * (y < 0.92), 0, 1)


def glow(size):
    x, y = vt.tex_coords(size)
    r = numpy.hypot(x, y)
    return numpy.clip(numpy.exp(-(r / 0.42) ** 2) * (1 - numpy.clip(r - 0.9, 0, 1) * 10), 0, 1)


def ring(size):
    x, y = vt.tex_coords(size)
    r = numpy.hypot(x, y)
    return numpy.clip(numpy.exp(-((r - 0.78) / 0.06) ** 2) + 0.35 * numpy.exp(-((r - 0.7) / 0.14) ** 2), 0, 1)


def wind_arc(size):
    """Thin tapered wind wisp along a shallow arc: crisp, lopsided."""
    x, y = vt.tex_coords(size)
    wx, wy = vt.tex_warp(x, y, amount=0.03, scale=2, seed=8)
    path = vt.tex_curve([(-0.85, -0.25), (-0.4, 0.2), (0.15, 0.32), (0.6, 0.15), (0.88, -0.12)])
    main = vt.tex_stroke(wx, wy, path, [0.0, 0.07, 0.05, 0.0])
    path2 = vt.tex_curve([(-0.55, -0.42), (-0.1, -0.08), (0.4, -0.02), (0.75, -0.2)])
    second = vt.tex_stroke(wx, wy, path2, [0.0, 0.035, 0.0])
    return vt.tex_edge(numpy.maximum(main, second), soft=0.008)


def trail_streak(size):
    """Trail texture: vertical strip (head at top). Streaks run lengthwise, bright edge at Attachment1 side."""
    x, y = vt.tex_coords(size)
    u = (x + 1) / 2  # across: 0 at Attachment0, 1 at Attachment1
    v = (y + 1) / 2
    streak = vt.tex_sample(STREAKS, u * 3, v * 0.25)
    edge = numpy.exp(-((u - 0.88) / 0.08) ** 2)
    body = numpy.clip(u ** 1.5 * (0.35 + streak * 0.9), 0, 1)
    return numpy.clip(numpy.maximum(body, edge), 0, 1)


BILLOWS = vt.tex_noise(256, scale=5, octaves=5, seed=7)
GRIT = vt.tex_noise(256, scale=16, octaves=3, seed=9)


def dust(t, size):
    x, y = vt.tex_coords(size)
    wx, wy = vt.tex_warp(x, y, amount=0.1, scale=5, seed=3, t=t * 0.4)
    radius = 0.2 + 0.26 * vt.tex_ease(t * 2) + 0.06 * t
    body = vt.tex_blob(wx, wy, radius=radius, lumps=11, roughness=0.8, seed=6)
    churn = vt.tex_sample(BILLOWS, x * 0.7 + t * 0.3, y * 0.7 - t * 0.5)
    edge = body + (vt.tex_sample(GRIT, x + t * 0.2, y) - 0.5) * 0.28
    holes = vt.tex_sample(NOISE, x * 0.5 + 0.2, y * 0.5 + t * 0.3) - t * 1.4 + 0.55
    alpha = vt.tex_edge(edge, soft=0.01) * vt.tex_edge(holes + body * 0.3, soft=0.05)
    shade = 0.55 + (churn - 0.5) * 1.6 + 0.15 * numpy.clip(y / radius, -1, 1)
    return alpha, numpy.clip(shade, 0.2, 0.95)


RNG = numpy.random.default_rng(11)
SPLINTERS = [(RNG.uniform(0, 2 * numpy.pi), RNG.uniform(0.3, 0.9), RNG.uniform(0, 0.2),
              RNG.uniform(-0.15, 0.15), RNG.uniform(0.06, 0.14)) for _ in range(10)]


def splash(t, size):
    """Splinter splash: uneven tapered strokes flung out, erased from the centre."""
    x, y = vt.tex_coords(size)
    field = numpy.full_like(x, -1.0)
    reach = vt.tex_ease(t * 2.5)
    for angle, length, inner, bend, width in SPLINTERS:
        a = (numpy.cos(angle) * inner * reach, numpy.sin(angle) * inner * reach)
        b = (numpy.cos(angle) * length * reach, numpy.sin(angle) * length * reach)
        mid = ((a[0] + b[0]) / 2 - numpy.sin(angle) * bend, (a[1] + b[1]) / 2 + numpy.cos(angle) * bend)
        w = width * (1 - t)
        path = vt.tex_curve([a, mid, b], 16)
        field = numpy.maximum(field, vt.tex_stroke(x, y, path, [w * 0.4, w, 0.0],
                                                   start=numpy.clip(t * 1.4 - 0.3, 0, 1)))
    return vt.tex_edge(field, soft=0.005)


if __name__ == "__main__":
    vt.draw_texture("Crescent", crescent, size=512)
    vt.draw_texture("CrescentCore", crescent_core, size=512)
    vt.draw_texture("Glint", glint, size=256)
    vt.draw_texture("Spark", spark, size=256)
    vt.draw_texture("Glow", glow, size=256)
    vt.draw_texture("Ring", ring, size=512)
    vt.draw_texture("WindArc", wind_arc, size=512)
    vt.draw_texture("TrailStreak", trail_streak, size=256)
    vt.draw_flipbook("Dust", dust, grid=4, fps=16)
    vt.draw_flipbook("Splash", splash, grid=4, fps=30)
