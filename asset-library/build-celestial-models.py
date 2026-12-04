"""Export scene-lit, fully textured celestial GLBs for the Hold Up library."""
import importlib.util
import json
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils import Vector
from PIL import Image

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "sky-space" / "models"
spec = importlib.util.spec_from_file_location("sky_space_art", ROOT / "build-sky-space.py")
art = importlib.util.module_from_spec(spec)
sys.dont_write_bytecode = True
spec.loader.exec_module(art)
WIDTH, HEIGHT = 1024, 512
LAT, LON = np.meshgrid(
    np.linspace(math.pi / 2, -math.pi / 2, HEIGHT, dtype=np.float32),
    np.linspace(-math.pi, math.pi, WIDTH, dtype=np.float32),
    indexing="ij",
)
CX = np.cos(LAT) * np.cos(LON)
CY = np.cos(LAT) * np.sin(LON)
CZ = np.sin(LAT)


def tone(seed):
    return (
        .49
        + .12 * np.sin((seed % 5 + 4) * CX + 4 * CY - 5 * CZ)
        + .095 * np.cos(8 * CX + 8 * CY + seed)
        + .069 * np.sin(14 * CZ + 10 * CY) * np.cos(7 * CX - 4 * CY)
        + .032 * np.sin(35 * CX - 37 * CY + 16 * CZ)
    )


def rocky(seed, colors, craters):
    field = tone(seed)
    rng = np.random.default_rng(seed)
    for _ in range(craters):
        center = rng.normal(size=3)
        center /= np.linalg.norm(center)
        dist = np.sqrt(np.maximum(0, 2 - 2 * (CX * center[0] + CY * center[1] + CZ * center[2])))
        radius = rng.uniform(.035, .21)
        field -= .19 * np.exp(-(dist / radius) ** 4)
        field += .12 * np.exp(-((dist - radius) / (.15 * radius)) ** 2)
    return art.ramp(np.clip(field, 0, 1), colors)


def gas(seed, colors, bands, spot=False):
    waviness = .36 * np.sin(4 * CX + 5 * CY) + .16 * np.cos(7 * CX - 14 * CY)
    stripe = np.sin(bands * LAT + waviness)
    field = np.clip(.46 + .24 * stripe + .46 * (tone(seed) - .49), 0, 1)
    color = art.ramp(field, colors)
    if spot:
        distance = (LAT + .32) ** 2 / .068 ** 2 + (LON + .28) ** 2 / .24 ** 2
        color = art.mix(color, art.ramp(np.exp(-distance), ("#bb6c54", "#d28a66", "#e5ae81")),
                        np.clip((1 - distance) * 1.9, 0, .97))
    return color


def earth():
    field = tone(39)
    lat = np.clip(np.rad2deg(LAT) + (field - .49) * 12, -89.9, 89.9)
    lon = np.rad2deg(LON) + (field - .49) * 13
    mask = art.land_map()[((90 - lat) * 2).astype(int), (((lon + 180) % 360) * 2).astype(int)] / 255
    sea = art.ramp(field, ("#224472", "#427bb4", "#69a8bf"))
    land = art.ramp(field, ("#336d66", "#628c66", "#b3bb83"))
    dry = np.exp(-((lat - 24) / 13) ** 2) * .59
    land = art.mix(land, art.rgb("#d0a77b"), dry)
    base = art.mix(sea, land, mask)
    return art.mix(base, art.rgb("#d8ece5"), np.clip((abs(lat) - 68) / 15, 0, 1) * .92)


def texture_material(name, pixels, directory, *, emission=0):
    path = Path(directory) / (name + ".png")
    Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8), "RGB").save(path)
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    tree = material.node_tree
    shader = tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = .88
    texture = tree.nodes.new("ShaderNodeTexImage")
    texture.image = bpy.data.images.load(str(path))
    texture.image.pack()
    tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    if emission:
        tree.links.new(texture.outputs["Color"], shader.inputs["Emission Color"])
        shader.inputs["Emission Strength"].default_value = emission
    return material


def sphere(name, material, *, radius=1, asteroid=False):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32 if asteroid else 64, ring_count=16 if asteroid else 32, radius=radius)
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(material)
    uv = obj.data.uv_layers.active.data
    for polygon in obj.data.polygons:
        polygon.use_smooth = not asteroid
        uvs = []
        for loop_index in polygon.loop_indices:
            vertex = obj.data.vertices[obj.data.loops[loop_index].vertex_index].co.normalized()
            lon = math.atan2(-vertex.x, vertex.y)
            uvs.append((loop_index, (lon + math.pi) / math.tau, .5 + math.asin(vertex.z) / math.pi, abs(vertex.z) > .9999))
        regular = [u for _, u, _, polar in uvs if not polar]
        seam = max(regular) - min(regular) > .5
        adjusted = [(i, u + (1 if seam and u < .5 else 0), v, polar) for i, u, v, polar in uvs]
        pole_u = sum(u for _, u, _, polar in adjusted if not polar) / len(regular)
        for index, u, v, polar in adjusted:
            uv[index].uv = (pole_u if polar else u, v)
    if asteroid:
        for vertex in obj.data.vertices:
            direction = vertex.co.normalized()
            bulge = 1 + .12 * math.sin(5 * direction.x + 4 * direction.z) + .07 * math.cos(8 * direction.y)
            vertex.co *= bulge
            vertex.co.x *= 1.13
            vertex.co.z *= .82
        for axis in range(3):
            values = [vertex.co[axis] for vertex in obj.data.vertices]
            offset = (min(values) + max(values)) / 2
            for vertex in obj.data.vertices:
                vertex.co[axis] -= offset
    return obj


