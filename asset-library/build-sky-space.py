"""Generate the original Hold Up sky backdrops and transparent space art."""
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageColor, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent / "sky-space"
SIZE = 640
SKY_SIZE = (1080, 1920)
ENTRIES = []
MODEL_IDS = {"mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus",
             "neptune", "sun", "moon", "rocky-asteroid"}
INK = "#292339"


def rgb(color):
    return np.array(ImageColor.getrgb(color), dtype=np.float32)


def mix(a, b, weight):
    weight = np.asarray(weight)[..., None]
    return a * (1 - weight) + b * weight


def ramp(values, colors):
    stops = np.linspace(0, 1, len(colors))
    return np.stack([np.interp(values, stops, channel)
                     for channel in np.array([rgb(c) for c in colors]).T], axis=-1)


def rgba(color, alpha):
    return Image.fromarray(np.dstack((np.clip(color, 0, 255),
                                     255 * np.clip(alpha, 0, 1))).astype("uint8"), "RGBA")


def save(name, image, category, notes, *, layers=None, variants=None):
    file = name + (".jpg" if image.mode == "RGB" else ".png")
    if image.mode == "RGB":
        image.save(OUT / file, quality=91, optimize=True)
    else:
        image.save(OUT / file, optimize=True)
    entry = dict(id=name, file=file, category=category, size=list(image.size), license="original", notes=notes)
    if name in MODEL_IDS:
        entry["model"] = f"models/{name}.glb"
    if layers:
        entry["layers"] = layers
    if variants:
        entry["variants"] = variants
    ENTRIES.append(entry)


def colored_noise(width, height, seed, scales=(9, 24, 62)):
    rng = np.random.default_rng(seed)
    result = np.zeros((height, width), np.float32)
    for i, scale in enumerate(scales):
        tile = Image.fromarray(rng.integers(0, 256, (scale, scale), dtype=np.uint8))
        result += np.asarray(tile.resize((width, height), Image.Resampling.BICUBIC)) / (255 * 2 ** (i + 1))
    return result


