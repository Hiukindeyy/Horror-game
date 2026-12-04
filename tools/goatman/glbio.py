import struct,json,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT2':4,'MAT3':9,'MAT4':16}
def load(path):
    d=open(path,'rb').read(); l=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+l])
    off=20+l; bl=struct.unpack('<I',d[off:off+4])[0]; b=d[off+8:off+8+bl]; return j,b
def acc(j,b,i):
    a=j['accessors'][i]; bv=j['bufferViews'][a['bufferView']]; n=NC[a['type']]; dt=CT[a['componentType']]
    o=bv.get('byteOffset',0)+a.get('byteOffset',0); st=bv.get('byteStride')
    if st and st!=n*np.dtype(dt).itemsize:
        raw=np.frombuffer(b,np.uint8,count=a['count']*st,offset=o).reshape(a['count'],st)[:,:n*np.dtype(dt).itemsize].copy()
        return raw.view(dt).reshape(a['count'],n)
    return np.frombuffer(b,dt,count=a['count']*n,offset=o).reshape(a['count'],n).copy()
def quat2m(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def local(n):
    M=np.eye(4)
    if 'matrix' in n: return np.array(n['matrix']).reshape(4,4).T
    M[:3,:3]=quat2m(n.get('rotation',[0,0,0,1]))*np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0]); return M
def worlds(j):
    nodes=j['nodes']; par={}
    for i,n in enumerate(nodes):
        for c in n.get('children',[]): par[c]=i
    out={}
    def w(i):
        if i in out: return out[i]
        M=local(nodes[i]); out[i]=(w(par[i])@M) if i in par else M; return out[i]
    for i in range(len(nodes)): w(i)
    return out,par
