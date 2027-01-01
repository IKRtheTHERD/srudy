"""Small modelling kit. Everything is authored in site coordinates: X right, Y up, Z towards the street, metres."""
import bpy, bmesh, json, math, os, random, numpy as np
from mathutils import Matrix, Vector, Euler
HERE = os.path.dirname(os.path.abspath(__file__))
DIM = json.load(open(HERE + '/dims.json')); MATS = json.load(open(HERE + '/mats.json'))
PI = math.pi
class Bucket:
    def __init__(s): s.V=[]; s.F=[]; s.U=[]; s.n=0
buckets = {}      # (group, material) -> Bucket.  group: L lightmapped, D detail (volume lit), P:name moving part
origin = {}; insts = []; lamps = []
_stack = [Matrix()]; _group = ['L']
class at:
    def __init__(s, x=0, y=0, z=0, ry=0, rx=0, rz=0, k=1): s.m = Matrix.Translation((x,y,z)) @ Euler((rx,ry,rz),'XYZ').to_matrix().to_4x4() @ Matrix.Scale(k,4)
    def __enter__(s): _stack.append(_stack[-1] @ s.m)
    def __exit__(s,*a): _stack.pop()
class group:
    def __init__(s, g): s.g=g
    def __enter__(s): _group.append(s.g)
    def __exit__(s,*a): _group.pop()
def detail(): return group('D')
class part:
    """A moving part: geometry is stored around its own origin"""
    def __init__(s, name, x=0,y=0,z=0): s.n=name; s.p=(x,y,z)
    def __enter__(s): origin[s.n]=tuple((_stack[-1]@Vector(s.p))); _group.append('P:'+s.n); _stack.append(Matrix())
    def __exit__(s,*a): _group.pop(); _stack.pop()
def mesh(mat, V, F, UV=None, m=None):
    b = buckets.setdefault((_group[-1], mat), Bucket()); M = _stack[-1] @ m if m is not None else _stack[-1]
    V = np.asarray(V,float); A = np.array(M); W = V@A[:3,:3].T + A[:3,3]
    flip = np.linalg.det(A[:3,:3]) < 0
    for f in F:
        f = list(f); p = V[f]
        if UV is None:
            n = np.cross(p[1]-p[0], p[2]-p[0]) if len(f)==3 else np.cross(p[2]-p[0], p[3%len(f)]-p[1]); k = int(np.argmax(np.abs(n)))
            ax = [i for i in range(3) if i != k]; ext = np.ptp(V,axis=0)
            if ext[ax[0]] > ext[ax[1]]*1.01: ax = ax[::-1]      # grain follows the long side
            uv = p[:,ax]
        else: uv = [UV[i] for i in f]
        uv = [tuple(x) for x in uv]
        if flip: f=f[::-1]; uv=uv[::-1]
        b.F.append([i+b.n for i in f]); b.U.extend(uv)
    b.V.append(W); b.n += len(V)
_cache = {}
def _rb(sx,sy,sz,r,seg):
    k=(round(sx,4),round(sy,4),round(sz,4),round(r,4),seg)
    if k not in _cache:
        bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
        for v in bm.verts: v.co=Vector((v.co.x*sx,v.co.y*sy,v.co.z*sz))
        if r>0: bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,min(sx,sy,sz)*.49),segments=seg,profile=.5,affect='EDGES',clamp_overlap=True)
        bm.verts.index_update(); _cache[k]=([tuple(v.co) for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces]); bm.free()
    return _cache[k]
def box(mat, size, pos=(0,0,0), r=.008, rot=None, seg=1):
    V,F=_rb(*size,r,seg); m=Matrix.Translation(pos)
    if rot: m = m @ Euler(rot,'XYZ').to_matrix().to_4x4()
    mesh(mat,V,F,m=m)
def span(mat, a, b, r=.008, seg=1): box(mat,[abs(b[i]-a[i]) for i in range(3)],[(a[i]+b[i])/2 for i in range(3)],r,seg=seg)
def quad(mat, pts, uv=None): mesh(mat,pts,[list(range(len(pts)))],uv)
def lathe(mat, prof, pos=(0,0,0), seg=24, rot=None, a0=0, a1=2*PI):
    full = abs(a1-a0-2*PI)<1e-6; n=seg if full else seg+1; V=[];F=[];UV=[];L=0
    for j,(r,y) in enumerate(prof):
        if j: L+=math.hypot(r-prof[j-1][0],y-prof[j-1][1])
        for i in range(n):
            a=a0+(a1-a0)*i/seg; V.append((math.cos(a)*r,y,math.sin(a)*r)); UV.append((i/seg*2*PI*max(p[0] for p in prof),L))
    for j in range(len(prof)-1):
        for i in range(seg):
            p=j*n+i;q=j*n+(i+1)%n; F.append((p,p+n,q+n,q))
    m=Matrix.Translation(pos)
    if rot: m=m@Euler(rot,'XYZ').to_matrix().to_4x4()
    mesh(mat,V,F,UV,m)
def cyl(mat, r, h, pos=(0,0,0), rot=None, seg=20, r2=None, b=.004):
    r2 = r if r2 is None else r2; b=min(b,h*.3,min(r,r2)*.4)
    lathe(mat,[(0.0001,-h/2),(r-b,-h/2),(r,-h/2+b),(r2,h/2-b),(r2-b,h/2),(0.0001,h/2)],pos,seg,rot)