def radial(x, y, cx, cy, rx, ry):
    return np.exp(-((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2)


def stars(image, seed, count, *, quiet=False):
    draw = ImageDraw.Draw(image)
    rng = np.random.default_rng(seed)
    width, height = image.size
    for i in range(count):
        x, y = rng.uniform(0, width), rng.uniform(0, height * (.81 if quiet else 1))
        strength = rng.uniform(.3, .9)
        hue = rgb(("#cad8ff", "#fff0bd", "#9ebce9")[i % 3])
        color = tuple((hue * strength).astype(int))
        draw.ellipse((x, y, x + 1.5, y + 1.5), fill=color)
        if not quiet and i % 41 == 0:
            draw.line((x - 4, y + 1, x + 5, y + 1), fill=color, width=1)
            draw.line((x + 1, y - 5, x + 1, y + 7), fill=color, width=1)


def sky(top, lower, ground, highlight, *, seed, level, sunlight, night=False):
    width, height = SKY_SIZE
    y, x = np.mgrid[0:height, 0:width].astype(np.float32)
    x /= width
    y /= height
    color = mix(rgb(top), rgb(lower), np.clip(y * 1.15, 0, 1) ** .9)
    if sunlight:
        cx, cy, power = sunlight
        color = mix(color, rgb(highlight), radial(x, y, cx, cy, .49, .26) * power)
    grain = colored_noise(width, height, seed)
    band = np.sin((x * 2.8 + y * 1.2) * math.pi) * .045
    for center, thickness, opacity, offset in ((.3, .048, .37, 0), (.55, .12, .63, .08),
                                               (.74, .11, .60, -.07)):
        shape = grain + band - abs(y - center - offset * x) / thickness * .17
        cloud = np.clip((shape - .31) * 7, 0, 1) * opacity * level
        rim = np.clip((shape - .36) * 6, 0, 1)
        cloud_color = mix(rgb(ground), rgb(highlight), rim * .66)
        color = mix(color, cloud_color, cloud)
    image = Image.fromarray(np.clip(color, 0, 255).astype("uint8"), "RGB")
    if night:
        stars(image, seed + 100, 220, quiet=True)
    return image


SKIES = [
    ("sky-clear-noon", "#367daf", "#a8d3dc", "#859eb8", "#f9eee0", 2, .63, (.72, .31, .25)),
    ("sky-rose-dawn", "#535a97", "#e28c92", "#77618e", "#ffd2a3", 5, .82, (.68, .78, .68)),
    ("sky-golden-hour", "#676c99", "#e39462", "#80566a", "#ffde9a", 8, .92, (.29, .70, .83)),
    ("sky-violet-dusk", "#342d61", "#bd718e", "#594976", "#e8a08e", 11, .85, (.75, .79, .58)),
    ("sky-silver-overcast", "#798497", "#b4c1c1", "#82889e", "#ead9cf", 15, .95, None),
    ("sky-storm-front", "#262c49", "#636481", "#31354c", "#978ba1", 23, 1.35, (.65, .69, .22)),
    ("sky-moonlit-night", "#10152f", "#334873", "#273658", "#5882a9", 33, .72, (.68, .44, .31)),
]

GY, GX = np.mgrid[0:SIZE, 0:SIZE].astype(np.float32)
X, Y = (GX - SIZE / 2) / 194, (GY - SIZE / 2) / 194
R = np.hypot(X, Y)
Z = np.sqrt(np.maximum(0, 1 - R ** 2))
DISC = np.clip((1 - R) * 194 + .5, 0, 1)
LON = np.rad2deg(np.arctan2(X, Z))
LAT = np.rad2deg(np.arcsin(np.clip(-Y, -1, 1)))
LIGHT = np.clip(Z * .76 - X * .48 - Y * .39, 0, 1)
TOON = np.interp(LIGHT, [0, .17, .39, .45, .74, 1], [.17, .24, .36, .66, .80, 1])


def shaded(color, *, alpha=DISC):
    color = mix(rgb("#292740"), color, TOON)
    edge = np.clip((R - .981) * 100, 0, 1)
    return rgba(mix(color, rgb(INK), edge * .7), alpha)


def land_map():
    world = Image.new("L", (720, 360))
    pen = ImageDraw.Draw(world)
    continents = [
        [(-167, 67), (-143, 62), (-129, 52), (-122, 34), (-109, 24), (-96, 17),
         (-84, 9), (-78, 9), (-83, 17), (-86, 22), (-98, 20), (-96, 29),
         (-81, 32), (-76, 39), (-60, 49), (-65, 57), (-78, 65), (-94, 72), (-132, 71)],
        [(-81, 10), (-67, 12), (-49, 3), (-36, -6), (-44, -21), (-55, -33),
         (-67, -54), (-75, -50), (-73, -27), (-79, -10)],
        [(-54, 59), (-42, 60), (-19, 76), (-32, 83), (-57, 80), (-66, 70)],
        [(-17, 14), (-12, 29), (-6, 35), (11, 37), (34, 31), (42, 13), (50, 11),
         (40, -13), (32, -28), (19, -35), (12, -21), (10, -5), (-4, 4), (-16, 10)],
        [(-10, 36), (0, 48), (-6, 56), (8, 60), (18, 71), (34, 69), (45, 61),
         (78, 74), (113, 72), (151, 63), (177, 65), (161, 51), (139, 44),
         (130, 34), (119, 22), (105, 9), (99, 17), (93, 22), (81, 7),
         (72, 21), (61, 26), (49, 28), (36, 36), (29, 44), (14, 44), (6, 38)],
        [(113, -25), (124, -15), (140, -17), (151, -23), (153, -33), (143, -40),
         (119, -35)],
        [(48, -13), (51, -18), (45, -26), (43, -20)],
    ]
    for continent in continents:
        pen.polygon([((lon + 180) * 2, (90 - lat) * 2) for lon, lat in continent], fill=255)
    return np.asarray(world.filter(ImageFilter.GaussianBlur(.8)))


def earth(seed):
    noise = colored_noise(SIZE, SIZE, seed)
    lat = np.clip(LAT + (noise - .43) * 15, -89.9, 89.9)
    longitude = LON - 31 + (noise - .43) * 18
    land = land_map()[((90 - lat) * 2).astype(int),
                      (((longitude + 180) % 360) * 2).astype(int)] / 255
    ocean_color = ramp(noise, ("#254678", "#376eb0", "#59adc2"))
    desert = np.exp(-((lat - 24) / 12) ** 2) * np.clip((noise - .27) * 3, 0, 1)
    land_color = mix(ramp(noise, ("#36766f", "#579669", "#9ec385")), rgb("#d9b17b"), desert)
    color = mix(ocean_color, land_color, land)
    ice = np.clip((abs(lat) - 67 + noise * 7) / 22, 0, .81)
    color = mix(color, rgb("#c5e1dd"), ice)
    atmosphere_alpha = np.exp(-((R - 1.005) / .048) ** 2) * .48
    atmosphere = rgba(np.broadcast_to(rgb("#71a7da"), color.shape), atmosphere_alpha)
    plume = colored_noise(SIZE, SIZE, seed + 70, (6, 18, 44))
    cloud = np.clip((plume + .06 * np.sin(12 * X + 10 * Y) - .52) * 5, 0, .88) * DISC
    clouds = rgba(mix(rgb("#798cb6"), rgb("#e4f2ec"), LIGHT), cloud)
    city = (colored_noise(SIZE, SIZE, seed + 220, (12, 31, 79)) > .69) * land
    lamps = rgba(np.broadcast_to(rgb("#ffc981"), color.shape), city * DISC * (1 - LIGHT) ** 3 * .82)
    layers = []
    base = shaded(color)
    for key, overlay in (("surface", base), ("atmosphere", atmosphere), ("clouds", clouds), ("night-lights", lamps)):
        file = f"earth-{key}.png"
        overlay.save(OUT / file, optimize=True)
        layers.append({"role": key, "file": file})
    return Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(atmosphere, base), clouds), lamps), layers


