"""Build original Hold Up road, air and marine vehicle GLBs."""
from importlib.util import module_from_spec, spec_from_file_location
import json
import math
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parent
spec = spec_from_file_location("model_build", ROOT / "build-harbor-workshop.py")
kit = module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(kit)
kit.DESTINATION = ROOT / "transport"
kit.PALETTE.update({
    "rubber": "#34313e", "window_blue": "#638799", "window_trim": "#39495d",
    "cream": "#e2c999", "ochre": "#c79349", "navy": "#314d71",
    "deck": "#b78359", "canvas_white": "#eee5cf", "tail_lamp": "#b84643",
})
box, beam, cone, mesh = kit.box, kit.beam, kit.cone, kit.mesh


def skin(name, stations, sides, material):
    vertices = [
        (rx * math.cos(i * math.tau / sides), y, z + rz * math.sin(i * math.tau / sides))
        for y, z, rx, rz in stations for i in range(sides)
    ]
    faces = [tuple(range(sides)), tuple(reversed(range(len(vertices) - sides, len(vertices))))]
    for row in range(len(stations) - 1):
        for i in range(sides):
            j = (i + 1) % sides
            a, b = row * sides + i, row * sides + j
            faces.append((a, b, b + sides, a + sides))
    return mesh(name, vertices, faces, material)


def disc(name, position, radius, depth, material, axis, sides=16):
    obj = cone(name, position, radius, radius, depth, material, sides)
    if axis == "x":
        obj.rotation_euler.y = math.pi / 2
    elif axis == "y":
        obj.rotation_euler.x = math.pi / 2
    return obj


def attach(name, position, objects):
    node = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(node)
    node.location = position
    for obj in objects:
        obj.parent = node
        obj.location.x -= position[0]
        obj.location.y -= position[1]
        obj.location.z -= position[2]
    return node


def wheel(name, x, y, radius, width, *, hub="steel"):
    center = (x, y, radius)
    direction = 1 if x >= 0 else -1
    tire = disc("Tire", center, radius, width, "rubber", "x")
    cap = disc("Hubcap", (x + direction * width / 2, y, radius), radius * .56,
               width * .16, hub, "x", 12)
    attach(name, center, [tire, cap])


def road_wheels(track, front, rear, radius, width):
    for side, x in (("left", -track), ("right", track)):
        wheel(f"wheel_{side}_front", x, front, radius, width)
        wheel(f"wheel_{side}_rear", x, rear, radius, width)


def road_lamps(width, nose, tail, z, *, round_front=False):
    for x in (-width, width):
        if round_front:
            disc("Round headlamp", (x, nose, z), .11, .06, "cream", "y", 12)
        else:
            box("Headlamp", (x, nose, z), (.24, .035, .13), "cream", .018)
        box("Tail lamp", (x, tail, z), (.17, .035, .12), "tail_lamp", .012)


def sedan():
    box("Lower body", (0, 0, .63), (1.77, 4.34, .56), "navy", .17)
    box("Rounded hood", (0, 1.42, .91), (1.68, 1.28, .25), "navy", .095)
    box("Rounded trunk", (0, -1.57, .93), (1.64, 1.05, .28), "navy", .09)
    lower = [(-.75, -1.23, 1.0), (.75, -1.23, 1.0), (.75, 1.10, 1.0), (-.75, 1.10, 1.0)]
    upper = [(-.65, -.74, 1.51), (.65, -.74, 1.51), (.65, .48, 1.51), (-.65, .48, 1.51)]
    mesh("Cabin shell", lower + upper,
         [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1),
          (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], "cream")
    for index, title in ((0, "Rear glass"), (2, "Windshield")):
        bottom_y = lower[index][1]
        top_y = upper[index][1]
        outward = .013 if index == 2 else -.013
        panel = []
        for level, half_width in ((.16, .63), (.86, .58)):
            y = bottom_y + (top_y - bottom_y) * level + outward
            z = 1.0 + .51 * level
            panel.extend([(-half_width, y, z), (half_width, y, z)])
        face = (2, 3, 1, 0) if index == 2 else (0, 1, 3, 2)
        mesh(title, panel, [face], "window_blue")
    for sign in (-1, 1):
        for y in (-.47, .26):
            mesh("Side glass", [(sign * .739, y - .29, 1.09), (sign * .739, y + .29, 1.09),
                               (sign * .669, y + .27, 1.43), (sign * .669, y - .24, 1.43)],
                 [(0, 1, 2, 3) if sign > 0 else (3, 2, 1, 0)], "window_blue")
            box("Door handle", (sign * .87, y - .23, .94), (.05, .14, .033), "steel")
    for y in (-2.17, 2.17):
        box("Chrome bumper", (0, y, .51), (1.64, .16, .14), "steel", .03)
    box("Oval grille", (0, 2.15, .77), (.69, .08, .30), "window_trim", .035)
    road_lamps(.62, 2.16, -2.16, .79, round_front=True)
    road_wheels(.79, 1.34, -1.35, .35, .23)


