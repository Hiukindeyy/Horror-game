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
    m.diffuse_color = srgb(hx)
    m.use_nodes = False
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
def build_goat(pose='idle'):
    P = {
        'skin': mat('skin', '#c9bda2'), 'skinDk': mat('skinDk', '#8d8168'), 'skinHi': mat('skinHi', '#e6dcc2'),
        'hide': mat('hide', '#4a3a2a'), 'hide2': mat('hide2', '#6b5539'),
        'sinew': mat('sinew', '#6d3a2c'), 'bone': mat('bone', '#d8cdb2'), 'boneDk': mat('boneDk', '#9c8f76'),
        'dark': mat('dark', '#0a0807'), 'ember': mat('ember', '#ffce3a'), 'claw': mat('claw', '#1d1813'),
    }
    p = []
    # ---- thân: xương chậu, bụng, lồng ngực, vai ----
    p.append(sphere('pelvis', .17, (0, .02, 1.02), (1.05, .78, .8), P['skinDk']))
    p.append(sphere('belly', .15, (0, .01, 1.16), (.95, .72, 1.0), P['skin']))
    p.append(sphere('chest', .20, (0, -.01, 1.36), (1.05, .78, 1.05), P['skin']))
    p.append(sphere('shoulders', .14, (0, 0, 1.5), (1.9, .85, .55), P['skinDk']))
    for s in (-1, 1):
        p.append(sphere('delt' + str(s), .075, (s * .21, 0, 1.47), (1, .9, .9), P['skin']))
        p.append(sphere('scap' + str(s), .09, (s * .1, .08, 1.42), (1, .55, 1.1), P['skinDk']))
    # xương ức + xương sườn
    p.append(limb((0, -.1, 1.48), (0, -.13, 1.22), .018, .014, P['boneHi'] if 'boneHi' in P else P['bone'], 6, True, 'sternum'))
    for i in range(5):
        z = 1.24 + i * .055
        w = .13 + i * .012
        for s in (-1, 1):
            p.append(limb((s * .02, -.11, z + .02), (s * w, -.06, z), .014, .009, P['bone'], 6, True, 'rib'))
            p.append(limb((s * w, -.06, z), (s * (w + .035), .04, z - .02), .009, .005, P['boneDk'], 6, True, 'rib'))
    # cột sống
    for i in range(8):
        z = 1.06 + i * .06
        p.append(sphere('vert' + str(i), .022, (0, .1 + (i / 8) * .02, z), (1, 1.3, 1), P['bone']))
    # ---- cổ ----
    p.append(limb((0, .01, 1.52), (0, -.05, 1.66), .085, .062, P['skinDk'], 12, True, 'neck'))
    p.append(sphere('throat', .055, (0, -.06, 1.6), (1, 1, 1.3), P['sinew']))
    # ---- đầu dê ----
    p.append(sphere('skull', .115, (0, -.09, 1.78), (1.0, 1.25, 1.05), P['bone']))
    p.append(sphere('brow', .1, (0, -.19, 1.82), (1.15, .55, .5), P['boneDk']))
    p.append(limb((0, -.16, 1.77), (0, -.33, 1.72), .085, .062, P['bone'], 10, True, 'muzzle'))
    p.append(sphere('nose', .045, (0, -.345, 1.73), (1.1, .6, .7), P['dark']))
    p.append(rbox('jaw', (.11, .2, .045), (0, -.24, 1.68), m=P['boneDk'], bevel=.012, smooth=True))
    for s in (-1, 1):
        p.append(sphere('socket' + str(s), .042, (s * .062, -.175, 1.81), (1, .55, .8), P['dark']))
        p.append(sphere('eye' + str(s), .018, (s * .062, -.192, 1.81), (1, 1, 1), P['ember'], 10, 8))
        p.append(sphere('cheek' + str(s), .05, (s * .075, -.16, 1.74), (1, .9, .9), P['boneDk']))
        p.append(rbox('ear' + str(s), (.09, .035, .045), (s * .13, -.065, 1.83), (0, 0, s * .45), P['boneDk'], .01, True))
        # răng
        for i in range(4):
            p.append(rbox('tooth', (.016, .016, .028), (s * (.018 + i * .019), -.33, 1.705), m=P['bone'], bevel=.004))
        for i in range(3):
            p.append(rbox('toothL', (.015, .015, .022), (s * (.022 + i * .02), -.322, 1.682), m=P['boneDk'], bevel=.004))
    # sừng: chuỗi đốt cong, một bên gãy
    full = [(-.075, -.06, 1.88), (-.13, -.05, 1.96), (-.2, -.02, 2.02), (-.27, .03, 2.05), (-.32, .09, 2.04), (-.35, .14, 2.0)]
    rad = [.05, .044, .036, .028, .019, .01]
    for i in range(5):
        p.append(limb(full[i], full[i + 1], rad[i], rad[i + 1], P['bone'] if i % 2 == 0 else P['boneDk'], 7, True, 'horn'))
        p.append(sphere('rid', rad[i] * 1.15, full[i], (1, 1, .5), P['boneDk'], 8, 6))
    broken = [(.075, -.06, 1.88), (.13, -.04, 1.95), (.185, .0, 1.99)]
    for i in range(2):
        p.append(limb(broken[i], broken[i + 1], .05 - i * .011, .04 - i * .011, P['bone'] if i == 0 else P['boneDk'], 7, True, 'horn'))
    p.append(limb((.185, 0, 1.99), (.2, .012, 2.0), .052, .048, P['claw'], 8, False, 'cuff'))
    # ---- tay dài ----
    if pose == 'reach':
        for s in (-1, 1):
            p.append(limb((s * .21, 0, 1.46), (s * .25, -.28, 1.4), .055, .042, P['skin'], 10, True, 'uarm'))
            p.append(sphere('elb', .048, (s * .25, -.28, 1.4), (1, 1, 1), P['skinDk']))
            p.append(limb((s * .25, -.28, 1.4), (s * .21, -.5, 1.34), .042, .03, P['skin'], 10, True, 'farm'))
            p += hand(s, (s * .2, -.53, 1.33), 0.15, P['skin'], P['claw'], 1.0, 1.05)
    else:
        for s in (-1, 1):
            p.append(limb((s * .21, 0, 1.46), (s * .26, -.03, 1.2), .055, .042, P['skin'], 10, True, 'uarm'))
            p.append(sphere('elb', .048, (s * .26, -.03, 1.2), (1, 1, 1), P['skinDk']))
            p.append(limb((s * .26, -.03, 1.2), (s * .29, -.07, .96), .042, .03, P['skin'], 10, True, 'farm'))
            p += hand(s, (s * .3, -.09, .94), 0.05, P['skin'], P['claw'], .5, 1.05)
    # túm lông trên vai/ lưng
    for s in (-1, 1):
        p.append(sphere('fur' + str(s), .07, (s * .14, .07, 1.5), (1.2, .8, .8), P['hide']))
    # ---- chân digitigrade ----
    for s in (-1, 1):
        p.append(limb((s * .09, .02, 1.02), (s * .12, -.07, .66), .075, .052, P['skin'], 10, True, 'thigh'))
        p.append(sphere('knee', .055, (s * .12, -.07, .66), (1, 1.1, 1), P['skinDk']))
        p.append(limb((s * .12, -.07, .66), (s * .13, .05, .34), .05, .032, P['skin'], 10, True, 'calf'))
        p.append(sphere('ankle', .035, (s * .13, .05, .34), (1, 1, 1), P['skinDk']))
        p.append(limb((s * .13, .05, .34), (s * .13, -.06, .11), .032, .026, P['skin'], 8, True, 'meta'))
        p.append(rbox('hoof', (.085, .17, .1), (s * .13, -.09, .06), m=P['claw'], bevel=.02, smooth=True))
        p.append(rbox('toe', (.07, .06, .05), (s * .13, -.185, .035), m=P['dark'], bevel=.01, smooth=True))
    # đuôi
    p.append(limb((0, .13, 1.02), (0, .22, .93), .028, .012, P['skinDk'], 8, True, 'tail'))
    return join(p, 'goat_' + pose)


