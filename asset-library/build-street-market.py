"""Build the original Hold Up street market, food and workshop props."""
import json
import math
import sys
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parent
spec = spec_from_file_location("harbor_workshop", ROOT / "build-harbor-workshop.py")
kit = module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(kit)
kit.DESTINATION = ROOT / "street-market"
kit.PALETTE.update({
    "plaster": "#e7bd8e", "brick": "#ae6351", "cream": "#ebce9d",
    "glass_blue": "#527b88", "cheese": "#e7a33c", "crust": "#ad6035",
    "bread": "#efbd77", "apple": "#bf5248", "leaf": "#66864a",
    "pear": "#c5a045", "carrot": "#db783b", "fish_blue": "#517a8e",
    "fish_belly": "#a3b6ac", "clay": "#ae674e", "paper": "#dfc59a",
})
box, beam, cone, mesh = kit.box, kit.beam, kit.cone, kit.mesh


def ellipsoid(name, position, radii, surface):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=position)
    obj = bpy.context.object
    obj.scale = radii
    return kit.finish(obj, name, surface)


def rings(name, sections, surface, sides=14, aspect=1):
    vertices = [(radius * math.cos(i * math.tau / sides),
                 radius * math.sin(i * math.tau / sides) * aspect, height)
                for height, radius in sections for i in range(sides)]
    faces = [tuple(reversed(range(sides))), tuple(range(len(vertices) - sides, len(vertices)))]
    for ring in range(len(sections) - 1):
        offset = ring * sides
        for i in range(sides):
            a = offset + i
            b = offset + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    return mesh(name, vertices, faces, surface)


def arch(name, radius, center, start, stop, width, surface, plane="xz", segments=12, aspect=1):
    closed = math.isclose(stop - start, math.tau)
    samples = segments if closed else segments + 1
    sides = 6
    vertices = []
    for sample in range(samples):
        theta = start + (stop - start) * sample / segments
        for side in range(sides):
            phi = side * math.tau / sides
            distance = radius + width / 2 * math.cos(phi)
            u, v = distance * math.cos(theta), distance * math.sin(theta)
            offset = width / 2 * math.sin(phi)
            x, y, z = center
            point = (x + u, y + offset, z + v) if plane == "xz" else (x + u, y + v * aspect, z + offset)
            vertices.append(point)
    faces = []
    for ring in range(segments):
        following = (ring + 1) % samples
        for side in range(sides):
            neighbor = (side + 1) % sides
            faces.append((ring * sides + side, ring * sides + neighbor,
                          following * sides + neighbor, following * sides + side))
    if not closed:
        faces.extend((tuple(reversed(range(sides))), tuple(range(len(vertices) - sides, len(vertices)))))
    return mesh(name, vertices, faces, surface)


def counter():
    for x in (-.72, .72):
        for y in (-.3, .3):
            box("Corner leg", (x, y, .44), (.12, .12, .88), "oak_dark")
    for x in range(10):
        box("Painted front board", ((x - 4.5) * .144, .313, .54), (.14, .09, .58), "paint_teal")
    box("Serving top", (0, 0, .90), (1.66, .78, .11), "oak_light")
    box("Lower shelf", (0, 0, .27), (1.48, .65, .09), "oak")


def canopy():
    for x in (-.98, .98):
        for y, top in ((-.53, 2.28), (.53, 2.63)):
            box("Canopy post", (x, y, top / 2), (.10, .10, top), "oak_dark")
        beam("Roof rafter", (x, -.66, 2.25), (x, .67, 2.67), (.095, .095), "oak")
    for i in range(9):
        left = -1.125 + i * .25
        right = left + .25
        surface = "paint_red" if i % 2 == 0 else "cream"
        mesh("Canvas stripe", [(left, -.72, 2.25), (right, -.72, 2.25),
                               (right, .69, 2.68), (left, .69, 2.68),
                               (left, -.72, 2.23), (right, -.72, 2.23),
                               (right, .69, 2.66), (left, .69, 2.66)],
             [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (3, 2, 6, 7),
              (0, 3, 7, 4), (1, 5, 6, 2)], surface)
        box("Hanging valance", ((left + right) / 2, -.72, 2.175), (.25, .024, .15), surface, .002)