def pickup():
    box("Frame", (0, 0, .53), (1.62, 4.75, .29), "iron", .05)
    box("Engine hood", (0, 1.6, .94), (1.78, 1.40, .58), "paint_red", .082)
    box("Cab", (0, .40, 1.14), (1.81, 1.36, 1.10), "paint_red", .095)
    box("Windscreen", (0, 1.065, 1.405), (1.48, .034, .40), "window_blue", .045)
    for x in (-.906, .906):
        box("Cab side glass", (x, .40, 1.42), (.029, 1.04, .39), "window_blue", .042)
        box("Door handle", (x, .13, 1.12), (.05, .16, .04), "steel")
        box("Bed wall", (x * .92, -1.31, .91), (.17, 2.05, .48), "paint_red", .04)
    box("Cargo floor", (0, -1.29, .71), (1.65, 2.02, .17), "deck")
    box("Tailgate", (0, -2.315, .91), (1.75, .135, .48), "paint_red", .036)
    box("Front grille", (0, 2.31, .91), (.92, .065, .36), "steel", .04)
    for i in range(5):
        box("Grille slot", ((i - 2) * .14, 2.347, .92), (.056, .015, .25), "iron")
    road_lamps(.64, 2.31, -2.37, .94)
    road_wheels(.86, 1.49, -1.51, .39, .27)


def van():
    box("Lower body", (0, 0, .74), (1.91, 4.45, .69), "paint_teal", .096)
    box("Tall cargo body", (0, -.62, 1.48), (1.92, 3.16, 1.28), "cream", .085)
    box("Cab hood", (0, 1.65, 1.01), (1.77, 1.13, .44), "paint_teal", .075)
    box("Cab windscreen", (0, 1.02, 1.65), (1.55, .09, .49), "window_blue", .05)
    for x in (-.96, .96):
        box("Door glass", (x, .62, 1.65), (.046, .66, .47), "window_blue", .05)
        box("Blank side panel", (x, -.78, 1.52), (.034, 1.91, .64), "canvas_white", .025)
    for x in (-.47, .47):
        box("Rear cargo door", (x, -2.23, 1.43), (.88, .065, 1.19), "cream", .034)
        box("Rear window", (x, -2.268, 1.69), (.66, .022, .36), "window_blue", .035)
    box("Front grille", (0, 2.23, .91), (.87, .055, .35), "steel", .025)
    road_lamps(.64, 2.23, -2.27, .91, round_front=True)
    road_wheels(.86, 1.32, -1.42, .37, .25)


