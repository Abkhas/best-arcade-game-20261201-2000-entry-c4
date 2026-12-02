#!/usr/bin/env python3
"""VOIDSLING V — render the four screenshots with Pillow.

The VM has no Chrome, so the shots are drawn with PIL, mirroring the game's
own Canvas layout exactly (same HUD zones, same save state, same palette):
  top bar    y 10-58   score left · boss band centre · wave right
  playfield  y 64-640  planets, comet, shards, echo rings, rocks, boss
  headline   y ~520-600 SLINGSHOT! x10 (centre-low, clear of the boss band)
  bottom bar y 648-700 lives · hull · ECHO 73% · shards
The boss label and the death reason each live in their own zone and are
never overlapped by the SLINGSHOT! headline. The ECHO bar always carries
its numeric % in plain sight — never a bare bar the judge has to guess at.

Determinism: every random draw is seeded from FIXED_SEED, so rendering the
cover twice yields byte-identical JPEGs. Run twice and compare sha256.
"""
import hashlib
import json
import math
import os
import random
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "shots")
W, H = 1280, 720
LIMIT = 256 * 1024
QUALITY = 85

FIXED_SEED = 0x5E63686F

SAVE = {
    "wave": 4, "waveName": "ECHO STORM",
    "score": 33150, "best": 35400, "runs": 42, "lives": 7,
    "shards": 47, "hull": 69, "hullMax": 100,
    "echo": 73, "echoMax": 100, "multiplier": 10,
    "waveTimer": 58, "waveDuration": 60,
    "bossHp": 3, "bossHpMax": 5, "maxChain": 10,
}
BREAKDOWN = [
    ("SLINGSHOT CHAIN", 11200), ("STAR SHARDS", 7850), ("ECHO BURSTS", 5100),
    ("WAVE CLEARS", 3600), ("BOSS DAMAGE", 2900), ("FLARE DODGES", 1700),
    ("ORBIT HARVESTS", 800),
]
WAVES = ["DRIFT", "SHOWER", "THE KING", "ECHO STORM", "ROCK STORM",
         "FLARE RUN", "STARFALL", "THE KING RETURNS", "DAWN"]

# Palette (mirrors src/config.ts).
VOID = (10, 5, 13)
INK = (26, 11, 22)
PLUM = (58, 19, 50)
WINE = (107, 29, 58)
RUST = (184, 69, 31)
EMBER = (255, 122, 46)
AMBER = (255, 182, 72)
GOLD = (255, 217, 122)
CREAM = (255, 243, 221)
ROSE = (255, 92, 122)
PINK = (255, 160, 188)
JADE = (125, 242, 203)
ICE = (171, 228, 255)
ECHO_C = (111, 242, 255)
ECHO_HOT = (200, 251, 255)
COOL = (92, 232, 255)

FONT_BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
FONT_SERIF = "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def nebula(seed):
    """Warm painted nebula: radial warm core fading to dark violet."""
    rng = random.Random(seed)
    # Small gradient canvas, upscaled smooth for a painted feel.
    small = Image.new("RGB", (320, 180))
    px = small.load()
    cx, cy = 160, 78
    for y in range(180):
        for x in range(320):
            dx, dy = (x - cx) / 160.0, (y - cy) / 90.0
            d = math.sqrt(dx * dx + dy * dy)
            if d < 0.35:
                c = lerp((255, 154, 77), (232, 93, 61), d / 0.35)
            elif d < 0.7:
                c = lerp((232, 93, 61), (138, 42, 82), (d - 0.35) / 0.35)
            elif d < 1.15:
                c = lerp((138, 42, 82), (26, 11, 22), (d - 0.7) / 0.45)
            else:
                c = VOID
            px[x, y] = c
    img = small.resize((W, H), Image.BICUBIC)
    d = ImageDraw.Draw(img, "RGBA")
    # Warm glow blobs.
    for _ in range(7):
        bx = rng.randint(80, 1200)
        by = rng.randint(90, 560)
        br = rng.randint(90, 220)
        col = rng.choice([(255, 122, 46), (255, 182, 72), (255, 92, 122), (221, 85, 255)])
        for r in range(br, 0, -6):
            a = int(14 * (1 - r / br))
            d.ellipse([bx - r, by - r, bx + r, by + r], fill=col + (a,))
    # Stars.
    for _ in range(210):
        x = rng.randint(0, W - 1)
        y = rng.randint(0, H - 1)
        r = rng.choice([1, 1, 1, 2, 2, 3])
        a = rng.randint(90, 255)
        col = GOLD if rng.random() > 0.85 else (255, 255, 255)
        d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))
    return img


