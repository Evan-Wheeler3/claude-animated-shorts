"""Build deterministic transparent Hold Up effect atlases."""
import json
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent / "effects"
SIZE = 192
SCALE = 2
COLUMNS = 4
FPS = 30
INK = "#292030"
SMOKE = ("#544052", "#756478", "#a394a4")
DUST = ("#8f6256", "#b88a6f", "#dec09b")
STEAM = ("#8392a7", "#bbcddd", "#eef2ed")
FIRE = ("#af4748", "#e88243", "#ffd677")
WATER = ("#326785", "#629fb1", "#c1e7e4")


class Canvas:
    def __init__(self):
        self.image = Image.new("RGBA", (SIZE * SCALE, SIZE * SCALE))
        self.draw = ImageDraw.Draw(self.image)

    @staticmethod
    def color(hex_color, opacity):
        return tuple(bytes.fromhex(hex_color[1:])) + (round(255 * max(0, min(1, opacity))),)

    def polygon(self, points, color, opacity=1):
        if opacity > 0:
            self.draw.polygon([(x * SCALE, y * SCALE) for x, y in points], self.color(color, opacity))

    def line(self, points, color, width, opacity=1):
        if opacity > 0:
            self.draw.line([(x * SCALE, y * SCALE) for x, y in points],
                           self.color(color, opacity), width=max(1, round(width * SCALE)))

    def puff(self, x, y, rx, ry, palette, opacity, seed, *, ink=True):
        rng = random.Random(seed)
        lobes = [rng.uniform(.85, 1.1) for _ in range(14)]

        def outline(cx, cy, sx, sy):
            corners = [(cx + math.cos(i * math.tau / 14) * sx * lobe,
                        cy + math.sin(i * math.tau / 14) * sy * lobe)
                       for i, lobe in enumerate(lobes)]
            return [
                (first[0] + (second[0] - first[0]) * weight,
                 first[1] + (second[1] - first[1]) * weight)
                for first, second in zip(corners, corners[1:] + corners[:1])
                for weight in (.24, .76)
            ]

        if ink:
            self.polygon(outline(x, y, rx + 1.2, ry + 1.2), INK, opacity)
        self.polygon(outline(x, y, rx, ry), palette[0], opacity)
        self.polygon(outline(x - rx * .1, y - ry * .18, rx * .79, ry * .72), palette[1], opacity)
        self.polygon(outline(x - rx * .23, y - ry * .37, rx * .47, ry * .45), palette[2], opacity)

    def frame(self):
        return self.image.resize((SIZE, SIZE), Image.Resampling.LANCZOS)


def rise(canvas, t, palette, *, spread, drift, count, looping=False, horizontal=False):
    for i in reversed(range(count)):
        age = (t + i / count) % 1 if looping else (t - i * .035) * 1.3
        if not 0 < age < 1:
            continue
        fade = min(1, age * 8, (1 - age) * 3.5)
        waviness = math.sin(age * 5 + i * 1.7)
        x = 92 + drift * age + waviness * 9 * age
        y = 151 - (11 if horizontal else 103) * age
        r = 5 + spread * age
        canvas.puff(x, y, r * (1.35 if horizontal else 1), r * (.65 if horizontal else .82),
                    palette, fade * .88, i, ink=palette != STEAM)


def radial_dust(canvas, t, *, count, reach, height, palette=DUST, seed=27, trail=False):
    for i in range(count):
        rand = random.Random(seed + i)
        age = t - rand.uniform(0, .17)
        if age <= 0:
            continue
        ease = 1 - (1 - min(age, 1)) ** 3
        direction = rand.uniform(-1, .2) if trail else rand.uniform(-1, 1)
        x = 96 + direction * reach * ease
        y = 151 - math.sin(age * math.pi * .83) * height * rand.uniform(.45, 1)
        radius = rand.uniform(5, 9) + age * rand.uniform(7, 17)
        fade = min(1, age * 14, (1 - t) * 4)
        canvas.puff(x, y, radius, radius * rand.uniform(.48, .77), palette, fade, i)