def bus():
    box("Lower body", (0, 0, .94), (2.47, 9.35, .96), "ochre", .11)
    box("Passenger body", (0, 0, 2.14), (2.44, 9.31, 1.52), "cream", .12)
    box("Roof", (0, 0, 2.93), (2.40, 9.23, .31), "cream", .13)
    for x in (-1.220, 1.220):
        for i in range(7):
            box("Passenger window", (x, (i - 3) * 1.11 - .25, 2.22), (.047, .94, .63),
                "window_blue", .034)
        box("Body stripe", (x, 0, 1.46), (.055, 9.16, .19), "navy", .014)
    box("Entry door", (-1.246, 3.83, 1.64), (.055, .78, 1.88), "window_trim", .036)
    box("Entry door glass", (-1.283, 3.83, 2.15), (.032, .60, .77), "window_blue", .029)
    for x in (-.58, .58):
        box("Split windshield", (x, 4.66, 2.23), (1.08, .065, .78), "window_blue", .053)
    box("Destination board", (0, 4.67, 2.73), (1.51, .066, .23), "navy", .026)
    box("Rear window", (0, -4.65, 2.21), (1.94, .065, .58), "window_blue", .045)
    road_lamps(.92, 4.68, -4.69, 1.02, round_front=True)
    road_wheels(1.13, 2.88, -2.92, .50, .28)


def wing(name, x, y, z, span, root_chord, tip_chord, sweep, thickness, color):
    sign = -1 if span < 0 else 1
    points = [
        (x, y - root_chord / 2), (x + span, y - sweep - tip_chord / 2),
        (x + span - sign * abs(span) * .07, y - sweep + tip_chord / 2),
        (x, y + root_chord / 2),
    ]
    vertices = [(px, py, z + h) for h in (-thickness / 2, thickness / 2) for px, py in points]
    return mesh(name, vertices, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1),
                                 (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], color)


def tail_fin(y, z, root, height, sweep, thickness, color):
    shape = [(y - root / 2, z), (y - sweep - root * .18, z + height),
             (y - sweep + root * .14, z + height), (y + root / 2, z)]
    verts = [(x, yy, zz) for x in (-thickness / 2, thickness / 2) for yy, zz in shape]
    mesh("Vertical tail", verts, [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1),
                                 (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], color)


def prop(name, x, y, z, radius):
    spinner = disc("Spinner", (x, y, z), radius * .19, .17, "steel", "y", 12)
    blades = []
    for i in range(2):
        angle = i * math.pi + .28
        dx, dz = math.sin(angle), math.cos(angle)
        blades.append(beam("Propeller blade", (x + dx * radius * .12, y, z + dz * radius * .12),
                           (x + dx * radius, y, z + dz * radius), (radius * .15, .063), "iron"))
    attach(name, (x, y, z), [spinner, *blades])


def biplane():
    skin("Fabric fuselage", [(-3.34, 1.10, .13, .18), (-1.65, 1.29, .36, .37),
                            (.33, 1.39, .52, .57), (2.05, 1.45, .49, .47),
                            (2.64, 1.46, .34, .37)], 12, "paint_red")
    for sign in (-1, 1):
        wing("Top wing", 0, .54, 2.61, sign * 4.53, 1.54, 1.11, .19, .15, "cream")
        wing("Lower wing", 0, .30, 1.19, sign * 3.91, 1.18, .88, .15, .13, "cream")
        wing("Tailplane", 0, -2.87, 1.24, sign * 1.43, .91, .52, .24, .10, "paint_red")
        for offset in (-.36, .37):
            beam("Interplane strut", (sign * 2.81, offset + .20, 1.23),
                 (sign * 3.18, offset + .4, 2.56), (.073, .073), "oak_dark")
        beam("Gear strut", (sign * .25, 1.02, 1.21), (sign * .85, .78, .39), (.092, .092), "steel")
        wheel(f"wheel_main_{sign}", sign * .85, .78, .41, .17)
    for y in (-.61, .37):
        box("Cockpit opening", (0, y, 1.888), (.49, .58, .057), "iron", .12)
        screen = box("Windshield", (0, y + .30, 2.013), (.43, .071, .24), "window_blue", .043)
        screen.rotation_euler.x = .27
    tail_fin(-2.82, 1.12, 1.11, .99, .32, .13, "paint_red")
    wheel("wheel_tail", 0, -3.1, .18, .11)
    prop("propeller_nose", 0, 2.74, 1.46, .88)


