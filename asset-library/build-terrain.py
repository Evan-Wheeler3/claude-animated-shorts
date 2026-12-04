"""Build the original Hold Up riverbank, roadside and landscape kit."""
from importlib.util import module_from_spec, spec_from_file_location
import json
import math
from pathlib import Path
import random
import sys

import bpy

ROOT = Path(__file__).resolve().parent
spec = spec_from_file_location("model_build", ROOT / "build-harbor-workshop.py")
kit = module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(kit)
kit.DESTINATION = ROOT / "terrain"
kit.PALETTE.update({
    "sand": "#c5a47b", "silt": "#9f785d", "earth": "#805b4f", "earth_light": "#a8795e",
    "gravel": "#ad937d", "gravel_shadow": "#91857d", "basalt": "#666374",
    "slate": "#7e7c8a", "slate_light": "#a29fa4", "grass": "#72864e",
    "grass_light": "#96a25e", "moss": "#637245", "trunk": "#755247",
    "bark_light": "#a37457", "needle_dark": "#395e5a", "needle": "#547a64",
    "needle_light": "#6f9170", "leaf_dark": "#46654d", "leaf": "#69894f",
    "leaf_light": "#8ba75d", "reed": "#b9aa6b",
})
box, beam, cone, mesh = kit.box, kit.beam, kit.cone, kit.mesh


def with_colors(obj, palette, assignment):
    for name in palette[1:]:
        obj.data.materials.append(kit.material(name))
    for polygon, index in zip(obj.data.polygons, assignment):
        polygon.material_index = index


def sweep(name, sections, profile, palette, *, closed=True):
    vertices = [point for section in sections for point in section]
    count = len(profile)
    faces = []
    colors = []
    if closed:
        faces.extend([tuple(reversed(range(count))), tuple(range(len(vertices) - count, len(vertices)))])
        colors.extend([0, 0])
    for interval in range(len(sections) - 1):
        for i in range(count if closed else count - 1):
            a = interval * count + i
            b = interval * count + (i + 1) % count
            faces.append((a, b, b + count, a + count))
            colors.append(profile[i][2])
    obj = mesh(name, vertices, faces, palette[0])
    with_colors(obj, palette, colors)
    paint_surface(obj, palette, count, len(sections))
    return obj


def paint_surface(obj, palette, profile_count, section_count):
    uv = obj.data.uv_layers.new(name="Terrain UV")
    for loop in obj.data.loops:
        section, cross_section = divmod(loop.vertex_index, profile_count)
        # Complete full texture repeats so straight and curved ends share a phase.
        uv.data[loop.index].uv = (3 * section / (section_count - 1), cross_section / (profile_count - 1))
    size = 64
    for index, name in enumerate(palette):
        material = kit.material(name)
        color = tuple(material.diffuse_color[:3])
        image = bpy.data.images.new(f"{name}_paint", size, size)
        pixels = []
        for y in range(size):
            v = y * math.tau / size
            for x in range(size):
                u = x * math.tau / size
                mottling = (.96 + .065 * math.sin(u + 2 * v + .76 * math.sin(u + v) + index)
                            + .038 * math.cos(4 * u - 3 * v + math.sin(2 * v))
                            + .022 * math.sin(13 * u + 11 * v))
                pixels.extend([min(1, channel * mottling) for channel in color])
                pixels.append(1)
        image.pixels.foreach_set(pixels)
        image.pack()
        nodes = material.node_tree.nodes
        texture = nodes.new("ShaderNodeTexImage")
        texture.image = image
        nodes.active = texture
        material.node_tree.links.new(texture.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])


BANK = [
    (0, 0, 0), (0, .10, 0), (-.83, .24, 1), (-1.56, .53, 2),
    (-2.15, .97, 3), (-3.10, 1.10, 3), (-4.0, 1.10, 4), (-4.0, 0, 0),
]
BANK_COLORS = ("silt", "sand", "earth_light", "grass", "earth")