def streaks(canvas, t, *, count, seed, fan, speed, gravity, sparkle=False):
    for i in range(count):
        rand = random.Random(seed + i)
        age = t - rand.uniform(0, .18)
        if age <= 0:
            continue
        angle = -math.pi / 2 + rand.uniform(-fan, fan)
        velocity = rand.uniform(.32, 1) * speed
        x = 94 + math.cos(angle) * velocity * age
        y = 145 + math.sin(angle) * velocity * age + gravity * age * age
        fade = min(1, age * 25, (1 - t) * 3)
        length = (10 + rand.random() * 7) * (1 - age * .72)
        tail = (x - length * math.cos(angle), y - length * math.sin(angle))
        canvas.line([tail, (x, y)], "#b95342", 5, fade)
        canvas.line([tail, (x, y)], "#ffad53", 3, fade)
        if sparkle or i % 3 == 0:
            canvas.line([(x - 2, y), (x + 2, y)], "#fff1ac", 2, fade)
            canvas.line([(x, y - 2), (x, y + 2)], "#fff1ac", 2, fade)


def mushroom_component(canvas, t, layer):
    grow = min(1, t * 2.3)
    fade = min(1, t * 6, (1 - t) * 4.5)
    if layer == "base":
        for i in range(7):
            x = 96 + (i - 3) * 19 * grow
            canvas.puff(x, 155 - (i % 3) * 4, 6 + 18 * grow, 4 + 9 * grow, DUST, fade, i)
    elif layer == "stem":
        for i in range(7):
            x = 96 + math.sin(i * 1.5) * 5 * grow
            y = 147 - i * 12 * grow
            canvas.puff(x, y, 5 + (11 - i * .65) * grow, 4 + 10 * grow, SMOKE, fade, 30 + i)
    else:
        for i, (x, y, r) in enumerate([(-26, 2, 19), (25, 2, 19), (0, 10, 30),
                                          (-39, -9, 22), (40, -8, 23), (0, -14, 32),
                                          (-22, -22, 26), (22, -24, 25), (0, -31, 27)]):
            canvas.puff(96 + x * grow, 145 - 73 * grow + y * grow,
                        max(1, r * grow), max(1, r * .69 * grow), SMOKE, fade, 55 + i)


def mushroom(canvas, t):
    for layer in ("base", "stem", "cap"):
        isolated = Canvas()
        mushroom_component(isolated, t, layer)
        canvas.image.alpha_composite(isolated.image)


def fireball(canvas, t):
    radial_dust(canvas, t, count=8, reach=56, height=45, palette=SMOKE, seed=11)
    flare = min(1, t * 9, (1 - t) * 5)
    if t < .55:
        for i in range(9):
            theta = i * math.tau / 9
            radius = 6 + 21 * min(1, t * 4)
            x = 96 + math.cos(theta) * radius
            y = 114 + math.sin(theta) * radius * .85
            canvas.puff(x, y, 11 + t * 28, 10 + t * 24, FIRE, flare * (1 - t), 70 + i)
    streaks(canvas, t, count=8, seed=66, fan=1.35, speed=93, gravity=67)


def splash(canvas, t):
    fade = min(1, t * 13, (1 - t) * 4)
    spread = 14 + t * 56
    h = 65 * math.sin(t * math.pi)
    canvas.polygon([(96 - spread, 152), (96 - spread * .66, 142 - h * .6),
                    (79, 145 - h * .14), (94, 149 - h), (104, 144 - h * .22),
                    (96 + spread * .73, 145 - h * .69), (96 + spread, 152)], WATER[0], fade)
    canvas.line([(96 - spread, 151), (96, 154), (96 + spread, 151)], WATER[2], 3, fade)
    for i in range(11):
        rand = random.Random(110 + i)
        x = 96 + rand.uniform(-75, 75) * t
        y = 151 - rand.uniform(20, 121) * t + rand.uniform(20, 70) * t * t
        canvas.puff(x, y, 2 + rand.random() * 3, 3, WATER, fade, i, ink=False)