def twin_prop():
    skin("Main airframe", [(-7.12, 1.88, .14, .11), (-5.51, 1.95, .43, .45),
                          (-2.99, 2.09, 1.04, .98), (3.32, 2.08, 1.05, 1.01),
                          (5.26, 2.10, .79, .77), (6.18, 1.91, .36, .49),
                          (6.42, 1.89, .17, .27)], 16, "cream")
    for sign in (-1, 1):
        wing("Main wing", 0, .84, 1.53, sign * 9.2, 3.20, 1.29, 1.44, .29, "cream")
        wing("Tailplane", 0, -5.83, 2.01, sign * 2.72, 2.08, .76, 1.04, .16, "navy")
        x = sign * 3.27
        nacelle = skin("Engine nacelle", [(-.72, 1.44, .32, .39), (.14, 1.44, .57, .55),
                                         (2.07, 1.46, .58, .53), (2.44, 1.46, .43, .45)], 12, "navy")
        nacelle.location.x = x
        prop(f"propeller_{'left' if sign < 0 else 'right'}", x, 2.56, 1.46, 1.24)
        beam("Landing strut", (x, .63, 1.47), (x, .65, .50), (.16, .16), "steel")
        wheel(f"wheel_main_{sign}", x, .65, .47, .30)
        for i in range(8):
            box("Cabin window", (sign * .995, (i - 3.5) * .75, 2.33),
                (.09, .40, .38), "window_blue", .055)
        pane = box("Cockpit pane", (sign * .42, 5.52, 2.57), (.72, .27, .32), "window_blue", .058)
        pane.rotation_euler.z = sign * -.35
    tail_fin(-5.86, 2.03, 2.77, 2.58, 1.14, .22, "navy")
    wheel("wheel_tail", 0, -5.45, .35, .18)


def passenger_jet():
    skin("Jet fuselage", [(-16.6, 3.8, .16, .14), (-12.9, 3.6, .8, .84),
                          (-8.5, 3.48, 1.87, 1.72), (10.4, 3.48, 1.89, 1.76),
                          (14.45, 3.46, 1.35, 1.39), (16.06, 3.12, .55, .74),
                          (16.52, 3.05, .18, .31)], 16, "canvas_white")
    for sign in (-1, 1):
        wing("Swept main wing", 0, 1.65, 2.46, sign * 15.7, 6.24, 1.34, 5.84, .32, "cream")
        wing("Swept tailplane", 0, -12.4, 3.80, sign * 5.38, 3.96, 1.22, 2.23, .26, "navy")
        x = sign * 5.48
        engine = skin("Turbofan housing", [(-1.81, 1.62, .60, .59), (-.77, 1.62, .99, .96),
                                         (1.69, 1.62, 1.06, 1.02), (2.04, 1.62, .95, .92)], 16, "navy")
        engine.location.x = x
        disc("Dark engine inlet", (x, 2.06, 1.62), .77, .054, "iron", "y", 16)
        disc("Intake spinner", (x, 2.10, 1.62), .28, .087, "steel", "y", 12)
        for i in range(15):
            box("Cabin window", (sign * 1.84, (i - 7) * 1.16, 3.88),
                (.12, .46, .49), "window_blue", .06)
        box("Cockpit glass", (sign * .77, 14.68, 4.29), (1.04, .24, .39), "window_blue", .06)
        beam("Main landing strut", (sign * 3.22, -.15, 2.55), (sign * 3.22, -.15, .66),
             (.25, .25), "steel")
        wheel(f"wheel_main_{sign}", sign * 3.22, -.15, .65, .33)
    tail_fin(-12.62, 4.00, 5.36, 5.65, 2.78, .31, "navy")
    beam("Nose landing strut", (0, 11.05, 2.17), (0, 11.05, .54), (.22, .22), "steel")
    wheel("wheel_nose", 0, 11.05, .51, .33)