def straight_bank():
    sections = [[(x, y, z) for y, z, _ in BANK] for x in range(-3, 4)]
    sweep("Riverbank profile", sections, BANK, BANK_COLORS)


def bank_bend(*, outer):
    sign = -1 if outer else 1
    sections = []
    for step in range(13):
        angle = step * math.pi / 24
        sections.append([
            ((6 + sign * y) * math.sin(angle), sign * (6 + sign * y) * math.cos(angle), z)
            for y, z, _ in BANK
        ])
    sweep("Quarter-turn riverbank", sections, BANK, BANK_COLORS)


def path(*, turn=False):
    # A raised crown keeps the silhouettes of adjacent tiles continuous.
    profile = [
        (-2.05, 0, 0), (-2.05, .10, 1), (-1.69, .11, 1), (-1.53, .15, 2),
        (-.65, .18, 2), (0, .19, 2), (.65, .18, 2), (1.53, .15, 1),
        (1.69, .11, 1), (2.05, .10, 0), (2.05, 0, 0),
    ]
    if turn:
        sections = [[((6 + y) * math.sin(a), (6 + y) * math.cos(a), z) for y, z, _ in profile]
                    for a in [i * math.pi / 24 for i in range(13)]]
    else:
        sections = [[(x, y, z) for y, z, _ in profile] for x in (-3, -2, -1, 0, 1, 2, 3)]
    sweep("Crowned dirt and gravel", sections, profile, ("earth", "grass", "gravel"))


def bluff():
    profile = [(2.0, 0, 0), (1.69, .27, 0), (1.22, 1.26, 1), (1.29, 1.51, 0),
               (.96, 2.11, 2), (.87, 2.35, 1), (.61, 3.19, 0), (.22, 3.88, 3),
               (-.35, 4.14, 3), (-2.05, 4.14, 0), (-2.05, 0, 0)]
    sections = []
    for i in range(7):
        taper = math.sin(i * math.pi / 6)
        sections.append([(i - 3, y + taper * .21 * math.sin(i * 2.1 + j * .91), z)
                         if j < 8 else (i - 3, y, z) for j, (y, z, _) in enumerate(profile)])
    sweep("Striated bluff", sections, profile, ("basalt", "slate", "slate_light", "grass"))


def roadside_wall():
    box("Retaining wall core", (0, 0, .46), (4, .54, .92), "basalt", 0)
    for row in range(3):
        widths = [.5] * 8 if row % 2 == 0 else [.25] + [.5] * 7 + [.25]
        edge = -2
        for i, width in enumerate(widths):
            box("Face stone", (edge + width / 2, .275, .17 + row * .27),
                (width - .023, .14, .245), "slate_light" if (i + 2 * row) % 4 == 0 else "slate", .019)
            edge += width
    for i in range(8):
        box("Coping stone", (-1.75 + i * .5, 0, .96), (.5, .67, .145), "slate_light", .016)


def rock(name, center, radii, seed, *, moss=False):
    rng = random.Random(seed)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=center)
    obj = bpy.context.object
    for vertex in obj.data.vertices:
        factor = rng.uniform(.87, 1.11)
        vertex.co.x *= radii[0] * factor
        vertex.co.y *= radii[1] * factor
        vertex.co.z = max(-radii[2] * .52, vertex.co.z * radii[2] * factor)
    kit.finish(obj, name, "basalt")
    colors = ("basalt", "slate", "slate_light", "moss") if moss else ("basalt", "slate", "slate_light")
    assignment = []
    for polygon in obj.data.polygons:
        height = polygon.center.z / radii[2]
        assignment.append(3 if moss and height > .59 and polygon.center.x < .12 else
                          2 if height > .54 else 1 if height > -.05 else 0)
    with_colors(obj, colors, assignment)