def produce_stand():
    for x in (-.46, .46):
        beam("Slanted leg", (x, -.33, 0), (x, .25, 1.12), (.11, .11), "oak_dark")
        beam("Rear support", (x, .31, 0), (x, .25, 1.12), (.09, .09), "oak_dark")
    for y, z in ((-.14, .47), (.05, .76), (.21, 1.04)):
        box("Display shelf", (0, y, z), (1.05, .36, .07), "oak_light")
        box("Retaining lip", (0, y - .16, z + .06), (1.07, .05, .08), "oak")


def sign():
    beam("Wall arm", (0, -.38, .48), (0, .37, .48), (.06, .06), "iron")
    beam("Diagonal brace", (0, -.38, .2), (0, .25, .48), (.035, .035), "iron")
    box("Mounting plate", (0, -.38, .35), (.14, .05, .42), "iron")
    for y in (-.05, .27):
        beam("Hanger", (0, y, .48), (0, y, .29), (.025, .025), "iron")
    box("Blank signboard", (0, .12, .15), (.08, .52, .30), "paint_teal", .025)
    for z in (.027, .273):
        box("Trim", (0, .12, z), (.092, .52, .033), "oak_light")


def paving():
    box("Paving slab", (0, 0, .06), (2, 2, .12), "stone", 0)
    for row in range(5):
        widths = [.4] * 5 if row % 2 == 0 else [.2, .4, .4, .4, .4, .2]
        edge = -1.0
        for col, width in enumerate(widths):
            box("Cobble", (edge + width / 2, -.8 + row * .4, .139),
                (width - .017, .383, .038), "stone_light" if (row + col * 2) % 3 else "stone", .012)
            edge += width


def shop_window():
    box("Plaster surround", (0, .10, .90), (1.65, .21, 1.8), "plaster")
    box("Window recess", (0, -.022, .99), (1.18, .045, 1.09), "oak_dark")
    for x in (-.26, .26):
        for z in (.75, 1.22):
            box("Blue pane", (x, -.05, z), (.48, .025, .42), "glass_blue", .003)
    for x in (-.55, 0, .55):
        box("Mullion", (x, -.074, .99), (.07, .08, 1.10), "oak")
    for z in (.47, .985, 1.51):
        box("Cross rail", (0, -.074, z), (1.17, .08, .075), "oak")
    box("Sill", (0, -.11, .43), (1.28, .31, .11), "cream")


def door():
    for i in range(6):
        box("Door board", ((i - 2.5) * .147, 0, 1), (.145, .095, 2),
            "paint_teal" if i % 3 else "glass_blue")
    for x in (-.48, .48):
        box("Jamb", (x, .012, 1.03), (.095, .17, 2.06), "oak_dark")
    box("Header", (0, .012, 2.06), (1.06, .17, .115), "oak_dark")
    for z in (.30, 1.61):
        box("Hinge strap", (-.28, -.065, z), (.34, .044, .065), "iron")
    ellipsoid("Brass knob", (.31, -.10, 1.02), (.047, .046, .047), "brass")


def fence():
    for x in (-.94, .94):
        box("Post", (x, 0, .54), (.12, .13, 1.08), "oak_dark")
    for z in (.30, .73):
        box("Rail", (0, 0, z), (2, .07, .10), "oak", 0)
    for i in range(7):
        x = (i - 3) * .25
        picket = kit.profile("Pointed picket", [(-.07, .09), (.07, .09), (.07, .94),
                                             (0, 1.04), (-.07, .94)], .07, "oak_light")
        picket.location = (x, -.06, 0)


