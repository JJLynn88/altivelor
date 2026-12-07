"""Render original, illustrative cabin sections with Blender 4.3.

Run from the repository root:
blender -b -t 4 --python scripts/cabin-render/render.py -- king-air-360 /tmp/king-air-360.png

Scene units are inches. The orthographic plate is 138 by 111 inches and the
finished floor is 12 inches from its bottom. Only maximum cabin height and
width are taken from OEM specifications. Furniture and finishes are artistic.
"""
import json
import math
import sys
from pathlib import Path
import bpy
from mathutils import Vector

PALETTES = {
    "hondajet-elite-ii": ("#ECEAE6", "#D2CFCA", "#48494A", 8),
    "king-air-360": ("#F1E5D3", "#BA9375", "#392E2B", 5),
    "citation-latitude": ("#EFE4D6", "#E3D0B6", "#503931", 7),
    "g700": ("#F2EBE1", "#DFD0BA", "#3E302A", 8),
    "g800": ("#F1E9DD", "#E2D5C3", "#30231C", 8),
    "tbm-980": ("#EEEAE2", "#252629", "#222326", 7),
}
model, output = sys.argv[sys.argv.index("--") + 1:]
spec_path = Path(__file__).resolve().parents[2] / "src/lib/flagship-cabin-specs.json"
specs = json.loads(spec_path.read_text())
plate = specs["plate"]
model_specs = {**specs["models"], **specs["illustrativeModels"]}[model]
width = model_specs["widthIn"]
height = model_specs["heightIn"]
liner_color, seat_color, wood_color, window_height = PALETTES.get(model, ("#EEE2CF", "#C8AC8B", "#47332A", 7))
plate_width_in = plate["width"] / plate["unitsPerInch"]
plate_height_in = plate["height"] / plate["unitsPerInch"]
camera_z = (plate["floorY"] - plate["height"] / 2) / plate["unitsPerInch"]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def color(hex_value):
    srgb = [int(hex_value[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in srgb) + (1,)

def material(name, tint, roughness=.4, metal=0, bump=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color(tint)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = color(tint)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Emission Color"].default_value = color(tint)
    shader.inputs["Emission Strength"].default_value = emission
    if bump:
        noise = mat.node_tree.nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 130
        noise.inputs["Detail"].default_value = 2
        texture = mat.node_tree.nodes.new("ShaderNodeBump")
        texture.inputs["Strength"].default_value = bump
        texture.inputs["Distance"].default_value = .09
        mat.node_tree.links.new(noise.outputs["Fac"], texture.inputs["Height"])
        mat.node_tree.links.new(texture.outputs["Normal"], shader.inputs["Normal"])
    return mat

wall = material("Woven ivory liner", liner_color, .57, bump=.19)
leather = material("Fine-grain executive leather", seat_color, .43, bump=.24)
welt = material("Leather piping", "#8D6D58", .52)
thread = material("French stitching", "#F6E3C5", .69)
wood = material("Satin walnut", wood_color, .34, bump=.1)
carpet = material("Heathered wool", "#514A43" if model == "g800" else "#71675D", .91, bump=.42)
rim = material("Anodized champagne trim", "#C7AA7D", .31, .78)
shell = material("Cut fuselage edge", "#304454", .34, .62)
window = material("Cool daylight through glazing", "#CBE2F0", .24, emission=.55)
lamp = material("Warm cove diffuser", "#FFE8C1", .32, emission=1.9)
gap = material("Cabin joinery shadow", "#322E2D", .75)

def finish(obj, mat, bevel=0):
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("Rounded edges", "BEVEL")
        mod.width = bevel
        mod.segments = 5
        obj.modifiers.new("Weighted normals", "WEIGHTED_NORMAL")
    return obj

def box(name, xyz, size, mat, bevel=.3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj, mat, bevel)

def oval(name, xyz, radii, mat):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=xyz)
    obj = bpy.context.object
    obj.name = name
    obj.scale = radii
    for polygon in obj.data.polygons:
        polygon.use_smooth = True
    return finish(obj, mat)

def path(name, coords, radius, mat):
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.bevel_resolution = 3
    curve.bevel_depth = radius
    spline = curve.splines.new("POLY")
    spline.points.add(len(coords)-1)
    for point, xyz in zip(spline.points, coords):
        point.co = (*xyz, 1)
    obj = bpy.data.objects.new(name, curve)
    scene.collection.objects.link(obj)
    return finish(obj, mat)

def surface(name, points_a, points_b, mat):
    count = len(points_a)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points_a + points_b, [], [
        (i, i+1, count+i+1, count+i) for i in range(count-1)
    ])
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    return finish(obj, mat)

# Continuous pressure-shell-inspired contour. The finished floor clips the
# lower ellipse; the maximum finished width and height remain exact.
angles = [math.radians(-23 + 226 * i / 144) for i in range(145)]
low = math.sin(angles[0])
depth = 61

def profile(y, expansion=0):
    # The cut plane stays dimensionally calibrated. The aft liner converges
    # toward the bulkhead to give the orthographic illustration visual depth.
    taper = 1 - .22 * y / depth
    return [
        ((width/2 + expansion) * math.cos(a) * taper, y,
         ((height + expansion) * max(0, (math.sin(a)-low)/(1-low))**.58 - expansion*.28) * taper
         + 4*y/depth)
        for a in angles
    ]

surface("Curved finished cabin wall", profile(0), profile(depth), wall)
aft = profile(depth)
bulkhead_mesh = bpy.data.meshes.new("Inset bulkhead")
bulkhead_mesh.from_pydata(aft, [], [tuple(range(len(aft)))])
bulkhead = bpy.data.objects.new("Inset bulkhead", bulkhead_mesh)
scene.collection.objects.link(bulkhead)
finish(bulkhead, wall)
surface("Brushed cut edge", profile(0), profile(0, 1.45), shell)
surface("External skin return", profile(0, 1.45), profile(5, 1.45), shell)
path("Champagne cutline", profile(.05), .22, rim)
path("Aft wall seam", profile(depth-.12), .17, gap)
for y in (17, 35, 53):
    path("Upholstered liner seam", profile(y), .045, welt)

floor_x = width/2 * math.cos(angles[0])
box("Walnut floor structure", (0, depth/2, -1.55), (floor_x*2+.7, depth, 2.7), wood, .35)
box("Wool cabin flooring", (0, depth/2, -.25), (floor_x*2, depth, .5), carpet, .16)
surface("Aft aisle carpet", [(-floor_x, .3, 0), (floor_x, .3, 0)],
        [(-floor_x*.78, depth, 4), (floor_x*.78, depth, 4)], carpet)
box("Brushed sill", (0, -.22, -.42), (floor_x*2, .55, .27), rim, .09)
box("Aft walnut cabinet", (0, depth-.3, 11), (width*.48, 3, 22), wood, 1.2)
box("Rear passage", (0, depth-1, height*.38), (width*.24, 2, height*.76), gap, 2.3)
box("Rear passage inset", (0, depth-2.3, height*.37), (width*.19, 1, height*.70), wall, 1.8)

for side in (-1, 1):
    # Project the reveal onto the tapered SIDE liner. From the aisle a side
    # window is seen obliquely, with its long axis running along the fuselage.
    gulfstream = model in ("g500", "g600", "g650er", "g700", "g800")
    radius_y, radius_z = (12.5, 9.2) if gulfstream else (7.5, window_height)
    # Keep the G700 and G800 scale plates to one visible window station so the
    # orthographic projection cannot make separate windows look paired.
    for y_center in ((19,) if model in ("g700", "g800") else (15, 47)):
        def aperture(scale, inset, name, mat):
            vertices = []
            for step in range(96):
                angle = math.tau * step / 96
                along, up = math.cos(angle), math.sin(angle)
                if model == "hawker-900xp":
                    # The 900XP walkthrough shows rounded corners and straighter sides.
                    along = math.copysign(abs(along)**.58, along)
                    up = math.copysign(abs(up)**.58, up)
                y = y_center + scale * radius_y * along
                z = height * .55 + scale * radius_z * up
                contour = profile(y)
                for first, second in zip(contour, contour[1:]):
                    if first[2] <= z <= second[2]:
                        t = (z - first[2]) / (second[2] - first[2])
                        x = first[0] + t * (second[0] - first[0])
                        vertices.append((side * (x - inset), y, z))
                        break
            mesh = bpy.data.meshes.new(name)
            mesh.from_pydata(vertices, [], [tuple(range(len(vertices)))])
            obj = bpy.data.objects.new(name, mesh)
            scene.collection.objects.link(obj)
            finish(obj, mat)
        aperture(1.12, .7, "Upholstered window surround", welt)
        aperture(1.04, .95, "Recessed gasket", gap)
        aperture(1, 1.12, "Daylight glazing", window)
    path("Cove lighting", [(side*width*.291, 2, height*.862), (side*width*.291, 59, height*.862)], .32, lamp)
    # Seat dimensions are visual design inputs, not aircraft measurements.
    center = side * width * plate["seatOffsetFraction"]
    seat_width = min(18.7, width*.317)
    y = 13
    box("Pedestal", (center,y,5.5), (seat_width*.58, 13, 11), gap, 1.5)
    box("Seat shell", (center,y,12.2), (seat_width, 18.5, 8), wood, 2.6)
    box("Deep rolled cushion", (center,y-1,plate["illustrativeCushionTopIn"] - 2.5), (seat_width*.95, 17.6, 5), leather, 2.25)
    box("Seatback shell", (center,y+9,28), (seat_width, 6.4, 28), leather, 3.0).rotation_euler.x = -.11
    box("Lumbar cushion", (center,y+5.6,27), (seat_width*.79, 4, 17), leather, 1.75)
    box("Headrest", (center,y+6,37.7), (seat_width*.74, 5.8, 8.5), leather, 2.45)
    for arm in (-1,1):
        arm_x = center + arm*seat_width*.46
        box("Walnut armrest base", (arm_x,y-1,20), (2.55, 15.2, 9), wood, 1.1)
        box("Leather armrest bolster", (arm_x,y-1.4,25), (2.7, 15.5, 2.8), leather, 1.2)
        box("Brushed armrest control", (arm_x,y-8.8,21), (1.55, .35, 1.9), rim, .15)
    for z, factor in ((28.5,.32),(36,.31)):
        for sign in (-1, 1):
            line_x = center + sign*seat_width*factor
            path("Blind-stitched upholstery", [(line_x,y+3.57,z), (line_x,y+3.57,z-4.6)], .065, thread)
    path("Cushion welt", [(center-seat_width*.36,y-9.67,16.6),(center+seat_width*.36,y-9.67,16.6)], .105, welt)

def aim(obj, target):
    obj.rotation_euler = (Vector(target)-obj.location).to_track_quat("-Z","Y").to_euler()

def area(name, location, target, power, size, tint):
    light = bpy.data.lights.new(name, "AREA")
    light.energy = power
    light.shape = "DISK"
    light.size = size
    light.color = tint
    obj = bpy.data.objects.new(name, light)
    scene.collection.objects.link(obj)
    obj.location = location
    aim(obj,target)

area("Large warm key", (-27,-38,69), (0,15,20), 69000, 55, (1,.86,.71))
area("Neutral window fill", (33,-11,43), (0,16,26), 29000, 37, (.74,.85,1))
area("Ceiling bounce", (0,35,height*.87), (0,21,0), 14500, 23, (1,.90,.76))
area("Camera softbox", (0,-48,36), (0,25,26), 29000, 65, (1,.94,.88))
scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .23

camera_data = bpy.data.cameras.new("Calibrated orthographic camera")
camera = bpy.data.objects.new("Calibrated orthographic camera", camera_data)
scene.collection.objects.link(camera)
camera.location = (0,-190,camera_z)
aim(camera,(0,0,camera_z))
camera_data.type = "ORTHO"
camera_data.ortho_scale = plate_width_in
camera_data.clip_end = 400
scene.camera = camera
scene.render.engine = "CYCLES"
scene.cycles.samples = 40
scene.cycles.adaptive_threshold = .045
scene.cycles.max_bounces = 3
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 1
scene.cycles.use_denoising = False
scene.render.resolution_x = plate["width"]
scene.render.resolution_y = plate["height"]
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.use_border = True
scene.render.border_min_x = .5 - (width/2 + 6) / plate_width_in
scene.render.border_max_x = .5 + (width/2 + 6) / plate_width_in
scene.render.border_min_y = .065
scene.render.border_max_y = (height + 18) / plate_height_in
if output.endswith(".webp"):
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 95
scene.render.image_settings.color_mode = "RGBA"
scene.view_settings.view_transform = "AgX"
scene.render.filepath = str(Path(output).resolve())
bpy.ops.render.render(write_still=True)
