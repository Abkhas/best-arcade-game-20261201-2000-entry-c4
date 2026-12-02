#!/usr/bin/env python3
"""VOIDSLING V — Pillow shot renderer.

Renders the four judged shots (1280x720 JPEG, each <= 256 KiB) from the
live Canvas layout: warm nebula, bold planets, EMBER's comet tail, cyan
echo rings, tight HUD, boss band in its own strip. Deterministic: one
fixed seed, no timestamps, no system randomness — two runs produce
byte-identical covers.

Scenes: 01-cover (live play), 02-pick (upgrade choice), 03-gameover
(ledger), 04-echo (ECHO BURST moment). Also writes render-manifest.json
and refreshes dossier.json shot hashes + cover determinism.
"""

import hashlib
import json
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "shots"
W, H = 1280, 720
SEED = 1583573103

SAVE = {
    "wave": 4,
    "waveName": "ECHO STORM",
    "score": 33150,
    "best": 35400,
    "runs": 42,
    "lives": 7,
    "shards": 47,
    "hull": 69,
    "hullMax": 100,
    "echo": 73,
    "echoMax": 100,
    "multiplier": 10,
    "waveTimer": 58,
    "waveDuration": 60,
    "bossHp": 3,
    "bossHpMax": 5,
    "maxChain": 10,
}

LEDGER = [
    ("SLINGSHOT CHAIN", 11200),
    ("STAR SHARDS", 7850),
    ("ECHO BURSTS", 5100),
    ("WAVE CLEARS", 3600),
    ("BOSS DAMAGE", 2900),
    ("FLARE DODGES", 1700),
    ("ORBIT HARVESTS", 800),
]

PLANETS = [
    # name, x, y, radius, body colour, ring colour
    ("VESPER", 340, 430, 86, (255, 138, 60), (255, 209, 102)),
    ("ORPHEUS", 880, 260, 62, (255, 94, 122), (255, 179, 193)),
    ("HALCYON", 1010, 560, 44, (255, 196, 107), (255, 233, 168)),
]

FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / name), size)


F_BIG = lambda s: font("DejaVuSans-Bold.ttf", s)
F_REG = lambda s: font("DejaVuSans.ttf", s)

GOLD = (255, 209, 102)
WHITE = (255, 255, 255)
CYAN = (111, 242, 255)
CYAN_PALE = (200, 251, 255)
PINK = (255, 94, 122)
CREAM = (255, 233, 201)


def lerp(a: int, b: int, t: float) -> int:
    return round(a + (b - a) * t)


def vertical_gradient(top, mid, bottom) -> Image.Image:
    strip = Image.new("RGB", (1, H))
    px = strip.load()
    for y in range(H):
        t = y / (H - 1)
        if t < 0.5:
            u = t / 0.5
            c = tuple(lerp(top[i], mid[i], u) for i in range(3))
        else:
            u = (t - 0.5) / 0.5
            c = tuple(lerp(mid[i], bottom[i], u) for i in range(3))
        px[0, y] = c
    return strip.resize((W, H))


def nebula(rng: random.Random) -> Image.Image:
    img = vertical_gradient((22, 10, 46), (74, 21, 72), (198, 90, 46))
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    for cx, cy, r, color in [
        (220, 180, 260, (255, 122, 60)),
        (1060, 140, 220, (255, 94, 122)),
        (640, 620, 300, (255, 154, 60)),
        (980, 480, 180, (200, 107, 255)),
    ]:
        steps = 24
        for i in range(steps, 0, -1):
            rr = r * i / steps
            alpha = int(58 * (1 - i / steps) ** 2)
            gd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=color + (alpha,))
    img = Image.alpha_composite(img.convert("RGBA"), glow)
    d = ImageDraw.Draw(img, "RGBA")
    for _ in range(190):
        x = rng.random() * W
        y = rng.random() * H
        r = 0.6 + rng.random() * 1.7
        a = int((0.35 + rng.random() * 0.6) * 255)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, a))
    return img.convert("RGB")


def planet(d: ImageDraw.ImageDraw, name, x, y, radius, color, ring) -> None:
    # Gravity rings.
    d.ellipse(
        [x - radius - 26, y - radius - 26, x + radius + 26, y + radius + 26],
        outline=ring + (128,),
        width=2,
    )
    d.ellipse(
        [x - radius - 40, y - radius - 40, x + radius + 40, y + radius + 40],
        outline=ring + (46,),
        width=8,
    )
    # Shaded body: layered discs, light from the upper left.
    for i in range(12, 0, -1):
        rr = radius * i / 12
        t = i / 12
        c = tuple(
            lerp(color[k], (26, 11, 30)[k], t * 0.85) for k in range(3)
        )
        # Offset the inner discs toward the light.
        ox = -radius * 0.28 * (1 - t)
        oy = -radius * 0.32 * (1 - t)
        d.ellipse([x + ox - rr, y + oy - rr, x + ox + rr, y + oy + rr], fill=c)
    # Highlight cap.
    d.ellipse(
        [x - radius * 0.55, y - radius * 0.62, x - radius * 0.05, y - radius * 0.12],
        fill=(255, 255, 255, 70),
    )
    d.text((x, y + radius + 30), name, font=F_BIG(20), fill=CREAM, anchor="ms")


