"""Procedural mesh toolkit: tubes, lofts, spheres, fur cards, noise, auto-skinning, GLB writer."""
import numpy as np, json, struct, math

# ---------------------------------------------------------------- noise
def _hash(ix, iy, iz, seed):
    n = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n = n ^ (n >> 16)
    return (n & 0xFFFF) / 65535.0

def vnoise(p, seed=1, freq=1.0):
    """Trilinear value noise in [0,1] for points p (N,3)."""
    p = np.asarray(p, float) * freq
    i = np.floor(p).astype(np.int64); f = p - i
    f = f * f * (3 - 2 * f)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                h = _hash(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz, seed)
                w = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                out = out + h * w
    return out

def fbm(p, seed=1, freq=4.0, oct=3):
    a, s, t = 1.0, 0.0, 0.0
    for o in range(oct):
        s += a * vnoise(p, seed + o * 17, freq * (2 ** o)); t += a; a *= .5
    return s / t

def norm(v):
    v = np.asarray(v, float); n = np.linalg.norm(v, axis=-1, keepdims=True); return v / np.maximum(n, 1e-9)

def hexc(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

# ---------------------------------------------------------------- part
class Part:
    def __init__(self, v, f, mat, color=None, bone=None, cand=None, sigma=.04, double=False, name=''):
        self.v = np.asarray(v, float); self.f = np.asarray(f, np.int64)
        self.mat = mat; self.name = name
        self.c = np.ones((len(self.v), 3)) if color is None else (np.tile(hexc(color), (len(self.v), 1)) if isinstance(color, str) else np.asarray(color, float))
        self.bone = bone; self.cand = cand; self.sigma = sigma
        if double:
            self.f = np.concatenate([self.f, self.f[:, ::-1]])

def orient_outward(part, center=None):
    """Flip winding so face normals point away from the part's centre (for closed blobs)."""
    v, f = part.v, part.f
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    ctr = v[f].mean(1)
    c0 = v.mean(0) if center is None else center
    if (n * (ctr - c0)).sum() < 0: part.f = f[:, ::-1].copy()
    return part

# ---------------------------------------------------------------- grids
def grid_faces(nr, nk, closed_k=True):
    """Faces for a (nr rings x nk around) vertex grid, indexed ring*nk+k."""
    f = []
    kk = nk if closed_k else nk - 1
    for i in range(nr - 1):
        for k in range(kk):
            a = i * nk + k; b = i * nk + (k + 1) % nk; c = (i + 1) * nk + k; d = (i + 1) * nk + (k + 1) % nk
            f += [[a, c, b], [b, c, d]]
    return np.array(f)

def cap_faces(ring_start, nk, center_idx, flip=False):
    f = []
    for k in range(nk):
        a = ring_start + k; b = ring_start + (k + 1) % nk
        f.append([center_idx, b, a] if flip else [center_idx, a, b])
    return np.array(f)

def frames(path):
    path = np.asarray(path, float); n = len(path)
    T = np.zeros_like(path)
    T[1:-1] = path[2:] - path[:-2]; T[0] = path[1] - path[0]; T[-1] = path[-1] - path[-2]
    T = norm(T)
    ref = np.array([0, 1, 0.]) if abs(T[0][1]) < .9 else np.array([1, 0, 0.])
    N = np.zeros_like(path); B = np.zeros_like(path)
    N[0] = norm(np.cross(ref, T[0]))
    for i in range(1, n):
        x = N[i - 1] - T[i] * np.dot(N[i - 1], T[i]); N[i] = norm(x)
    B = np.cross(T, N)
    return T, N, B

def catmull(pts, n=40, alpha=.5):
    pts = np.asarray(pts, float)
    P = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    out = []
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for t in np.linspace(0, 1, n, endpoint=False):
            t2, t3 = t * t, t * t * t
            out.append(.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
    out.append(pts[-1]); return np.array(out)

def tube(path, rx, ry=None, sides=10, mat='skin', color=None, cap0=True, cap1=True, twist=0.0, ridge=None, **kw):
    """Sweep an elliptical section along path. rx/ry scalar or per-point arrays. ridge(i,theta)->radius multiplier."""
    path = np.asarray(path, float); n = len(path)
    rx = np.broadcast_to(np.asarray(rx, float), (n,)).copy()
    ry = rx.copy() if ry is None else np.broadcast_to(np.asarray(ry, float), (n,)).copy()
    T, N, B = frames(path)
    th = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    V = []
    for i in range(n):
        a = th + twist * i / max(1, n - 1)
        m = np.ones(sides) if ridge is None else ridge(i, th)
        V.append(path[i] + N[i] * (rx[i] * m * np.cos(a))[:, None] + B[i] * (ry[i] * m * np.sin(a))[:, None])
    V = np.array(V).reshape(-1, 3)
    F = [grid_faces(n, sides)]
    verts = [V]
    if cap0:
        verts.append(path[:1] - T[:1] * 0.0); F.append(cap_faces(0, sides, len(V) + sum(len(x) for x in verts[1:]) - 1, flip=True))
    if cap1:
        idx = sum(len(x) for x in verts); verts.append(path[-1:]); F.append(cap_faces((n - 1) * sides, sides, idx))
    V = np.vstack(verts); F = np.vstack(F)
    p = Part(V, F, mat, color, **kw); p.n_rings = n; p.sides = sides
    orient_outward(p, path.mean(0)); p.ring_axis = (T, N, B, path)
    return p

def loft(sections, mat='skin', color=None, cap0=True, cap1=True, **kw):
    """sections: array (nr, nk, 3) closed rings."""
    S = np.asarray(sections, float); nr, nk, _ = S.shape
    V = S.reshape(-1, 3); F = [grid_faces(nr, nk)]; verts = [V]
    if cap0:
        verts.append(S[0].mean(0, keepdims=True)); F.append(cap_faces(0, nk, sum(len(x) for x in verts) - 1, flip=True))
    if cap1:
        verts.append(S[-1].mean(0, keepdims=True)); F.append(cap_faces((nr - 1) * nk, nk, sum(len(x) for x in verts) - 1))
    V = np.vstack(verts); F = np.vstack(F)
    p = Part(V, F, mat, color, **kw); p.nr = nr; p.nk = nk
    orient_outward(p, S.reshape(-1, 3).mean(0)); return p

def sphere(center, r, nu=14, nv=9, mat='skin', color=None, squash=(1, 1, 1), disp=None, **kw):
    center = np.asarray(center, float); r = np.broadcast_to(np.asarray(r, float), (3,)) if np.ndim(r) else np.array([r] * 3)
    V = []
    for j in range(nv + 1):
        ph = np.pi * j / nv
        for i in range(nu):
            th = 2 * np.pi * i / nu
            V.append([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)])
    V = np.array(V)
    P = center + V * r * np.asarray(squash)
    if disp is not None: P = P + V * disp(P)[:, None]
    F = grid_faces(nv + 1, nu)
    p = Part(P, F, mat, color, **kw); orient_outward(p, center); return p

def cone_tooth(base, tip, w, d, mat='bone', color=None, **kw):
    """4-sided tapered tooth from base to tip."""
    base = np.asarray(base, float); tip = np.asarray(tip, float)
    a = norm(tip - base); ref = np.array([1, 0, 0.]) if abs(a[0]) < .9 else np.array([0, 1, 0.])
    n = norm(np.cross(a, ref)); b = np.cross(a, n)
    ring0 = [base + n * w + b * 0, base + b * d, base - n * w, base - b * d]
    ring1 = [tip + n * w * .85 + b * 0, tip + b * d * .8, tip - n * w * .85, tip - b * d * .8]
    V = np.array(ring0 + ring1 + [tip + a * 0.0])
    F = [[0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7], [4, 5, 6], [4, 6, 7], [0, 3, 2], [0, 2, 1]]
    p = Part(V[:8], F, mat, color, **kw); orient_outward(p); return p

def card_strip(path, w0, w1, mat='hide', color=None, ragged=0.0, seed=1, face=None, **kw):
    """Flat tapered ribbon along path (double-sided). Good for fur tufts, rags, hair."""
    path = np.asarray(path, float); n = len(path)
    T, N, B = frames(path)
    side = N if face is None else norm(np.cross(T, np.asarray(face, float)))
    ws = np.linspace(w0, w1, n)
    rng = np.random.default_rng(seed)
    L = path + side * ws[:, None] * .5; R = path - side * ws[:, None] * .5
    if ragged: L[-1] += T[-1] * ragged * rng.random(); R[-1] -= T[-1] * ragged * rng.random()
    V = np.vstack([L, R]); F = []
    for i in range(n - 1):
        a, b, c, d = i, i + 1, n + i, n + i + 1
        F += [[a, b, c], [b, d, c]]
    p = Part(V, F, mat, color, double=True, **kw); return p

# ---------------------------------------------------------------- skinning + export
def segdist(P, a, b):
    a = np.asarray(a, float); b = np.asarray(b, float); ab = b - a
    t = np.clip(((P - a) @ ab) / max(ab @ ab, 1e-9), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)

def weights_for(part, segs, jindex):
    """segs: {bonename: (a,b)} bone segments in bind space. Returns (J(N,4) uint8, W(N,4) float)."""
    N = len(part.v)
    if part.bone is not None:
        J = np.zeros((N, 4), np.uint8); W = np.zeros((N, 4), np.float32)
        J[:, 0] = jindex[part.bone]; W[:, 0] = 1; return J, W
    names = part.cand
    D = np.stack([segdist(part.v, *segs[n]) for n in names], 1)
    s = part.sigma
    Wt = np.exp(-(D - D.min(1, keepdims=True)) ** 2 / (2 * s * s))
    order = np.argsort(-Wt, 1)[:, :4]
    J = np.zeros((N, 4), np.uint8); W = np.zeros((N, 4), np.float32)
    for k in range(min(4, len(names))):
        J[:, k] = [jindex[names[o]] for o in order[:, k]]; W[:, k] = np.take_along_axis(Wt, order[:, k:k + 1], 1)[:, 0]
    W = W / np.maximum(W.sum(1, keepdims=True), 1e-9)
    return J, W

def vertex_normals(v, f):
    fn = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    n = np.zeros_like(v)
    for k in range(3): np.add.at(n, f[:, k], fn)
    return norm(n)

class Buf:
    def __init__(self): self.data = bytearray(); self.views = []; self.accs = []
    def add(self, arr, type_, comp, target=None, minmax=False, normalized=False):
        arr = np.ascontiguousarray(arr)
        while len(self.data) % 4: self.data.append(0)
        off = len(self.data); self.data += arr.tobytes()
        bv = {'buffer': 0, 'byteOffset': off, 'byteLength': arr.nbytes}
        if target: bv['target'] = target
        self.views.append(bv)
        a = {'bufferView': len(self.views) - 1, 'componentType': comp, 'count': int(len(arr)), 'type': type_}
        if normalized: a['normalized'] = True
        if minmax:
            a['min'] = [float(x) for x in np.atleast_1d(arr.min(0))]; a['max'] = [float(x) for x in np.atleast_1d(arr.max(0))]
        self.accs.append(a); return len(self.accs) - 1

def write_glb(path, gltf, buf):
    gltf = dict(gltf); gltf['bufferViews'] = buf.views; gltf['accessors'] = buf.accs
    while len(buf.data) % 4: buf.data.append(0)
    gltf['buffers'] = [{'byteLength': len(buf.data)}]
    js = json.dumps(gltf, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    total = 12 + 8 + len(js) + 8 + len(buf.data)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(buf.data), 0x004E4942)); f.write(bytes(buf.data))