def boulder():
    rock("Moss-capped boulder", (0, 0, .46), (1.33, .99, .89), 5, moss=True)
    rock("Small foot rock", (1.07, .24, .21), (.55, .52, .38), 7)


def fieldstones():
    for i, (x, y, width) in enumerate([(-.77, -.37, .42), (.06, .11, .58), (.68, -.49, .36),
                                       (.71, .49, .42), (-.58, .58, .29)]):
        rock(f"Fieldstone {i + 1}", (x, y, width * .34), (width, width * .78, width * .65), i + 18)


def tree_tier(name, z, baser, height, seed, color):
    rng = random.Random(seed)
    sides = 11
    vertices = []
    for row, (level, radius) in enumerate([(0, baser * .76), (.11, baser), (.49, baser * .60), (1, .064)]):
        for i in range(sides):
            a = i * math.tau / sides
            r = radius * rng.uniform(.86, 1.13)
            vertices.append((r * math.cos(a), r * math.sin(a),
                             z + level * height + (rng.uniform(-.07, .07) if row < 3 else 0)))
    faces = [tuple(reversed(range(sides))), tuple(range(3 * sides, 4 * sides))]
    for row in range(3):
        for i in range(sides):
            a, b = row * sides + i, row * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    mesh(name, vertices, faces, color)


def pine():
    cone("Tapered pine trunk", (0, 0, 1.20), .28, .16, 2.4, "trunk", 10)
    for i, (z, radius, height) in enumerate([(1.42, 1.51, 2.28), (2.52, 1.30, 2.08),
                                              (3.52, 1.02, 1.81), (4.41, .68, 1.71)]):
        tree_tier("Angular needle skirt", z, radius, height, i + 4,
                  ("needle_dark", "needle", "needle", "needle_light")[i])


def leaf_volume(position, radii, color, seed):
    rng = random.Random(seed)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, location=position)
    obj = bpy.context.object
    for vertex in obj.data.vertices:
        perturb = rng.uniform(.90, 1.13)
        for axis, radius in enumerate(radii):
            vertex.co[axis] *= perturb * radius
    kit.finish(obj, "Canopy volume", color)


def broadleaf():
    cone("Trunk", (0, 0, 1.44), .36, .20, 2.88, "trunk", 10)
    clusters = [(-1.03, -.32, 3.16, 1.13), (.94, .13, 3.43, 1.21), (.20, -.72, 3.97, 1.08),
                (-.51, .59, 4.16, 1.15), (.37, .51, 3.47, .95), (.16, .09, 4.64, .99)]
    for i, (x, y, z, r) in enumerate(clusters):
        beam("Branch", (0, 0, 1.62 + i * .085), (x * .84, y * .84, z - .32), (.22, .24), "trunk")
        leaf_volume((x, y, z), (r, r * .88, r * .8), ("leaf_dark", "leaf", "leaf_light")[i % 3], i + 77)


def stump():
    cone("Cut stump", (0, 0, .36), .56, .42, .72, "trunk", 11)
    cone("Cut face", (0, 0, .719), .403, .409, .024, "bark_light", 11)
    for i in range(5):
        angle = i * math.tau / 5
        beam("Root brace", (.32 * math.cos(angle), .32 * math.sin(angle), .24),
             (.76 * math.cos(angle), .76 * math.sin(angle), .09), (.18, .19), "trunk")
    for i, radius in enumerate((.11, .25, .35)):
        bpy.ops.mesh.primitive_torus_add(major_segments=14, minor_segments=4,
            location=(.012 * i, .003, .733), major_radius=radius, minor_radius=.009)
        kit.finish(bpy.context.object, "Growth ring", "earth")