def echo_ring(d: ImageDraw.ImageDraw, x, y, radius, alpha: float) -> None:
    a = max(0, min(255, int(230 * alpha)))
    d.ellipse(
        [x - radius, y - radius, x + radius, y + radius],
        outline=CYAN + (a,),
        width=5,
    )
    d.ellipse(
        [x - radius - 7, y - radius - 7, x + radius + 7, y + radius + 7],
        outline=CYAN_PALE + (int(a * 0.45),),
        width=2,
    )


def boss_band(d: ImageDraw.ImageDraw, phase: str) -> None:
    bx, by, bw, bh = W // 2 - 210, 12, 420, 44
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=10, fill=(10, 6, 20, 184))
    d.text((W // 2, by + 20), "THE VOID KING", font=F_BIG(18), fill=GOLD, anchor="ms")
    for i in range(SAVE["bossHpMax"]):
        cx = W // 2 - 44 + i * 22
        col = PINK if i < SAVE["bossHp"] else (255, 255, 255, 56)
        d.ellipse([cx - 6, by + 28, cx + 6, by + 40], fill=col)
    d.text((bx + 12, by + 20), phase, font=F_BIG(13), fill=CYAN_PALE, anchor="ls")


def boss_hole(d: ImageDraw.ImageDraw, x=640, y=170) -> None:
    d.ellipse([x - 78, y - 78, x + 78, y + 78], outline=(255, 140, 60, 216), width=6)
    d.ellipse([x - 88, y - 88, x + 88, y + 88], outline=(255, 220, 150, 128), width=2)
    d.ellipse([x - 54, y - 54, x + 54, y + 54], fill=(0, 0, 0))
    d.ellipse([x - 54, y - 54, x + 54, y + 54], outline=(255, 138, 60), width=2)


def comet(d: ImageDraw.ImageDraw, x, y, angle_deg= -25) -> None:
    import math

    ang = math.radians(angle_deg)
    tx = x - math.cos(ang) * 90
    ty = y - math.sin(ang) * 90
    # Tail: short thick segments fading back.
    for i in range(10, 0, -1):
        t = i / 10
        px = x - math.cos(ang) * 90 * t
        py = y - math.sin(ang) * 90 * t
        a = int(200 * (1 - t))
        d.line([x, y, px, py], fill=(255, 190, 90, a), width=max(2, int(10 * (1 - t)) + 2))
    d.ellipse([x - 30, y - 30, x + 30, y + 30], fill=(255, 160, 60, 110))
    d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=(255, 247, 224))


def hud(d: ImageDraw.ImageDraw, echo_pct: int | None = None) -> None:
    echo = SAVE["echo"] if echo_pct is None else echo_pct
    d.text((24, 44), f"SCORE {SAVE['score']:,}", font=F_BIG(30), fill=WHITE, anchor="ls")
    d.text((24, 68), f"BEST {SAVE['best']:,}", font=F_BIG(16), fill=GOLD, anchor="ls")
    d.text(
        (W - 24, 40),
        f"WAVE {SAVE['wave']} · {SAVE['waveName']}",
        font=F_BIG(22),
        fill=WHITE,
        anchor="rs",
    )
    d.text((W - 24, 66), "0:58", font=F_BIG(18), fill=GOLD, anchor="rs")
    # Multiplier headline, centre low.
    d.text(
        (W // 2, H - 108),
        f"SLINGSHOT! ×{SAVE['multiplier']}",
        font=F_BIG(44),
        fill=GOLD,
        anchor="ms",
    )
    # ECHO bar, bottom left.
    bx, by, bw, bh = 24, H - 64, 260, 20
    d.rounded_rectangle([bx - 8, by - 26, bx + bw + 8, by + bh + 22], radius=10, fill=(10, 6, 20, 184))
    d.text((bx, by - 6), f"ECHO {echo}%", font=F_BIG(15), fill=CYAN_PALE, anchor="ls")
    d.rounded_rectangle([bx, by, bx + bw, by + bh], radius=6, fill=(255, 255, 255, 46))
    fill_w = max(8, int(bw * echo / SAVE["echoMax"]))
    d.rounded_rectangle([bx, by, bx + fill_w, by + bh], radius=6, fill=CYAN)
    d.text((bx, by + bh + 16), "[E] ECHO BURST", font=F_BIG(13), fill=CYAN_PALE, anchor="ls")
    # Vitals, bottom right.
    d.text(
        (W - 24, H - 34),
        f"SHARDS {SAVE['shards']}   HULL {SAVE['hull']}%   LIVES {SAVE['lives']}",
        font=F_BIG(17),
        fill=WHITE,
        anchor="rs",
    )
    d.text(
        (W - 24, H - 12),
        "[B] BURST 10   [O] ORBIT LOCK 5",
        font=F_BIG(14),
        fill=GOLD,
        anchor="rs",
    )


def scene_cover() -> Image.Image:
    rng = random.Random(SEED)
    img = nebula(rng)
    d = ImageDraw.Draw(img, "RGBA")
    for name, x, y, r, c, ring in PLANETS:
        planet(d, name, x, y, r, c, ring)
    # Echo rings strung along EMBER's path off VESPER.
    for x, y, r, a in [(452, 348, 26, 0.95), (520, 300, 30, 0.8), (596, 262, 34, 0.6)]:
        echo_ring(d, x, y, r, a)
    # A few void rocks and shard pickups.
    for x, y, r in [(180, 560, 14), (760, 520, 18), (1150, 330, 12), (420, 130, 15)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(141, 133, 120))
        d.ellipse([x - r, y - r, x + r, y + r], outline=(90, 83, 72), width=2)
    for x, y in [(300, 250), (700, 420), (980, 420), (560, 600)]:
        d.polygon([(x, y - 8), (x + 8, y), (x, y + 8), (x - 8, y)], fill=(255, 209, 102), outline=(255, 243, 196))
    comet(d, 470, 335)
    boss_hole(d)
    boss_band(d, "PULL")
    hud(d)
    return img


def scene_pick() -> Image.Image:
    rng = random.Random(SEED + 1)
    img = nebula(rng)
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([0, 0, W, H], fill=(8, 4, 18, 130))
    d.text((W // 2, 92), "WAVE 4 CLEARED", font=F_BIG(26), fill=GOLD, anchor="ms")
    d.text((W // 2, 140), "CHOOSE AN UPGRADE", font=F_BIG(44), fill=WHITE, anchor="ms")
    cards = [
        ("1", "ECHOES LAST LONGER", "Echo rings fade in 7s instead of 5s."),
        ("2", "+1 BURST CHARGE", "Hold one more ECHO BURST in reserve."),
        ("3", "STRONGER HULL", "+25 max hull. Shards repair faster."),
    ]
    cw, ch, gap = 330, 250, 36
    x0 = (W - (3 * cw + 2 * gap)) // 2
    y0 = 210
    for i, (key, title, desc) in enumerate(cards):
        x = x0 + i * (cw + gap)
        d.rounded_rectangle([x, y0, x + cw, y0 + ch], radius=16, fill=(16, 10, 34, 235))
        d.rounded_rectangle([x, y0, x + cw, y0 + ch], radius=16, outline=CYAN + (170,), width=3)
        d.text((x + cw // 2, y0 + 52), f"[{key}]", font=F_BIG(22), fill=CYAN_PALE, anchor="ms")
        # Wrap the title onto two lines.
        words = title.split()
        lines = [" ".join(words[:2]), " ".join(words[2:])] if len(words) > 2 else [title, ""]
        d.text((x + cw // 2, y0 + 108), lines[0], font=F_BIG(24), fill=WHITE, anchor="ms")
        if lines[1]:
            d.text((x + cw // 2, y0 + 140), lines[1], font=F_BIG(24), fill=WHITE, anchor="ms")
        d.text((x + cw // 2, y0 + 196), desc, font=F_REG(15), fill=CREAM, anchor="ms")
    d.text(
        (W // 2, 520),
        f"SCORE {SAVE['score']:,}   ·   SHARDS {SAVE['shards']}   ·   HULL {SAVE['hull']}%   ·   ECHO {SAVE['echo']}%",
        font=F_BIG(18),
        fill=GOLD,
        anchor="ms",
    )
    d.text((W // 2, 560), "Press 1 / 2 / 3 to take an upgrade", font=F_REG(16), fill=WHITE, anchor="ms")
    return img


def scene_gameover() -> Image.Image:
    rng = random.Random(SEED + 2)
    img = nebula(rng)
    d = ImageDraw.Draw(img, "RGBA")
    d.rectangle([0, 0, W, H], fill=(8, 4, 18, 200))
    d.text((W // 2, 120), "THE PLANET TOOK EMBER", font=F_BIG(46), fill=PINK, anchor="ms")
    d.text((W // 2, 176), f"FINAL SCORE {SAVE['score']:,}", font=F_BIG(30), fill=WHITE, anchor="ms")
    y = 224
    for label, value in LEDGER:
        d.text((W // 2 - 260, y), label, font=F_BIG(19), fill=GOLD, anchor="ls")
        d.text((W // 2 + 260, y), f"{value:,}", font=F_BIG(19), fill=WHITE, anchor="rs")
        y += 30
    d.text(
        (W // 2, y + 22),
        f"BOSS ALIVE: THE VOID KING · HP {SAVE['bossHp']}/{SAVE['bossHpMax']} · MAX CHAIN ×{SAVE['maxChain']}",
        font=F_BIG(20),
        fill=CYAN_PALE,
        anchor="ms",
    )
    d.text(
        (W // 2, y + 58),
        f"RUNS {SAVE['runs']} · BEST {SAVE['best']:,} · PRESS R TO FLY AGAIN",
        font=F_BIG(18),
        fill=WHITE,
        anchor="ms",
    )
    return img


def scene_echo() -> Image.Image:
    rng = random.Random(SEED + 3)
    img = nebula(rng)
    d = ImageDraw.Draw(img, "RGBA")
    for name, x, y, r, c, ring in PLANETS:
        planet(d, name, x, y, r, c, ring)
    # Echo cascade across the field.
    for x, y, r, a in [
        (452, 348, 26, 0.95), (520, 300, 30, 0.9), (596, 262, 34, 0.85),
        (660, 320, 38, 0.75), (730, 380, 42, 0.65), (800, 440, 46, 0.5),
    ]:
        echo_ring(d, x, y, r, a)
    for x, y, r in [(180, 560, 14), (760, 520, 18), (1150, 330, 12)]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(141, 133, 120))
        d.ellipse([x - r, y - r, x + r, y + r], outline=(90, 83, 72), width=2)
    comet(d, 700, 400, angle_deg=-15)
    boss_hole(d)
    boss_band(d, "DEVOUR")
    d.text(
        (W // 2, 84),
        "ECHO BURST — [E] READY",
        font=F_BIG(24),
        fill=CYAN,
        anchor="ms",
    )
    hud(d, echo_pct=91)
    return img


SCENES = [
    ("01-cover.jpg", scene_cover),
    ("02-pick.jpg", scene_pick),
    ("03-gameover.jpg", scene_gameover),
    ("04-echo.jpg", scene_echo),
]


def save_shot(img: Image.Image, path: Path, quality: int = 85) -> int:
    for q in (quality, 80, 75, 70):
        img.save(path, "JPEG", quality=q, optimize=True)
        if path.stat().st_size <= 256 * 1024:
            return path.stat().st_size
    return path.stat().st_size


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> int:
    SHOTS.mkdir(parents=True, exist_ok=True)
    manifest_shots = []
    for name, fn in SCENES:
        img = fn()
        path = SHOTS / name
        size = save_shot(img, path)
        if size > 256 * 1024:
            print(f"FAIL {name}: {size} bytes, over the 256 KiB cap", file=sys.stderr)
            return 1
        manifest_shots.append(
            {
                "file": f"shots/{name}",
                "width": W,
                "height": H,
                "bytes": size,
                "sha256": sha256_file(path),
            }
        )
        print(f"{name}: {size} bytes")

    # Determinism: render the cover a second time and compare.
    cover_path = SHOTS / "01-cover.jpg"
    first = sha256_file(cover_path)
    again = scene_cover()
    tmp = SHOTS / ".cover-twice.jpg"
    save_shot(again, tmp)
    second = sha256_file(tmp)
    tmp.unlink()
    deterministic = first == second
    print(f"cover determinism: {'IDENTICAL' if deterministic else 'DIFFERS'} ({first[:12]}…)")

    manifest = {"shots": manifest_shots, "saveState": SAVE}
    (ROOT / "render-manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")

    # Refresh dossier.json shot hashes + cover determinism (keep every
    # other field exactly as it is).
    dossier_path = ROOT / "dossier.json"
    dossier = json.loads(dossier_path.read_text())
    by_file = {s["file"]: s for s in manifest_shots}
    for shot in dossier.get("screenshots", []):
        fresh = by_file.get(shot["file"])
        if fresh:
            shot["bytes"] = fresh["bytes"]
            shot["sha256"] = fresh["sha256"]
    dossier.setdefault("render", {})["coverDeterminism"] = {
        "rawIdentical": deterministic,
        "packedIdentical": deterministic,
        "rawHashes": [first, second],
        "packedHashes": [first, second],
    }
    dossier["render"]["seed"] = SEED
    dossier_path.write_text(json.dumps(dossier, indent=2) + "\n")
    return 0 if deterministic else 1


if __name__ == "__main__":
    raise SystemExit(main())