def embers(canvas, t):
    for i in range(16):
        rand = random.Random(120 + i)
        age = (t + rand.random()) % 1
        fade = math.sin(math.pi * age) ** 1.3
        x = 94 + rand.uniform(-44, 44) * age + math.sin(age * 8 + i) * 12
        y = 156 - age * rand.uniform(75, 137)
        radius = rand.uniform(1, 4) * (1 - age * .5)
        canvas.polygon([(x - radius, y), (x, y - radius * 1.6), (x + radius, y),
                        (x, y + radius)], FIRE[2 if i % 3 else 1], fade)


def fog(canvas, t):
    for i in range(8):
        age = (t + i / 8) % 1
        opacity = math.sin(math.pi * age) * .48
        x = 39 + 110 * age
        y = 148 + math.sin(i * 2.1) * 9
        canvas.puff(x, y, 26 + (i % 3) * 7, 7 + (i % 4) * 2, STEAM, opacity, i, ink=False)


def starburst(canvas, t):
    fade = min(1, t * 20, (1 - t) * 7)
    radius = 9 + 43 * min(1, t * 4)
    points = []
    for i in range(14):
        theta = i * math.tau / 14
        r = radius if i % 2 == 0 else radius * .29
        points.append((94 + r * math.cos(theta), 113 + r * math.sin(theta)))
    canvas.polygon(points, INK, fade)
    canvas.polygon([(94 + (x - 94) * .86, 113 + (y - 113) * .86) for x, y in points],
                   "#ffd16a", fade)
    canvas.polygon([(94 + (x - 94) * .46, 113 + (y - 113) * .46) for x, y in points],
                   "#fff2c8", fade)


EFFECTS = [
    ("chimney-smoke", 24, True, lambda c, t: rise(c, t, SMOKE, spread=19, drift=25, count=6, looping=True)),
    ("rolling-black-smoke", 24, True, lambda c, t: rise(c, t, SMOKE, spread=27, drift=58, count=7,
                                                        looping=True, horizontal=True)),
    ("steam-jet", 24, True, lambda c, t: rise(c, t, STEAM, spread=14, drift=12, count=7, looping=True)),
    ("ground-fog", 24, True, fog),
    ("metal-strike-sparks", 15, False, lambda c, t: streaks(c, t, count=12, seed=33, fan=1.1,
                                                           speed=114, gravity=64, sparkle=True)),
    ("grinding-spark-shower", 18, False, lambda c, t: streaks(c, t, count=24, seed=88, fan=1.18,
                                                              speed=144, gravity=39)),
    ("drifting-embers", 24, True, embers),
    ("footstep-dust", 15, False, lambda c, t: radial_dust(c, t, count=6, reach=36, height=16)),
    ("wheel-dust", 20, False, lambda c, t: radial_dust(c, t, count=10, reach=66, height=23, seed=31, trail=True)),
    ("collapse-plume", 30, False, lambda c, t: radial_dust(c, t, count=14, reach=75, height=74, seed=49)),
    ("cartoon-fireball", 24, False, fireball),
    ("mushroom-cloud", 40, False, mushroom),
    ("water-splash", 18, False, splash),
    ("impact-starburst", 12, False, starburst),
]


def make_atlas(name, count, loop, animate):
    atlas = Image.new("RGBA", (SIZE * COLUMNS, SIZE * math.ceil(count / COLUMNS)))
    for i in range(count):
        t = i / (count if loop else count - 1)
        canvas = Canvas()
        animate(canvas, t)
        atlas.paste(canvas.frame(), (SIZE * (i % COLUMNS), SIZE * (i // COLUMNS)))
    atlas.save(ROOT / f"{name}.png", optimize=True)
    return {
        "id": name, "file": f"{name}.png", "frames": count, "fps": FPS,
        "columns": COLUMNS, "frame_size": [SIZE, SIZE], "anchor": [96, 153],
        "loop": loop, "license": "original",
    }


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    entries = [make_atlas(*effect) for effect in EFFECTS]
    for entry in entries:
        if entry["id"] == "mushroom-cloud":
            entry["layers"] = [
                make_atlas(f"mushroom-cloud-{layer}", entry["frames"], False,
                           lambda c, t, layer=layer: mushroom_component(c, t, layer))["file"]
                for layer in ("base", "stem", "cap")
            ]
    manifest = {"kit_id": "effects", "assets": entries}
    (ROOT / "effects.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