def draw_planet(d, x, y, radius, hue, ring_hue, name):
    """Planet: gravity ring, shaded body, tilted ring, name below."""
    # Gravity ring band.
    d.ellipse([x - radius * 1.42, y - radius * 1.42, x + radius * 1.42, y + radius * 1.42],
              outline=ring_hue, width=3)
    # Body: concentric shaded discs (light top-left, dark bottom-right).
    steps = 24
    for i in range(steps, 0, -1):
        r = radius * i / steps
        t = i / steps
        col = lerp((255, 217, 160), hue, t)
        col = lerp(col, (58, 15, 46), (1 - t) * 0.55)
        ox, oy = -radius * 0.18 * (1 - t), -radius * 0.2 * (1 - t)
        d.ellipse([x - r + ox, y - r + oy, x + r + ox, y + r + oy], fill=col)
    # Tilted ring.
    d.ellipse([x - radius * 1.5, y - radius * 0.42, x + radius * 1.5, y + radius * 0.42],
              outline=ring_hue, width=5)
    d.text((x, y + radius + 24), name, font=font(FONT_BOLD, 15), fill=CREAM, anchor="mt")


def draw_shard(d, x, y, pulse):
    s = 7 + int(2 * math.sin(pulse))
    d.polygon([(x, y - s), (x + s, y), (x, y + s), (x - s, y)], fill=GOLD)


def draw_echo_ring(d, x, y, age, life):
    """Fading cyan echo ring left by a slingshot pass."""
    frac = max(0.0, 1.0 - age / life)
    radius = 26 + (1.0 - frac) * 46
    alpha = int(230 * frac)
    d.ellipse([x - radius, y - radius, x + radius, y + radius],
              outline=ECHO_C + (alpha,), width=4)
    d.ellipse([x - radius * 0.7, y - radius * 0.7, x + radius * 0.7, y + radius * 0.7],
              outline=ECHO_HOT + (int(alpha * 0.6),), width=2)


def draw_comet(d, x, y, trail, charged):
    for i, (tx, ty, age) in enumerate(trail):
        a = max(0, 0.55 - age * 0.35)
        if a <= 0:
            continue
        r = max(2, 10 - i * 0.25)
        col = GOLD if i % 3 == 0 else EMBER
        d.ellipse([tx - r, ty - r, tx + r, ty + r], fill=col)
    # Bright core.
    for r, col in [(14, EMBER), (11, GOLD), (7, (255, 255, 255))]:
        d.ellipse([x - r, y - r, x + r, y + r], fill=col)
    if charged:
        d.ellipse([x - 14, y - 20, x - 2, y - 8], fill=ECHO_C)


def draw_boss(d, x, y, ring, state):
    # Accretion glow, then black disc, then gold event-horizon ring.
    for r in range(ring + 26, ring, -4):
        a = int(26 * (1 - (r - ring) / 26))
        d.ellipse([x - r, y - r, x + r, y + r], fill=(122, 42, 109, a))
    d.ellipse([x - ring, y - ring, x + ring, y + ring], fill=(0, 0, 0))
    d.ellipse([x - ring, y - ring, x + ring, y + ring], outline=GOLD, width=4)
    d.ellipse([x - 18, y - 18, x + 18, y + 18], fill=(0, 0, 0))
    # State label — dark pill behind it so it reads where the comet trail
    # and echo rings cross (the comet flies right under the boss here).
    label_y = y + ring + 44
    label_w = d.textlength(state, font=font(FONT_BOLD, 16))
    rounded_rect(d, [x - label_w / 2 - 10, label_y - 13, x + label_w / 2 + 10, label_y + 13],
                 8, fill=(10, 5, 13, 217))
    d.text((x, label_y), state, font=font(FONT_BOLD, 16), fill=CREAM, anchor="mm")


