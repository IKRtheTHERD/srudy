"""Palms, trees, kerbs, street lamps and vehicles around the plot. Exported as props (instanced) and one static mesh."""
from kit import *
def palm(h=5.2):
    """Washingtonia-type fan palm as in the photographs"""
    prof=[]; n=26
    for i in range(n+1): y=h*i/n; prof.append((.23+.10*math.exp(-y*2.2)+(.022 if i%2 else 0)-.03*y/h,y))
    lathe('bark',prof,(0,0,0),14)
    lathe('thatch',[(.22,h-1.5),(.40,h-1.2),(.46,h-.5),(.30,h-.1),(.1,h)],(0,0,0),14)
    rnd=random.Random(3)
    for k in range(46):
        el=1.25-1.95*((k+.5)/46)**.9; az=k*2.39996; L=.95+.25*rnd.random(); R=.95+.2*rnd.random()
        d=Vector((math.cos(az)*math.cos(el),math.sin(el),math.sin(az)*math.cos(el))); o=Vector((0,h-.06,0)); tip=o+d*L+Vector((0,-.10*L*math.cos(el),0)); tube('palmstem',[o,(o+tip)/2+Vector((0,.05,0)),tip],.016,5)
        side=d.cross(Vector((0,1,0))).normalized(); up=side.cross(d).normalized(); m=15
        for j in range(m):
            a=(j/(m-1)-.5)*3.9; q=(d*math.cos(a)+side*math.sin(a)); q=(q+up*(.10*abs(math.sin(a)))).normalized(); w=q.cross(up).normalized()*.036; mid=tip+q*R*.6+up*.03; end=tip+q*R*(1-.12*abs(a))-Vector((0,.20,0)); 
            mesh('palm',[tip,mid-w,end,mid+w],[(0,1,2,3)],[(0,0),(1,0),(1,1),(0,1)]); mesh('palm',[tip,mid-w,end,mid+w],[(3,2,1,0)],[(0,0),(1,0),(1,1),(0,1)])
def tree(seed=1,h=5.4,w=2.0):
    """Street tree: branching trunk and textured leaf sprays with rounded normals"""
    rnd=random.Random(seed); tips=[]
    def br(p,d,l,r,n):
        q=p+d*l; tube('bark',[p,(p+q)/2+Vector((rnd.uniform(-.05,.05),0,rnd.uniform(-.05,.05)))*l,q],r,6)
        if n==0: tips.append(q); return
        for k in range(3): a=rnd.random()*6.28; e=(d+Vector((math.cos(a),rnd.uniform(-.05,.4),math.sin(a)))*.72).normalized(); br(q,e,l*.66,r*.6,n-1)
    br(Vector((0,0,0)),Vector((.02,1,0)).normalized(),h*.36,.10,3)
    for t in tips:
        for k in range(8):
            c=t+Vector((rnd.gauss(0,.30),rnd.gauss(.05,.26),rnd.gauss(0,.30))); s=rnd.uniform(.30,.52); e=Euler((rnd.uniform(-1,1),rnd.random()*6.28,rnd.uniform(-.8,.8))).to_matrix(); a,b=e@Vector((s,0,0)),e@Vector((0,s,0))
            V=[c-a-b,c+a-b,c+a+b,c-a+b]; mesh('leaf',V,[(0,1,2,3)],[(0,0),(1,0),(1,1),(0,1)])
def lamp():
    cyl('iron',.11,.3,(0,.15,0)); cyl('iron',.055,6.2,(0,3.2,0),r2=.04,seg=14); tube('iron',[(0,6.2,0),(0,6.6,.25),(0,6.72,.9),(0,6.72,1.2)],.03,8); box('iron',(.24,.07,.62),(0,6.70,1.45),r=.02); box('lampglow',(.18,.012,.48),(0,6.66,1.45),r=.004)
def wheel(x,z,r=.37):
    cyl('tyre',r,.25,(x,r,z),(0,0,PI/2),30,b=.05); s=1 if x>0 else -1
    lathe('steel',[(.0001,.02),(.06,.03),(.08,.0),(.2,-.02),(.235,.02),(.25,.02)],(x+s*.10,r,z),26,(0,0,-s*PI/2)); [box('iron',(.012,.10,.05),(x+s*.112,r+math.sin(a)*.15,z+math.cos(a)*.15),r=.004,rot=(-a,0,0)) for a in[i*PI/3 for i in range(6)]]