# ============================ VY ============================
def build_vy():
    P = {
        'skin': mat('vskin', '#e6bb95'), 'skin2': mat('vskin2', '#c3946c'),
        'hair': mat('vhair', '#221820'), 'hair2': mat('vhair2', '#3a2a30'),
        'jacket': mat('vjacket', '#3a5265'), 'jacket2': mat('vjacket2', '#54748a'), 'jacketDk': mat('vjacketDk', '#22323f'),
        'shirt': mat('vshirt', '#8e2a38'), 'jeans': mat('vjeans', '#33405a'), 'jeans2': mat('vjeans2', '#4a5a78'),
        'boots': mat('vboots', '#1c1815'), 'sole': mat('vsole', '#0d0b09'),
        'metal': mat('vmetal', '#8d9298'), 'lens': mat('vlens', '#fff1c4'),
        'eye': mat('veye', '#171210'), 'white': mat('vwhite', '#ddd8cc'), 'lip': mat('vlip', '#b06a62'),
    }
    p = []
    # ---- thân nữ: hông, eo, ngực, vai ----
    p.append(sphere('pelvis', .16, (0, .01, .92), (1.05, .8, .85), P['jeans']))
    p.append(sphere('waist', .12, (0, 0, 1.06), (1, .75, .9), P['jacket']))
    p.append(sphere('ribs', .155, (0, 0, 1.22), (1.1, .8, 1.0), P['jacket']))
    p.append(sphere('chest', .13, (0, -.045, 1.27), (1.0, .7, .62), P['jacket']))
    for s in (-1, 1):
        p.append(sphere('breast' + str(s), .062, (s * .065, -.08, 1.26), (1, .95, .9), P['jacket2']))
    p.append(sphere('shoulder', .14, (0, 0, 1.4), (1.5, .75, .55), P['jacket']))
    for s in (-1, 1):
        p.append(sphere('delt' + str(s), .068, (s * .165, 0, 1.39), (1, .95, 1), P['jacket2']))
    # áo khoác: cổ, nẹp, gấu, túi
    p.append(rbox('collar', (.19, .15, .06), (0, .01, 1.45), m=P['jacketDk'], bevel=.02, smooth=True))
    p.append(rbox('zip', (.014, .01, .34), (0, -.125, 1.16), m=P['metal'], bevel=.003))
    p.append(rbox('hem', (.3, .19, .05), (0, 0, .84), m=P['jacketDk'], bevel=.015, smooth=True))
    for s in (-1, 1):
        p.append(rbox('pocket', (.08, .015, .06), (s * .1, -.11, .93), (0, 0, s * .1), P['jacketDk'], .008, True))
    # áo trong: cổ chữ V nhỏ
    p.append(rbox('tee', (.055, .02, .05), (0, -.115, 1.35), m=P['shirt'], bevel=.008, smooth=True))
    # ---- quần jeans + bốt ----
    for s in (-1, 1):
        p.append(limb((s * .075, 0, .88), (s * .085, .005, .52), .075, .055, P['jeans'], 12, True, 'thigh'))
        p.append(sphere('knee', .055, (s * .085, .005, .5), (1, 1, 1), P['jeans2']))
        p.append(limb((s * .085, .005, .5), (s * .085, 0, .17), .055, .04, P['jeans'], 12, True, 'calf'))
        p.append(rbox('boot', (.1, .2, .13), (s * .085, -.03, .07), m=P['boots'], bevel=.03, smooth=True))
        p.append(rbox('foot', (.095, .11, .06), (s * .085, -.15, .04), m=P['boots'], bevel=.025, smooth=True))
        p.append(rbox('sole', (.105, .22, .022), (s * .085, -.055, .012), m=P['sole'], bevel=.01))
    # ---- tay ----
    # tay trái buông tự nhiên
    p.append(limb((-.17, 0, 1.38), (-.215, .015, 1.13), .05, .04, P['jacket'], 10, True, 'uarm'))
    p.append(sphere('elb', .039, (-.215, .015, 1.12), (1, 1, 1), P['jacket2']))
    p.append(limb((-.215, .015, 1.12), (-.245, -.03, .9), .039, .028, P['jacket'], 10, True, 'farm'))
    p.append(sphere('cuff', .03, (-.245, -.03, .9), (1, .9, .9), P['jacketDk'], 12, 8))
    p += hand(-1, (-.25, -.045, .875), -.2, P['skin'], P['skin2'], .4, .8)
    # tay phải cầm đèn pin
    p.append(limb((.17, 0, 1.38), (.215, -.12, 1.2), .05, .04, P['jacket'], 10, True, 'uarm'))
    p.append(sphere('elb2', .039, (.215, -.12, 1.19), (1, 1, 1), P['jacket2']))
    p.append(limb((.215, -.12, 1.19), (.2, -.33, 1.11), .039, .028, P['jacket'], 10, True, 'farm2'))
    p.append(sphere('cuff2', .03, (.2, -.345, 1.11), (1, .9, .9), P['jacketDk'], 12, 8))
    p += hand(1, (.2, -.36, 1.1), -.1, P['skin'], P['skin2'], .9, .8)
    # đèn pin
    p.append(limb((.2, -.44, 1.1), (.2, -.6, 1.1), .026, .03, P['metal'], 12, True, 'torch'))
    p.append(limb((.2, -.6, 1.1), (.2, -.64, 1.1), .042, .04, P['metal'], 12, True, 'head'))
    p.append(limb((.2, -.64, 1.1), (.2, -.655, 1.1), .036, .034, P['lens'], 12, True, 'lens'))
    p.append(rbox('grip', (.03, .06, .02), (.2, -.47, 1.08), m=P['boots'], bevel=.006, smooth=True))
    # ---- cổ + đầu ----
    p.append(limb((0, 0, 1.4), (0, -.008, 1.5), .042, .038, P['skin'], 10, True, 'neck'))
    p.append(sphere('head', .088, (0, -.012, 1.585), (.92, 1.0, 1.12), P['skin'], 20, 14))
    p.append(sphere('jawline', .062, (0, -.035, 1.54), (1, .95, .7), P['skin2'], 16, 10))
    p.append(sphere('nose', .014, (0, -.105, 1.575), (.8, 1.3, 1.0), P['skin2'], 10, 8))
    p.append(rbox('lips', (.032, .012, .012), (0, -.101, 1.545), m=P['lip'], bevel=.005, smooth=True))
    for s in (-1, 1):
        p.append(sphere('eyew' + str(s), .014, (s * .032, -.082, 1.6), (.9, .6, .8), P['white'], 10, 8))
        p.append(sphere('eye' + str(s), .0075, (s * .032, -.091, 1.6), (1, .7, 1), P['eye'], 8, 6))
        p.append(rbox('brow' + str(s), (.028, .012, .007), (s * .033, -.092, 1.625), (0, 0, -s * .12), P['hair'], .002, True))
        p.append(sphere('ear' + str(s), .015, (s * .082, 0, 1.58), (.6, 1, 1.1), P['skin2'], 10, 8))
    # tóc: mũ tóc + mái + tóc dài sau lưng + lọn
    p.append(sphere('haircap', .096, (0, .012, 1.6), (1.06, 1.0, 1.05), P['hair'], 20, 14))
    p.append(rbox('fringe', (.17, .022, .05), (0, -.088, 1.63), m=P['hair'], bevel=.012, smooth=True))
    p.append(sphere('hairback', .085, (0, .055, 1.47), (.95, .55, 1.5), P['hair']))
    for s in (-1, 1):
        p.append(limb((s * .07, .05, 1.57), (s * .088, .045, 1.34), .035, .022, P['hair2'], 8, True, 'strand'))
    p.append(limb((.02, .085, 1.5), (.03, .1, 1.25), .028, .015, P['hair2'], 8, True, 'strand'))
    return join(p, 'vy')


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


def export_glb(obj, path):
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True)
    print('EXPORTED', path)


goat_idle = build_goat('idle')
export_glb(goat_idle, os.path.join(MODELS, 'goatman.glb'))
render_turnaround(goat_idle, os.path.join(OUT, 'goat_idle.png'), 2.40, 512, 128, 1.20)
goat_reach = build_goat('reach')
render_turnaround(goat_reach, os.path.join(OUT, 'goat_reach.png'), 2.40, 512, 128, 1.20)
render_front(goat_idle, os.path.join(OUT, 'goat_front.png'), 2.4, 128, 256)
render_front(goat_reach, os.path.join(OUT, 'goat_front_reach.png'), 2.4, 128, 256)
for _o in (goat_idle, goat_reach):
    bpy.data.objects.remove(_o, do_unlink=True)

vy = build_vy()
export_glb(vy, os.path.join(MODELS, 'vy.glb'))
render_turnaround(vy, os.path.join(OUT, 'vy.png'), 1.95, 320, 80, 0.80)
render_front(vy, os.path.join(OUT, 'vy_front.png'), 1.95, 110, 220)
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