def reeds():
    rng = random.Random(61)
    for i in range(12):
        x, y = rng.uniform(-.48, .48), rng.uniform(-.24, .24)
        h = rng.uniform(.62, 1.34)
        a = (x + rng.uniform(-.13, .13), y + .06, h)
        beam("Reed stalk", (x, y, 0), a, (.026, .026), "grass")
        beam("Seed head", (a[0], a[1], a[2] - .12), (a[0], a[1], a[2] + .022),
             (.056, .059), "reed" if i % 2 else "earth")
        side = (-1 if i % 2 else 1) * .14
        mesh("Reed leaf", [(x, y, .26), (x + side * .66, y + .05, h * .60),
                            (x + side, y + .08, h * .76), (x, y + .032, .41)],
             [(0, 1, 2, 3)], "grass_light")


def grass():
    rng = random.Random(7)
    for i in range(23):
        x, y = rng.uniform(-.76, .76), rng.uniform(-.41, .41)
        h, lean = rng.uniform(.16, .62), rng.uniform(-.22, .22)
        width = rng.uniform(.046, .098)
        angle = rng.uniform(0, math.tau)
        dx, dy = math.cos(angle) * width / 2, math.sin(angle) * width / 2
        vertices = [(x-dx, y-dy, 0), (x+dx, y+dy, 0), (x+dx+lean*.47, y+dy, h*.58),
                    (x+lean, y+.068, h), (x-dx+lean*.47, y-dy, h*.58)]
        mesh("Grass blade", vertices, [(0, 1, 2, 4), (4, 2, 3)], "grass_light" if i % 3 == 0 else "grass")


ASSETS = [
    ("riverbank-straight", "river", straight_bank, (6, 1.1, 4), "Six-metre grassy bank with an exposed silt shelf.", 6),
    ("riverbank-inner-bend", "river", lambda: bank_bend(outer=False), (6, 1.1, 6), "Quarter-turn bank with its landward edge toward the center of the curve.", None),
    ("riverbank-outer-bend", "river", lambda: bank_bend(outer=True), (10, 1.1, 10), "Quarter-turn bank with its landward edge away from the center of the curve.", None),
    ("gravel-road-straight", "roadside", path, (6, .19, 4.1), "Six-metre road with a crowned center, gravel lane and grassy shoulders.", 6),
    ("gravel-road-quarter-turn", "roadside", lambda: path(turn=True), (8.05, .19, 8.05), "Ninety-degree section for the matching straight gravel road.", None),
    ("low-stone-retaining-wall", "roadside", roadside_wall, (4, 1.03, .67), "Dry-stacked masonry face with three stone courses and coping.", 4),
    ("layered-river-bluff", "rock", bluff, (6, 4.14, 4.05), "Repeatable rock bluff with horizontal layers and grass cap.", 6),
    ("moss-capped-boulder", "rock", boulder, (2.92, 1.39, 1.98), "Large faceted boulder with olive moss and a smaller rock at its foot.", None),
    ("scattered-fieldstones", "rock", fieldstones, (2.28, .55, 1.60), "Five low rocks for dressings along a path or field edge.", None),
    ("layered-pine-tree", "vegetation", pine, (3.1, 6.12, 3.1), "High conifer with a visible trunk and layered needle skirts.", None),
    ("broadleaf-roadside-tree", "vegetation", broadleaf, (4.44, 5.45, 3.31), "Branching roadside tree with six overlapping canopy volumes.", None),
    ("cut-stump-with-roots", "vegetation", stump, (1.51, .74, 1.51), "Low stump with five roots and modeled growth rings.", None),
    ("river-reed-clump", "vegetation", reeds, (.88, 1.23, .57), "Twelve reed stalks with seed heads and angular leaves.", None),
    ("wayside-grass-clump", "vegetation", grass, (1.6, .62, .9), "Short patch of tapered grass blades and varied ochre-green tips.", None),
]

for asset_id, category, build, size, notes, tile in ASSETS:
    kit.export(asset_id, category, build, size, notes, tile=tile)

(kit.DESTINATION / "assets.json").write_text(json.dumps({"kit_id": "terrain", "assets": kit.entries}, indent=2) + "\n")
