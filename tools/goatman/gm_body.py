import numpy as np, math
from gm_core import *
from gm_head import paint, BASE

def rv(rng, n, a, b): return a + (b - a) * rng.random(n)

def build_body():
    parts = []
    rng = np.random.default_rng(42)

    # ------------------------------------------------------------ torso
    ys_c = [.93, .98, 1.04, 1.10, 1.16, 1.22, 1.30, 1.36, 1.42, 1.47, 1.51]
    w_c = [.118, .120, .112, .106, .124, .148, .172, .186, .196, .160, .085]
    d_c = [.080, .082, .078, .076, .090, .100, .110, .114, .110, .082, .055]
    z_c = [0, 0, -.005, 0, .01, .015, .02, .02, .015, 0, -.01]
    ny, K = 70, 44
    ys = np.linspace(.985, 1.51, ny); th = np.linspace(0, 2 * np.pi, K, endpoint=False)
    S = np.zeros((ny, K, 3))
    for i, y in enumerate(ys):
        w, d, zc = np.interp(y, ys_c, w_c), np.interp(y, ys_c, d_c), np.interp(y, ys_c, z_c)
        c, s = np.cos(th), np.sin(th)
        S[i, :, 0] = w * np.sign(c) * np.abs(c) ** (2 / 2.5)
        S[i, :, 2] = zc + d * np.sign(s) * np.abs(s) ** (2 / 2.5)
        S[i, :, 1] = y
    torso = loft(S, 'skin', cand=['hips', 'spine', 'chest'], sigma=.05)
    nv = ny * K
    P = torso.v[:nv].copy(); Nn = vertex_normals(torso.v, torso.f)[:nv]
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    front = smooth(-.15, .45, Nn[:, 2]); back = smooth(.5, .9, -Nn[:, 2])
    ph = (y + .55 * np.abs(x) - 1.20) / .052
    ribv = np.where((ph > 0) & (ph < 5.4), np.clip(np.sin(2 * np.pi * ph), 0, 1) ** 1.3, 0) * smooth(.025, .09, np.abs(x)) * (1 - smooth(.185, .21, np.abs(x)) * 0) * front
    D = .0 * ribv
    D += .007 * np.exp(-(x / .013) ** 2) * front * smooth(1.19, 1.24, y) * (1 - smooth(1.40, 1.44, y))     # sternum
    sp = np.clip(np.sin(2 * np.pi * (y - 1.0) / .05), 0, 1) ** 2
    D += .0
    D -= .008 * smooth(.03, .1, np.abs(x)) * smooth(1.04, 1.10, y) * (1 - smooth(1.14, 1.18, y)) * front       # hollow flanks
    # belly wound
    wd = ((x - .018) / .052) ** 2 + ((y - 1.12) / .075) ** 2
    wound = np.exp(-wd ** 1.4) * (Nn[:, 2] > .15)
    D -= .055 * wound
    nse = fbm(P, 7, 38, 3); D += .003 * (nse - .5)
    P = P + Nn * D[:, None]
    torso.v[:nv] = P
    grime = fbm(P, 13, 12, 3); big = fbm(P * [1, 1.2, 1], 17, 5, 2)
    col = np.array([.50, .44, .37]) * (1 - .50 * grime[:, None]) * (1 - .22 * big[:, None] * np.array([.1, .45, .8]))
    col = col
    col = col * (1 - .22 * (D < -.003)[:, None])
    # dried blood patches + runs
    blood = smooth(.62, .74, fbm(P, 5, 9, 2)) * .85
    for xs, y0, ln in ((-.06, 1.30, .35), (.09, 1.38, .5), (.03, 1.1, .5), (-.04, 1.05, .45), (-.09, 1.2, .3)):
        blood = np.maximum(blood, np.exp(-((x - xs) / .006) ** 2) * (y < y0) * (y > y0 - ln) * front)
    col = col * (1 - blood[:, None]) + blood[:, None] * np.array([.30, .035, .04])
    fl = smooth(.665, .70, fbm(P * [1.2, 1, 1.2], 61, 7, 2)) * (np.abs(D) < .02)
    col = col * (1 - fl[:, None] * .9) + fl[:, None] * .9 * np.array([.42, .11, .12]) * (.7 + .5 * grime[:, None])
    wc = smooth(.05, .5, wound)[:, None]
    col = col * (1 - wc) + wc * np.array([.22, .03, .04])
    rimw = (np.exp(-wd ** 1.4) > .02) * (np.exp(-wd ** 1.4) < .35)
    col = col * (1 - .6 * rimw[:, None]) + .6 * rimw[:, None] * np.array([.55, .17, .17])
    cc = np.vstack([col, np.tile(col.mean(0), (len(torso.v) - nv, 1))])
    torso.c = np.clip(cc / BASE['skin'], 0, 1); parts.append(torso)


    # ribs as real bone arcs, vertebrae along the back
    def tor(y):
        return np.interp(y, ys_c, w_c), np.interp(y, ys_c, d_c), np.interp(y, ys_c, z_c)
    for sx in (-1, 1):
        for i in range(8):
            y0 = 1.415 - i * .040
            w, d, zc = tor(y0)
            pts = []
            for a in np.linspace(-1.35, 1.25, 14):
                cx, sy = math.cos(a), math.sin(a)
                x_ = sx * (w + .004) * abs(cx) ** .85 * (1 if cx >= 0 else 1) * (0.55 + .45 * abs(cx))
                x_ = sx * (w + .004) * (abs(cx) ** .8)
                z_ = zc + (d + .004) * np.sign(sy) * abs(sy) ** .8
                yy = y0 - .05 * smooth(-.3, 1.2, a) + .012 * math.sin(a * 1.4)
                pts.append([x_, yy, z_])
            pts = np.array(pts); pts[:, 0] = np.where(np.abs(pts[:, 0]) < .012, sx * .012, pts[:, 0])
            fr_end = smooth(.5, 1.0, np.linspace(0, 1, 14))
            rr = .0075 * (1 - .35 * fr_end)
            rib = tube(catmull(pts, 2), np.interp(np.linspace(0, 1, len(catmull(pts, 2))), [0, 1], [.0085, .0055]), sides=5, mat='bone', cand=['spine', 'chest'], sigma=.04)
            cr = np.array([.72, .66, .52]) * (.75 + .3 * rng.random())
            paint(rib, np.tile(cr, (len(rib.v), 1)) * (1 - .35 * (rng.random() < .3) * np.array([0, .7, .7])))
            parts.append(rib)
    for i, y0 in enumerate(np.linspace(1.0, 1.46, 11)):
        w, d, zc = tor(y0)
        v = sphere([0, y0, zc - d - .002], [.014, .017, .013], 7, 5, 'bone', cand=['hips', 'spine', 'chest'], sigma=.05)
        paint(v, np.tile(np.array([.70, .64, .50]) * (.8 + .25 * rng.random()), (len(v.v), 1))); parts.append(v)

    # exposed intestines
    for k, (sx, L, sag) in enumerate(((.01, .30, .05), (.04, .22, -.04), (-.02, .18, .03))):
        pts = [[sx, 1.13, .075], [sx + .02, 1.09, .12], [sx + sag, 1.0, .125], [sx + sag * 1.3, .90 - L * .3, .11], [sx + sag * 1.2, .82 - L * .4, .09]]
        path = catmull(pts, 7); n = len(path)
        r = np.full(n, .0145) * (1 - .5 * np.linspace(0, 1, n) ** 3)
        g = tube(path, r, sides=8, mat='gut', cand=['hips', 'spine'], sigma=.05, ridge=lambda i, t: 1 + .22 * np.sin(i * 1.3))
        paint(g, np.tile(np.array([.55, .2, .23]) * (.8 + .3 * k / 2), (len(g.v), 1)))
        parts.append(g)
    wet = sphere([.02, 1.12, .045], [.045, .055, .02], 10, 8, 'gore2', cand=['spine'], sigma=.05)
    paint(wet, np.tile(np.array([.2, .02, .03]), (len(wet.v), 1))); parts.append(wet)

    # shoulders / hunched trapezius
    for sx in (-1, 1):
        pass

    # ------------------------------------------------------------ neck
    npath = catmull([[0, 1.45, 0], [0, 1.55, .025], [0, 1.65, .06], [0, 1.74, .09]], 8)
    n = len(npath); rr = np.interp(np.linspace(0, 1, n), [0, .5, 1], [.058, .042, .046])
    neck = tube(npath, rr, rr * .92, sides=14, mat='skin', cand=['chest', 'neck', 'head'], sigma=.04, cap0=False,
                ridge=lambda i, t: 1 + .05 * np.sin(t * 3 + i * .3))
    cn = np.array([.46, .41, .34]) * (1 - .35 * fbm(neck.v, 12, 14, 3))[:, None]
    # tendons + dried blood on the throat
    fr = smooth(.3, 1, (neck.v[:, 2] - .03) * 20)
    cn = cn * (1 - .5 * (np.abs(neck.v[:, 0]) < .012)[:, None] * 0)
    cn = cn * (1 - .6 * smooth(.62, .75, fbm(neck.v, 23, 12, 2))[:, None]) + .6 * smooth(.62, .75, fbm(neck.v, 23, 12, 2))[:, None] * np.array([.3, .04, .04])
    paint(neck, cn); parts.append(neck)

    # ------------------------------------------------------------ arms
    for sx in (-1, 1):
        s = 'LR'[sx > 0]
        sh = np.array([sx * .20, 1.455, 0.]); shi = np.array([sx * .165, 1.445, -.005]); el = np.array([sx * .26, 1.22, .03]); wr = np.array([sx * .29, .96, .07])
        ua = catmull([shi, sh + [sx * .012, -.04, 0], (sh + el) / 2 + [sx * .014, 0, -.005], el], 5)
        ra = np.interp(np.linspace(0, 1, len(ua)), [0, .25, 1], [.050, .047, .033])
        upper = tube(ua, ra, ra * .95, sides=10, mat='skin', cand=['chest', 'shoulder' + s, 'forearm' + s], sigma=.03,
                     ridge=lambda i, t: 1 + .05 * np.sin(t * 2 + i))
        paint(upper, np.array([.42, .37, .31]) * (1 - .4 * fbm(upper.v, 31, 16, 3))[:, None]); parts.append(upper)
        fa = catmull([el, (el + wr) / 2 + [sx * .008, 0, .018], wr], 8)
        rf = np.interp(np.linspace(0, 1, len(fa)), [0, .3, 1], [.034, .036, .021])
        fore = tube(fa, rf, rf * .9, sides=10, mat='skin', cand=['shoulder' + s, 'forearm' + s, 'hand' + s], sigma=.03,
                    ridge=lambda i, t: 1 + .06 * np.sin(t * 2 + i * .5))
        cf = np.array([.40, .35, .29]) * (1 - .45 * fbm(fore.v, 33, 16, 3))[:, None]
        bl = smooth(.58, .72, fbm(fore.v, 34, 10, 2))[:, None]
        cf = cf * (1 - bl) + bl * np.array([.3, .04, .04]); paint(fore, cf); parts.append(fore)
        sp_k = cone_tooth(el + [sx * .012, .0, -.025], el + [sx * .022, .035, -.115], .016, .013, 'bone', bone='forearm' + s)
        paint(sp_k, np.tile(np.array([.72, .66, .52]), (len(sp_k.v), 1))); parts.append(sp_k)
        # hand
        palm = sphere(wr + [0, -.03, .005], [.034, .05, .016], 10, 8, 'skinDk', bone='hand' + s)
        paint(palm, np.array([.62, .57, .48]) * (1 - .3 * fbm(palm.v, 5, 20, 2))[:, None]); parts.append(palm)
        for fi, (dx, dz, ln, kc) in enumerate([(-.020, .0, .30, .5), (-.007, .004, .34, .8), (.008, .004, .33, .7), (.021, .0, .28, .3), (sx * .036 * -1, .012, .17, 1.4)]):
            thumb = fi == 4
            b0 = wr + np.array([dx if not thumb else sx * -.03, -.075 if not thumb else -.03, dz])
            sgn = 1
            pts = [b0, b0 + [dx * .15, -ln * .36, .01 + .015 * kc], b0 + [dx * .25, -ln * .68, .05 * kc], b0 + [dx * .3, -ln * .92, .105 * kc + .02], b0 + [dx * .3, -ln, .13 * kc + .04]]
            pp = catmull(pts, 4)
            rad = np.interp(np.linspace(0, 1, len(pp)), [0, .3, 1], [.0105, .0075, .0042])
            fg = tube(pp, rad, rad * .9, sides=6, mat='boneDk', bone='hand' + s,
                      ridge=lambda i, t: 1 + .2 * np.where((i % 4) == 0, 1, 0))
            paint(fg, np.array([.74, .68, .54]) * (.85 + .25 * rng.random()))
            parts.append(fg)
            tip = pp[-1]; dirv = norm(pp[-1] - pp[-3])
            cl = cone_tooth(tip, tip + dirv * .042 + [0, 0, .014], .0058, .0046, 'claw', bone='hand' + s)
            paint(cl, np.tile(np.array([.10, .08, .06]), (len(cl.v), 1))); parts.append(cl)

    # ------------------------------------------------------------ legs
    for sx in (-1, 1):
        s = 'LR'[sx > 0]
        hip = np.array([sx * .09, 1.02, -.02]); kn = np.array([sx * .12, .66, .07]); hk = np.array([sx * .13, .34, -.055]); fet = np.array([sx * .13, .075, .07])
        tp = catmull([hip + [0, .04, 0], (hip + kn) / 2 + [sx * .01, 0, .03], kn], 8)
        rt = np.interp(np.linspace(0, 1, len(tp)), [0, .4, 1], [.080, .068, .042])
        thigh = tube(tp, rt, rt * 1.05, sides=12, mat='skin', cand=['hips', 'thigh' + s, 'shin' + s], sigma=.04)
        paint(thigh, np.array([.36, .31, .26]) * (1 - .4 * fbm(thigh.v, 41, 14, 3))[:, None]); parts.append(thigh)
        sp_ = catmull([kn, (kn + hk) / 2 + [0, 0, .008], hk], 8)
        rs = np.interp(np.linspace(0, 1, len(sp_)), [0, .5, 1], [.044, .032, .027])
        shin = tube(sp_, rs, rs * .95, sides=10, mat='skin', cand=['thigh' + s, 'shin' + s, 'foot' + s], sigma=.03)
        cs = np.array([.34, .30, .25]) * (1 - .45 * fbm(shin.v, 43, 16, 3))[:, None]
        bl = smooth(.6, .72, fbm(shin.v, 44, 9, 2))[:, None]; cs = cs * (1 - bl) + bl * np.array([.28, .04, .04]); paint(shin, cs); parts.append(shin)
        mp = catmull([hk, (hk + fet) / 2 + [0, 0, -.012], fet], 7)
        rm = np.interp(np.linspace(0, 1, len(mp)), [0, 1], [.028, .018])
        meta = tube(mp, rm, rm * .9, sides=8, mat='boneDk', cand=['shin' + s, 'foot' + s], sigma=.03)
        paint(meta, np.array([.58, .52, .40]) * (1 - .4 * fbm(meta.v, 45, 22, 2))[:, None]); parts.append(meta)
        hock = sphere(hk + [0, .01, -.022], [.022, .045, .026], 10, 8, 'boneDk', cand=['shin' + s, 'foot' + s], sigma=.03)
        paint(hock, np.array([.68, .62, .48]) * (1 - .3 * fbm(hock.v, 6, 20, 2))[:, None]); parts.append(hock)
        for hx in (-1, 1):
            base = fet + [hx * .011, 0, 0]
            hoof = cone_tooth(base + [0, .006, 0], base + [hx * .006, -.07, .045], .0135, .015, 'claw', bone='foot' + s)
            paint(hoof, np.tile(np.array([.12, .10, .08]), (len(hoof.v), 1))); parts.append(hoof)
        # shaggy fur on the thigh and upper shin
        for i in range(130):
            u = rng.random(); a = rng.random() * 2 * np.pi
            c0 = hip + (kn - hip) * u * .95 + np.array([math.cos(a) * rt[int(u * (len(rt) - 1))] * 1.02, 0, math.sin(a) * rt[int(u * (len(rt) - 1))] * 1.02])
            out = norm(np.array([math.cos(a), 0, math.sin(a)]))
            L = rv(rng, 1, .10, .22)[0]
            p0 = c0; p1 = c0 + out * .02 + [0, -L * .5, 0]; p2 = c0 + out * .035 + [0, -L, 0]
            f = card_strip(catmull([p0, p1, p2], 3), .03 + .015 * rng.random(), .006, mat='hide', cand=['hips', 'thigh' + s, 'shin' + s], sigma=.04, face=out, ragged=.01, seed=i)
            paint(f, np.tile(np.array([.13, .10, .07]) * (.55 + .9 * rng.random()), (len(f.v), 1))); parts.append(f)
        for i in range(22):
            a = rng.random() * 2 * np.pi; c0 = kn + [math.cos(a) * .04, .02 * rng.random(), math.sin(a) * .04]
            out = norm(np.array([math.cos(a), 0, math.sin(a)])); L = rv(rng, 1, .06, .12)[0]
            f = card_strip(catmull([c0, c0 + out * .02 + [0, -L * .5, 0], c0 + out * .03 + [0, -L, 0]], 3), .024, .005, mat='hide', cand=['thigh' + s, 'shin' + s], sigma=.04, face=out, seed=100 + i)
            paint(f, np.tile(np.array([.12, .09, .06]) * (.55 + .9 * rng.random()), (len(f.v), 1))); parts.append(f)

    # ------------------------------------------------------------ mane + rags + belt
    for i in range(95):
        u = rng.random(); a = np.pi * (.5 + rng.random() * 1.0) + np.pi * 0.0       # back half of the neck / shoulders
        yy = 1.43 + u * .25; r = .06 + .02 * (1 - u)
        zc = 0.0 + .09 * u
        c0 = np.array([math.cos(a) * r * 1.0, yy, zc + math.sin(a) * r * .9 - .01])
        out = norm(np.array([math.cos(a), .3, math.sin(a)])); L = rv(rng, 1, .10, .20)[0] * (1.0 - .35 * u)
        p1 = c0 + out * .03 + [0, -L * .5, -.01]; p2 = c0 + out * .05 + [0, -L, -.02]
        f = card_strip(catmull([c0, p1, p2], 3), .035, .006, mat='hide', cand=['chest', 'neck'], sigma=.05, face=out, ragged=.012, seed=300 + i)
        paint(f, np.tile(np.array([.15, .11, .07]) * (.55 + .9 * rng.random()), (len(f.v), 1))); parts.append(f)
    for i in range(26):                                                                # chest tuft
        a = rng.random() * 2 - 1; c0 = np.array([a * .11, 1.44 - rng.random() * .05, .09])
        L = rv(rng, 1, .06, .13)[0]
        f = card_strip(catmull([c0, c0 + [a * .02, -L * .5, .03], c0 + [a * .035, -L, .035]], 3), .03, .005, mat='hide', cand=['chest', 'neck'], sigma=.05, face=[0, 0, 1], seed=500 + i)
        paint(f, np.tile(np.array([.14, .10, .07]) * (.6 + .8 * rng.random()), (len(f.v), 1))); parts.append(f)
    def hipring(a, grow=.028, y=1.045):
        w = np.interp(y, ys_c, w_c) + grow; d = np.interp(y, ys_c, d_c) + grow
        return np.array([math.cos(a) * w, y, math.sin(a) * d])
    belt = tube(catmull([hipring(a, .012) for a in np.linspace(0, 2 * np.pi, 21)], 3), .014, .010, sides=6, mat='hide2', cand=['hips', 'spine'], sigma=.05, cap0=False, cap1=False)
    paint(belt, np.tile(np.array([.14, .10, .07]), (len(belt.v), 1))); parts.append(belt)
    for layer, (n_, grow, y0, Lr) in enumerate(((26, .03, 1.045, (.16, .40)), (22, .052, 1.0, (.10, .30)))):
        for i in range(n_):
            a = i / n_ * 2 * np.pi + rng.random() * .12
            c0 = hipring(a, grow, y0); out = norm(np.array([math.cos(a), 0, math.sin(a)]))
            L = rv(rng, 1, *Lr)[0]
            pth = catmull([c0, c0 + out * (.02 + .02 * layer) + [rng.normal(0, .008), -L * .5, 0], c0 + out * (.035 + .03 * layer) + [rng.normal(0, .02), -L, 0]], 4)
            f = card_strip(pth, .05 - .01 * layer, .03, mat='hide2', cand=['hips', 'thighL', 'thighR'], sigma=.05, face=out, ragged=.05, seed=700 + i + layer * 50)
            base_c = np.array([.17, .12, .085]) * (.55 + .8 * rng.random())
            paint(f, np.tile(base_c, (len(f.v), 1)))
            hem = smooth(.5, 1.0, np.repeat(np.linspace(0, 1, len(pth)), 2))
            if rng.random() < .35:
                f.c = np.clip(f.c * (1 - .7 * hem[:, None]) + hem[:, None] * .7 * np.array([.22, .02, .03]) / BASE['hide2'], 0, 1)
            parts.append(f)
    return parts