def ring_set(pale):
    count = 96
    radii = (1.34, 1.48, 1.60, 1.81, 1.85, 2.04)
    vertices = [(r * math.cos(i * math.tau / count), r * math.sin(i * math.tau / count), 0)
                for r in radii for i in range(count)]
    faces = []
    for j in range(len(radii) - 1):
        if j != 3:
            for i in range(count):
                a, b = i + j * count, (i + 1) % count + j * count
                faces.append((a, b, b + count, a + count))
    data = bpy.data.meshes.new("Annular ring bands")
    data.from_pydata(vertices, [], faces)
    obj = bpy.data.objects.new("ring_bands", data)
    bpy.context.collection.objects.link(obj)
    palette = ((.27, .40, .43), (.42, .56, .57), (.23, .37, .40), (.33, .46, .50)) if pale else (
        (.59, .41, .26), (.77, .60, .39), (.62, .45, .34), (.73, .61, .47))
    for i, color in enumerate(palette):
        mat = bpy.data.materials.new(f"ring_band_{i + 1}")
        mat.diffuse_color = (*color, 1)
        mat.use_nodes = True
        mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*color, 1)
        data.materials.append(mat)
    for polygon in data.polygons:
        polygon.material_index = polygon.index // count
    obj.rotation_euler.y = math.radians(-22 if pale else 24)


def export(name, paint, directory, notes, *, rings=None, emission=0, irregular=False):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    surface = texture_material(name.replace("-", "_") + "_surface", paint(), directory, emission=emission)
    sphere(name.replace("-", "_"), surface, asteroid=irregular)
    if rings is not None:
        ring_set(rings)
    bpy.context.view_layer.update()
    corners = [obj.matrix_world @ Vector(corner) for obj in bpy.context.scene.objects
               for corner in obj.bound_box]
    bounds = [max(point[i] for point in corners) - min(point[i] for point in corners) for i in (0, 2, 1)]
    file = f"{name}.glb"
    bpy.ops.export_scene.gltf(filepath=str(OUT / file), export_format="GLB")
    return dict(id=name, file=file, size_m=[round(v, 3) for v in bounds], pivot="center",
                max_tris=6000, materials=sorted(bpy.data.materials.keys()), license="original", notes=notes)


def main():
    with TemporaryDirectory() as directory:
        models = [
            export("mercury", lambda: rocky(16, ("#675b67", "#9b8e83", "#c8b298"), 44), directory, "Cratered gray-brown surface."),
            export("venus", lambda: gas(22, ("#946566", "#c99b6e", "#ebc68b"), 12), directory, "Warm atmospheric bands."),
            export("earth", earth, directory, "Painted full-sphere oceans, continents and polar ice."),
            export("mars", lambda: rocky(27, ("#8e4d59", "#b86050", "#df946d"), 24), directory, "Rust terrain and crater markings."),
            export("jupiter", lambda: gas(39, ("#9a6270", "#c49273", "#edcea0"), 32, True), directory, "Atmospheric bands and Great Red Spot."),
            export("saturn", lambda: gas(26, ("#9f7775", "#caa57c", "#ead2a2"), 21), directory, "Separate four-band ring node.", rings=False),
            export("uranus", lambda: gas(13, ("#608a9f", "#7cb5c3", "#a5d9d3"), 13), directory, "Separate muted ring node.", rings=True),
            export("neptune", lambda: gas(31, ("#414e88", "#596db0", "#83a2d1"), 19), directory, "Deep blue atmospheric bands."),
            export("moon", lambda: rocky(42, ("#69667d", "#9ea4ad", "#d5d2be"), 52), directory, "Full sphere for practical scene-lit phases."),
            export("sun", lambda: gas(15, ("#db6f4a", "#eda94f", "#ffd587"), 5), directory, "Warm surface with modest emissive contribution.", emission=.54),
            export("rocky-asteroid", lambda: rocky(53, ("#49374b", "#776272", "#a9897e"), 31), directory, "Uneven faceted silhouette with craters.", irregular=True),
        ]
    (OUT / "assets.json").write_text(json.dumps({"kit_id": "celestial-models", "assets": models}, indent=2) + "\n")


if __name__ == "__main__":
    main()
