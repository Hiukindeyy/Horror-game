"""Dựng lại KHUNG CẢNH bằng Blender: gỗ ván, vỏ cây, đá hang, ván cầu, cỏ, đất, nước, sàn đá.
Chạy: blender -b --factory-startup -P tools/make_scene.py -- <thư mục repo>
Sinh: out/scene-atlas.png (1024x512, lưới 4x2 ô 256px) -> copy sang assets/img/scene-atlas.png
Vật liệu Principled + noise/bump + đèn Cycles: thật, nhưng màu tiết chế để lọc palette retro giữ được khối.
"""
import bpy, math, os, sys, random
from mathutils import Vector, Matrix

ROOT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '.'
OUT = os.path.join(ROOT, 'out')
os.makedirs(OUT, exist_ok=True)
random.seed(11)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def srgb(hx):
    v = [int(hx[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in v) + (1.0,)


def pbr(name, hx, hx2=None, rough=.85, scale=8.0, bump=.45, bump_scale=30.0, metal=0.0, detail=10.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    n, l = nt.nodes, nt.links
    b = n.get('Principled BSDF')
    m.diffuse_color = srgb(hx2 or hx)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if hx2:
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = scale
        t.inputs['Detail'].default_value = detail
        cr = n.new('ShaderNodeValToRGB')
        e = cr.color_ramp.elements
        e[0].position, e[1].position = .32, .68
        e[0].color, e[1].color = srgb(hx), srgb(hx2)
        l.new(t.outputs['Fac'], cr.inputs['Fac'])
        l.new(cr.outputs['Color'], b.inputs['Base Color'])
    else:
        b.inputs['Base Color'].default_value = srgb(hx)
    if bump > 0:
        t = n.new('ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = bump_scale
        t.inputs['Detail'].default_value = 12.0
        t.inputs['Roughness'].default_value = .62
        bm = n.new('ShaderNodeBump')
        bm.inputs['Strength'].default_value = bump
        bm.inputs['Distance'].default_value = .02
        l.new(t.outputs['Fac'], bm.inputs['Height'])
        l.new(bm.outputs['Normal'], b.inputs['Normal'])
    return m


def bev(o, w, seg=2):
    md = o.modifiers.new('b', 'BEVEL')
    md.width, md.segments = w, seg
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=md.name)


def cube(name, size, loc, m, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        bev(o, bevel)
    o.rotation_euler = rot
    o.location = loc
    o.data.materials.append(m)
    return o


def sph(name, r, loc, m, scale=(1, 1, 1), seg=16, ring=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.data.materials.append(m)
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def cyl(name, r, depth, loc, m, rot=(0, 0, 0), verts=8, r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=(r if r2 is None else r2),
                                    depth=depth, location=loc)
    o = bpy.context.object
    o.name = name
    o.rotation_euler = rot
    o.data.materials.append(m)
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def plane(name, size, loc, m):
    bpy.ops.mesh.primitive_plane_add(size=size, location=loc)
    o = bpy.context.object
    o.name = name
    o.data.materials.append(m)
    return o


def aim(o, target):
    d = Vector(target) - o.location
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('-Z', 'Y')


# ============================ Ô TƯỜNG ============================
def wall_plank(objs):
    woods = [pbr('pwA', '#6b4a2e', '#8d6a44', .82, 5, .5, 40),
             pbr('pwB', '#57402a', '#77593a', .85, 7, .55, 46),
             pbr('pwC', '#715138', '#96714c', .80, 4, .45, 36)]
    grain = pbr('pwGrain', '#2a1c10', '#4a3420', .92, 18, .6, 90)
    moss = pbr('pwMoss', '#22321a', '#40522a', .95, 14, .7, 90)
    iron = pbr('pwNail', '#3b3d3c', '#6f716e', .5, 18, .25, 90, metal=.85)
    dark = pbr('pwDark', '#080605', rough=1.0)
    objs.append(cube('pw_back', (1.0, .03, 1.0), (0, .05, 0), dark))
    n = 8
    for i in range(n):
        bw = 1.0 / n
        x = -.5 + bw * (i + .5)
        h = .94 + random.random() * .06
        th = .04 + random.random() * .012
        y = -.008 + random.random() * .016
        objs.append(cube('pw_board', (bw - .008, th, h), (x, y, -.5 + h / 2), woods[i % 3], bevel=.004))
        # vân gỗ: sợi tối chạy dọc
        for k in range(3):
            gx = x + random.uniform(-bw * .36, bw * .36)
            gh = h * (.55 + random.random() * .4)
            objs.append(cube('pw_grain', (.0035, .004, gh),
                             (gx, y - th / 2 - .002, -.5 + .05 + random.random() * (h - gh - .05)), grain))
        for k in (0, 1):
            objs.append(cyl('pw_nail', .0065, .012, (x + random.choice((-1, 1)) * .045, y - th / 2 - .01,
                                                    -.5 + .08 + k * h * .8), iron, (math.radians(90), 0, 0), 6))
        if random.random() < .5:
            objs.append(sph('pw_stain', .022, (x, y - th / 2 - .002, -.5 + random.random() * .7),
                            dark, (.7, .12, 2.6), 12, 8))
    for i in range(7):
        objs.append(sph('pw_moss', .028 + random.random() * .026,
                        (-.47 + random.random() * .94, -.065, -.5 + .04 + random.random() * .06),
                        moss, (2.1, .35, .9), 12, 8))


def wall_bark(objs):
    bark = pbr('bkA', '#3a2a1d', '#5c4530', .92, 6, .8, 26)
    bark2 = pbr('bkB', '#221810', '#3e2e20', .95, 8, .85, 32)
    light = pbr('bkHi', '#5a4632', '#7d6448', .88, 9, .55, 40)
    moss = pbr('bkMoss', '#28381c', '#4c5c2c', .95, 12, .8, 80)
    knot = pbr('bkKnot', '#120c08', '#33241a', .95, 18, .7, 60)
    objs.append(cube('bk_trunk', (1.0, .16, 1.0), (0, 0, 0), bark, bevel=.06))
    for i in range(22):
        h = .2 + random.random() * .75
        x = -.49 + random.random() * .98
        objs.append(cyl('bk_ridge', .006 + random.random() * .012, h,
                        (x, -.079 - random.random() * .015, -.5 + h / 2 + random.random() * .25), bark2, verts=6))
    for i in range(9):
        h = .25 + random.random() * .6
        x = -.49 + random.random() * .98
        objs.append(cyl('bk_light', .005 + random.random() * .007, h,
                        (x, -.078, -.5 + h / 2 + random.random() * .3), light, verts=5))
    for i in range(2):
        objs.append(sph('bk_knot', .026 + random.random() * .018,
                        (-.4 + random.random() * .8, -.086, -.3 + random.random() * .6), knot, (1, .55, 1.6), 12, 8))
    for i in range(5):
        objs.append(cube('bk_crack', (.009, .03, .18 + random.random() * .3),
                         (-.45 + random.random() * .9, -.087, -.2 + random.random() * .6), knot))
    for i in range(4):
        objs.append(sph('bk_moss', .03 + random.random() * .03,
                        (-.5 + random.random() * .95, -.092, -.5 + .04 + random.random() * .12),
                        moss, (2.2, .4, 1.0), 12, 8))


def wall_rock(objs):
    rocks = [pbr('rkA', '#3a3a40', '#5e5e66', .85, 7, .5, 24),
             pbr('rkB', '#2a2a30', '#48484f', .88, 9, .55, 28),
             pbr('rkC', '#1c1c22', '#38383f', .9, 11, .5, 32),
             pbr('rkD', '#44444a', '#6a6a72', .8, 6, .45, 22)]
    crack = pbr('rkCrack', '#101014', '#2a2a30', .95, 16, .6, 60)
    objs.append(cube('rk_back', (.99, .12, 1.0), (0, .05, 0), rocks[2], bevel=.02))
    for i in range(8):
        w = .3 + random.random() * .34
        h = .26 + random.random() * .34
        objs.append(cube('rk_slab', (w, .1, h),
                         (-.5 + w / 2 + random.random() * (1 - w), -.02 + random.random() * .03,
                          -.5 + h / 2 + random.random() * (1 - h)),
                         rocks[i % 4], (random.uniform(-.18, .18), random.uniform(-.7, .7),
                                        random.uniform(-.2, .2)), .018))
    for i in range(7):
        objs.append(cube('rk_crack', (.008, .02, .12 + random.random() * .3),
                         (-.46 + random.random() * .92, -.088, -.4 + random.random() * .8), crack,
                         (0, random.uniform(-.5, .5), 0)))
    for i in range(8):
        objs.append(sph('rk_pebble', .01 + random.random() * .016,
                        (-.46 + random.random() * .92, -.088, -.46 + random.random() * .92), rocks[3],
                        (1, .6, 1.1), 8, 6))


def ground_board(objs):
    woods = [pbr('bdA', '#5a4028', '#7d5c3a', .80, 5, .5, 44),
             pbr('bdB', '#4a3220', '#6a4c2e', .84, 7, .55, 48)]
    grain = pbr('bdGrain', '#241708', '#443018', .92, 16, .6, 80)
    moss = pbr('bdMoss', '#22321a', '#40522a', .95, 14, .7, 90)
    iron = pbr('bdNail', '#3b3d3c', '#6f716e', .5, 18, .25, 90, metal=.85)
    dark = pbr('bdDark', '#070605', rough=1.0)
    objs.append(plane('bd_back', 1.03, (0, 0, -.034), dark))
    for i in range(6):
        y = -.5 + (1 / 6) * (i + .5)
        th = .035 + random.random() * .012
        objs.append(cube('bd_plank', (.99, .152, th), (random.uniform(-.015, .015), y, 0),
                         woods[i % 2], bevel=.008))
        for k in range(4):
            gy = y + random.uniform(-.06, .06)
            gx = random.uniform(-.42, .42)
            objs.append(cube('bd_grain', (.25 + random.random() * .5, .0035, .003),
                             (gx, gy, th / 2 + .002), grain))
        for k in (-1, 1):
            objs.append(cyl('bd_nail', .011, .01, (k * .4 + random.uniform(-.03, .03), y, th / 2 + .006),
                            iron, (0, 0, 0), 8))
    for i in range(5):
        objs.append(sph('bd_moss', .04 + random.random() * .05,
                        (-.45 + random.random() * .9, -.5 + random.random(), -.02 + random.random() * .03),
                        moss, (1.6, 1.3, .4), 12, 8))


# ============================ Ô SÀN ============================
def ground_grass(objs):
    soil = pbr('grSoil', '#16260f', '#2a4020', .95, 9, .7, 34)
    blades = [pbr('grB1', '#2b4f24', '#4a7a34', .8, 8, .35, 50),
              pbr('grB2', '#1e3a1a', '#3a6a2a', .85, 10, .4, 55),
              pbr('grB3', '#39582a', '#5f8a3a', .75, 7, .3, 45)]
    leaf = pbr('grLeaf', '#4a3a1e', '#7a5a2c', .8, 9, .4, 50)
    twig = pbr('grTwig', '#241a10', '#4a3620', .95, 12, .6, 44)
    objs.append(plane('gr_ground', 1.06, (0, 0, 0), soil))
    for i in range(6):
        objs.append(sph('gr_patch', .05 + random.random() * .05,
                        (random.uniform(-.42, .42), random.uniform(-.42, .42), .001),
                        soil, (1.5, 1.3, .12), 12, 8))
    for i in range(430):
        objs.append(cyl('gr_blade', .0022 + random.random() * .0026, .05 + random.random() * .11,
                        (random.uniform(-.43, .43), random.uniform(-.43, .43), .035 + random.random() * .04),
                        blades[i % 3], (random.uniform(-.5, .5), random.uniform(-.5, .5), 0), 3, 0.0))
    for i in range(12):
        objs.append(cube('gr_leaf', (.028, .018, .0035),
                         (random.uniform(-.43, .43), random.uniform(-.43, .43), .005),
                         leaf, (0, 0, random.uniform(0, 6.28)), .0015))
    for i in range(5):
        objs.append(cyl('gr_twig', .005, .1, (random.uniform(-.4, .4), random.uniform(-.4, .4), .01),
                        twig, (math.radians(90), 0, random.uniform(0, 6.28)), 5))


def ground_dirt(objs):
    mud = pbr('dtMud', '#372818', '#4f3c1e', .9, 8, .7, 32)
    mud2 = pbr('dtMud2', '#2a1e12', '#3f2c18', .92, 10, .65, 38)
    stone = pbr('dtStone', '#4a4a48', '#6e6e6a', .75, 11, .5, 26)
    puddle = pbr('dtPuddle', '#0c1416', '#16282a', .14, 5, .08, 50)
    leaf = pbr('dtLeaf', '#4a3a1e', '#7a5a2c', .8, 9, .4, 50)
    objs.append(plane('dt_ground', 1.06, (0, 0, 0), mud))
    for i in range(6):
        objs.append(sph('dt_rut', .05 + random.random() * .05,
                        (random.uniform(-.38, .38), random.uniform(-.38, .38), .0),
                        mud2, (2.4, .7, .1), 12, 8))
    objs.append(sph('dt_puddle', .1, (.14, -.08, .003), puddle, (1.5, 1, .06), 16, 10))
    for i in range(44):
        objs.append(sph('dt_pebble', .006 + random.random() * .013,
                        (random.uniform(-.44, .44), random.uniform(-.44, .44), .004), stone,
                        (1, .9, .45), 8, 6))
    for i in range(9):
        objs.append(cube('dt_leaf', (.026, .016, .0035),
                         (random.uniform(-.43, .43), random.uniform(-.43, .43), .006),
                         leaf, (0, 0, random.uniform(0, 6.28)), .0015))
    objs.append(cube('dt_print', (.045, .085, .003), (-.2, .12, .004), mud2, (0, 0, .5)))
    objs.append(cube('dt_print', (.045, .085, .003), (-.1, .26, .004), mud2, (0, 0, .5)))


def ground_water(objs):
    water = pbr('wtA', '#0c262c', '#123a40', .09, 3.5, .4, 46)
    foam = pbr('wtFoam', '#4a605e', '#7d948c', .45, 10, .3, 60)
    leaf = pbr('wtLeaf', '#4a3a1e', '#6a4c24', .8, 9, .4, 50)
    objs.append(plane('wt_ground', 1.06, (0, 0, 0), water))
    for i in range(8):
        objs.append(sph('wt_rip', .03 + random.random() * .05,
                        (random.uniform(-.4, .4), random.uniform(-.4, .4), .001), foam,
                        (3.4, 1, .05), 14, 8))
    for i in range(4):
        objs.append(sph('wt_glint', .012, (random.uniform(-.4, .4), random.uniform(-.4, .4), .002),
                        foam, (5.5, .5, .04), 12, 8))
    for i in range(3):
        objs.append(cube('wt_leaf', (.03, .022, .0035),
                         (random.uniform(-.4, .4), random.uniform(-.4, .4), .004),
                         leaf, (0, 0, random.uniform(0, 6.28)), .0015))


def ground_rock(objs):
    rock = pbr('frRock', '#2e2e33', '#4c4c52', .9, 8, .6, 26)
    rock2 = pbr('frRock2', '#222226', '#3e3e44', .92, 10, .65, 30)
    stone = pbr('frPebble', '#5a5a5e', '#7e7e84', .78, 12, .5, 24)
    objs.append(plane('fr_ground', 1.06, (0, 0, 0), rock2))
    for i in range(5):
        w = .24 + random.random() * .3
        h = .2 + random.random() * .3
        objs.append(cube('fr_slab', (w, h, .03),
                         (random.uniform(-.4, .4), random.uniform(-.4, .4), .008), rock,
                         (0, 0, random.uniform(0, 1.6)), .008))
    for i in range(26):
        objs.append(sph('fr_pebble', .006 + random.random() * .012,
                        (random.uniform(-.44, .44), random.uniform(-.44, .44), .005), stone,
                        (1, .9, .4), 8, 6))


TILE = 256
# (hàm dựng, cột, hàng, có phải ô sàn không) — hàng 0 là trên, cột 3 hàng 0 là sàn đá hang
GRID = [(wall_plank, 0, 0, False), (wall_bark, 1, 0, False), (wall_rock, 2, 0, False),
        (ground_rock, 3, 0, True), (ground_grass, 0, 1, True), (ground_dirt, 1, 1, True),
        (ground_water, 2, 1, True), (ground_board, 3, 1, True)]

for build, col, row, is_ground in GRID:
    objs = []
    build(objs)
    cx = -1.5 + col
    cz = .5 - row
    if is_ground:
        # ô sàn: dựng nằm phẳng (z hướng lên) rồi xoay thẳng đứng cho camera
        R = Matrix.Rotation(math.radians(90), 4, 'X')
        T = Matrix.Translation(Vector((cx, 0, cz)))
        for o in objs:
            o.matrix_world = T @ R @ o.matrix_world
    else:
        for o in objs:
            o.location.x += cx
            o.location.z += cz
    print('BUILT', build.__name__, len(objs))

bpy.context.view_layer.update()

# ============================ RENDER ============================
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 32
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 6
scene.render.resolution_x = TILE * 4
scene.render.resolution_y = TILE * 2
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
scene.view_settings.view_transform = 'Standard'
scene.view_settings.look = 'None'
scene.view_settings.exposure = 0.18

world = bpy.data.worlds.new('SceneWorld')
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs[0].default_value = (.006, .008, .013, 1.0)
bg.inputs[1].default_value = 1.0

bpy.ops.object.camera_add(location=(0, -9, 0))
cam = bpy.context.object
cam.data.type = 'ORTHO'
cam.data.sensor_fit = 'HORIZONTAL'
cam.data.ortho_scale = 4.0
cam.data.clip_start, cam.data.clip_end = .1, 40.0
cam.rotation_euler = (math.pi / 2, 0, 0)
scene.camera = cam

bpy.ops.object.light_add(type='SUN', location=(2.6, -4.0, 5.0))
key = bpy.context.object
key.data.energy = 3.8
key.data.color = (1.0, .94, .86)
key.data.angle = math.radians(10)
aim(key, (0, 0, 0))
bpy.ops.object.light_add(type='SUN', location=(-3.4, -2.4, 1.6))
rim = bpy.context.object
rim.data.energy = 1.4
rim.data.color = (.56, .70, .94)
rim.data.angle = math.radians(16)
aim(rim, (0, 0, 0))

path = os.path.join(OUT, 'scene-atlas.png')
scene.render.filepath = path
bpy.ops.render.render(write_still=True)
print('RENDERED', path)
print('ALL_DONE')
