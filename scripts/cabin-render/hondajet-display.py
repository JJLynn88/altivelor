"""Original cutaway study of the wingless HondaJet Elite II ground demonstrator.
Run with Blender -b --python scripts/cabin-render/hondajet-display.py from the project root.
Schematic dimensions in inches. Furniture registration is illustrative.
"""
from pathlib import Path
import math
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
dest = Path(__file__).resolve().parents[2] / "public/media/cabins/hondajet-elite-ii"
dest.mkdir(parents=True, exist_ok=True)

def finish(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    surface = mat.node_tree.nodes.get("Principled BSDF")
    surface.inputs["Base Color"].default_value = (*color, 1)
    surface.inputs["Roughness"].default_value = roughness
    return mat

leather = finish("Chalk leather", (.78,.75,.69), .44)
inset = finish("Warm grey upholstery", (.37,.36,.34), .59)
liner = finish("Ivory liner", (.87,.86,.82), .59)
trim = finish("Satin alloy", (.42,.45,.47), .28)
wood = finish("Polished side ledge", (.12,.10,.085), .22)
dark = finish("Graphite", (.035,.04,.045), .62)
carpet = finish("Aisle carpet", (.18,.17,.16), .92)
glass = finish("Daylight", (.62,.79,.90), .22)
screen = finish("Avionics glass", (.038,.095,.115), .19)

def part(name, pos, dims, material, radius=1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(material)
    bevel = obj.modifiers.new("Edge radius", "BEVEL")
    bevel.width = radius
    bevel.segments = 6
    obj.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return obj

def chair(x,y,direction,crew=False):
    w = 15 if crew else 18
    part("Seat pedestal",(x,y,5),(w*.7,14,10),dark,2)
    part("Leather cushion",(x,y,13),(w,18,6),leather,2.8)
    back = y-direction*7.5
    part("Bolstered backrest",(x,back,25),(w,5.5,24),leather,2.7)
    part("Inset panel",(x,back+direction*2.5,24),(w*.7,1.3,17),inset,0.6)
    for rib in (-2,-1,0,1,2):
        part("Vertical upholstery channel",(x+rib*2,back+direction*3.2,24),(.13,.18,15),leather,.06)
    part("Head restraint",(x,back,38),(w*.8,5,8),leather,2.4)
    for side in (-1,1):
        part("Arm bolster",(x+side*w*.49,y,20),(2.3,13,3),leather,1.1)

part("Display plinth",(0,0,-4),(64,176,5),dark,2)
part("Cabin floor",(0,0,-.8),(58,170,1.6),carpet,.65)
part("Recessed central runner",(0,0,.12),(10,146,.25),dark,.1)
for side in (-1,1):
    x = side*27
    part("Low sidewall",(x,-4,9),(4,151,18),liner,1.8)
    part("Polished ledge",(x,-4,18),(5,149,1.3),wood,.6)
    for y, direction in [(-41,1),(19,-1)]:
        chair(side*15,y,direction)
    part("Fold-out side table",(side*19,-11,23),(16,19,1),wood,.45)
    chair(side*13,54,1,True)
    # Far liner retained, near liner cut below the ledge for the display view.
    if side == -1:
        part("Display liner",(x,-10,32),(2,134,30),liner,1)
        for y in (-52,-21,10,41):
            part("Window surround",(x+1.2,y,33),(1.4,13,20),trim,.67)
            part("Window glazing",(x+2,y,33),(.8,11,17),glass,.37)
part("Flight deck instrument panel",(0,74,25),(49,7,16),dark,2.8)
for x in (-15,0,15):
    part("Display bezel",(x,70.25,26),(13,.9,9),trim,.4)
    part("Display glass",(x,69.7,26),(12,.4,8),screen,.18)
part("Cockpit center pedestal",(0,61,12),(7,22,15),dark,1.5)

# Visible fittings from the walkthrough at 0:37, 1:31 and 3:36.
part("Side storage pocket",(-24,-62,12),(1.5,16,9),dark,.7)
part("Cabinet carcass",(-19,36,11),(15,9,22),wood,1.1)
part("Drawer front",(-10.9,36,11),(1,8,17),liner,.4)
part("Drawer pull",(-10.2,36,17),(.5,4,.5),trim,.2)
part("Lavatory vanity",(-17,-75,16),(18,13,32),liner,1.4)
blue = finish("Blue glass basin",(.015,.12,.65),.18)
bpy.ops.mesh.primitive_torus_add(location=(-17,-75,32.4),major_radius=4.8,minor_radius=.8)
bpy.context.object.name="Basin rim"
bpy.context.object.data.materials.append(blue)
part("Basin well",(-17,-75,32),(9,9,.7),blue,.3)
part("Faucet",(-23,-75,35),(1,1,6),trim,.4)
part("Spout",(-21,-75,38),(5,1,1),trim,.4)

scene.world = bpy.data.worlds.new("Soft studio")
scene.world.use_nodes = True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.18,.21,.25,1)
def aim(obj,target):
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
for loc,power,size in [((90,-45,135),135000,95),((-60,50,95),85000,80),((30,110,65),40000,55)]:
    bpy.ops.object.light_add(type="AREA",location=loc)
    light=bpy.context.object
    light.data.energy=power
    light.data.size=size
    aim(light,(0,0,14))
bpy.ops.object.camera_add(location=(190,-114,143))
camera=bpy.context.object
aim(camera,(0,0,17))
camera.data.type='ORTHO'
camera.data.ortho_scale=210
camera.data.clip_end=600
scene.camera=camera
scene.render.engine='CYCLES'
scene.cycles.samples=24
scene.render.resolution_x=1440
scene.render.resolution_y=840
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.quality=95
scene.render.filepath=str(dest/'ground-display.webp')
bpy.ops.export_scene.gltf(filepath=str(dest/'ground-display.glb'),export_apply=True)
bpy.ops.render.render(write_still=True)