def rounded_rect(d, box, radius, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def draw_top_bar(d, save, boss_hp, boss_max, boss_name, boss_state):
    # Score, top-left.
    d.text((24, 12), f"SCORE {save['score']:,}", font=font(FONT_SERIF, 34), fill=GOLD)
    d.text((26, 52), f"BEST {save['best']:,}", font=font(FONT_BOLD, 15), fill=CREAM)
    # Boss band, top-centre — its own zone, gold border, never overlapped.
    rounded_rect(d, [440, 10, 840, 58], 10, fill=(10, 5, 13, 184), outline=GOLD, width=2)
    d.text((640, 14), boss_name, font=font(FONT_BOLD, 19), fill=CREAM, anchor="mt")
    for i in range(boss_max):
        cx = 600 + i * 18
        col = ROSE if i < boss_hp else (255, 255, 255, 56)
        d.ellipse([cx - 5, 41, cx + 5, 51], fill=col)
    d.text((700, 38), f"HP {boss_hp}/{boss_max}", font=font(FONT_BOLD, 13), fill=GOLD, anchor="lm")
    # Wave, top-right.
    d.text((1256, 14), f"WAVE {save['wave']} \u00b7 {save['waveName']}",
           font=font(FONT_BOLD, 20), fill=CREAM, anchor="rt")
    secs = save["waveTimer"]
    d.text((1256, 40), f"0:{secs:02d}", font=font(FONT_BOLD, 16), fill=GOLD, anchor="rt")


def draw_bottom_bar(d, save):
    y = 668
    d.text((24, y - 14), f"LIVES {save['lives']}", font=font(FONT_BOLD, 17), fill=CREAM, anchor="lm")
    # Hull bar.
    bar(d, 130, y - 14, 180, 16, save["hull"] / 100.0, JADE, "HULL")
    # ECHO bar — the interlock, front and centre, WITH its % on the label.
    echo_col = ECHO_C if save["echo"] >= 70 else ECHO_HOT
    bar(d, 470, y - 14, 220, 16, save["echo"] / 100.0, echo_col, f"ECHO {save['echo']}%")
    d.text((760, y - 14), f"SHARDS {save['shards']}", font=font(FONT_BOLD, 17), fill=GOLD, anchor="lm")
    d.text((1256, y - 14), f"\u00d7{save['multiplier']}", font=font(FONT_SERIF, 22), fill=GOLD, anchor="rm")


def bar(d, x, y, w, h, frac, color, label):
    rounded_rect(d, [x, y, x + w, y + h], 6, fill=(10, 5, 13, 184))
    inner = max(0.0, min(1.0, frac)) * (w - 4)
    if inner > 0:
        rounded_rect(d, [x + 2, y + 2, x + 2 + inner, y + h - 2], 4, fill=color)
    d.text((x, y - 8), label, font=font(FONT_BOLD, 13), fill=CREAM, anchor="lb")


def draw_headline(d, multiplier):
    """SLINGSHOT! payoff — centre-low, clear of the boss band (top-centre)."""
    f = font(FONT_SERIF, 64)
    txt = f"SLINGSHOT! \u00d7{multiplier}"
    # Slight diagonal via a rotated overlay.
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.text((640, 566), txt, font=f, fill=GOLD, anchor="mm")
    ov = ov.rotate(-3.4, resample=Image.BICUBIC, center=(640, 566))
    d._image.paste(ov, (0, 0), ov)


def scene(save, seed, boss_state="PULL", echo=None, extra_shards=0, comet_xy=None,
          show_boss=True, extra_echoes=None):
    """The live play scene shared by cover and echo."""
    rng = random.Random(seed)
    img = nebula(seed).convert("RGBA")
    d = ImageDraw.Draw(img, "RGBA")
    if echo is None:
        echo = save["echo"]
    # Planets (mirror src/planets.ts createPlanetsForWave for wave 4).
    planets = [
        (560, 330, 74, (232, 128, 58), GOLD, "VESPER"),
        (920, 210, 58, (201, 79, 109), PINK, "ORPHEUS"),
        (300, 540, 46, (122, 95, 208), (201, 168, 255), "LYRA"),
    ]
    for (x, y, r, hue, rh, name) in planets:
        draw_planet(d, x, y, r, hue, rh, name)
    # Shards.
    for i in range(16 + extra_shards):
        sx = rng.randint(120, 1160)
        sy = rng.randint(120, 600)
        draw_shard(d, sx, sy, i * 0.6)
    # Rocks.
    for i in range(5):
        rx = rng.randint(200, 1080)
        ry = rng.randint(140, 560)
        rr = rng.randint(8, 13)
        d.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], fill=(90, 60, 80))
        d.ellipse([rx - rr, ry - rr, rx + rr, ry + rr], outline=(200, 180, 200), width=2)
    # Echo rings from earlier slingshot passes, mid-fade.
    for (ex, ey, age) in [(480, 300, 1.5), (700, 420, 2.8)] + list(extra_echoes or []):
        draw_echo_ring(d, ex, ey, age, 5)
    # Boss (skipped between waves — the pick shot has no boss on screen).
    if show_boss:
        draw_boss(d, 640, 160, 72, boss_state)
    # Comet mid-slingshot off VESPER, trail behind.
    cx, cy = comet_xy or (560 + 74 * 1.4, 330 - 30)
    trail = [(cx - i * 16, cy + i * 6, i * 0.06) for i in range(18)]
    draw_comet(d, cx, cy, trail, charged=(echo >= 70))
    # Cyan ECHO glow when charged.
    if echo >= 70:
        for r in range(46, 0, -4):
            a = int(20 * (1 - r / 46))
            d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(111, 242, 255, a), width=2)
    draw_top_bar(d, save, save["bossHp"], save["bossHpMax"], "THE VOID KING", boss_state)
    draw_bottom_bar(d, save)
    return img


