"""The building shell. Proportions follow the site photographs; the overall 20 x 32 m plan and 4 m storeys are provisional."""
from kit import *
W=DIM['W'];D=DIM['D'];FH=DIM['FH'];F=DIM['FRONT'];B=F-D;H=FH*4;T=DIM['WALL'];GX0,GX1=DIM['GLASS_X0'],DIM['GLASS_X1'];LZ=DIM['LEFT_GLASS_Z'];G1=DIM['GROUND_GLASS_X1']
BAY=(GX1-GX0)/9; LEAF=(GX0+2*BAY+.0, GX0+6*BAY)      # four central bays slide open
GB=(G1-GX0)/6; GLEAF=(GX0+2*GB, GX0+4*GB)
BANDS=[(0.02,3.30)]+[(FH*i+.50,FH*i+3.42) for i in(1,2,3)]
def panels_x(mat,x0,x1,y0,y1,z0,z1,step,j=.012):
    n=max(1,round((x1-x0)/step)); w=(x1-x0)/n
    for i in range(n): span(mat,(x0+i*w+j/2,y0,z0),(x0+(i+1)*w-j/2,y1,z1),r=.006)
def panels_z(mat,x0,x1,y0,y1,z0,z1,step,j=.012):
    n=max(1,round((z1-z0)/step)); w=(z1-z0)/n
    for i in range(n): span(mat,(x0,y0,z0+i*w+j/2),(x1,y1,z0+(i+1)*w-j/2),r=.006)