def loft(mat,secs,cap=True):
    """Skin between cross sections given as lists of points, mirrored in x"""
    V=[];F=[];n=len(secs[0])
    for s in secs: V+=s
    for j in range(len(secs)-1):
        for i in range(n-1): a=j*n+i; F.append((a,a+1,a+n+1,a+n))
    mesh(mat,V,F); mesh(mat,[(-x,y,z) for x,y,z in V],[f[::-1] for f in F])
def vehicle(kind='pickup',paint='paint'):
    L=2.55 if kind=='pickup' else 2.2; hw=.90
    # body side as a lofted profile along z (front = +z)
    def sec(z,top,w,bot=.42): return [(0,top+.015,z),(w*.55,top+.012,z),(w*.90,top-.01,z),(w*.985,top-.06,z),(w,top-.18,z),(w*1.005,(top+bot)/2-.02,z),(w*.99,bot+.12,z),(w*.95,bot,z),(0,bot,z)]
    if kind=='pickup': pr=[(L,.72,.74,.5),(L-.05,.90,.84,.45),(L-.2,.98,.90,.4),(1.3,1.06,hw,.36),(.95,1.09,hw,.36),(-.95,1.08,hw,.36),(-1.0,1.10,hw,.40),(-L+.05,1.10,hw,.44),(-L,1.05,.88,.5)]
    else: pr=[(L,.62,.72,.45),(L-.06,.76,.82,.4),(L-.3,.86,.87,.34),(1.05,.95,hw,.30),(.8,.96,hw,.30),(-1.1,.98,hw,.30),(-L+.25,.99,.88,.36),(-L+.04,.94,.83,.42),(-L,.8,.76,.48)]
    loft(paint,[sec(*p) for p in pr]); 
    for z,t,w,b in(pr[0],pr[-1]): s=1 if z>0 else -1; mesh(paint,[(-w,b,z),(w,b,z),(w,t-.06,z),(-w,t-.06,z)],[(0,1,2,3) if s>0 else (3,2,1,0)])
    # cabin: dark glasshouse with a painted roof
    c0,c1,c2,c3,ht=(1.12,.52,-.72,-.98,1.74) if kind=='pickup' else (1.02,.30,-1.05,-1.72,1.44); y=1.06 if kind=='pickup' else .95
    g=lambda z,yy,w:[(0,yy,z),(w*.9,yy,z),(w,yy-.03,z)]
    loft('carglass',[g(c0,y,.80),g(c1,ht-.05,.66),g(c2,ht-.05,.66),g(c3,y,.80)])
    mesh('carglass',[(.80,y-.03,c0),(.66,ht-.08,c1),(.66,ht-.08,c2),(.80,y-.03,c3)],[(3,2,1,0)]); mesh('carglass',[(-.80,y-.03,c0),(-.66,ht-.08,c1),(-.66,ht-.08,c2),(-.80,y-.03,c3)],[(0,1,2,3)])
    loft(paint,[g(c1+.04,ht-.03,.67),g(c1-.05,ht+.01,.68),g(c2+.05,ht+.01,.68),g(c2-.04,ht-.03,.67)])
    for s in(1,-1):
        for a,b in(((.805*s,y-.02,c0+.02),(.668*s,ht-.05,c1)),((.805*s,y-.02,c3-.02),(.668*s,ht-.05,c2)),((.815*s,y-.02,(c0+c3)/2-.05),(.668*s,ht-.05,(c0+c3)/2-.05))): tube(paint,[a,b],.032,6)
        box(paint,(.20,.14,.10),(s*1.0,y+.06,c0-.25),r=.03,seg=2); box('frame',(.012,.03,.16),(s*.912,y-.14,.0),r=.004); box('frame',(.010,.015,2.0),(s*.91,.50,.05),r=.003)
        box('headlight',(.34,.13,.05),(s*.58,(.80 if kind=='pickup' else .70),L-.035),r=.02); box('taillight',(.12,.26,.04),(s*.78,.86,-L+.0),r=.015)
        for z in(1.55 if kind=='pickup' else 1.35,-1.55 if kind=='pickup' else -1.35):
            wheel(s*.80,z,.38 if kind=='pickup' else .33); lathe('tyre',[(.36,.0),(.46,.0),(.47,.012),(.36,.012)],(s*.908,.40 if kind=='pickup' else .35,z),26,(0,0,-s*PI/2),a0=PI,a1=2*PI)
    box('frame',(1.1,.16,.05),(0,(.80 if kind=='pickup' else .62),L-.0),r=.015); box('steel' if kind=='pickup' else paint,(1.66,.17,.14),(0,.52,L-.0),r=.04,seg=2); box('steel' if kind=='pickup' else paint,(1.62,.15,.12),(0,.52,-L-.02),r=.03,seg=2); box('white',(.46,.11,.01),(0,.52,L+.075),r=.002)
    if kind=='pickup': span('iron',(-.74,1.085,-L+.10),(.74,1.118,-1.06),r=.004); [tube('iron',[(s*.8,1.12,-1.08),(s*.74,1.5,-1.12),(0,1.52,-1.12)],.028,8) for s in(1,-1)]