def hull(name, stations, material):
    verts = []
    for y, width, keel, deck in stations:
        verts.extend([(-width, y, deck), (-width * .93, y, keel + (deck - keel) * .41),
                      (-width * .45, y, keel + (deck - keel) * .08), (0, y, keel),
                      (width * .45, y, keel + (deck - keel) * .08),
                      (width * .93, y, keel + (deck - keel) * .41), (width, y, deck)])
    faces = [tuple(range(7)), tuple(reversed(range(len(verts) - 7, len(verts))))]
    for row in range(len(stations) - 1):
        for i in range(7):
            a, b = row * 7 + i, row * 7 + (i + 1) % 7
            faces.append((a, b, b + 7, a + 7))
    return mesh(name, verts, faces, material)


def cabin(width, length, y, bottom, height, color):
    box("Wheelhouse", (0, y, bottom + height / 2), (width, length, height), color, .09)
    box("Wheelhouse roof", (0, y, bottom + height), (width * 1.09, length * 1.1, .16), "canvas_white", .045)
    for x in (-width * .29, 0, width * .29):
        box("Forward bridge glass", (x, y + length / 2, bottom + height * .71),
            (width * .26, .07, height * .26), "window_blue", .033)
    for direction in (-1, 1):
        for offset in (-.28, .27):
            box("Side bridge glass", (direction * width / 2, y + offset * length, bottom + height * .71),
                (.07, length * .35, height * .25), "window_blue", .032)


def fishing():
    hull("Fishing hull", [(-4.65, .72, .55, 1.42), (-3.32, 1.41, .23, 1.41),
                         (-1.50, 1.54, 0, 1.45), (1.75, 1.41, .04, 1.58),
                         (3.88, .73, .38, 1.84), (4.84, .09, .92, 2.13)], "paint_teal")
    box("Working deck", (0, -.95, 1.45), (2.52, 5.8, .15), "deck", .10)
    cabin(1.77, 2.18, 1.16, 1.49, 1.57, "cream")
    for x in (-1.23, 1.23):
        beam("Gunwale", (x * .65, -4.36, 1.44), (x, -2.63, 1.51), (.07, .08), "cream")
        beam("Gunwale", (x, -2.63, 1.51), (x * .94, 1.72, 1.63), (.075, .075), "cream")
        beam("Gunwale", (x * .94, 1.72, 1.63), (0, 4.74, 2.1), (.07, .075), "cream")
    beam("Antenna mast", (0, .80, 3.05), (0, .80, 4.27), (.07, .07), "iron")
    beam("Antenna crosspiece", (-.58, .80, 3.75), (.58, .80, 3.75), (.048, .048), "iron")
    box("Net crate", (-.56, -2.41, 1.72), (.74, 1.2, .46), "oak", .065)


def tug():
    hull("Tug hull", [(-6.05, .62, .78, 2.20), (-4.21, 2.21, .28, 2.15),
                     (-1.71, 2.43, 0, 2.20), (2.61, 2.13, .08, 2.37),
                     (4.83, 1.17, .51, 2.54), (6.19, .11, 1.18, 2.86)], "navy")
    box("Deck", (0, -.12, 2.20), (3.58, 7.86, .19), "deck", .095)
    cabin(2.90, 3.56, 1.28, 2.20, 2.39, "cream")
    cone("Red funnel", (0, -.68, 4.19), .53, .47, 2.92, "paint_red", 14)
    cone("Funnel lip", (0, -.68, 5.66), .51, .50, .27, "iron", 14)
    for sign in (-1, 1):
        for y in (-3.25, -1.8, -.35, 1.1, 2.55):
            x = sign * (2.17 if y > 2 else 2.37)
            disc("Rubber fender", (x, y, 2.00), .41, .29, "rubber", "x", 14)
            disc("Fender inset", (x + sign * .15, y, 2.00), .215, .027, "window_trim", "x", 12)
    cone("Tow post", (0, -3.55, 2.63), .17, .21, .77, "iron", 10)