def building():
    TOP=H+DIM['PARAPET']
    # slate frame, front
    for x0,x1 in((-10,-9.0),(9.2,10)): 
        for k in range(12): span('slate',(x0,k*1.4333+.006,F-.5),(x1,(k+1)*1.4333-.006,F+.34),r=.01)
    panels_x('slate',-9.0,9.2,H-.42,TOP,F-.35,F+.34,1.3)
    span('slate',(-10.03,TOP,F-.55),(10.03,TOP+.07,F+.38),r=.01)
    # pale stone bands between the storeys (front)
    for i in range(3): 
        y0=BANDS[i][1]; y1=BANDS[i+1][0]; panels_x('stoneband',GX0,9.2,y0,y1,F-.32,F+.10,1.7); span('frame',(GX0,y1,F-.05),(9.2,y1+.03,F+.16),r=.004)
    span('stoneband',(GX0,BANDS[3][1],F-.32),(9.2,H-.42,F+.08),r=.005)
    # ground floor right: pale wall for the main sign
    panels_x('stone',G1+.1,9.2,0,BANDS[0][1],F-.32,F+.06,2.0); span('slate',(G1,0,F-.34),(G1+.14,3.3,F+.16),r=.01)
    for i in(1,2,3): span('stoneband',(GX1,BANDS[i][0],F-.32),(9.2,BANDS[i][1],F+.02),r=.004)
    # sign tower at the right corner, four panels
    span('slate',(6.55,4.55,F+.02),(9.05,15.3,F+.50),r=.02,seg=2)
    for i in range(4):
        y=14.0-i*2.55
        with group('P:sign%d'%i): quad('sign',[(6.75,y-1.1,F+.512),(8.85,y-1.1,F+.512),(8.85,y+1.1,F+.512),(6.75,y+1.1,F+.512)],[(0,0),(1,0),(1,1),(0,1)])
    with group('P:signmain'): quad('sign',[(2.0,1.15,F+.075),(8.2,1.15,F+.075),(8.2,2.75,F+.075),(2.0,2.75,F+.075)],[(0,0),(1,0),(1,1),(0,1)])
    # mullions
    def mull_x(x0,x1,n,y0,y1,skip,z=F):
        b=(x1-x0)/n
        for i in range(n+1):
            x=x0+i*b
            if skip[0]+.01<x<skip[1]-.01: continue
            span('frame',(x-.03,y0,z-.16),(x+.03,y1,z+.04),r=.004)
        for y in(y0,y1-.06): span('frame',(x0,y,z-.16),(x1,y+.06,z+.04),r=.004)
        for a,c in((x0,skip[0]),(skip[1],x1)): span('frame',(a,y0+(y1-y0)*.72,z-.13),(c,y0+(y1-y0)*.72+.045,z+.02),r=.004)
    for i in(1,2,3): mull_x(GX0,GX1,9,*BANDS[i],LEAF)
    mull_x(GX0,G1,6,*BANDS[0],GLEAF)
    # left side: glazed for the front part, then pale wall
    for k in range(12): 
        for z0,z1 in((LZ-.9,LZ),(F-.5,F+.3)): span('slate',(-10.34,k*1.4333+.006,z0),(-9.63,(k+1)*1.4333-.006,z1),r=.01)
    panels_z('slate',-10.34,-9.65,H-.42,TOP,LZ,F-.5,1.3); span('slate',(-10.38,TOP,LZ-.95),(-9.63,TOP+.07,F+.3),r=.01)
    for i in range(3): panels_z('stoneband',-10.10,-9.68,BANDS[i][1],BANDS[i+1][0],LZ,F-.5,1.7)
    span('stoneband',(-10.08,BANDS[3][1],LZ),(-9.68,H-.42,F-.5),r=.005)
    n=8;b=(F-.5-LZ)/n
    for i in range(4):
        y0,y1=BANDS[i]
        for k in range(n+1): span('frame',(-10.03,y0,LZ+k*b-.03),(-9.84,y1,LZ+k*b+.03),r=.004)
        for y in(y0,y1-.06,y0+(y1-y0)*.72): span('frame',(-10.02,y,LZ),(-9.85,y+.05,F-.5),r=.004)

    # long walls and back
    def wall(x0,x1,z0,z1,holes):
        ys=sorted({0,TOP-.55,*[h[1] for h in holes],*[h[3] for h in holes]}); 
        for a,c in zip(ys,ys[1:]):
            zs=sorted([(h[0],h[2]) for h in holes if h[1]<=a+.001 and h[3]>=c-.001]); z=z0
            for p,q in zs: span('stone',(x0,a,z),(x1,c,p),r=0); z=q
            span('stone',(x0,a,z),(x1,c,z1),r=0)
        for h in holes:
            span('frame',(x0+.05,h[1],h[0]),(x1-.05,h[1]+.06,h[2]),r=.004); span('frame',(x0+.05,h[3]-.06,h[0]),(x1-.05,h[3],h[2]),r=.004)
            for z in(h[0],(h[0]+h[2])/2-.03,h[2]-.06): span('frame',(x0+.05,h[1],z),(x1-.05,h[3],z+.06),r=.004)
            s=1 if x1>0 else -1; span('stoneband',(min(s*9.98,s*10.07),h[1]-.07,h[0]-.06),(max(s*9.98,s*10.07),h[1],h[2]+.06),r=.006)
    wins=[(B+3.2+i*5.6,13.35,B+5.1+i*5.6,14.85) for i in range(5)]
    wall(9.72,10,B,F-.5,wins); wall(-10,-9.72,B,LZ-.9,[(B+3.4+i*5.2,13.35,B+5.2+i*5.2,14.85) for i in range(3)])
    span('stone',(-9.9,0,B),(9.9,TOP-.55,B+.28),r=0)
    for s in(1,-1): span('slate',(min(s*9.6,s*10.08),TOP-.55,B-.05),(max(s*9.6,s*10.08),TOP-.30,(F-.5) if s>0 else LZ-.9),r=.01)
    span('slate',(-10.08,TOP-.55,B-.06),(10.08,TOP-.30,B+.4),r=.01)
    span('slate',(9.6,TOP-.55,F-4.5),(10.06,TOP+.0,F-.4),r=.01)
    with detail():
        for z in np.arange(B+2,F-2,5.6):       # thin expansion joints and the two rows of small vents
            for s in(1,-1):
                if s<0 and z>LZ-1.5: continue
                span('frame',(min(s*10.001,s*10.004),0,z-.008),(max(s*10.001,s*10.004),TOP-.6,z+.008),r=0)
        for y in(4.0,8.0,12.0): span('frame',(10.001,y-.008,B),(10.004,y+.008,F-.5),r=0)
        for y in(6.9,10.9):
            for i in range(7): box('white',(.05,.24,.24),(10.02,y,B+2.6+i*4.2),r=.01); [box('frame',(.03,.012,.2),(10.05,y-.07+k*.047,B+2.6+i*4.2),r=0) for k in range(4)]
        for y in(3.1,7.1,11.1):
            for i in range(5): box('white',(.24,.24,.05),(-7+i*3.5,y,B-.02),r=.01)
        for z in(-3,-13,-22): tube('white',[(10.07,15.9,z),(10.07,.2,z),(10.25,.06,z)],.045,10)
    box('frame',(1.1,2.2,.08),(4,1.1,B-.01),r=.01)
    for i in range(4): prop('aircon',10.36,.42,-2.2-i*1.5,PI/2); prop('aircon',10.30,4.9 if i%2 else 8.9,-15.5-i*1.9,PI/2)
    # roof: low gable, ridge running front to back behind the parapet
    ry=H+1.95; ey=H+.55
    for s in(1,-1): 
        quad('roof',[(0,ry,B+.3),(0,ry,F-.45),(s*9.7,ey,F-.45),(s*9.7,ey,B+.3)][::s]); 
        with detail():
            for i in range(54):
                z=B+.5+i*.585; quad('roof',[(0,ry+.05,z-.015),(0,ry+.05,z+.015),(s*9.7,ey+.05,z+.015),(s*9.7,ey+.05,z-.015)][::s]); quad('roof',[(0,ry,z+.015),(s*9.7,ey,z+.015),(s*9.7,ey+.05,z+.015),(0,ry+.05,z+.015)][::s]); quad('roof',[(0,ry,z-.015),(0,ry+.05,z-.015),(s*9.7,ey+.05,z-.015),(s*9.7,ey,z-.015)][::s])
    for z in(B+.3,F-.45): quad('roof',[(-9.7,ey,z),(9.7,ey,z),(0,ry,z)][::(1 if z>0 else -1)])
    box('roof',(.3,.08,D-.9),(0,ry+.05,(B+F)/2),r=.02)
    with detail():
        for z in(-6,-15): box('steel',(1.6,1.1,1.6),(3.4,ry-.1,z),r=.03); cyl('iron',.55,.1,(3.4,ry+.5,z),seg=32)
        cyl('steel',.5,1.3,(-3.6,ry+.1,-20),seg=32)
    # steps and plinth
    for k in range(2): span('stoneband',(GX0-.2-k*.35,-.16-k*.16,F+.1),(G1+.5+k*.35,-.0-k*.16,F+1.2+k*.38),r=.012)
    span('stoneband',(-11.1,-.16,LZ-.6),(-10.0,0,F-.2),r=.012); span('stoneband',(-11.5,-.32,LZ-.8),(-10.0,-.16,F+.2),r=.012)
    span('slate',(-9.98,-.4,B),(10.05,-.055,F-.31),r=.004); span('slate',(-9.0,-.4,F-.34),(9.2,-.002,F+.06),r=.004); span('slate',(10.0,-.4,B),(10.06,.35,F),r=.006)
    # fence with gilt tips (front right) like the photographs
    def fence(a,b_):
        a=Vector(a);b_=Vector(b_);L=(b_-a).length;d=(b_-a)/L
        for y in(.18,.95): tube('iron',[a+Vector((0,y,0)),b_+Vector((0,y,0))],.018,6)
        with detail():
            for i in range(int(L/.13)+1): p=a+d*i*.13; cyl('iron',.008,1.06,(p.x,.60+a.y,p.z),seg=6,b=0); lathe('gold',[(.014,0),(.02,.03),(.0001,.10)],(p.x,1.13+a.y,p.z),seg=6)
        for i in range(int(L/2.6)+1): p=a+d*min(L,i*2.6); box('iron',(.07,1.25,.07),(p.x,.62+a.y,p.z),r=.006)
    fence((2.2,-.34,F+2.0),(10.6,-.34,F+2.0)); fence((10.6,-.34,F+2.0),(10.6,-.34,F-3.5))
    span('soil',(2.3,-.34,F+.5),(10.5,-.28,F+1.8),r=0)
    for i in range(26): prop('shrub_'+random.choice('abcd'),2.6+i*.31,-.30,F+1.1+(random.random()-.5)*.5,random.random()*6,1.5+random.random()*.6)