def rocky(seed, colors, crater_count=0):
    noise = colored_noise(SIZE, SIZE, seed, (7, 19, 49))
    field = np.clip(noise * 1.5, 0, 1)
    rng = np.random.default_rng(seed + 49)
    for _ in range(crater_count):
        cx, cy = rng.uniform(-1, 1, 2)
        size = rng.uniform(.04, .20)
        dist = np.hypot((X - cx) / max(.38, 1 - abs(cx) * .7), Y - cy)
        field -= np.exp(-(dist / size) ** 4) * rng.uniform(.05, .26)
        field += np.exp(-((dist - size) / (size * .15)) ** 2) * .14
    return ramp(np.clip(field, 0, 1), colors)


def gas(seed, colors, stripes, *, storm=False):
    noise = colored_noise(SIZE, SIZE, seed)
    waves = np.sin((LAT * stripes + 3.5 * np.sin(4 * X + 8 * Y)) * .2)
    field = np.clip(noise * .92 + .24 + waves * .2, 0, 1)
    color = ramp(field, colors)
    if storm:
        spot = radial(X, Y, .37, .31, .26, .13)
        edge = np.clip((spot - .24) * 2.5, 0, 1)
        color = mix(color, ramp(np.clip(spot, 0, 1), ("#cf9267", "#be674e", "#dfa784")), edge)
    return color


def ringed(body, *, pale=False):
    cx, cy = (GX - SIZE / 2) / 303, (GY - SIZE / 2) / 303
    tilt = -.22 if pale else .26
    u = cx * math.cos(tilt) - cy * math.sin(tilt)
    v = cx * math.sin(tilt) + cy * math.cos(tilt)
    radius = np.hypot(u, v / .31)
    ring = np.clip((radius - .71) * 155, 0, 1) * np.clip((.98 - radius) * 155, 0, 1)
    gap = 1 - np.exp(-((radius - .895) / .009) ** 2) * .88
    band = .65 + .24 * np.sin(radius * 190)
    tint = rgb("#a9c0c7" if pale else "#e1bc87")
    tint = mix(rgb("#897487"), tint, np.clip(band + .12, 0, 1))
    behind = rgba(tint, ring * gap * (v < 0) * (.45 if pale else .85))
    in_front = rgba(tint, ring * gap * (v >= 0) * (.50 if pale else .91))
    return Image.alpha_composite(Image.alpha_composite(behind, body), in_front)