def tray():
    box("Tray base", (0, 0, .035), (.62, .39, .07), "oak")
    for y in (-.178, .178):
        box("Long lip", (0, y, .097), (.62, .032, .076), "oak_light")
    for x in (-.29, .29):
        box("Handle block", (x, 0, .091), (.036, .38, .075), "oak_dark")
        box("Raised grip", (x, 0, .137), (.043, .18, .026), "oak_light")


def basket():
    rings("Woven basket walls", [(0, .19), (.28, .28), (.28, .245), (.042, .165)], "oak_light", 16, .8)
    for i in range(5):
        arch("Woven band", .196 + i * .019, (0, 0, .037 + .053 * i),
             0, math.tau, .022, "canvas", "xy", 12, aspect=.8)
    arch("Carry handle", .238, (0, 0, .268), 0, math.pi, .044, "rope")


def loaf():
    ellipsoid("Oval crust", (0, 0, .084), (.21, .106, .092), "crust")
    for index in range(3):
        x = (index - 1) * .085
        z = .168 if index == 1 else .163
        beam("Scored slash", (x - .021, -.045, z), (x + .016, .053, z), (.025, .014), "bread")


def baguette():
    bread = ellipsoid("Long baked crust", (0, 0, .066), (.35, .061, .069), "crust")
    bread.rotation_euler.z = .08
    for i in range(5):
        x = (i - 2) * .105
        z = .126 - .14 * x * x
        beam("Baked score", (x - .026, .08 * x - .03, z), (x + .027, .08 * x + .03, z),
             (.018, .012), "bread")


def cheese():
    arc = [(0, 0)] + [(.19 * math.cos(math.pi * i / 15), .19 * math.sin(math.pi * i / 15))
                      for i in range(7)]
    points = [(x, y, z) for z in (0, .107) for x, y in arc]
    count = len(arc)
    body = mesh("Cut cheese", points, [tuple(reversed(range(count))), tuple(range(count, 2 * count))]
                + [(i, (i + 1) % count, (i + 1) % count + count, i + count) for i in range(count)], "cheese")
    body.data.materials.append(kit.material("crust"))
    for polygon in list(body.data.polygons)[3:-1]:
        polygon.material_index = 1


def apple():
    rings("Apple skin", [(0, .025), (.018, .047), (.062, .059), (.099, .05), (.107, .029), (.098, .012)], "apple")
    beam("Stem", (0, 0, .095), (.008, 0, .125), (.008, .008), "oak_dark")
    leaf = ellipsoid("Leaf", (.024, 0, .122), (.023, .009, .004), "leaf")
    leaf.rotation_euler.y = -.4


def pear():
    rings("Pear skin", [(0, .025), (.024, .052), (.06, .051), (.087, .034), (.121, .02),
                        (.136, .014)], "pear")
    beam("Stem", (0, 0, .132), (-.009, 0, .157), (.006, .006), "oak_dark")


def carrots():
    for x, y, angle in ((-.07, 0, -.27), (0, -.018, .05), (.07, .03, .28)):
        root = cone("Carrot root", (x, y, .032), .007, .036, .20, "carrot", 9)
        root.rotation_euler = (math.pi / 2, 0, angle)
        end = (x + .10 * math.sin(angle), y - .098, .035)
        for offset in (-.028, 0, .027):
            beam("Leaf sprig", end, (end[0] + offset, end[1] - .06, .08), (.012, .016), "leaf")


def fish():
    body = ellipsoid("Fish body", (.025, 0, .058), (.22, .061, .075), "fish_blue")
    body.data.materials.append(kit.material("fish_belly"))
    for polygon in body.data.polygons:
        if polygon.center.z < -.15:
            polygon.material_index = 1
    tail = kit.profile("Forked tail", [(-.165, .057), (-.30, .122), (-.274, .059),
                                       (-.305, .008), (-.163, .047)], .025, "fish_blue")
    tail.location.y = 0
    kit.profile("Dorsal fin", [(-.08, .113), (-.014, .174), (.066, .119)], .021, "fish_blue")
    for y in (-.05, .05):
        ellipsoid("Eye", (.18, y, .075), (.018, .012, .017), "cream")
        ellipsoid("Pupil", (.186, y * 1.19, .075), (.007, .004, .008), "iron")