def leaves():
    """Sliding glazed leaves, stored around their closed position"""
    for nm,(x0,x1),(y0,y1),n in(('leaf',LEAF,(.50,3.42),4),('gleaf',GLEAF,(.02,3.30),2)):
        mid=(x0+x1)/2
        for side,(a,c) in(('L',(x0,mid)),('R',(mid,x1))):
            with group('P:%s%s'%(nm,side)):
                k=n//2; w=(c-a)/k
                for i in range(k+1): span('frame',(a+i*w-.028,y0+.06,F-.11),(a+i*w+.028,y1-.06,F-.05),r=.004)
                for y in(y0+.06,y1-.12,y0+(y1-y0)*.72): span('frame',(a,y,F-.11),(c,y+.05,F-.05),r=.004)
def glass():
    """Panes only: exported as one flat mesh per storey so the site can treat the glazing as a dielectric"""
    def pane(nm,pts): 
        with group('P:'+nm): quad('glass',pts)
    for i in range(4):
        y0,y1=BANDS[i]; lf=GLEAF if i==0 else LEAF; x1=G1 if i==0 else GX1
        for a,c in((GX0,lf[0]),(lf[1],x1)): pane('glass%d'%i,[(a,y0,F-.06),(c,y0,F-.06),(c,y1,F-.06),(a,y1,F-.06)])
        pane('glass%d'%i,[(-9.94,y0,LZ),(-9.94,y0,F-.5),(-9.94,y1,F-.5),(-9.94,y1,LZ)])
    for i in range(5): z=B+3.2+i*5.6; pane('glass3',[(9.9,13.35,z+1.9),(9.9,13.35,z),(9.9,14.85,z),(9.9,14.85,z+1.9)])
    for i in range(3): z=B+3.4+i*5.2; pane('glass3',[(-9.9,13.35,z),(-9.9,13.35,z+1.8),(-9.9,14.85,z+1.8),(-9.9,14.85,z)])
    for nm,(x0,x1),(y0,y1) in(('leaf',LEAF,(.50,3.42)),('gleaf',GLEAF,(.02,3.30))):
        m=(x0+x1)/2
        for s,(a,c) in(('L',(x0,m)),('R',(m,x1))): pane(nm+s,[(a,y0,F-.08),(c,y0,F-.08),(c,y1,F-.08),(a,y1,F-.08)])