def ferry():
    hull("Ferry hull", [(-12.2, 1.21, .89, 2.5), (-9.32, 3.28, .33, 2.57),
                      (-4.80, 3.65, 0, 2.57), (5.58, 3.51, .1, 2.67),
                      (10.28, 2.07, .75, 3.0), (12.38, .16, 1.51, 3.39)], "navy")
    box("Lower passenger deck", (0, -.10, 2.63), (6.36, 18.82, .34), "deck", .11)
    box("Passenger saloon", (0, -.92, 4.02), (5.93, 14.1, 2.56), "canvas_white", .19)
    box("Upper observation deck", (0, -.88, 5.38), (6.16, 14.4, .26), "paint_teal", .11)
    cabin(4.34, 5.42, 4.07, 5.48, 2.43, "cream")
    for x in (-2.97, 2.97):
        for i in range(8):
            y = (i - 3.5) * 1.61 - .92
            box("Saloon window", (x, y, 4.18), (.078, 1.25, .83), "window_blue", .083)
        beam("Upper rail", (x, -7.53, 5.93), (x, 5.47, 5.93), (.09, .09), "cream")
        for y in (-7.53, -5.1, -2.3, .4, 3.1, 5.47):
            beam("Rail stanchion", (x, y, 5.44), (x, y, 5.93), (.07, .07), "cream")
    cone("Ferry funnel", (0, -2.38, 6.23), .59, .51, 1.68, "paint_red")
    cone("Funnel top", (0, -2.38, 7.13), .57, .57, .18, "iron")


def deck_texture():
    material = bpy.data.materials.get("deck")
    if material is None:
        return
    size = 96
    image = bpy.data.images.new("Hand-painted deck planks", size, size)
    color = tuple(material.diffuse_color[:3])
    pixels = []
    for y in range(size):
        board, seam = divmod(y, 12)
        for x in range(size):
            grain = .92 + .13 * math.sin(board * 2.1) + .018 * math.sin(x * .21 + y * 2.7)
            if seam == 0:
                grain *= .62
            pixels.extend([min(1, channel * grain) for channel in color])
            pixels.append(1)
    image.pixels.foreach_set(pixels)
    image.pack()
    nodes = material.node_tree.nodes
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    nodes.active = texture
    material.node_tree.links.new(texture.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])


MODELS = [
    ("rounded-vintage-sedan", "road", sedan, (1.84, 1.54, 4.49), "Two-tone road sedan with chrome trim and four pivoted wheels."),
    ("short-bed-pickup", "road", pickup, (2.01, 1.70, 4.78), "Red pickup with an open cargo bed and pivoted wheels."),
    ("panel-delivery-van", "road", van, (1.99, 2.12, 4.56), "Two-tone van with blank side panels for story graphics."),
    ("single-deck-town-bus", "road", bus, (2.57, 3.09, 9.42), "City bus with split windshield and blank destination board."),
    ("fabric-wing-biplane", "air", biplane, (9.06, 2.69, 6.25), "Stacked wings, bracing, cockpit wells and a pivoted nose propeller."),
    ("twin-prop-airliner", "air", twin_prop, (18.4, 4.61, 13.54), "Period passenger aircraft with twin pivoted propellers and visible landing gear."),
    ("short-haul-passenger-jet", "air", passenger_jet, (31.4, 9.65, 33.12), "Swept-wing twin turbofan jet with landing gear in the extended pose."),
    ("coastal-fishing-boat", "marine", fishing, (3.08, 4.30, 9.49), "Teal fishing hull with net crate, raised bow and wheelhouse."),
    ("harbor-tugboat", "marine", tug, (5.04, 5.80, 12.24), "Stubby tug with tire fenders, tow post and a tall red funnel."),
    ("two-deck-passenger-ferry", "marine", ferry, (7.3, 8.0, 24.58), "Passenger ferry with an observation deck, wheelhouse and railings."),
]
for asset_id, category, build, size, notes in MODELS:
    def assemble(build=build):
        build()
        deck_texture()

    kit.export(asset_id, category, assemble, size, notes)
    # glTF node names are the handles a shot uses to animate the assemblies.
    nodes = [obj.name for obj in bpy.context.scene.objects if obj.type == "EMPTY"]
    if nodes:
        kit.entries[-1]["animation_nodes"] = sorted(nodes)

(kit.DESTINATION / "assets.json").write_text(json.dumps({"kit_id": "transport", "assets": kit.entries}, indent=2) + "\n")