def sun(eclipse=False):
    noise = colored_noise(SIZE, SIZE, 44, (8, 20, 56))
    angle = np.arctan2(Y, X)
    filaments = .75 + .16 * np.cos(9 * angle) + .09 * np.sin(16 * angle)
    glow = np.exp(-np.maximum(R - .89, 0) * (6.4 - 2 * filaments))
    corona = rgba(ramp(np.clip(glow, 0, 1), ("#a84351", "#dd7759", "#ffd893")),
                  glow * (.94 if eclipse else .67) * np.clip((1.59 - R) * 7, 0, 1))
    if eclipse:
        inner = rgba(np.broadcast_to(rgb("#292338"), (SIZE, SIZE, 3)), DISC)
    else:
        cells = np.clip(noise * 1.45 + .14 * np.sin(11 * X + 7 * Y), 0, 1)
        inner = rgba(ramp(cells, ("#e47144", "#f6b951", "#ffdf83")), DISC)
    return Image.alpha_composite(corona, inner)


def moon(phase):
    color = rocky(63, ("#65677f", "#aeb3b4", "#ddd8c1"), 24)
    lit = X * math.sin(phase * math.tau) + Z * -math.cos(phase * math.tau)
    light = np.clip(lit * 42 + .5, 0, 1)
    tint = mix(rgb("#3c3c52"), color, .2 + light * .8)
    return rgba(tint, DISC * (.36 + .64 * light))


def deep_space(with_nebula):
    width, height = SKY_SIZE
    y, x = np.mgrid[0:height, 0:width].astype(np.float32)
    x /= width
    y /= height
    color = mix(rgb("#101425"), rgb("#191b38"), y)
    if with_nebula:
        noise = colored_noise(width, height, 110, (7, 24, 55))
        ribbon = np.exp(-((x - .24 - .55 * y - .15 * np.sin(y * 7)) / .22) ** 2)
        color = mix(color, rgb("#46355e"), ribbon * .92)
        core = ribbon * np.clip((noise - .32) * 2.6, 0, .75)
        color = mix(color, rgb("#a3657e"), core)
        color = mix(color, rgb("#5f79ab"), ribbon * np.clip((.62 - noise) * 1.4, 0, .36))
    image = Image.fromarray(color.astype("uint8"), "RGB")
    stars(image, 117 if with_nebula else 100, 730)
    return image


def asteroid():
    rng = np.random.default_rng(41)
    angle = np.arctan2(Y, X)
    edge = .86 + .14 * np.sin(angle * 3 + .5) + .09 * np.cos(angle * 5)
    color = rocky(41, ("#3c3345", "#766474", "#af8b83"), 19)
    facet = np.zeros((SIZE, SIZE), dtype=np.float32)
    for _ in range(10):
        cx, cy = rng.uniform(-.7, .7, 2)
        facet += radial(X, Y, cx, cy, .16, .20) * rng.uniform(-.12, .1)
    color = mix(color, rgb("#352c44"), np.clip(.55 - LIGHT + facet, .02, .73))
    return rgba(color, np.clip((edge - np.hypot(X, Y * 1.16)) * 195, 0, 1))


def streak(cold):
    tip_x, tip_y = .83, -.53
    along = -(X - tip_x) * .86 + (Y - tip_y) * .51
    across = (X - tip_x) * .51 + (Y - tip_y) * .86
    length = 2.65 if cold else 1.9
    taper = np.clip((length - along) / length, 0, 1)
    tail = np.exp(-(across / (.085 + .15 * (1 - taper))) ** 2) * taper ** 1.4 * (along >= 0)
    halo = radial(X, Y, tip_x, tip_y, .17, .17)
    field = np.maximum(tail * .75, halo)
    color = ramp(field, ("#6c8ec1", "#99d5e4", "#ebf8ef") if cold else ("#ba5260", "#f1ab62", "#fff2bf"))
    return rgba(color, np.clip(field * 1.06, 0, 1))