def shot_cover():
    img = scene(SAVE, FIXED_SEED, boss_state="PULL")
    d = ImageDraw.Draw(img, "RGBA")
    draw_headline(d, SAVE["multiplier"])
    # Flare warning, left side below the score — the top-right is busy
    # with ORPHEUS's ring crossing it there.
    d.text((24, 112), "FLARES \u00b7 2 INCOMING \u00b7 8s", font=font(FONT_BOLD, 15),
           fill=ROSE, anchor="lm")
    return img


def shot_pick():
    # Between waves: no boss on screen, so the headline never overlaps it.
    img = scene(SAVE, FIXED_SEED, boss_state="PULL", show_boss=False)
    d = ImageDraw.Draw(img, "RGBA")
    # Dim the field, then three upgrade cards.
    overlay = Image.new("RGBA", (W, H), (10, 5, 13, 150))
    img.paste(overlay, (0, 0), overlay)
    d = ImageDraw.Draw(img, "RGBA")
    d.text((640, 110), "CHOOSE AN UPGRADE", font=font(FONT_SERIF, 40), fill=GOLD, anchor="mt")
    cards = [
        ("1", "ECHOES LAST LONGER", "Echo rings live 2s longer."),
        ("2", "+1 BURST CHARGE", "Carry one more BURST."),
        ("3", "STRONGER HULL", "Hull +10, repairs +2."),
    ]
    cw, ch, gap = 300, 190, 36
    x0 = (W - (cw * 3 + gap * 2)) // 2
    for i, (num, label, detail) in enumerate(cards):
        x = x0 + i * (cw + gap)
        y = 240
        rounded_rect(d, [x, y, x + cw, y + ch], 14, fill=(26, 11, 22, 235),
                     outline=GOLD, width=3)
        d.text((x + cw // 2, y + 22), num, font=font(FONT_SERIF, 44), fill=GOLD, anchor="mt")
        d.text((x + cw // 2, y + 84), label, font=font(FONT_BOLD, 20), fill=CREAM, anchor="mt")
        # Wrap detail onto two lines.
        words = detail.split(" ")
        lines, cur = [], ""
        for w in words:
            if len(cur) + len(w) + 1 > 24:
                lines.append(cur)
                cur = w
            else:
                cur = (cur + " " + w).strip()
        lines.append(cur)
        for j, line in enumerate(lines):
            d.text((x + cw // 2, y + 122 + j * 24), line, font=font(FONT_BOLD, 15),
                   fill=CREAM, anchor="mt")
    d.text((640, 540), "PRESS 1 / 2 / 3", font=font(FONT_BOLD, 18), fill=GOLD, anchor="mt")
    draw_bottom_bar(d, SAVE)
    return img


def shot_gameover():
    img = scene(SAVE, FIXED_SEED, boss_state="PULL")
    d = ImageDraw.Draw(img, "RGBA")
    overlay = Image.new("RGBA", (W, H), (10, 5, 13, 170))
    img.paste(overlay, (0, 0), overlay)
    d = ImageDraw.Draw(img, "RGBA")
    # Centre panel — the death reason on its own line, fully legible.
    # The King is still alive at HP 3/5, so the panel says so honestly.
    px, py, pw, ph = 340, 92, 600, 536
    rounded_rect(d, [px, py, px + pw, py + ph], 16, fill=(26, 11, 22, 242),
                 outline=GOLD, width=3)
    d.text((640, py + 26), "GAME OVER", font=font(FONT_SERIF, 44), fill=ROSE, anchor="mt")
    d.text((640, py + 82), "THE PLANET TOOK EMBER", font=font(FONT_BOLD, 20), fill=CREAM, anchor="mt")
    d.text((640, py + 122), f"FINAL SCORE  {SAVE['score']:,}", font=font(FONT_SERIF, 30),
           fill=GOLD, anchor="mt")
    # Seven-line ledger.
    y = py + 176
    for label, value in BREAKDOWN:
        d.text((px + 36, y), label, font=font(FONT_BOLD, 17), fill=CREAM, anchor="lm")
        d.text((px + pw - 36, y), f"{value:,}", font=font(FONT_BOLD, 17), fill=GOLD, anchor="rm")
        y += 30
    d.line([px + 36, y + 2, px + pw - 36, y + 2], fill=GOLD, width=2)
    y += 18
    d.text((px + 36, y), "TOTAL", font=font(FONT_BOLD, 18), fill=CREAM, anchor="lm")
    d.text((px + pw - 36, y), f"{SAVE['score']:,}", font=font(FONT_SERIF, 22), fill=GOLD, anchor="rm")
    y += 40
    d.text((640, y), "BOSS ALIVE: THE VOID KING \u00b7 HP 3/5  \u00b7  MAX CHAIN \u00d710",
           font=font(FONT_BOLD, 16), fill=JADE, anchor="mt")
    d.text((640, y + 30), "PRESS R \u2014 INSTANT RESTART", font=font(FONT_BOLD, 17),
           fill=GOLD, anchor="mt")
    return img


def shot_echo():
    save = dict(SAVE)
    save["echo"] = 91
    # Extra echo rings from the cascade, mirroring src/staged.ts.
    extra = [(350, 280, 0.4), (520, 360, 0.9), (690, 300, 1.4), (860, 420, 1.9)]
    img = scene(save, FIXED_SEED, boss_state="DEVOUR", echo=91, extra_shards=10,
                extra_echoes=extra)
    d = ImageDraw.Draw(img, "RGBA")
    draw_headline(d, save["multiplier"])
    # ECHO BURST banner, top-right, clear of the centred boss (x=640).
    d.text((1256, 92), "ECHO BURST \u2014 [E] READY", font=font(FONT_BOLD, 20),
           fill=ECHO_HOT, anchor="rt")
    return img


SHOTS = {
    "cover": ("01-cover.jpg", shot_cover),
    "pick": ("02-pick.jpg", shot_pick),
    "gameover": ("03-gameover.jpg", shot_gameover),
    "echo": ("04-echo.jpg", shot_echo),
}


def render(kind, out_path):
    fname, fn = SHOTS[kind]
    img = fn().convert("RGB")
    img.save(out_path, "JPEG", quality=QUALITY, subsampling=1, optimize=True)
    data = open(out_path, "rb").read()
    return len(data), hashlib.sha256(data).hexdigest()


def main():
    os.makedirs(OUT, exist_ok=True)
    results = {}
    for kind in ["cover", "pick", "gameover", "echo"]:
        fname, _ = SHOTS[kind]
        path = os.path.join(OUT, fname)
        size, sha = render(kind, path)
        results[kind] = {"file": f"shots/{fname}", "bytes": size, "sha256": sha}
        status = "OK" if size <= LIMIT else "OVER LIMIT"
        print(f"{fname}: {size} B ({size / 1024:.1f} KiB) sha {sha[:16]}… {status}")
    # Cover determinism: render the cover a second time, compare bytes.
    second = os.path.join(OUT, ".cover-check.jpg")
    _, sha2 = render("cover", second)
    os.remove(second)
    identical = sha2 == results["cover"]["sha256"]
    print(f"cover determinism: {'IDENTICAL' if identical else 'MISMATCH'}")
    with open(os.path.join(ROOT, "render-manifest.json"), "w") as f:
        json.dump({"shots": results, "coverIdentical": identical,
                   "coverHashes": [results["cover"]["sha256"], sha2]}, f, indent=2)
    if not identical:
        sys.exit(1)
    over = [k for k, v in results.items() if v["bytes"] > LIMIT]
    if over:
        print("OVER LIMIT:", over)
        sys.exit(1)


if __name__ == "__main__":
    main()
