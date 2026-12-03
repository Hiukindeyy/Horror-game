"""Dựng Goatman & Vy kiểu low-poly PS1 nhưng giải phẫu người thật hơn.
Chạy: blender -b --factory-startup -P tools/make_art.py -- <thư mục xuất>
Sinh: out/goat_idle.png, out/goat_reach.png, out/vy.png (8 hướng) + assets/models/*.glb
"""
import bpy, math, sys, os
from mathutils import Vector

ROOT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '.'
OUT = os.path.join(ROOT, 'out')
MODELS = os.path.join(ROOT, 'assets', 'models')
os.makedirs(OUT, exist_ok=True)
os.makedirs(MODELS, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def srgb(hx):
    v = [int(hx[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple((c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in v) + (1.0,)


def mat(name, hx):
    m = bpy.data.materials.new(name)
    col = srgb(hx)
    m.diffuse_color = col
    # node để Cycles cũng lấy đúng màu (Workbench vẫn đọc diffuse_color)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = col
    b.inputs['Roughness'].default_value = .74
    return m


def finsh(o, smooth=True):
    for f in o.data.polygons:
        f.use_smooth = smooth
    return o


def sphere(name, r, loc, scale=(1, 1, 1), m=None, seg=18, ring=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=ring, radius=r, location=loc)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if m:
        o.data.materials.append(m)
    return finsh(o)


def limb(p0, p1, r0, r1, m, verts=12, smooth=True, name='limb'):
    p0, p1 = Vector(p0), Vector(p1)
    d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=max(d.length, .002), location=(p0 + p1) / 2)
    o = bpy.context.object
    o.name = name
    o.rotation_mode = 'QUATERNION'
    o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    if m:
        o.data.materials.append(m)
    return finsh(o, smooth)


# PS1/PSX: nhân vật low-poly, mặt phẳng, không làm mượt kiểu render hiện đại
LOWPOLY = False


def subd(o, lv=1):
    bpy.context.view_layer.objects.active = o
    md = o.modifiers.new('sub', 'SUBSURF')
    md.levels = lv
    md.render_levels = lv
    bpy.ops.object.modifier_apply(modifier=md.name)
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def _rings_mesh(name, rings, m, sides, cap=True, subsurf=0, smooth=True):
    """Nối các vòng đỉnh thành một khối liền, làm mượt bằng subdivision."""
    if LOWPOLY:
        subsurf = 0
    verts = [v for ring in rings for v in ring]
    faces = []
    for r in range(len(rings) - 1):
        for i in range(sides):
            j = (i + 1) % sides
            faces.append((r * sides + i, r * sides + j, (r + 1) * sides + j, (r + 1) * sides + i))
    if cap:
        faces.append(tuple(range(sides - 1, -1, -1)))
        faces.append(tuple((len(rings) - 1) * sides + i for i in range(sides)))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.validate()
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if m:
        o.data.materials.append(m)
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    if subsurf:
        md = o.modifiers.new('sub', 'SUBSURF')
        md.levels = subsurf
        md.render_levels = subsurf
        bpy.ops.object.modifier_apply(modifier=md.name)
    for f in o.data.polygons:
        f.use_smooth = smooth and not LOWPOLY
    return o


def loft(name, rings, m, sides=22, subsurf=1):
    """rings: [(z, rx, ry, ox, oy), ...] — thân ellipse theo độ cao, không vết nối."""
    if LOWPOLY:
        sides = max(8, int(sides * .62))
    rs = []
    for z, rx, ry, ox, oy in rings:
        rs.append([(ox + math.cos(2 * math.pi * k / sides) * rx,
                    oy + math.sin(2 * math.pi * k / sides) * ry, z) for k in range(sides)])
    return _rings_mesh(name, rs, m, sides, True, subsurf)


def tube(name, pts, radii, m, sides=12, subsurf=1, squash=1.0):
    """Ống tròn chạy theo đường gãy khúc, bán kính đổi dần (tay, chân, sừng)."""
    if LOWPOLY:
        sides = max(6, int(sides * .62))
    P = [Vector(p) for p in pts]
    rings = []
    for i, q in enumerate(P):
        if i == 0:
            d = P[1] - P[0]
        elif i == len(P) - 1:
            d = P[-1] - P[-2]
        else:
            d = P[i + 1] - P[i - 1]
        if d.length < 1e-6:
            d = Vector((0, 0, 1))
        d.normalize()
        ref = Vector((0, 0, 1)) if abs(d.z) < .92 else Vector((0, 1, 0))
        ax = ref.cross(d).normalized()
        ay = d.cross(ax).normalized()
        r = radii[i]
        rings.append([tuple(q + ax * (math.cos(2 * math.pi * k / sides) * r)
                            + ay * (math.sin(2 * math.pi * k / sides) * r * squash)) for k in range(sides)])
    return _rings_mesh(name, rings, m, sides, True, subsurf)


def limb2(name, p0, p1, r0, r1, m, sides=14, subsurf=1, squash=1.0):
    """Đoạn chi bo tròn hai đầu — thay cho cone có đáy phẳng."""
    a, b = Vector(p0), Vector(p1)
    d = b - a
    pts = [a - d * .055, a, a + d * .5, b, b + d * .055]
    rr = [r0 * .6, r0, (r0 + r1) * .52, r1, r1 * .6]
    return tube(name, pts, rr, m, sides, subsurf, squash)


def rbox(name, size, loc, rot=(0, 0, 0), m=None, bevel=0.0, smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        md = o.modifiers.new('bev', 'BEVEL')
        md.width = bevel
        md.segments = 2
        bpy.ops.object.modifier_apply(modifier=md.name)
    o.rotation_euler = rot
    o.location = loc
    if m:
        o.data.materials.append(m)
    return finsh(o, smooth)


def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.object
    o.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return o


def hand(side, wrist, ang, m_skin, m_nail, curl=0.0, scale=1.0):
    """Bàn tay 5 ngón: palm + 4 ngón 2 đốt + ngón cái."""
    w = Vector(wrist)
    palm_c = w + Vector((0, -0.045 * scale, -0.03 * scale))
    parts = [rbox('palm', (0.075 * scale, 0.10 * scale, 0.032 * scale), palm_c, (0, 0, ang), m_skin, 0.012)]
    fy = -0.085
    for i in range(4):
        x = (i - 1.5) * 0.019 * scale
        base = palm_c + Vector((x, fy * scale, -0.004))
        mid = base + Vector((x * 0.4, -0.024 * scale, -0.026 - curl * 0.015))
        tip = mid + Vector((x * 0.6, -0.016 * scale, -0.03 - curl * 0.02))
        parts.append(limb(base, mid, 0.0085 * scale, 0.0072 * scale, m_skin, 6, True, 'fing'))
        parts.append(limb(mid, tip, 0.0072 * scale, 0.0048 * scale, m_skin, 6, True, 'fing'))
        parts.append(limb(tip, tip + Vector((0, -0.004 * scale, -0.009 - curl * 0.008)), 0.0048 * scale, 0.002 * scale, m_nail, 5, True, 'nail'))
    thumb_b = palm_c + Vector((-side * 0.04 * scale, -0.01, 0.005))
    thumb_m = thumb_b + Vector((-side * 0.022 * scale, -0.022 * scale, -0.012))
    parts.append(limb(thumb_b, thumb_m, 0.011 * scale, 0.008 * scale, m_skin, 6, True, 'thumb'))
    parts.append(limb(thumb_m, thumb_m + Vector((-side * 0.006, -0.018 * scale, -0.012)), 0.008 * scale, 0.004 * scale, m_skin, 6, True, 'thumb'))
    return parts


# ============================ GOATMAN ============================
def build_goat(pose='idle', mouth=False):
    P = {
        'skin': mat('skin', '#c9bda2'), 'skinDk': mat('skinDk', '#8d8168'), 'skinHi': mat('skinHi', '#e6dcc2'),
        'hide': mat('hide', '#4a3a2a'), 'hide2': mat('hide2', '#6b5539'),
        'sinew': mat('sinew', '#6d3a2c'), 'bone': mat('bone', '#d8cdb2'), 'boneDk': mat('boneDk', '#9c8f76'),
        'boneHi': mat('boneHi', '#efe6cf'),
        'dark': mat('dark', '#0a0807'), 'ember': mat('ember', '#ffce3a'), 'claw': mat('claw', '#1d1813'),
        # máu: đỏ sẫm khô, đỏ tươi ướt, thịt sống, ruột
        'blood': mat('blood', '#5c0a10'), 'bloodDk': mat('bloodDk', '#260305'), 'bloodWet': mat('bloodWet', '#8d1219'),
        'gore': mat('gore', '#7c2a2e'), 'gore2': mat('gore2', '#47101a'), 'gut': mat('gut', '#a0565c'),
    }
    global LOWPOLY
    LOWPOLY = True
    p = []
    # ---- thân: loft liền khối, lưng gù, ngực xô về trước ----
    p.append(loft('pelvis', [
        (.965, .162, .118, 0, .022), (1.005, .175, .125, 0, .020), (1.06, .172, .121, 0, .016),
        (1.10, .162, .115, 0, .010), (1.14, .158, .111, 0, .006),
    ], P['skinDk'], 24))
    p.append(loft('waist', [
        (1.065, .158, .116, 0, .010), (1.135, .168, .120, 0, .004), (1.205, .175, .124, 0, -.002),
        (1.27, .180, .121, 0, -.008), (1.31, .182, .119, 0, -.012),
    ], P['skin'], 24))
    p.append(loft('chest', [
        (1.255, .176, .119, 0, -.010), (1.315, .190, .126, 0, -.016), (1.375, .205, .134, 0, -.020),
        (1.43, .215, .128, 0, -.022), (1.475, .208, .118, 0, -.024), (1.512, .162, .102, 0, -.018),
        (1.535, .112, .086, 0, -.012),
    ], P['skin'], 24))
    p.append(sphere('shoulders', .142, (0, -.005, 1.495), (1.72, .88, .55), P['skinDk']))
    for s in (-1, 1):
        p.append(sphere('delt' + str(s), .082, (s * .212, -.006, 1.462), (1, .95, .95), P['skin']))
        p.append(sphere('scap' + str(s), .092, (s * .1, .088, 1.42), (1, .55, 1.1), P['skinDk']))
    # xương ức nổi dưới da (sườn để lộ nằm trong vết thương bụng)
    p.append(limb((0, -.152, 1.48), (0, -.178, 1.24), .017, .012, P['boneHi'], 8, True, 'sternum'))
    # cột sống
    for i in range(8):
        z = 1.06 + i * .06
        p.append(sphere('vert' + str(i), .022, (0, .12 + (i / 8) * .02, z), (1, 1.3, 1), P['bone']))
    # ---- cổ ----
    p.append(limb2('neck', (0, .02, 1.5), (0, -.03, 1.7), .086, .072, P['skinDk'], 14, 1))
    p.append(sphere('throat', .035, (0, -.01, 1.585), (1.1, 1, 1.1), P['skinDk']))
    # ---- đầu dê: sọ trắng dài, sừng ram bè ngang đúng như ảnh mặt ở menu ----
    p.append(sphere('skull', .112, (0, -.085, 1.80), (.95, 1.25, 1.0), P['bone'], 20, 14))
    p.append(sphere('cranium', .1, (0, -.03, 1.862), (.95, .95, .78), P['bone'], 20, 14))
    p.append(sphere('brow', .09, (0, -.175, 1.845), (1.06, .5, .3), P['bone'], 18, 12))
    for s in (-1, 1):
        p.append(sphere('browRidge' + str(s), .045, (s * .05, -.215, 1.845), (1.5, .7, .35), P['boneDk'], 12, 8))
    # mõm dài, hẹp, bè ngang như sọ dê trong tranh
    p.append(rbox('muzzle', (.085, .26, .095), (0, -.28, 1.755), (math.radians(-7), 0, 0), P['bone'], .05, True))
    p.append(rbox('nasalBridge', (.032, .22, .03), (0, -.29, 1.792), (math.radians(-8), 0, 0), P['bone'], .014, True))
    p.append(sphere('nosePad', .036, (0, -.415, 1.712), (1.05, .5, .75), P['bone'], 14, 10))
    for s in (-1, 1):
        p.append(rbox('nostril' + str(s), (.011, .03, .017), (s * .019, -.424, 1.708), (0, s * .22, 0), P['dark'], .003, True))
    # hốc mắt lớn, dài; một bên còn con ngươi vàng như ảnh menu
    for s in (-1, 1):
        p.append(sphere('socketRim' + str(s), .046, (s * .058, -.238, 1.812), (.85, .5, 1.45), P['boneDk'], 16, 12))
        p.append(sphere('socket' + str(s), .036, (s * .058, -.252, 1.812), (.75, .45, 1.5), P['dark'], 16, 12))
        p.append(sphere('cheek' + str(s), .04, (s * .075, -.2, 1.762), (.65, .95, 1.0), P['boneDk'], 14, 10))
    p.append(sphere('eye', .016, (-.058, -.264, 1.812), (1, .75, 1), P['ember'], 12, 8))
    p.append(sphere('eyeHi', .006, (-.061, -.271, 1.819), (1, .7, 1), P['boneHi'], 8, 6))
    p.append(sphere('socketGore', .015, (.058, -.266, 1.808), (1, .75, 1.1), P['bloodWet'], 10, 8))
    # tai dài, bè, rủ ngang
    for s in (-1, 1):
        p.append(sphere('ear' + str(s), .05, (s * .18, -.07, 1.795), (2.6, .42, .85), P['boneDk'], 14, 10))
        p.append(limb((s * .28, -.06, 1.79), (s * .345, -.045, 1.765), .022, .005, P['boneDk'], 8, True, 'earTip'))
        p.append(sphere('earInner' + str(s), .034, (s * .17, -.092, 1.79), (2.2, .25, .6), P['skinDk'], 12, 8))
    # mõm: hàm dưới dài, hàm răng nhỏ đều như ảnh
    p.append(rbox('mouthGap', (.108, .05, .022), (0, -.393, 1.679), (math.radians(-6), 0, 0), P['dark'], .005, True))
    p.append(rbox('jaw', (.086, .17, .034), (0, -.3, 1.656 if not mouth else 1.636),
                  (0, 0, 0) if not mouth else (-.5, 0, 0), P['boneDk'], .012, True))
    for i in range(7):
        tx = (i - 3) * .0155
        ty = -.402 + abs(tx) * .45
        p.append(rbox('tooth', (.011, .01, .012), (tx, ty, 1.683), (0, 0, 0), P['boneHi'], .002, True))
        p.append(rbox('toothL', (.009, .008, .01), (tx, ty - (.002 if not mouth else .012),
                    (1.671 if not mouth else 1.637)), (0, 0, 0), P['boneDk'], .002, True))
    if mouth:
        # khoang miệng: vòm họng, lưỡi, máu, nước dãi
        p.append(sphere('maw', .05, (0, -.36, 1.668), (1.5, 1.15, .8), P['gore2'], 14, 10))
        p.append(sphere('tongue', .03, (0, -.375, 1.662), (1.5, 1.2, .5), P['gore'], 14, 10))
        p.append(sphere('throatBlood', .034, (0, -.34, 1.67), (1.2, 1.1, .8), P['bloodWet'], 12, 8))
        for i in range(3):
            p.append(sphere('mawDrip', .01 - i * .002, (0, -.4, 1.63 - i * .05), (.9, 1, 1.9), P['blood'], 8, 6))
    # vết nứt dọc sọ + mảng bẩn như tranh menu
    p.append(rbox('skullCrack', (.006, .02, .1), (-.016, -.215, 1.86), (0, 0, .12), P['dark'], .002))
    p.append(rbox('skullCrack2', (.005, .016, .075), (.02, -.28, 1.79), (0, 0, -.16), P['dark'], .002))
    p.append(rbox('skullCrack3', (.004, .012, .045), (-.028, -.33, 1.745), (0, 0, .2), P['dark'], .002))
    for i in range(6):
        p.append(sphere('skullPatch', .016 + (i % 3) * .005,
                        (-.065 + i * .026, -.228 - (i % 2) * .03, 1.795 + (i % 3) * .04),
                        (1.2, .22, .9), P['boneDk'], 8, 6))
    # sừng ram: bè ngang, có đốt, hai bên đối xứng
    horns = []
    for s in (-1, 1):
        pts = [(s * .08, -.055, 1.9), (s * .165, -.05, 1.945), (s * .255, -.02, 1.94),
               (s * .335, .025, 1.9), (s * .39, .085, 1.845), (s * .375, .155, 1.815), (s * .33, .205, 1.84)]
        rads = [.058, .05, .042, .034, .025, .016, .008]
        p.append(tube('horn', pts, rads, P['bone'], 14, 1))
        for i in (1, 3, 5):
            pr, rr = pts[i], rads[i]
            p.append(sphere('hornRid', rr * 1.02, pr, (1, 1, .5), P['boneDk'], 12, 8))
        p.append(sphere('hornTip', .01, pts[-1], (1, 1, 1), P['dark'], 8, 6))
        horns.append(pts)
    # ---- tay dài ----
    if pose == 'reach':
        for s in (-1, 1):
            p.append(limb2('uarm', (s * .205, -.005, 1.462), (s * .25, -.28, 1.4), .066, .05, P['skin'], 14, 1))
            p.append(sphere('elb', .04, (s * .25, -.28, 1.4), (1, 1, 1), P['skin']))
            p.append(limb2('farm', (s * .25, -.28, 1.4), (s * .21, -.5, 1.34), .048, .033, P['skin'], 14, 1))
            p += hand(s, (s * .2, -.53, 1.33), 0.15, P['skin'], P['claw'], 1.3, .95)
    else:
        for s in (-1, 1):
            p.append(limb2('uarm', (s * .205, -.005, 1.462), (s * .26, -.03, 1.2), .066, .05, P['skin'], 14, 1))
            p.append(sphere('elb', .04, (s * .26, -.03, 1.2), (1, 1, 1), P['skin']))
            p.append(limb2('farm', (s * .26, -.03, 1.2), (s * .29, -.07, .96), .048, .032, P['skin'], 14, 1))
            p += hand(s, (s * .3, -.09, .94), 0.05, P['skin'], P['claw'], 1.15, .95)
    # túm lông trên vai/ lưng
    for s in (-1, 1):
        p.append(sphere('fur' + str(s), .07, (s * .14, .07, 1.5), (1.2, .8, .8), P['hide']))
    # ---- chân digitigrade ----
    for s in (-1, 1):
        p.append(limb2('thigh', (s * .09, .02, 1.02), (s * .12, -.07, .66), .092, .058, P['skin'], 16, 1))
        p.append(sphere('knee', .045, (s * .12, -.07, .66), (1, 1.1, 1), P['skin']))
        p.append(limb2('calf', (s * .12, -.07, .66), (s * .13, .05, .34), .058, .036, P['skin'], 16, 1))
        p.append(sphere('ankle', .03, (s * .13, .05, .34), (1, 1, 1), P['skin']))
        p.append(limb2('meta', (s * .13, .05, .34), (s * .13, -.06, .11), .036, .028, P['skin'], 12, 1))
        for ts in (-1, 1):
            p.append(subd(rbox('hoof', (.04, .17, .095), (s * .13 + ts * .022, -.085, .058), (0, 0, ts * .06), P['claw'], .026, True), 1))
            p.append(subd(rbox('toe', (.033, .06, .05), (s * .13 + ts * .022, -.175, .034), m=P['dark'], bevel=.015, smooth=True), 1))
    # giẻ rách quấn hông, rủ xuống không đều
    for i in range(8):
        x = -.2 + i * .057
        p.append(rbox('rag', (.05, .012, .17 + (i % 3) * .07), (x, -.06 if i % 2 else .07, .96 - (i % 3) * .05),
                      (0, 0, (i % 3 - 1) * .16), P['hide2'] if i % 2 else P['hide'], .006, True))
    p.append(rbox('rag', (.052, .012, .26), (-.21, -.01, .9), (0, 0, .12), P['hide'], .006, True))
    p.append(rbox('rag', (.048, .012, .22), (.2, .02, .92), (0, 0, -.1), P['hide2'], .006, True))
    # đuôi
    p.append(limb((0, .13, 1.02), (0, .22, .93), .028, .012, P['skinDk'], 8, True, 'tail'))

    # ===================== MÁU ME: VẾT THƯƠNG HỞ =====================
    # bụng rách toạc: lỗ thủng tối, mép thịt lởm chởm, xương sườn lòi, ruột thòi ra
    p.append(sphere('wound', .108, (.012, -.118, 1.15), (.95, .34, .85), P['gore2'], 14, 10))
    p.append(sphere('woundIn', .075, (.012, -.11, 1.145), (.92, .26, .8), P['gore'], 14, 10))
    p.append(sphere('woundDeep', .046, (.012, -.104, 1.14), (.9, .26, .7), P['bloodDk'], 12, 8))
    for i in range(7):
        a = i / 7 * 6.283
        p.append(sphere('lipFlesh', .022, (.012 + math.cos(a) * .1, -.112, 1.15 + math.sin(a) * .085),
                        (1.4, .45, .8), P['gore'] if i % 2 else P['gore2'], 8, 6))
    for i in range(4):
        z = 1.10 + i * .035
        s = 1 if i % 2 else -1
        tip = (s * .095, -.16 - i * .006, z - .02)
        p.append(limb((s * .015, -.11, z), tip, .012, .007, P['boneHi'], 6, True, 'ribOut'))
        p.append(sphere('ribTip', .011, tip, (1, 1, 1), P['blood'], 8, 6))
    gutPts = [(.02, -.128, 1.10), (.06, -.145, 1.04), (.02, -.165, .98), (-.04, -.155, .93), (.0, -.142, .89)]
    for i in range(len(gutPts) - 1):
        p.append(limb(gutPts[i], gutPts[i + 1], .028 - i * .003, .024 - i * .003, P['gut'], 8, True, 'gut'))
        p.append(sphere('gutSeg', .03 - i * .003, gutPts[i], (1, 1, 1), P['gut'], 10, 8))
        p.append(sphere('gutBlood', .012, (gutPts[i][0], gutPts[i][1] - .022, gutPts[i][2]), (1, 1.3, 1), P['bloodWet'], 8, 6))
    p.append(sphere('gutEnd', .026, gutPts[-1], (1, 1.2, 1), P['blood'], 10, 8))
    # ---- mõm thứ hai trên bụng: vết nứt dọc há ra, răng người chen chúc ----
    p.append(sphere('woundMawRim', .092, (0, -.118, 1.19), (.72, .34, 1.3), P['gore2'], 18, 12))
    p.append(sphere('woundMaw', .082, (0, -.126, 1.19), (.66, .32, 1.26), P['dark'], 18, 12))
    p.append(sphere('woundMawIn', .05, (0, -.118, 1.19), (.5, .28, 1.16), P['bloodDk'], 16, 10))
    p.append(sphere('woundTongue', .022, (0, -.128, 1.15), (.65, .45, 1.25), P['gore'], 12, 8))
    for i in range(8):
        z = 1.125 + i * .019
        sd = -1 if i % 2 else 1
        p.append(rbox('woundTooth', (.014, .012, .013), (sd * .026, -.133, z), (0, 0, sd * .18), P['boneHi'], .002, True))
        p.append(rbox('woundTooth', (.012, .01, .011), (sd * .012, -.136, z + .009), (0, 0, 0), P['bone'], .002, True))
    for i in range(4):
        p.append(sphere('woundDrip', .009 - i * .0012, (-.02 + i * .014, -.14, 1.09 - i * .05), (.8, 1, 2.0), P['blood'], 8, 6))
    # máu chảy thành dòng xuống đùi
    for s in (-1, 1):
        for i in range(3):
            p.append(limb((s * .05 * (i + 1), -.135, 1.09 - i * .02), (s * .055 * (i + 1), -.137, 1.0 - i * .05),
                          .012 - i * .003, .009 - i * .002, P['blood'], 6, True, 'drip'))
    # ngực: vết cào rách + máu loang
    for i in range(3):
        x = -.09 + i * .055
        p.append(limb((x, -.135, 1.42), (x + .03, -.145, 1.26), .011, .006, P['bloodDk'], 6, True, 'clawMark'))
    p.append(sphere('chestGore', .05, (-.07, -.132, 1.33), (1.2, .35, 1.0), P['gore'], 12, 8))
    p.append(sphere('chestBlood', .06, (.05, -.125, 1.38), (1.0, .3, .7), P['blood'], 12, 8))
    # vai: bị cắn mất một mảng thịt, lộ xương
    p.append(sphere('shoulderGore', .058, (.19, -.055, 1.44), (.9, .8, .7), P['gore'], 12, 8))
    p.append(sphere('shoulderBone', .03, (.195, -.078, 1.45), (1.4, .6, .5), P['boneHi'], 10, 8))
    for i in range(4):
        p.append(sphere('shoulderDrip', .012, (.2 + i * .006, -.07, 1.41 - i * .045), (.8, 1.6, .8), P['blood'], 8, 6))
    # cánh tay: máu chảy từ cổ tay
    for s in (-1, 1):
        if pose == 'reach':
            top, bot, y0 = (s * .25, -.28, 1.4), (s * .22, -.49, 1.34), -.35
        else:
            top, bot, y0 = (s * .265, -.04, 1.16), (s * .29, -.07, 1.02), -.06
        p.append(limb(top, bot, .015, .01, P['blood'], 8, True, 'armBlood'))
    # mặt: máu loang trên sọ, chảy từ hốc mắt, mép, răng, sừng
    p.append(sphere('faceBlood', .036, (-.05, -.245, 1.792), (1.3, .45, 1.2), P['blood'], 12, 8))
    p.append(sphere('faceBlood2', .028, (.055, -.25, 1.775), (1.1, .45, 1.3), P['bloodDk'], 12, 8))
    p.append(sphere('muzzleBlood', .04, (0, -.4, 1.711), (1.4, .8, .5), P['blood'], 12, 8))
    p.append(sphere('jawBlood', .018, (0, -.365, 1.648), (1.6, .8, .45), P['bloodDk'], 12, 8))
    for i in range(3):
        p.append(sphere('eyeGore', .022 - i * .006, (.062, -.262 - i * .004, 1.81 - i * .012),
                        (1, .7, 1.2), P['bloodWet'] if i == 0 else P['gore'], 10, 8))
    for i in range(7):
        tx = (i - 3) * .017
        p.append(sphere('toothBlood', .004, (tx, -.402 + abs(tx) * .45, 1.686), (1, .8, 1.4), P['blood'], 6, 4))
    for pts in horns:
        for i in range(5):
            p.append(sphere('hornBlood', .045 - i * .008, (pts[i][0], pts[i][1] - .012, pts[i][2] + .01),
                            (1, 1, .5), P['blood'] if i % 2 == 0 else P['bloodDk'], 8, 6))
        p.append(sphere('hornDrip', .008, (pts[3][0], pts[3][1] - .02, pts[3][2] - .04), (.8, 1, 1.7), P['blood'], 8, 6))
    # lưng: da bị xé, mảng da rách rủ xuống
    p.append(sphere('backGore', .07, (-.02, .115, 1.3), (1.4, .4, 1.2), P['gore2'], 12, 8))
    for i in range(3):
        p.append(rbox('hideFlap', (.05, .012, .07), (-.08 + i * .06, .13, 1.21 - i * .02), (0, .3, i * .4), P['hide'], .006, True))
    # chân: máu chảy xuống cổ chân, móng dính máu
    for s in (-1, 1):
        p.append(limb((s * .13, -.06, .5), (s * .13, -.055, .38), .013, .008, P['blood'], 6, True, 'legBlood'))
        p.append(sphere('hoofBlood', .03, (s * .13, -.1, .06), (1.2, 1.4, .8), P['bloodDk'], 10, 8))
    bind_parts(p, part_bone)
    o = join(p, 'goat_' + pose)
    bake_vcol(o)
    LOWPOLY = False
    return o


# ============================ RIG + ANIMATION ============================
# Bộ xương: hông → cột sống → ngực → cổ → đầu/hàm, tay 3 đốt, chân 3 đốt.
GOAT_BONES = [
    ('hips', (0, 0, 1.0), (0, 0, 1.16), None),
    ('spine', (0, 0, 1.16), (0, 0, 1.36), 'hips'),
    ('chest', (0, 0, 1.36), (0, 0, 1.5), 'spine'),
    ('neck', (0, 0, 1.5), (0, -.03, 1.66), 'chest'),
    ('head', (0, -.03, 1.66), (0, -.07, 1.92), 'neck'),
    ('jaw', (0, -.18, 1.70), (0, -.40, 1.68), 'head'),
]
for _s, _tag in ((-1, 'L'), (1, 'R')):
    GOAT_BONES += [
        ('shoulder' + _tag, (_s * .2, 0, 1.46), (_s * .26, -.03, 1.22), 'chest'),
        ('forearm' + _tag, (_s * .26, -.03, 1.22), (_s * .29, -.07, .96), 'shoulder' + _tag),
        ('hand' + _tag, (_s * .29, -.07, .96), (_s * .3, -.1, .9), 'forearm' + _tag),
        ('thigh' + _tag, (_s * .09, .02, 1.02), (_s * .12, -.07, .66), 'hips'),
        ('shin' + _tag, (_s * .12, -.07, .66), (_s * .13, .05, .34), 'thigh' + _tag),
        ('foot' + _tag, (_s * .13, .05, .34), (_s * .13, -.09, .06), 'shin' + _tag),
    ]


def seg_dist(p, a, b):
    ab = b - a
    t = 0.0 if ab.length_squared == 0 else max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return (p - (a + ab * t)).length


def part_bone(o):
    """Mỗi mảnh cơ thể thuộc đúng một đốt xương (tránh tay dính vào đùi)."""
    n = o.name.lower()
    side = None
    if n.startswith(('uarm', 'delt', 'scap', 'shouldergore', 'shoulderbone', 'shoulderdrip')):
        side = 'shoulder'
    elif n.startswith(('elb', 'farm', 'armblood')):
        side = 'forearm'
    elif n.startswith(('palm', 'knuckle', 'fing', 'thumb', 'nail')):
        side = 'hand'
    elif n.startswith('thigh'):
        side = 'thigh'
    elif n.startswith(('knee', 'calf', 'ankle', 'meta', 'legblood')):
        side = 'shin'
    elif n.startswith(('hoof', 'toe')):
        side = 'foot'
    if side:
        cx = sum(v.co.x for v in o.data.vertices) / max(1, len(o.data.vertices)) + o.location.x
        return side + ('L' if cx < 0 else 'R')
    if n.startswith(('jaw', 'tooth', 'mouth', 'maw', 'tongue', 'throatblood', 'lip')):
        return 'jaw'
    if n.startswith(('skull', 'cranium', 'brow', 'muzzle', 'snout', 'nasal', 'nose', 'nostril',
                     'socket', 'orbit', 'cheek', 'eye', 'ear', 'horn', 'face', 'muzzleblood', 'jawblood')):
        return 'head'
    if n.startswith(('neck', 'throat')):
        return 'neck'
    if n.startswith(('pelvis', 'belly', 'tail')):
        return 'hips'
    if n.startswith(('wound', 'gut', 'lipflesh', 'ribout', 'ribtip', 'drip', 'waist', 'torso', 'rag')):
        return 'spine'
    if n.startswith(('chest', 'rib', 'sternum', 'shoulder', 'scap', 'delt', 'vert', 'back', 'hide',
                     'fur', 'clawmark')):
        return 'chest'
    # còn lại: gán theo đốt xương gần nhất
    c = Vector((0, 0, 0))
    for v in o.data.vertices:
        c += v.co
    c = c / max(1, len(o.data.vertices)) + o.location
    return min(((seg_dist(c, Vector(h), Vector(t)), nm) for nm, h, t, _p in GOAT_BONES))[1]


def bake_vcol(o, lo=.66):
    """Màu đỉnh: làm tối các khe lõm + nhiễu nhẹ, phá vẻ bề mặt nhựa."""
    me = o.data
    ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
    nb = [[] for _ in range(len(me.vertices))]
    for e in me.edges:
        a, b = e.vertices
        nb[a].append(b)
        nb[b].append(a)
    for i, v in enumerate(me.vertices):
        if nb[i]:
            d = sum((me.vertices[j].co - v.co).dot(v.normal) for j in nb[i]) / len(nb[i])
        else:
            d = 0.0
        cav = max(0.0, min(1.0, d * 16.0))
        nz = (math.sin(v.co.x * 41.3 + v.co.z * 27.7) * .5 + .5) * .1
        f = max(lo, min(1.0, 1.0 - cav * .5 - nz))
        ca.data[i].color = (f, f, f, 1.0)
    return o


def bind_parts(objs, mapper=None):
    mapper = mapper or part_bone
    for o in objs:
        if not o.data.vertices:
            continue
        bone = mapper(o)
        vg = o.vertex_groups.get(bone) or o.vertex_groups.new(name=bone)
        vg.add(list(range(len(o.data.vertices))), 1.0, 'REPLACE')


def rig_with(mesh, bones, name):
    """Gắn bộ xương; trọng số đã gán sẵn theo từng mảnh ở bind_parts()."""
    arm = bpy.data.armatures.new(name + 'Arm')
    rig = bpy.data.objects.new(name, arm)
    bpy.context.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode='EDIT')
    for bname, h, t, parent in bones:
        b = arm.edit_bones.new(bname)
        b.head, b.tail = Vector(h), Vector(t)
        b.roll = 0.0
        if parent:
            b.parent = arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    mesh.parent = rig
    md = mesh.modifiers.new('Armature', 'ARMATURE')
    md.object = rig
    return rig


def rig_goat(mesh):
    return rig_with(mesh, GOAT_BONES, 'GoatRig')


# ---- bộ xương Vy ----
VY_BONES = [
    ('hips', (0, 0, .86), (0, 0, 1.02), None),
    ('spine', (0, 0, 1.02), (0, 0, 1.2), 'hips'),
    ('chest', (0, 0, 1.2), (0, 0, 1.4), 'spine'),
    ('neck', (0, 0, 1.4), (0, 0, 1.5), 'chest'),
    ('head', (0, 0, 1.5), (0, 0, 1.68), 'neck'),
    ('shoulderL', (-.17, 0, 1.38), (-.215, .015, 1.13), 'chest'),
    ('forearmL', (-.215, .015, 1.12), (-.245, -.03, .9), 'shoulderL'),
    ('handL', (-.25, -.045, .875), (-.26, -.06, .83), 'forearmL'),
    ('shoulderR', (.17, 0, 1.38), (.215, -.12, 1.2), 'chest'),
    ('forearmR', (.215, -.12, 1.19), (.2, -.335, 1.11), 'shoulderR'),
    ('handR', (.2, -.35, 1.11), (.2, -.47, 1.1), 'forearmR'),
]
for _s, _tag in ((-1, 'L'), (1, 'R')):
    VY_BONES += [
        ('thigh' + _tag, (_s * .075, 0, .9), (_s * .085, 0, .5), 'hips'),
        ('shin' + _tag, (_s * .085, 0, .5), (_s * .085, 0, .16), 'thigh' + _tag),
        ('foot' + _tag, (_s * .085, 0, .16), (_s * .085, -.16, .03), 'shin' + _tag),
    ]


def vy_part_bone(o):
    n = o.name.lower()
    side = None
    if n.startswith(('delt',)):
        side = 'shoulder'
    elif n.startswith(('elb', 'farm', 'cuff')) and not n.startswith('cuff'):
        side = 'forearm'
    elif n.startswith(('elb', 'farm', 'cuff')):
        side = 'forearm'
    elif n.startswith(('palm', 'fing', 'thumb', 'nail', 'torch', 'grip')):
        side = 'hand'
    elif n.startswith('thigh'):
        side = 'thigh'
    elif n.startswith(('knee', 'calf')):
        side = 'shin'
    elif n.startswith(('boot', 'foot', 'sole')):
        side = 'foot'
    if side:
        cx = sum(v.co.x for v in o.data.vertices) / max(1, len(o.data.vertices)) + o.location.x
        return side + ('L' if cx < 0 else 'R')
    if n.startswith(('head', 'jawline', 'nose', 'lip', 'eyew', 'eye', 'lid', 'brow', 'ear', 'hair', 'fringe', 'strand')):
        return 'head'
    if n.startswith('neck'):
        return 'neck'
    if n.startswith(('pelvis', 'hem')):
        return 'hips'
    if n.startswith(('waist', 'ribs', 'tee', 'zip')):
        return 'spine'
    if n.startswith(('chest', 'breast', 'shoulder', 'collar', 'pocket')):
        return 'chest'
    c = Vector((0, 0, 0))
    for v in o.data.vertices:
        c += v.co
    c = c / max(1, len(o.data.vertices)) + o.location
    return min(((seg_dist(c, Vector(h), Vector(t)), nm) for nm, h, t, _p in VY_BONES))[1]


def rig_vy(mesh):
    return rig_with(mesh, VY_BONES, 'VyRig')


def vy_actions(rig):
    # đứng thở
    goat_action(rig, 'idle', [
        (1, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
             'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0)}, 0.0),
        (30, {'chest': (.025, 0, 0), 'neck': (.01, 0, .03), 'head': (-.02, 0, .06),
              'shoulderL': (.05, 0, 0), 'shoulderR': (-.02, 0, 0), 'forearmL': (-.04, 0, 0), 'forearmR': (.02, 0, 0)}, 0.008),
        (60, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0)}, 0.0),
    ])
    # đi bộ (tay phải vẫn giữ đèn)
    goat_action(rig, 'walk', [
        (1, {'thighL': (-.36, 0, 0), 'thighR': (.36, 0, 0), 'shinL': (.08, 0, 0), 'shinR': (.55, 0, 0),
             'footL': (.05, 0, 0), 'footR': (-.22, 0, 0),
             'shoulderL': (.26, 0, 0), 'shoulderR': (-.06, 0, 0), 'forearmL': (-.1, 0, 0), 'forearmR': (.03, 0, 0),
             'chest': (0, 0, .04), 'neck': (0, 0, -.02), 'head': (.02, 0, -.04)}, 0.0),
        (9, {'thighL': (-.04, 0, 0), 'thighR': (0, 0, 0), 'shinL': (.45, 0, 0), 'shinR': (.18, 0, 0),
             'footL': (-.12, 0, 0), 'footR': (0, 0, 0),
             'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0),
             'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (.03, 0, 0)}, 0.025),
        (17, {'thighL': (.36, 0, 0), 'thighR': (-.36, 0, 0), 'shinL': (.55, 0, 0), 'shinR': (.08, 0, 0),
              'footL': (-.22, 0, 0), 'footR': (.05, 0, 0),
              'shoulderL': (-.2, 0, 0), 'shoulderR': (.08, 0, 0), 'forearmL': (.08, 0, 0), 'forearmR': (-.03, 0, 0),
              'chest': (0, 0, -.04), 'neck': (0, 0, .02), 'head': (.02, 0, .04)}, 0.0),
        (25, {'thighL': (0, 0, 0), 'thighR': (-.04, 0, 0), 'shinL': (.18, 0, 0), 'shinR': (.45, 0, 0),
              'footL': (0, 0, 0), 'footR': (-.12, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0),
              'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (.03, 0, 0)}, 0.025),
        (33, {'thighL': (-.36, 0, 0), 'thighR': (.36, 0, 0), 'shinL': (.08, 0, 0), 'shinR': (.55, 0, 0),
              'footL': (.05, 0, 0), 'footR': (-.22, 0, 0),
              'shoulderL': (.26, 0, 0), 'shoulderR': (-.06, 0, 0), 'forearmL': (-.1, 0, 0), 'forearmR': (.03, 0, 0),
              'chest': (0, 0, .04), 'neck': (0, 0, -.02), 'head': (.02, 0, -.04)}, 0.0),
    ])
    # chạy
    goat_action(rig, 'run', [
        (1, {'thighL': (-.68, 0, 0), 'thighR': (.6, 0, 0), 'shinL': (.3, 0, 0), 'shinR': (.95, 0, 0),
             'footL': (.12, 0, 0), 'footR': (-.4, 0, 0),
             'shoulderL': (.5, 0, 0), 'shoulderR': (-.25, 0, 0), 'forearmL': (-.55, 0, 0), 'forearmR': (.12, 0, 0),
             'chest': (.16, 0, .07), 'neck': (.06, 0, -.04), 'head': (-.1, 0, -.05)}, 0.03),
        (6, {'thighL': (-.1, 0, 0), 'thighR': (.06, 0, 0), 'shinL': (.8, 0, 0), 'shinR': (.5, 0, 0),
             'footL': (-.16, 0, 0), 'footR': (-.08, 0, 0),
             'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (-.25, 0, 0), 'forearmR': (.06, 0, 0),
             'chest': (.2, 0, 0), 'neck': (.08, 0, 0), 'head': (-.12, 0, 0)}, 0.065),
        (11, {'thighL': (.6, 0, 0), 'thighR': (-.68, 0, 0), 'shinL': (.95, 0, 0), 'shinR': (.3, 0, 0),
              'footL': (-.4, 0, 0), 'footR': (.12, 0, 0),
              'shoulderL': (-.45, 0, 0), 'shoulderR': (.2, 0, 0), 'forearmL': (.45, 0, 0), 'forearmR': (-.1, 0, 0),
              'chest': (.16, 0, -.07), 'neck': (.06, 0, .04), 'head': (-.1, 0, .05)}, 0.03),
        (16, {'thighL': (.06, 0, 0), 'thighR': (-.1, 0, 0), 'shinL': (.5, 0, 0), 'shinR': (.8, 0, 0),
              'footL': (-.08, 0, 0), 'footR': (-.16, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (.2, 0, 0), 'forearmR': (-.06, 0, 0),
              'chest': (.2, 0, 0), 'neck': (.08, 0, 0), 'head': (-.12, 0, 0)}, 0.065),
        (21, {'thighL': (-.68, 0, 0), 'thighR': (.6, 0, 0), 'shinL': (.3, 0, 0), 'shinR': (.95, 0, 0),
              'footL': (.12, 0, 0), 'footR': (-.4, 0, 0),
              'shoulderL': (.5, 0, 0), 'shoulderR': (-.25, 0, 0), 'forearmL': (-.55, 0, 0), 'forearmR': (.12, 0, 0),
              'chest': (.16, 0, .07), 'neck': (.06, 0, -.04), 'head': (-.1, 0, -.05)}, 0.03),
    ])
    # sợ: giật lùi, hai tay đưa lên che
    goat_action(rig, 'fear', [
        (1, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
             'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0), 'hips': (0, 0, 0)}, 0.0),
        (6, {'chest': (-.22, 0, .08), 'neck': (.18, 0, -.06), 'head': (.28, 0, -.12),
             'shoulderL': (-1.05, 0, .3), 'shoulderR': (-.7, 0, -.25), 'forearmL': (-1.0, 0, 0), 'forearmR': (-.45, 0, 0), 'hips': (-.1, 0, 0)}, 0.012),
        (14, {'chest': (-.16, 0, -.06), 'neck': (.14, 0, .05), 'head': (.22, 0, .1),
              'shoulderL': (-.85, 0, .25), 'shoulderR': (-.55, 0, -.2), 'forearmL': (-.85, 0, 0), 'forearmR': (-.35, 0, 0), 'hips': (-.08, 0, 0)}, 0.006),
        (26, {'chest': (-.05, 0, 0), 'neck': (.05, 0, 0), 'head': (.06, 0, 0),
              'shoulderL': (-.3, 0, .1), 'shoulderR': (-.2, 0, -.08), 'forearmL': (-.3, 0, 0), 'forearmR': (-.12, 0, 0), 'hips': (-.02, 0, 0)}, 0.0),
        (36, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0), 'hips': (0, 0, 0)}, 0.0),
    ])


def goat_action(rig, name, frames):
    """frames: [(khung, {xương: (rx,ry,rz)}), ...]; hông nhún theo trục dọc."""
    rig.animation_data_create()
    for pb in rig.pose.bones:
        pb.rotation_mode = 'XYZ'
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    rig.animation_data.action = act
    # keyframe mới dùng bezier + auto-clamped => chuyển động mềm, không giật
    try:
        bpy.context.preferences.edit.keyframe_new_interpolation_type = 'BEZIER'
        bpy.context.preferences.edit.keyframe_new_handle_type = 'AUTO_CLAMPED'
    except Exception:
        pass
    for frame, poses, bob in frames:
        for pb in rig.pose.bones:
            pb.rotation_euler = (0, 0, 0)
            pb.location = (0, 0, 0)
        for bname, rot in poses.items():
            rig.pose.bones[bname].rotation_euler = rot
        for pb in rig.pose.bones:
            pb.keyframe_insert('rotation_euler', frame=frame)
        rig.pose.bones['hips'].location = (0, bob, 0)
        rig.pose.bones['hips'].keyframe_insert('location', frame=frame)
    rig.animation_data.action = None
    for pb in rig.pose.bones:
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
    return act


def goat_actions(rig):
    # 1) thở khi đứng yên
    goat_action(rig, 'idle', [
        (1, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0), 'jaw': (0, 0, 0),
             'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0)}, 0.0),
        (30, {'chest': (.035, 0, 0), 'neck': (.02, 0, .04), 'head': (-.03, 0, .06), 'jaw': (.04, 0, 0),
              'shoulderL': (.06, 0, 0), 'shoulderR': (-.04, 0, 0)}, 0.012),
        (60, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0), 'jaw': (0, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0)}, 0.0),
    ])
    # 2) dáng đi lừ đừ
    walk = [
        (1, {'thighL': (-.42, 0, 0), 'thighR': (.42, 0, 0), 'shinL': (.1, 0, 0), 'shinR': (.75, 0, 0),
             'footL': (.05, 0, 0), 'footR': (-.3, 0, 0),
             'shoulderL': (.3, 0, 0), 'shoulderR': (-.25, 0, 0), 'forearmL': (-.12, 0, 0), 'forearmR': (.1, 0, 0),
             'chest': (0, 0, .05), 'neck': (0, 0, -.03), 'head': (.03, 0, -.05), 'jaw': (0, 0, 0)}, 0.0),
        (11, {'thighL': (-.05, 0, 0), 'thighR': (0, 0, 0), 'shinL': (.55, 0, 0), 'shinR': (.2, 0, 0),
              'footL': (-.15, 0, 0), 'footR': (0, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0),
              'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (.05, 0, 0), 'jaw': (.03, 0, 0)}, 0.035),
        (21, {'thighL': (.42, 0, 0), 'thighR': (-.42, 0, 0), 'shinL': (.75, 0, 0), 'shinR': (.1, 0, 0),
              'footL': (-.3, 0, 0), 'footR': (.05, 0, 0),
              'shoulderL': (-.2, 0, 0), 'shoulderR': (.35, 0, 0), 'forearmL': (.1, 0, 0), 'forearmR': (-.12, 0, 0),
              'chest': (0, 0, -.05), 'neck': (0, 0, .03), 'head': (.03, 0, .05), 'jaw': (0, 0, 0)}, 0.0),
        (31, {'thighL': (0, 0, 0), 'thighR': (-.05, 0, 0), 'shinL': (.2, 0, 0), 'shinR': (.55, 0, 0),
              'footL': (0, 0, 0), 'footR': (-.15, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0),
              'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (.05, 0, 0), 'jaw': (.03, 0, 0)}, 0.035),
        (41, {'thighL': (-.42, 0, 0), 'thighR': (.42, 0, 0), 'shinL': (.1, 0, 0), 'shinR': (.75, 0, 0),
              'footL': (.05, 0, 0), 'footR': (-.3, 0, 0),
              'shoulderL': (.3, 0, 0), 'shoulderR': (-.25, 0, 0), 'forearmL': (-.12, 0, 0), 'forearmR': (.1, 0, 0),
              'chest': (0, 0, .05), 'neck': (0, 0, -.03), 'head': (.03, 0, -.05), 'jaw': (0, 0, 0)}, 0.0),
    ]
    goat_action(rig, 'walk', walk)
    # 3) chạy săn, cúi người
    run = [
        (1, {'thighL': (-.8, 0, 0), 'thighR': (.7, 0, 0), 'shinL': (.35, 0, 0), 'shinR': (1.05, 0, 0),
             'footL': (.15, 0, 0), 'footR': (-.45, 0, 0),
             'shoulderL': (.55, 0, 0), 'shoulderR': (-.55, 0, 0), 'forearmL': (-.55, 0, 0), 'forearmR': (.45, 0, 0),
             'chest': (.2, 0, .08), 'neck': (.1, 0, -.05), 'head': (-.15, 0, -.06), 'jaw': (.18, 0, 0)}, 0.03),
        (7, {'thighL': (-.15, 0, 0), 'thighR': (.1, 0, 0), 'shinL': (.85, 0, 0), 'shinR': (.55, 0, 0),
             'footL': (-.2, 0, 0), 'footR': (-.1, 0, 0),
             'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (-.3, 0, 0), 'forearmR': (.2, 0, 0),
             'chest': (.26, 0, 0), 'neck': (.12, 0, 0), 'head': (-.18, 0, 0), 'jaw': (.28, 0, 0)}, 0.075),
        (13, {'thighL': (.7, 0, 0), 'thighR': (-.8, 0, 0), 'shinL': (1.05, 0, 0), 'shinR': (.35, 0, 0),
              'footL': (-.45, 0, 0), 'footR': (.15, 0, 0),
              'shoulderL': (-.55, 0, 0), 'shoulderR': (.55, 0, 0), 'forearmL': (.45, 0, 0), 'forearmR': (-.55, 0, 0),
              'chest': (.2, 0, -.08), 'neck': (.1, 0, .05), 'head': (-.15, 0, .06), 'jaw': (.18, 0, 0)}, 0.03),
        (19, {'thighL': (.1, 0, 0), 'thighR': (-.15, 0, 0), 'shinL': (.55, 0, 0), 'shinR': (.85, 0, 0),
              'footL': (-.1, 0, 0), 'footR': (-.2, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (.2, 0, 0), 'forearmR': (-.3, 0, 0),
              'chest': (.26, 0, 0), 'neck': (.12, 0, 0), 'head': (-.18, 0, 0), 'jaw': (.28, 0, 0)}, 0.075),
        (25, {'thighL': (-.8, 0, 0), 'thighR': (.7, 0, 0), 'shinL': (.35, 0, 0), 'shinR': (1.05, 0, 0),
              'footL': (.15, 0, 0), 'footR': (-.45, 0, 0),
              'shoulderL': (.55, 0, 0), 'shoulderR': (-.55, 0, 0), 'forearmL': (-.55, 0, 0), 'forearmR': (.45, 0, 0),
              'chest': (.2, 0, .08), 'neck': (.1, 0, -.05), 'head': (-.15, 0, -.06), 'jaw': (.18, 0, 0)}, 0.03),
    ]
    goat_action(rig, 'run', run)
    # 4) vồ tới: hai tay choàng ra trước, há hàm
    attack = [
        (1, {'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0),
             'handL': (0, 0, 0), 'handR': (0, 0, 0), 'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0), 'jaw': (0, 0, 0)}, 0.0),
        (9, {'shoulderL': (-.95, 0, .3), 'shoulderR': (-.95, 0, -.3), 'forearmL': (-.35, 0, 0), 'forearmR': (-.35, 0, 0),
             'handL': (-.15, 0, 0), 'handR': (-.15, 0, 0), 'chest': (.12, 0, 0), 'neck': (-.08, 0, 0), 'head': (-.12, 0, 0), 'jaw': (.26, 0, 0)}, 0.02),
        (16, {'shoulderL': (-1.15, 0, .4), 'shoulderR': (-1.15, 0, -.4), 'forearmL': (-.5, 0, 0), 'forearmR': (-.5, 0, 0),
              'handL': (-.25, 0, 0), 'handR': (-.25, 0, 0), 'chest': (.2, 0, 0), 'neck': (-.06, 0, 0), 'head': (-.18, 0, 0), 'jaw': (.36, 0, 0)}, 0.03),
        (24, {'shoulderL': (-.6, 0, .24), 'shoulderR': (-.6, 0, -.24), 'forearmL': (-.3, 0, 0), 'forearmR': (-.3, 0, 0),
              'handL': (-.15, 0, 0), 'handR': (-.15, 0, 0), 'chest': (.1, 0, 0), 'neck': (-.04, 0, 0), 'head': (-.1, 0, 0), 'jaw': (.18, 0, 0)}, 0.015),
        (36, {'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'forearmL': (0, 0, 0), 'forearmR': (0, 0, 0),
              'handL': (0, 0, 0), 'handR': (0, 0, 0), 'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0), 'jaw': (0, 0, 0)}, 0.0),
    ]
    goat_action(rig, 'attack', attack)
    # 5) bị đèn pin làm choáng: giật lùi
    stagger = [
        (1, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
             'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'hips': (0, 0, 0)}, 0.0),
        (6, {'chest': (-.3, 0, .12), 'neck': (.28, 0, -.1), 'head': (.4, 0, .18),
             'shoulderL': (-.5, 0, .4), 'shoulderR': (-.4, 0, -.5), 'hips': (-.12, 0, 0)}, 0.01),
        (14, {'chest': (-.12, 0, -.08), 'neck': (.12, 0, .06), 'head': (.2, 0, -.12),
              'shoulderL': (-.25, 0, .2), 'shoulderR': (-.2, 0, -.25), 'hips': (-.05, 0, 0)}, 0.0),
        (24, {'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0),
              'shoulderL': (0, 0, 0), 'shoulderR': (0, 0, 0), 'hips': (0, 0, 0)}, 0.0),
    ]
    goat_action(rig, 'stagger', stagger)
    # 6) rình: cúi thấp, kéo lê chân, đầu lắc lư như đang đánh hơi
    stalk = [
        (1, {'thighL': (-.2, 0, 0), 'thighR': (.16, 0, 0), 'shinL': (.35, 0, 0), 'shinR': (.62, 0, 0),
             'footL': (-.1, 0, 0), 'footR': (-.18, 0, 0),
             'chest': (.28, 0, .05), 'neck': (-.2, 0, -.08), 'head': (.18, 0, .14), 'jaw': (.06, 0, 0),
             'shoulderL': (.14, 0, .05), 'shoulderR': (-.1, 0, -.06), 'forearmL': (-.3, 0, 0), 'forearmR': (.22, 0, 0)}, 0.0),
        (16, {'thighL': (.02, 0, 0), 'thighR': (-.02, 0, 0), 'shinL': (.7, 0, 0), 'shinR': (.32, 0, 0),
              'footL': (-.22, 0, 0), 'footR': (-.06, 0, 0),
              'chest': (.31, 0, -.04), 'neck': (-.22, 0, .06), 'head': (.2, 0, -.12), 'jaw': (.02, 0, 0),
              'shoulderL': (-.06, 0, 0), 'shoulderR': (.16, 0, 0), 'forearmL': (-.18, 0, 0), 'forearmR': (.1, 0, 0)}, 0.03),
        (24, {'thighL': (.16, 0, 0), 'thighR': (-.2, 0, 0), 'shinL': (.62, 0, 0), 'shinR': (.35, 0, 0),
              'footL': (-.18, 0, 0), 'footR': (-.1, 0, 0),
              'chest': (.28, 0, .05), 'neck': (-.2, 0, -.08), 'head': (.18, 0, .14), 'jaw': (.06, 0, 0),
              'shoulderL': (.14, 0, .05), 'shoulderR': (-.1, 0, -.06), 'forearmL': (-.3, 0, 0), 'forearmR': (.22, 0, 0)}, 0.0),
        (40, {'thighL': (.02, 0, 0), 'thighR': (-.02, 0, 0), 'shinL': (.32, 0, 0), 'shinR': (.7, 0, 0),
              'footL': (-.06, 0, 0), 'footR': (-.22, 0, 0),
              'chest': (.31, 0, -.04), 'neck': (-.22, 0, .06), 'head': (.2, 0, -.12), 'jaw': (.02, 0, 0),
              'shoulderL': (-.06, 0, 0), 'shoulderR': (.16, 0, 0), 'forearmL': (-.18, 0, 0), 'forearmR': (.1, 0, 0)}, 0.03),
    ]
    goat_action(rig, 'stalk', stalk)
    # 7) gào: ngửa cổ, há hàm, hai tay xoè ra rồi co lại
    scream = [
        (1, {'chest': (.28, 0, 0), 'neck': (-.2, 0, 0), 'head': (.15, 0, 0), 'jaw': (.05, 0, 0),
             'shoulderL': (.1, 0, 0), 'shoulderR': (-.1, 0, 0), 'hips': (0, 0, 0)}, 0.0),
        (7, {'chest': (-.32, 0, .06), 'neck': (.34, 0, -.05), 'head': (.46, 0, .1), 'jaw': (.62, 0, 0),
             'shoulderL': (-1.1, 0, .5), 'shoulderR': (-1.0, 0, -.45), 'hips': (-.12, 0, 0)}, 0.01),
        (18, {'chest': (-.26, 0, -.05), 'neck': (.3, 0, .05), 'head': (.4, 0, -.08), 'jaw': (.55, 0, 0),
              'shoulderL': (-.95, 0, .42), 'shoulderR': (-.9, 0, -.4), 'hips': (-.09, 0, 0)}, 0.005),
        (30, {'chest': (-.08, 0, 0), 'neck': (.1, 0, 0), 'head': (.12, 0, 0), 'jaw': (.2, 0, 0),
              'shoulderL': (-.3, 0, .15), 'shoulderR': (-.25, 0, -.14), 'hips': (-.02, 0, 0)}, 0.0),
        (42, {'chest': (.28, 0, 0), 'neck': (-.2, 0, 0), 'head': (.15, 0, 0), 'jaw': (.05, 0, 0),
              'shoulderL': (.1, 0, 0), 'shoulderR': (-.1, 0, 0), 'hips': (0, 0, 0)}, 0.0),
    ]
    goat_action(rig, 'scream', scream)


# ============================ VY ============================
def build_vy():
    P = {
        'skin': mat('vskin', '#e6bb95'), 'skin2': mat('vskin2', '#c3946c'),
        'hair': mat('vhair', '#221820'), 'hair2': mat('vhair2', '#3a2a30'),
        'jacket': mat('vjacket', '#2f4455'), 'jacket2': mat('vjacket2', '#43606f'), 'jacketDk': mat('vjacketDk', '#1b2830'),
        'shirt': mat('vshirt', '#8e2a38'), 'jeans': mat('vjeans', '#3d4a66'), 'jeans2': mat('vjeans2', '#55658a'),
        'boots': mat('vboots', '#1c1815'), 'sole': mat('vsole', '#0d0b09'),
        'metal': mat('vmetal', '#8d9298'), 'lens': mat('vlens', '#fff1c4'),
        'eye': mat('veye', '#171210'), 'white': mat('vwhite', '#ddd8cc'), 'lip': mat('vlip', '#b06a62'),
    }
    global LOWPOLY
    LOWPOLY = True
    p = []
    # ---- thân nữ: loft ellipse liền khối (hông → eo thắt → ngực → vai xuôi) ----
    p.append(loft('pelvis', [
        (.835, .150, .112, 0, .006), (.885, .158, .118, 0, .005), (.945, .146, .106, 0, .004),
        (1.00, .130, .095, 0, .002), (1.055, .119, .088, 0, 0),
    ], P['jacket'], 24))
    p.append(loft('waist', [
        (1.03, .121, .089, 0, 0), (1.09, .114, .084, 0, -.002), (1.15, .120, .088, 0, -.006),
        (1.21, .132, .096, 0, -.010), (1.265, .145, .101, 0, -.012),
    ], P['jacket'], 24))
    p.append(loft('chest', [
        (1.235, .140, .099, 0, -.010), (1.285, .151, .106, 0, -.014), (1.335, .155, .103, 0, -.010),
        (1.385, .152, .096, 0, -.004), (1.425, .127, .085, 0, 0), (1.452, .088, .070, 0, .002),
    ], P['jacket'], 24))
    # vai xuôi: tay bắt đầu từ trong thân, không gắn cầu vai rời
    # áo khoác: cổ, nẹp kéo, gấu, túi, áo trong
    p.append(loft('collar', [(1.415, .098, .079, 0, .002), (1.452, .104, .083, 0, .004), (1.468, .092, .074, 0, .004)], P['jacketDk'], 20))
    p.append(rbox('zip', (.012, .012, .30), (0, -.112, 1.19), m=P['metal'], bevel=.003))
    p.append(loft('hem', [(.818, .150, .113, 0, .006), (.832, .154, .116, 0, .006), (.846, .150, .112, 0, .006)], P['jacketDk'], 22))
    for s in (-1, 1):
        p.append(rbox('pocket', (.062, .012, .05), (s * .095, -.104, .952), (0, 0, s * .08), P['jacketDk'], .01, True))
    p.append(rbox('belt', (.235, .185, .012), (0, 0, .868), m=P['jacketDk'], bevel=.005, smooth=True))
    p.append(rbox('tee', (.052, .018, .058), (0, -.112, 1.345), m=P['shirt'], bevel=.01, smooth=True))
    # ---- quần jeans + bốt ----
    for s in (-1, 1):
        p.append(limb2('thigh', (s * .073, 0, .905), (s * .086, .008, .525), .082, .060, P['jeans'], 16, 1))
        p.append(limb2('calf', (s * .086, .008, .515), (s * .085, 0, .19), .058, .043, P['jeans'], 16, 1))
        p.append(rbox('seam', (.008, .012, .28), (s * .086, -.05, .40), m=P['jeans2'], bevel=.003))
        p.append(limb2('boot', (s * .085, -.002, .235), (s * .085, -.018, .10), .060, .056, P['boots'], 16, 1))
        p.append(tube('foot', [(s * .085, .028, .062), (s * .085, -.02, .055), (s * .085, -.11, .05), (s * .085, -.165, .052)],
                      [.048, .056, .055, .036], P['boots'], 14, 1, .82))
        p.append(tube('sole', [(s * .085, .03, .022), (s * .085, -.06, .018), (s * .085, -.175, .024)],
                      [.05, .056, .04], P['sole'], 12, 1, .5))
    # ---- tay ----
    p.append(limb2('uarm', (-.145, -.002, 1.402), (-.221, .014, 1.13), .060, .042, P['jacket'], 16, 1))
    p.append(limb2('farm', (-.221, .014, 1.128), (-.247, -.028, .902), .041, .028, P['jacket'], 16, 1))
    p.append(limb2('cuff', (-.244, -.024, .925), (-.249, -.032, .892), .032, .030, P['jacketDk'], 12, 1))
    p += hand(-1, (-.252, -.045, .876), -.15, P['skin'], P['skin2'], .7, .56)
    p.append(limb2('uarm', (.145, -.002, 1.402), (.218, -.12, 1.20), .060, .042, P['jacket'], 16, 1))
    p.append(limb2('farm', (.218, -.12, 1.192), (.2, -.335, 1.112), .041, .027, P['jacket'], 16, 1))
    p.append(limb2('cuff2', (.2, -.33, 1.135), (.2, -.342, 1.105), .031, .029, P['jacketDk'], 12, 1))
    p += hand(1, (.2, -.36, 1.1), -.1, P['skin'], P['skin2'], .8, .56)
    # đèn pin
    p.append(limb((.2, -.44, 1.1), (.2, -.6, 1.1), .026, .03, P['metal'], 12, True, 'torch'))
    p.append(limb((.2, -.6, 1.1), (.2, -.64, 1.1), .042, .04, P['metal'], 12, True, 'torchHead'))
    p.append(limb((.2, -.64, 1.1), (.2, -.655, 1.1), .036, .034, P['lens'], 12, True, 'torchLens'))
    p.append(rbox('torchGrip', (.03, .06, .02), (.2, -.47, 1.08), m=P['boots'], bevel=.006, smooth=True))
    # ---- cổ + đầu: hộp sọ thuôn, cằm và gò má liền khối ----
    p.append(limb2('neck', (0, .004, 1.40), (0, -.004, 1.496), .045, .040, P['skin'], 16, 1))
    p.append(loft('head', [
        (1.474, .020, .030, 0, -.010), (1.487, .040, .050, 0, -.012), (1.502, .054, .066, 0, -.012),
        (1.522, .062, .076, 0, -.011), (1.545, .066, .082, 0, -.010), (1.568, .069, .086, 0, -.009),
        (1.592, .070, .086, 0, -.008), (1.616, .068, .081, 0, -.006), (1.638, .060, .071, 0, -.004),
        (1.656, .045, .052, 0, -.002), (1.668, .022, .026, 0, 0),
    ], P['skin'], 28))
    p.append(limb2('lipUp', (-.019, -.089, 1.531), (.019, -.089, 1.531), .0045, .0045, P['lip'], 8, 1))
    p.append(limb2('lipLow', (-.017, -.088, 1.523), (.017, -.088, 1.523), .005, .005, P['lip'], 8, 1))
    p.append(rbox('mouthLine', (.03, .008, .0025), (0, -.089, 1.527), m=P['skin2'], bevel=0))
    p.append(limb2('noseBridge', (0, -.082, 1.588), (0, -.099, 1.552), .0075, .010, P['skin2'], 10, 1))
    p.append(sphere('noseTip', .012, (0, -.101, 1.55), (.95, 1.1, .95), P['skin2'], 12, 8))
    for s in (-1, 1):
        p.append(sphere('eyew' + str(s), .0115, (s * .027, -.079, 1.574), (.95, .8, .9), P['white'], 12, 8))
        p.append(sphere('eye' + str(s), .0058, (s * .027, -.087, 1.574), (1, .7, 1), P['eye'], 8, 6))
        p.append(sphere('socket' + str(s), .017, (s * .028, -.081, 1.575), (1.1, .5, .9), P['skin2'], 12, 8))
        p.append(rbox('lid' + str(s), (.027, .009, .007), (s * .028, -.089, 1.582), (0, 0, -s * .12), P['skin2'], .003, True))
        p.append(rbox('brow' + str(s), (.024, .009, .006), (s * .029, -.09, 1.594), (0, 0, -s * .18), P['hair'], .002, True))
        p.append(sphere('ear' + str(s), .013, (s * .073, -.004, 1.565), (.5, 1, 1.15), P['skin2'], 10, 8))
    # tóc: mũ tóc lùi ra sau cho lộ trán, mái thưa, tóc dài sau lưng
    p.append(sphere('haircap', .08, (0, .014, 1.602), (1.06, 1.0, .98), P['hair'], 24, 16))
    p.append(tube('fringe', [(-.062, -.036, 1.641), (-.03, -.066, 1.651), (.006, -.072, 1.653), (.042, -.062, 1.649), (.066, -.034, 1.641)],
                  [.012, .017, .018, .016, .011], P['hair'], 12, 1))
    p.append(loft('hairback', [
        (1.29, .07, .036, 0, .046), (1.35, .082, .046, 0, .048), (1.43, .09, .058, 0, .047),
        (1.51, .094, .068, 0, .042), (1.575, .088, .076, 0, .032), (1.625, .072, .062, 0, .016),
    ], P['hair'], 22))
    for s in (-1, 1):
        p.append(limb2('strand', (s * .062, -.03, 1.6), (s * .076, -.012, 1.43), .016, .01, P['hair2'], 10, 1))
    p.append(limb2('strand', (.028, .086, 1.55), (.038, .105, 1.27), .03, .014, P['hair2'], 10, 1))
    bind_parts(p, vy_part_bone)
    o = join(p, 'vy')
    bake_vcol(o)
    LOWPOLY = False
    return o


# ============================ VIEWMODEL (tay cầm đèn, góc nhìn thứ nhất) ============================
def build_viewmodel():
    P = {
        'skin': mat('hskin', '#bd8b60'), 'skin2': mat('hskin2', '#946543'),
        'jacket': mat('hjacket', '#3a5265'), 'jacket2': mat('hjacket2', '#54748a'), 'jacketDk': mat('hjacketDk', '#22323f'),
        'metal': mat('hmetal', '#6b7278'), 'metalDk': mat('hmetalDk', '#31373d'),
        'lens': mat('hlens', '#fff1c4'), 'grip': mat('hgrip', '#15120f'), 'nail': mat('hnail', '#c9a686'),
    }
    p = []
    d = Vector((-0.20, 1, 0.15)).normalized()
    H = Vector((0.13, 0.40, -0.13))
    A = H - d * 0.09
    B = H + d * 0.24
    # thân đèn + đầu đèn + thấu kính
    p.append(limb(A, B, .028, .03, P['metal'], 14, True, 'flash-body'))
    p.append(limb(B, B + d * .05, .046, .043, P['metal'], 14, True, 'flash-head'))
    p.append(limb(B + d * .05, B + d * .062, .04, .036, P['lens'], 14, True, 'flash-lens'))
    p.append(limb(H - d * .085, H - d * .02, .032, .034, P['grip'], 14, True, 'flash-grip'))
    p.append(limb(B + d * .02, B + d * .026, .05, .05, P['metalDk'], 14, True, 'flash-ring'))
    # mu bàn tay
    p.append(rbox('palm', (.082, .092, .056), H + Vector((0, -.012, -.042)), m=P['skin'], bevel=.016, smooth=True))
    p.append(rbox('knuckle', (.076, .052, .03), H + Vector((0, -.03, .006)), m=P['skin2'], bevel=.014, smooth=True))
    # 4 ngón bọc quanh ống đèn
    for i in range(4):
        base = H + Vector(((i - 1.5) * .019, .012, .033))
        mid = base + Vector((0, -.004, -.036))
        tip = mid + Vector((.004, -.032, -.006))
        p.append(limb(base, mid, .0115, .0095, P['skin'], 8, True, 'finger'))
        p.append(limb(mid, tip, .0095, .0075, P['skin'], 8, True, 'finger'))
        p.append(limb(tip, tip + Vector((.002, -.008, -.005)), .0072, .0045, P['nail'], 6, True, 'nail'))
    # ngón cái
    tb = H + Vector((-.043, .005, .018))
    tm = tb + Vector((.002, .052, -.004))
    p.append(limb(tb, tm, .0135, .011, P['skin'], 8, True, 'thumb'))
    # cổ tay + ống tay áo
    Wp = H - d * .14
    S = Vector((.17, .37, -.56))
    p.append(limb(Wp, S, .038, .05, P['jacket'], 16, True, 'sleeve'))
    p.append(limb(H - d * .09, Wp, .034, .031, P['skin2'], 12, True, 'wrist'))
    p.append(limb(Wp + (S - Wp).normalized() * .03, Wp + (S - Wp).normalized() * .055, .046, .043, P['jacketDk'], 14, True, 'cuff'))
    for k in range(2):
        t = .25 + k * .2
        c = Wp.lerp(S, t)
        r = .043 + t * .012
        p.append(limb(c - (S - Wp).normalized() * .01, c + (S - Wp).normalized() * .01, r * 1.02, r * 1.02, P['jacket2'], 16, True, 'fold'))
    return join(p, 'viewmodel')


# ============================ RENDER ============================
def setup_render(w, h):
    scene.render.engine = 'BLENDER_WORKBENCH'
    sh = scene.display.shading
    sh.light = 'STUDIO'
    sh.color_type = 'MATERIAL'
    sh.show_shadows = False
    sh.show_cavity = False
    try:
        sh.show_object_outline = False
    except Exception:
        pass
    try:
        scene.display.render_aa = 'OFF'
    except Exception:
        pass
    scene.render.film_transparent = True
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'


def render_turnaround(obj, out_path, world_h, sheet_w, sheet_h, spacing):
    setup_render(sheet_w, sheet_h)
    copies = []
    for i in range(8):
        c = obj.copy()
        c.data = obj.data
        c.location = ((i - 3.5) * spacing, 0, 0)
        c.rotation_euler = (0, 0, math.radians(i * 45))
        bpy.context.collection.objects.link(c)
        copies.append(c)
    bpy.ops.object.camera_add(location=(0, -30, world_h * .5))
    cam = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.sensor_fit = 'HORIZONTAL'
    cam.data.ortho_scale = spacing * 8
    cam.rotation_euler = (math.pi / 2, 0, 0)
    scene.camera = cam
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print('RENDERED', out_path)
    for c in copies:
        bpy.data.objects.remove(c, do_unlink=True)
    bpy.data.objects.remove(cam, do_unlink=True)


def render_front(obj, out_path, world_h, w, h):
    setup_render(w, h)
    bpy.ops.object.camera_add(location=(0, -30, world_h * .5))
    cam = bpy.context.object
    cam.data.type = 'ORTHO'
    cam.data.sensor_fit = 'VERTICAL'
    cam.data.ortho_scale = world_h
    cam.rotation_euler = (math.pi / 2, 0, 0)
    scene.camera = cam
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print('RENDERED', out_path)
    bpy.data.objects.remove(cam, do_unlink=True)


def export_glb(obj, path, extra=(), animations=False):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    for o in extra:
        o.select_set(True)
    bpy.context.view_layer.objects.active = obj
    kwargs = dict(filepath=path, export_format='GLB', use_selection=True,
                  export_vertex_color='ACTIVE', export_all_vertex_colors=False)
    if animations:
        kwargs.update(export_animations=True, export_animation_mode='ACTIONS', export_frame_range=False)
    bpy.ops.export_scene.gltf(**kwargs)
    print('EXPORTED', path)


goat_idle = build_goat('idle')
goat_rig = rig_goat(goat_idle)
goat_actions(goat_rig)
print('ACTIONS', [a.name for a in bpy.data.actions])
export_glb(goat_idle, os.path.join(MODELS, 'goatman.glb'), extra=(goat_rig,), animations=True)
render_turnaround(goat_idle, os.path.join(OUT, 'goat_idle.png'), 2.40, 512, 128, 1.20)
goat_reach = build_goat('reach')
render_turnaround(goat_reach, os.path.join(OUT, 'goat_reach.png'), 2.40, 512, 128, 1.20)
render_front(goat_idle, os.path.join(OUT, 'goat_front.png'), 2.4, 128, 256)
render_front(goat_reach, os.path.join(OUT, 'goat_front_reach.png'), 2.4, 128, 256)
for _o in (goat_idle, goat_reach, goat_rig):
    bpy.data.objects.remove(_o, do_unlink=True)
# xoá action của Goatman để vy.glb không bị đính kèm và trùng tên clip (walk.001...)
for _a in list(bpy.data.actions):
    bpy.data.actions.remove(_a)

vy = build_vy()
vy_rig = rig_vy(vy)
vy_actions(vy_rig)
export_glb(vy, os.path.join(MODELS, 'vy.glb'), extra=(vy_rig,), animations=True)
render_turnaround(vy, os.path.join(OUT, 'vy.png'), 1.95, 320, 80, 0.80)
render_front(vy, os.path.join(OUT, 'vy_front.png'), 1.95, 110, 220)
bpy.data.objects.remove(vy_rig, do_unlink=True)
vm = build_viewmodel()
export_glb(vm, os.path.join(MODELS, 'viewmodel.glb'))

# ảnh kiểm tra viewmodel bằng đúng camera sẽ dùng trong game (fov 55, nhìn -Z)
setup_render(576, 336)
bpy.ops.object.camera_add(location=(0, 0, 0))
cam = bpy.context.object
cam.data.sensor_fit = 'VERTICAL'
cam.data.angle = math.radians(55)
cam.rotation_euler = (math.pi / 2, 0, 0)
scene.camera = cam
scene.render.filepath = os.path.join(OUT, 'viewmodel.png')
bpy.ops.render.render(write_still=True)
print('RENDERED viewmodel')
print('ALL_DONE')