def scene():
    """Raised paving, kerbs, palm pits, median planting: one static mesh, lit from the exterior volume"""
    with detail():
        def kerb(x0,z0,x1,z1):
            n=max(1,int(max(abs(x1-x0),abs(z1-z0))))
            for i in range(n): a=i/n;b=(i+1)/n; span('kerb',(x0+(x1-x0)*a+.004,-.52,z0+(z1-z0)*a),(x0+(x1-x0)*b-.004+(.16 if x0==x1 else 0),-.335,z0+(z1-z0)*b+(.16 if z0==z1 else 0)),r=.02,seg=2)
        span('paver',(-16.8,-.55,6.4),(14.4,-.345,11.2),r=0); span('paver',(-16.8,-.55,-27.4),(-9.9,-.345,6.5),r=0); span('paver',(9.9,-.55,-27.4),(14.4,-.345,6.5),r=0); span('paver',(-10,-.55,-27.4),(10,-.345,-25.4),r=0)
        kerb(-16.8,11.2,14.4,11.2); kerb(-16.96,-27.4,-16.96,11.3); kerb(14.4,-27.4,14.4,11.3)
        kerb(-17,18.35,34,18.35); kerb(-17,20.55,34,20.55); span('soil',(-17,-.5,18.5),(34,-.36,20.6),r=0)
        for x in(-13.5,-8.5,0.4,6.2,12.5): 
            for a,b in(((x-.62,10.0-.62),(x+.62,10.0-.5)),((x-.62,10.0+.5),(x+.62,10.0+.62)),((x-.62,9.5),(x-.5,10.5)),((x+.5,9.5),(x+.62,10.5))): span('kerb',(a[0],-.36,a[1]),(b[0],-.27,b[1]),r=.01)
            span('soil',(x-.5,-.35,9.5),(x+.5,-.325,10.5),r=0)
    for i,x in enumerate((-13.5,-8.5,0.4,6.2,12.5)): prop('palm',x,-.33,10,i*1.3,(.92,1.05,.98,1.1,.9)[i])
    for i in range(9): prop('treeA' if i%2 else 'treeB',-14+i*5.8,-.37,19.55,i*2.1,.78+.1*(i%3))
    for x,z,r in((-27.7,19.3,0),(45.1,20.3,1)): prop('palm',x,-.4,z,r,1.2); [prop('shrub_'+'abcd'[k%4],x+math.cos(k*.7)*2.6,-.45,z+math.sin(k*.7)*2.6,k,1.5) for k in range(9)]
    for i in range(70): prop('shrub_'+'abcd'[i%4],-16.5+i*.72,-.37,19.5+(random.random()-.5)*.9,random.random()*6,1.1+random.random()*.5)
    for i,(x,z,r) in enumerate(((-11,11.9-.9,0),(1.5,11.0,0),(13.6,11.0,0),(27,11.2,0),(-5,20.6,0),(20,20.6,0))): prop('lamp',x,-.34,z,r)
    # planting strip on the gravel side
    for i,(x,z) in enumerate(((20,2),(22,-9),(20,-20),(-22.5,-4),(-22.6,-14),(-22.4,-24),(30,-28),(38,6),(-38,-34),(8,-33),(-6,-34),(56,46),(-8,34),(12,35),(30,33))): prop('treeA' if i%2 else 'treeB',x,-.47,z,i*1.7,.8+.12*(i%4))