def eggs():
    tray()
    for i in range(3):
        for j in range(2):
            ellipsoid("Egg", ((i - 1) * .13, (j - .5) * .12, .118),
                      (.034, .033, .049), "cream" if (i + j) % 2 else "bread")


def jug():
    rings("Jug and hollow rim", [(0, .082), (.06, .112), (.18, .105), (.23, .065), (.27, .044),
                                (.305, .049), (.306, .036), (.248, .033)], "clay")
    arch("Loop handle", .065, (.082, 0, .185), -math.pi / 2, math.pi / 2, .027, "clay", segments=8)


def mug():
    rings("Mug with open interior", [(0, .049), (.10, .057), (.106, .056), (.106, .046),
                                     (.018, .043)], "paint_teal")
    arch("Mug handle", .034, (.052, 0, .055), -math.pi / 2, math.pi / 2, .015,
         "paint_teal", segments=8)


def scale():
    cone("Scale foot", (0, 0, .030), .143, .108, .060, "iron")
    cone("Upright", (0, 0, .26), .031, .024, .44, "brass")
    beam("Balance arm", (-.26, 0, .43), (.26, 0, .43), (.033, .039), "brass")
    for x in (-.23, .23):
        rings("Weighing pan", [(.145, .065), (.178, .118), (.181, .104), (.155, .06)],
              "brass", 12).location.x = x
        for offset, y in ((-.084, -.047), (.084, -.047), (0, .094)):
            beam("Pan hanger", (x, 0, .415), (x + offset, y, .175), (.011, .011), "iron")


def weights():
    for x, height, radius in ((-.14, .11, .072), (.01, .078, .055), (.11, .055, .038)):
        cone("Iron weight", (x, 0, height / 2), radius, radius * .78, height, "iron", 8)
        cone("Brass grip", (x, 0, height + .012), radius * .37, radius * .31, .024, "brass", 8)


def vise():
    box("Bench flange", (0, 0, .025), (.30, .28, .05), "iron")
    box("Fixed body", (-.11, 0, .109), (.126, .18, .17), "paint_teal")
    box("Sliding jaw", (.108, 0, .128), (.081, .16, .16), "paint_teal")
    box("Slide rail", (.04, 0, .098), (.31, .07, .065), "steel")
    for x in (-.066, .067):
        box("Jaw plate", (x, 0, .205), (.032, .20, .048), "steel")
    beam("Screw", (.13, 0, .096), (.248, 0, .096), (.041, .041), "iron")
    beam("T handle", (.226, -.12, .096), (.226, .12, .096), (.023, .023), "steel")


def toolbox():
    box("Box bottom", (0, 0, .033), (.57, .32, .066), "oak_dark")
    for y in (-.145, .145):
        box("Long wall", (0, y, .115), (.57, .033, .16), "oak")
    for x in (-.265, .265):
        end = kit.profile("Raised end", [(-.163, .037), (.163, .037), (.163, .174),
                                       (.077, .31), (-.077, .31), (-.163, .174)], .045, "oak_light")
        end.rotation_euler.z = math.pi / 2
        end.location.x = x
    beam("Carry grip", (-.265, 0, .258), (.265, 0, .258), (.043, .047), "oak_dark")


def saw():
    kit.profile("Blade", [(-.25, .085), (-.214, .016), (.145, .006), (.145, .096)], .013, "steel")
    for i in range(11):
        x = -.197 + i * .030
        kit.profile("Saw tooth", [(x, .019), (x + .018, .001), (x + .026, .019)], .013, "steel")
    for x in (.158, .245):
        box("Grip upright", (x, 0, .090), (.035, .034, .13), "oak")
    for z in (.036, .144):
        box("Grip crosspiece", (.201, 0, z), (.105, .034, .036), "oak")


