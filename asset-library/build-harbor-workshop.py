"""Build the original Hold Up harbor and workshop models with Blender."""
import json
import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

DESTINATION = Path(__file__).resolve().parent / "harbor-workshop"
PALETTE = {
    "oak": "#a96a40", "oak_light": "#c58550", "oak_dark": "#653e35",
    "iron": "#40546a", "steel": "#7890a1", "brass": "#cc9145",
    "stone": "#747886", "stone_light": "#94939b", "rope": "#ba9259",
    "sail": "#e6cd9d", "paint_teal": "#347f80", "paint_red": "#a64c45",
    "canvas": "#c69764",
}
entries = []


def linear(channel):
    return channel / 12.92 if channel < 0.04045 else ((channel + 0.055) / 1.055) ** 2.4


def material(name):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    color = PALETTE[name].lstrip("#")
    rgba = tuple(linear(int(color[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)
    result = bpy.data.materials.new(name)
    result.diffuse_color = rgba
    result.use_nodes = True
    shader = result.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = rgba
    shader.inputs["Roughness"].default_value = 0.82
    return result


def finish(obj, name, surface, bevel=0):
    obj.name = name
    obj.data.materials.append(material(surface))
    if bevel:
        modifier = obj.modifiers.new("Rounded edges", "BEVEL")
        modifier.width = bevel
        modifier.segments = 1
    return obj


def box(name, position, size, surface, bevel=0.008):
    bpy.ops.mesh.primitive_cube_add(size=1, location=position)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, name, surface, bevel)


def cone(name, position, radius_bottom, radius_top, height, surface, sides=12):
    bpy.ops.mesh.primitive_cone_add(
        vertices=sides, radius1=radius_bottom, radius2=radius_top,
        depth=height, location=position,
    )
    return finish(bpy.context.object, name, surface)


def beam(name, start, end, thickness, surface):
    line = Vector(end) - Vector(start)
    obj = box(name, (Vector(start) + Vector(end)) / 2, (*thickness, line.length), surface)
    obj.rotation_euler = line.to_track_quat("Z", "Y").to_euler()
    return obj


def mesh(name, vertices, faces, surface):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    editable = bmesh.new()
    editable.from_mesh(data)
    bmesh.ops.recalc_face_normals(editable, faces=list(editable.faces))
    editable.to_mesh(data)
    editable.free()
    data.update()
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return finish(obj, name, surface)


def profile(name, outline, depth, surface):
    count = len(outline)
    vertices = [(x, y, z) for y in (depth / 2, -depth / 2) for x, z in outline]
    faces = [tuple(range(count)), tuple(reversed(range(count, 2 * count)))]
    faces += [(i, i + count, (i + 1) % count + count, (i + 1) % count) for i in range(count)]
    return mesh(name, vertices, faces, surface)


def plank_deck(length, width, height):
    boards = round(length / 0.25)
    pitch = length / boards
    for index in range(boards):
        center = -length / 2 + (index + 0.5) * pitch
        box("Deck plank", (center, 0, height), (pitch, width, 0.12),
            ("oak", "oak_light", "oak", "oak_dark")[index % 4], 0.004)


def pier():
    plank_deck(3, 2, 1.04)
    for y in (-0.76, 0.76):
        box("Stringer", (0, y, 0.91), (3, 0.18, 0.22), "oak_dark")
        for x in (-1.12, 1.12):
            box("Pile", (x, y, 0.48), (0.18, 0.18, 0.96), "oak")
            box("Stone foot", (x, y, 0.10), (0.29, 0.29, 0.20), "stone")
        beam("Diagonal brace", (-1.12, y, 0.32), (1.12, y, 0.86), (0.13, 0.12), "oak")


def gangway():
    for y in (-0.46, 0.46):
        beam("Stringer", (-1.58, y, 0.13), (1.58, y, 0.91), (0.12, 0.14), "oak_dark")
        for x in (-1.4, 0, 1.4):
            base = 0.54 + x * 0.247
            box("Rail post", (x, y, base + 0.35), (0.09, 0.09, 0.7), "oak_light")
        beam("Handrail", (-1.45, y, 0.88), (1.45, y, 1.59), (0.1, 0.1), "oak")
    for index in range(13):
        x = (index - 6) * 0.24
        plank = box("Tread", (x, 0, 0.54 + x * 0.247), (0.25, 1.1, 0.08),
                    "oak" if index % 3 else "oak_light")
        plank.rotation_euler.y = -math.atan(0.247)


def bollard():
    cone("Flanged foot", (0, 0, 0.05), 0.24, 0.22, 0.1, "iron", 16)
    cone("Post", (0, 0, 0.32), 0.135, 0.105, 0.48, "iron", 16)
    cone("Cap", (0, 0, 0.57), 0.19, 0.16, 0.11, "steel", 16)
    for index in range(4):
        angle = (index + 0.5) * math.pi / 2
        cone("Bolt head", (0.18 * math.cos(angle), 0.18 * math.sin(angle), 0.10),
             0.026, 0.026, 0.045, "steel", 6)


def ladder():
    for x in (-0.29, 0.29):
        box("Stile", (x, 0, 1.2), (0.105, 0.14, 2.4), "oak")
        for z in (0.2, 2.2):
            box("Wall bracket", (x, -0.14, z), (0.15, 0.25, 0.11), "iron")
    for index in range(8):
        box("Rung", (0, 0, 0.22 + index * 0.28), (0.62, 0.115, 0.08), "oak_light")


def oar():
    beam("Oar shaft", (0, -0.82, 0.035), (0, 0.7, 0.035), (0.045, 0.045), "oak")
    blade = [(-0.11, 0.81), (-0.115, 0.98), (-0.077, 1.1), (0.077, 1.1),
             (0.115, 0.98), (0.11, 0.81), (0.052, 0.62), (-0.052, 0.62)]
    vertices = [(x, y, z) for z in (0.015, 0.055) for x, y in blade]
    sides = len(blade)
    faces = [tuple(reversed(range(sides))), tuple(range(sides, 2 * sides))]
    faces += [(i, (i + 1) % sides, (i + 1) % sides + sides, i + sides) for i in range(sides)]
    mesh("Paddle blade", vertices, faces, "paint_teal")
    beam("Grip", (0, -1.1, 0.035), (0, -0.83, 0.035), (0.064, 0.06), "oak_dark")


def workbench():
    for x in (-0.73, 0.73):
        for y in (-0.31, 0.31):
            box("Leg", (x, y, 0.44), (0.13, 0.13, 0.88), "oak_dark")
    for y in (-0.31, 0.31):
        box("Long apron", (0, y, 0.76), (1.58, 0.10, 0.18), "oak")
    for index in range(5):
        box("Bench top", (0, (index - 2) * 0.168, 0.89), (1.74, 0.168, 0.105),
            "oak_light" if index % 2 else "oak")
    for index in range(8):
        box("Lower shelf board", ((index - 3.5) * 0.19, 0, 0.235), (0.19, 0.72, 0.065), "oak")
    for y in (-0.26, 0.26):
        box("Shelf bearer", (0, y, 0.18), (1.65, 0.10, 0.11), "oak_dark")


def anvil():
    outline = [(-0.48, 0.73), (-0.28, 0.61), (-0.14, 0.55), (-0.14, 0.42),
               (-0.28, 0.36), (-0.28, 0.31), (0.27, 0.31), (0.27, 0.36),
               (0.15, 0.46), (0.15, 0.57), (0.36, 0.61), (0.36, 0.74), (-0.48, 0.74)]
    profile("Forged body", outline[1:-1], 0.26, "iron")
    box("Strike face", (0.085, 0, 0.745), (0.55, 0.28, 0.045), "steel")
    mesh("Tapered horn", [(-0.49, 0, 0.725), (-0.18, -0.13, 0.74), (-0.18, 0.13, 0.74),
                          (-0.18, 0.10, 0.59), (-0.18, -0.10, 0.59)],
         [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (1, 4, 3, 2)], "steel")
    cone("Stump stand", (0, 0, 0.16), 0.33, 0.30, 0.32, "oak_dark", 9)
    cone("Exposed end grain", (0, 0, 0.32), 0.296, 0.29, 0.026, "oak_light", 9)


def mallet():
    box("Mallet head", (0, 0, 0.076), (0.28, 0.15, 0.15), "oak_light", 0.019)
    beam("Handle", (0, -0.02, 0.075), (0, 0.43, 0.030), (0.053, 0.061), "oak")
    for x in (-0.105, 0.105):
        box("Iron band", (x, 0, 0.076), (0.028, 0.158, 0.158), "iron", 0.014)


def lantern():
    cone("Foot", (0, 0, 0.03), 0.13, 0.115, 0.06, "iron", 8)
    cone("Candle", (0, 0, 0.105), 0.028, 0.025, 0.1, "sail", 8)
    cone("Wick", (0, 0, 0.16), 0.004, 0.003, 0.018, "oak_dark", 6)
    for x in (-0.082, 0.082):
        for y in (-0.082, 0.082):
            beam("Cage upright", (x, y, 0.047), (x * 0.86, y * 0.86, 0.28),
                 (0.021, 0.021), "iron")
    cone("Vented roof", (0, 0, 0.31), 0.132, 0.065, 0.10, "iron", 8)
    cone("Brass chimney", (0, 0, 0.37), 0.047, 0.043, 0.06, "brass", 8)
    for x in (-0.056, 0.056):
        beam("Handle upright", (x * 0.65, 0, 0.39), (x, 0, 0.465), (0.014, 0.014), "iron")
    beam("Handle grip", (-0.056, 0, 0.465), (0.056, 0, 0.465), (0.014, 0.014), "iron")


def sack():
    rings = [(0, 0.18), (0.08, 0.25), (0.41, 0.23), (0.56, 0.15), (0.63, 0.073),
             (0.66, 0.069), (0.745, 0.105)]
    sides = 10
    vertices = []
    for ring, (z, radius) in enumerate(rings):
        for side in range(sides):
            angle = side * math.tau / sides
            fold = 1 + 0.075 * math.cos(angle * 3 + ring * 0.8)
            vertices.append((math.cos(angle) * radius * fold, math.sin(angle) * radius * fold * 0.83,
                             z if ring < 6 else z + 0.016 * math.cos(angle * 3)))
    faces = [tuple(reversed(range(sides)))]
    for ring in range(len(rings) - 1):
        for side in range(sides):
            a = ring * sides + side
            b = ring * sides + (side + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(len(vertices) - sides, len(vertices))))
    mesh("Folded canvas", vertices, faces, "canvas")
    cone("Tied rope band", (0, 0, 0.65), 0.083, 0.078, 0.034, "rope", 10)
    beam("Rope tail", (0.056, 0, 0.655), (0.122, 0.008, 0.59), (0.02, 0.02), "rope")


def bucket():
    sides = 12
    rings = [(0.015, 0.145), (0.35, 0.205), (0.35, 0.174), (0.052, 0.126)]
    vertices = [(radius * math.cos(i * math.tau / sides), radius * math.sin(i * math.tau / sides), z)
                for z, radius in rings for i in range(sides)]
    faces = [tuple(reversed(range(sides))), tuple(range(3 * sides, 4 * sides))]
    for ring in range(3):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((ring * sides + i, ring * sides + j, (ring + 1) * sides + j, (ring + 1) * sides + i))
    body = mesh("Staved bucket", vertices, faces, "oak")
    body.data.materials.append(material("oak_light"))
    for face in list(body.data.polygons)[2:2 + sides]:
        face.material_index = 1 if face.index % 3 == 0 else 0
    for height, radius in ((0.09, 0.166), (0.30, 0.204)):
        bpy.ops.mesh.primitive_torus_add(major_segments=12, minor_segments=4,
            location=(0, 0, height), major_radius=radius, minor_radius=0.011)
        finish(bpy.context.object, "Iron hoop", "iron")
    for x in (-0.195, 0.195):
        box("Handle lug", (x, 0, 0.313), (0.045, 0.055, 0.09), "iron")
    points = [(0.2 * math.cos(i * math.pi / 10), 0, 0.34 + 0.205 * math.sin(i * math.pi / 10))
              for i in range(11)]
    for start, end in zip(points, points[1:]):
        beam("Bent iron handle", start, end, (0.015, 0.018), "iron")


def wheel_stop():
    for x in (-0.28, 0.28):
        wedge = profile("Chock block", [(-0.13, 0), (0.12, 0), (0.12, 0.13), (0.055, 0.13)],
                        0.14, "oak_light")
        wedge.location.x = x
    beam("Tie rope", (-0.28, 0, 0.10), (0.28, 0, 0.10), (0.023, 0.023), "rope")


def export(asset_id, category, build, size, description, *, tile=None):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build()
    bpy.context.view_layer.update()
    objects = tuple(bpy.context.scene.objects)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    corners = [obj.matrix_world @ Vector(corner) for original in objects
               if original.type == "MESH"
               for obj in (original.evaluated_get(depsgraph),) for corner in obj.bound_box]
    smallest = Vector(tuple(min(point[i] for point in corners) for i in range(3)))
    largest = Vector(tuple(max(point[i] for point in corners) for i in range(3)))
    center = (smallest + largest) / 2
    for obj in objects:
        if obj.parent is None:
            obj.location -= Vector((center.x, center.y, smallest.z))
    file_name = asset_id + ".glb"
    bpy.ops.export_scene.gltf(filepath=str(DESTINATION / file_name), export_format="GLB", export_apply=True)
    entry = dict(id=asset_id, file=file_name, category=category, size_m=size, size_tolerance=0.12,
                 pivot="bottom-center", max_tris=4000, materials=sorted(bpy.data.materials.keys()),
                 license="original", notes=description)
    if tile:
        entry["tile"] = {"axis": "x", "length": tile}
    entries.append(entry)


if __name__ == "__main__":
    export("timber-pier-straight", "harbor", pier, [3, 1.1, 2],
           "Repeatable timber span with plank deck, stone footings and diagonal braces.", tile=3)
    export("timber-gangway", "harbor", gangway, [3.1, 1.6, 1.1],
           "Sloped tread bridge with two handrails for quay-to-boat blocking.")
    export("cast-iron-bollard", "harbor", bollard, [0.48, 0.63, 0.48],
           "Flanged mooring post with an overhanging cap and four bolt heads.")
    export("dock-ladder", "harbor", ladder, [0.73, 2.4, 0.335],
           "Eight-rung wooden ladder with four wall brackets.")
    export("painted-oar", "harbor", oar, [0.23, 0.065, 2.2],
           "Chunky teal blade, straight shaft and widened grip. Blade points forward.")
    export("joiners-workbench", "workshop", workbench, [1.74, 0.94, 0.84],
           "Full-size workbench with thick top boards and a supported storage shelf.")
    export("stump-anvil", "workshop", anvil, [0.85, 0.77, 0.66],
           "Tapered horn, steel strike face and faceted stump plinth.")
    export("banded-mallet", "workshop", mallet, [0.28, 0.16, 0.515],
           "Square timber head with iron end bands and a long tapered-looking grip.")
    export("candle-lantern", "set-dressing", lantern, [0.264, 0.48, 0.264],
           "Open cage with geometric chimney, loop handle and an unlit candle.")
    export("tied-canvas-sack", "set-dressing", sack, [0.52, 0.76, 0.43],
           "Faceted gathered fabric with a rope tie and hanging end.")
    export("staved-wood-bucket", "set-dressing", bucket, [0.44, 0.55, 0.43],
           "Open stave bucket with a modeled interior, iron hoops and raised carry handle.")
    export("linked-wheel-chocks", "set-dressing", wheel_stop, [0.82, 0.13, 0.14],
           "Pair of wooden wedges connected by rope for parked wagons and carts.")

    (DESTINATION / "assets.json").write_text(json.dumps({"kit_id": "harbor-workshop", "assets": entries}, indent=2) + "\n")