def lunar_horizon():
    image = deep_space(False)
    width, height = image.size
    draw = ImageDraw.Draw(image)
    rng = np.random.default_rng(55)
    points = [(0, int(height * .74))]
    for step in range(1, 24):
        x = step * width / 24
        points.append((x, int(height * (.735 + .018 * math.sin(step * .5) + rng.uniform(-.007, .007)))))
    points += [(width, int(height * .738)), (width, height), (0, height)]
    draw.polygon(points, fill="#635e73")
    for _ in range(56):
        x, y = rng.uniform(0, width), rng.uniform(height * .77, height)
        r = rng.uniform(8, 90) * (.4 + y / height)
        draw.ellipse((x - r, y - r / 5, x + r, y + r / 5), fill="#4d495f")
        draw.arc((x - r, y - r / 5, x + r, y + r / 5), 5, 170, fill="#858092", width=2)
    return image


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, top, lower, shade, light, seed, strength, spot in SKIES:
        save(name, sky(top, lower, shade, light, seed=seed, level=strength,
                       sunlight=spot, night=(name == "sky-moonlit-night")),
             "sky", "Portrait backdrop. Add the light source and foreground in the scene.")
    save("mercury", shaded(rocky(16, ("#5d576c", "#9a8d86", "#c8b096"), 27)),
         "planet", "Gray-brown cratered disk.")
    save("venus", shaded(gas(21, ("#8e5a5f", "#d5aa76", "#f7dc9f"), .29)),
         "planet", "Warm cloud-covered disk with mottled bands.")
    globe, layers = earth(39)
    save("earth", globe, "planet", "Stylized Atlantic-facing Earth. Layers share one center.", layers=layers)
    save("mars", shaded(rocky(22, ("#8a4651", "#c16a52", "#e29b68"), 8)),
         "planet", "Rust-colored rocky disk with shaded terrain.")
    save("jupiter", shaded(gas(7, ("#9e6672", "#c59277", "#e5c795"), 1.5, storm=True)),
         "planet", "Banding and a stylized Great Red Spot.")
    save("saturn", ringed(shaded(gas(9, ("#9d7d79", "#cb9f73", "#f1d69f"), .98))),
         "planet", "Warm disk with foreground and background rings composited.")
    save("uranus", ringed(shaded(gas(19, ("#5e889f", "#83bac7", "#b6e0d6"), .28)), pale=True),
         "planet", "Pale cyan disk and muted rings.")
    save("neptune", shaded(gas(31, ("#3d4f8d", "#596eb8", "#81a7d5"), .83)),
         "planet", "Deep blue disk with faint atmospheric bands.")
    save("sun", sun(), "celestial", "Warm solar disk and corona.")
    variants = []
    for i, phase in enumerate(("new", "waxing-crescent", "first-quarter", "waxing-gibbous", "full",
                               "waning-gibbous", "last-quarter", "waning-crescent")):
        if phase != "full":
            file = f"moon-{phase}.png"
            moon(i / 8).save(OUT / file, optimize=True)
            variants.append({"phase": phase, "file": file})
    save("moon", moon(.5), "celestial", "Full Moon with seven phase variants.", variants=variants)
    save("starfield", deep_space(False), "space", "Quiet portrait starfield.")
    save("violet-nebula", deep_space(True), "space", "Diagonal violet and rose nebula with a starfield.")
    save("rocky-asteroid", asteroid(), "celestial", "Irregular transparent rocky silhouette.")
    save("comet", streak(True), "celestial", "Pale blue comet with a tapered dust tail.")
    save("meteor-streak", streak(False), "celestial", "Warm orange meteor streak.")
    save("total-solar-eclipse", sun(True), "celestial", "Dark occulting disk with a visible corona.")
    save("lunar-horizon", lunar_horizon(), "space", "Cratered lunar foreground beneath a portrait starfield.")
    (OUT / "assets.json").write_text(json.dumps({"kit_id": "sky-space", "assets": ENTRIES}, indent=2) + "\n")


if __name__ == "__main__":
    main()