def oil_can():
    rings("Oil reservoir", [(0, .063), (.018, .086), (.083, .084), (.115, .041)], "paint_red", 12)
    cone("Cap", (0, 0, .126), .035, .029, .028, "brass", 10)
    beam("Angled spout", (.037, 0, .093), (.20, 0, .20), (.022, .023), "brass")
    arch("Finger loop", .046, (-.074, 0, .080), math.pi / 2, math.pi * 1.5, .015,
         "iron", segments=8)


def bellows():
    box("Lower board", (0, 0, .026), (.42, .23, .045), "oak")
    upper = box("Upper board", (0, 0, .098), (.42, .23, .036), "oak_light")
    upper.rotation_euler.y = .23
    for y in (-.103, .103):
        for level in range(3):
            beam("Leather fold", (-.199, y, .051 + level * .027), (.195, y, .056),
                 (.024, .025), "oak_dark")
    beam("Tube", (.194, 0, .057), (.327, 0, .057), (.043, .052), "brass")
    for z in (.034, .121):
        beam("Handle", (-.36, 0, z), (-.175, 0, z - .013), (.056, .038), "oak")


def broom():
    beam("Pole", (0, 0, .16), (.037, 0, 1.37), (.034, .034), "oak")
    for i in range(9):
        x = (i - 4) * .043
        beam("Straw bundle", (x, 0, .018), (x * .3, 0, .235), (.044, .085),
             "rope" if i % 2 else "canvas")
    box("Broom binding", (0, 0, .182), (.174, .103, .041), "oak_dark")


def ledger():
    box("Pages", (0, 0, .039), (.25, .33, .052), "paper", .007)
    for z in (.012, .069):
        box("Leather cover", (0, 0, z), (.268, .35, .020), "paint_red")
    box("Spine", (-.117, 0, .04), (.045, .35, .080), "oak_dark", .013)
    for z in (.032, .046, .057):
        box("Page edge", (.128, 0, z), (.003, .32, .0025), "canvas", 0)
    box("Label panel", (.017, -.004, .080), (.116, .082, .003), "paper", 0)


def handcart():
    for x in (-.38, .38):
        beam("Cart shaft", (x, -.68, .42), (x, .82, .62), (.066, .066), "oak_dark")
    for i in range(6):
        box("Cart deck board", ((i - 2.5) * .132, .05, .49), (.132, .86, .072),
            "oak_light" if i % 2 else "oak")
    for x in (-.404, .404):
        box("Side rail", (x, .052, .647), (.065, .86, .21), "paint_teal")
    box("Tailboard", (0, -.38, .63), (.84, .063, .22), "paint_teal")
    beam("Axle", (-.58, 0, .337), (.58, 0, .337), (.058, .058), "iron")
    for x in (-.49, .49):
        for i in range(16):
            angles = (i * math.tau / 16, (i + 1) * math.tau / 16)
            points = [(x, math.cos(angle) * .314, .337 + math.sin(angle) * .314) for angle in angles]
            beam("Wheel rim", *points, (.054, .05), "iron")
        for i in range(8):
            theta = i * math.tau / 8
            beam("Wooden spoke", (x, 0, .337),
                 (x, .306 * math.cos(theta), .337 + .306 * math.sin(theta)), (.038, .037), "oak")
        hub = cone("Hub", (x, 0, .337), .073, .073, .13, "oak_dark", 10)
        hub.rotation_euler.y = math.pi / 2