def ball(mat, r, pos=(0,0,0), sc=(1,1,1), seg=20):
    n=seg//2; V=[];F=[];UV=[]
    for j in range(n+1):
        t=PI*j/n
        for i in range(seg+1): a=2*PI*i/seg; V.append((math.sin(t)*math.cos(a)*r*sc[0],-math.cos(t)*r*sc[1],math.sin(t)*math.sin(a)*r*sc[2])); UV.append((a*r,t*r))
    for j in range(n):
        for i in range(seg): p=j*(seg+1)+i; F.append((p,p+seg+1,p+seg+2,p+1))
    mesh(mat,V,F,UV,Matrix.Translation(pos))
def curve(pts, n=8, closed=False):
    P=[Vector(p) for p in pts]; out=[]; N=len(P); g=lambda i: P[i%N] if closed else P[max(0,min(N-1,i))]
    for i in range(N if closed else N-1):
        a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
        for k in range(n):
            t=k/n; out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return out
def tube(mat, pts, r, seg=10, closed=False, smooth=0, caps=True):
    P=curve(pts,smooth,closed) if smooth else [Vector(p) for p in pts]; N=len(P); V=[];F=[];UV=[]; L=0
    T=[((P[(i+1)%N] if closed or i<N-1 else P[i])-(P[i-1] if closed or i>0 else P[i])).normalized() for i in range(N)]
    up=Vector((0,1,0)) if abs(T[0].y)<.9 else Vector((1,0,0)); x=T[0].cross(up).normalized(); rr=r if callable(r) else (lambda t:r)
    for i in range(N):
        x=(x-T[i]*x.dot(T[i])).normalized(); y=T[i].cross(x)
        if i: L+=(P[i]-P[i-1]).length
        k=1.0
        if 0<i<N-1 or closed: k=1/max(.5,math.cos((P[i]-P[i-1]).angle(P[(i+1)%N]-P[i],0)/2))
        for s in range(seg): a=2*PI*s/seg; V.append(P[i]+(x*math.cos(a)+y*math.sin(a))*rr(i/max(1,N-1))*min(k,1.3)); UV.append((s/seg*2*PI*.05,L))
    for i in range(N if closed else N-1):
        for s in range(seg):
            a=i*seg+s;b=i*seg+(s+1)%seg;c=((i+1)%N)*seg+(s+1)%seg;d=((i+1)%N)*seg+s; F.append((a,b,c,d))
    if caps and not closed: F.append(tuple(range(seg))[::-1]); F.append(tuple((N-1)*seg+s for s in range(seg)))
    mesh(mat,V,F,UV)
def cushion(mat, size, pos=(0,0,0), rot=None, puff=.35, n=8, r=.06):
    """Upholstered block: rounded corners, domed faces and a slightly pinched edge"""
    sx,sy,sz=[s/2 for s in size]; V=[];F=[];UV=[]; idx={}
    def add(p,uv):
        k=tuple(round(c,5) for c in p)
        if k not in idx: idx[k]=len(V); V.append(p); UV.append(uv)
        return idx[k]
    R=min(r,sy*.95)
    def shape(u,v,w):
        q=np.array([u*sx,v*sy,w*sz]); c=np.clip(q,[-sx+R,-sy+R,-sz+R],[sx-R,sy-R,sz-R]); d=q-c; L=np.linalg.norm(d); q=c+d/L*R if L>1e-9 else q
        dome=(1-u*u)*(1-w*w); q[1]+=np.sign(v)*abs(v)*dome*puff*sy*.5; side=(1-v*v)
        q[0]+=np.sign(u)*(abs(u)>.99)*side*(1-w*w)*puff*.03; q[2]+=np.sign(w)*(abs(w)>.99)*side*(1-u*u)*puff*.03
        return tuple(q)
    g=np.sin(np.linspace(-PI/2,PI/2,n+1))
    for ax in range(3):
        for s in (-1,1):
            for i in range(n):
                for j in range(n):
                    f=[]
                    for a,b in ((i,j),(i+1,j),(i+1,j+1),(i,j+1)):
                        c=[0,0,0]; c[ax]=s; c[(ax+1)%3]=g[a]; c[(ax+2)%3]=g[b]; p=shape(*c); f.append(add(p,(p[0]+p[1],p[2]+p[1])))
                    if len(set(f))>2: F.append(f if s>0 else f[::-1])
    F=[list(dict.fromkeys(f)) for f in F]; m=Matrix.Translation(pos)
    if rot: m=m@Euler(rot,'XYZ').to_matrix().to_4x4()
    mesh(mat,V,F,UV,m)
def prop(name, x=0,y=0,z=0, ry=0, k=1, rx=0, rz=0):
    m=_stack[-1]@Matrix.Translation((x,y,z))@Euler((rx,ry,rz),'YXZ').to_matrix().to_4x4()@Matrix.Scale(k,4); insts.append((name,m))
def lamp(x,y,z,sx,sz,w,color=(1,.86,.68),down=True,kind='AREA'):
    p=_stack[-1]@Vector((x,y,z)); lamps.append((kind,tuple(p),sx,sz,w,color))
def led(x,y,z,sx,sz,w,color=(1,.90,.76),mat='led',h=.03):
    """Recessed linear light: visible strip plus the area lamp used for the bake"""
    with detail(): box(mat,(sx,h,sz),(x,y,z),r=.004)
    lamp(x,y-h/2-.01,z,sx,sz,w,color)