assets = [
    ("market-counter", "street-market", counter, (1.66, .96, .78), "Teal plank counter with lower storage."),
    ("striped-market-canopy", "street-market", canopy, (2.25, 2.68, 1.42), "Freestanding red and cream canopy with a hanging valance."),
    ("tiered-produce-stand", "street-market", produce_stand, (1.07, 1.18, .75), "Three angled display shelves with retaining lips."),
    ("blank-hanging-shop-sign", "street-market", sign, (.14, .52, .8), "Blank teal board on a braced iron hanger. Add lettering per story."),
    ("cobblestone-market-tile", "street-market", paving, (2, .158, 2), "Seam-compatible two-metre paving tile. Repeat every 2 m along X or Z."),
    ("plaster-shop-window", "street-market", shop_window, (1.65, 1.8, .48), "Timber mullions and painted blue panes set into warm plaster. Front faces +Z."),
    ("teal-shop-door", "street-market", door, (1.06, 2.12, .22), "Closed shop door with jamb, iron hardware and brass knob. Front faces +Z."),
    ("picket-fence-tile", "street-market", fence, (2, 1.08, .16), "Two-metre straight fence with pointed pickets."),
    ("market-serving-tray", "street-market", tray, (.62, .15, .39), "Shallow board tray with raised grips."),
    ("woven-market-basket", "street-market", basket, (.56, .53, .46), "Open handled basket with broad wicker bands."),
    ("wooden-market-handcart", "street-market", handcart, (1.16, .79, 1.54), "Two-wheel cart with a teal bed and timber spokes."),
    ("scored-country-loaf", "food", loaf, (.42, .18, .21), "Rounded loaf with three bold scores."),
    ("long-crust-baguette", "food", baguette, (.70, .14, .17), "Long loaf with five baked scores."),
    ("cheese-wheel-wedge", "food", cheese, (.19, .107, .181), "Cut wheel wedge with orange rind."),
    ("red-market-apple", "food", apple, (.12, .132, .116), "Red apple with stem and green leaf."),
    ("golden-market-pear", "food", pear, (.103, .16, .101), "Gold pear with narrow neck and short stem."),
    ("three-market-carrots", "food", carrots, (.26, .09, .32), "Three loosely arranged carrots with leafy ends."),
    ("whole-market-fish", "food", fish, (.55, .19, .13), "Whole silver-blue fish with forked tail and pale belly."),
    ("wood-tray-of-eggs", "food", eggs, (.62, .17, .39), "Six eggs in a timber serving tray."),
    ("earthenware-market-jug", "food", jug, (.262, .31, .216), "Clay jug with open neck and thick loop handle."),
    ("teal-pottery-mug", "food", mug, (.15, .106, .112), "Glazed-style mug with visible interior."),
    ("brass-balance-scale", "workshop", scale, (.70, .48, .29), "Two-pan market scale with suspension rods and iron base."),
    ("trio-of-scale-weights", "workshop", weights, (.36, .134, .144), "Three graduated weights with brass grips."),
    ("teal-bench-vise", "workshop", vise, (.42, .23, .28), "Open resting jaws, slide rail and screw handle."),
    ("open-joiners-toolbox", "workshop", toolbox, (.58, .31, .33), "Open caddy with raised end plates and carry grip."),
    ("joiners-hand-saw", "workshop", saw, (.51, .163, .034), "Hand saw with a chunky toothed edge and loop grip."),
    ("red-workshop-oil-can", "workshop", oil_can, (.33, .21, .17), "Round oil can with brass spout and finger loop."),
    ("leather-forge-bellows", "workshop", bellows, (.70, .17, .23), "Closed wooden boards with visible leather folds and brass tube."),
    ("straw-shop-broom", "workshop", broom, (.39, 1.39, .103), "Full-size broom with fanned straw bundle."),
    ("closed-market-ledger", "workshop", ledger, (.276, .083, .35), "Red binding, layered page edges and a blank paper label."),
]
for asset_id, category, build, size, notes in assets:
    tile = 2 if asset_id in {"cobblestone-market-tile", "picket-fence-tile"} else None
    kit.export(asset_id, category, build, size, notes, tile=tile)

manifest = {"kit_id": "street-market", "assets": kit.entries}
(kit.DESTINATION / "assets.json").write_text(json.dumps(manifest, indent=2) + "\n")
