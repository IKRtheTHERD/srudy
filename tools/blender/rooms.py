"""The four concept interiors. Local y=0 is the finished floor; every anchor used by people lives in src/scene/plan.ts."""
from kit import *
import kit
random.seed(7); R=random.random
C=DIM['CEIL']; X0,X1=-9.6,9.6; Z0,Z1=-25.1,6.1; LZ=DIM['LEFT_GLASS_Z']
def defprop(name, fn):
    st=kit._stack[:]; kit._stack[:]=[Matrix()]
    with group('X:'+name): fn()
    kit._stack[:]=st
# ---------- reusable custom furniture ----------
def chair():
    cushion('leather',(.43,.055,.42),(0,.455,0),puff=.5,r=.03); box('oak',(.40,.022,.40),(0,.415,0),r=.01)
    for s in(1,-1):
        tube('powder',[(s*.18,.41,.17),(s*.205,0,.215)],.012,8); tube('powder',[(s*.19,.0,-.235),(s*.185,.42,-.18),(s*.195,.62,-.215),(s*.19,.80,-.245)],.012,8,smooth=4)
    V=[];F=[];n=12
    for j in range(5):
        for i in range(n+1):
            a=(i/n-.5)*1.5; V.append((math.sin(a)*.245,.62+j*.05,-.11-math.cos(a)*.13-j*.012-.004))
    for j in range(5):
        for i in range(n+1): x,y,z=V[j*(n+1)+i]; V.append((x*.95,y,z+.018))
    o=5*(n+1)
    for j in range(4):
        for i in range(n): a=j*(n+1)+i; F.append((a,a+n+1,a+n+2,a+1)); F.append((o+a,o+a+1,o+a+n+2,o+a+n+1))
    for i in range(n): F.append((i,i+1,o+i+1,o+i)); t=4*(n+1)+i; F.append((t,o+t,o+t+1,t+1))
    for i in(0,n):
        for j in range(4): a=j*(n+1)+i; f=(a,o+a,o+a+n+1,a+n+1); F.append(f if i==0 else f[::-1])
    mesh('oak',V,F)
def stool():
    cushion('leather',(.36,.06,.36),(0,.75,0),puff=.6,r=.05)
    for a in range(4):
        q=a*PI/2+PI/4; tube('powder',[(math.cos(q)*.15,.72,math.sin(q)*.15),(math.cos(q)*.235,0,math.sin(q)*.235)],.011,8)
    tube('brass',[(math.cos(i*PI/12)*.205,.26,math.sin(i*PI/12)*.205) for i in range(24)],.008,8,closed=True)
def cup(saucer=True):
    if saucer: lathe('ceramic',[(.0001,0),(.035,0),(.06,.008),(.076,.016),(.074,.02),(.04,.011),(.0001,.010)],seg=24)
    lathe('ceramic',[(.0001,.012),(.022,.012),(.026,.018),(.038,.04),(.042,.070),(.0395,.070),(.035,.042),(.0001,.036)],seg=24)
    lathe('coffee',[(.0395,.060),(.0001,.0605)],seg=20); tube('ceramic',[(.039,.060,0),(.062,.058,0),(.062,.034,0),(.034,.030,0)],.0045,8,smooth=4)
def dumb(r=.075,l=.34):
    cyl('steel',.015,.14,rot=(0,0,PI/2),seg=12)
    for s in(1,-1): cyl('plastic',r,l*.3,(s*l*.33,0,0),rot=(0,0,PI/2),seg=12,b=.014); cyl('steel',r*.45,.01,(s*(l*.33+l*.15),0,0),rot=(0,0,PI/2),seg=12)
def kettle():
    ball('plastic',.105,(0,.1,0),(1,.95,1)); tube('steel',[(-.06,.17,0),(-.075,.24,0),(-.04,.285,0),(.04,.285,0),(.075,.24,0),(.06,.17,0)],.016,10,smooth=4)
def ballp(m): return lambda: ball(m,.045,seg=10)
def plate():
    cyl('plastic',.225,.045,rot=(0,0,PI/2),seg=32,b=.012); cyl('gold',.165,.047,rot=(0,0,PI/2),seg=32); cyl('plastic',.15,.05,rot=(0,0,PI/2),seg=32); cyl('steel',.032,.054,rot=(0,0,PI/2),seg=16)
def books(n=9):
    x=0
    for i in range(n):
        w=.022+R()*.03;h=.19+R()*.09; box(random.choice(['book1','book2','book3','book4']),(w,h,.15+R()*.03),(x+w/2,h/2,0),r=.003,rot=(0,0,(.14 if i==n-1 else 0))); x+=w+.002
def cubefoam(m): return lambda: box(m,(.2,.2,.2),(0,0,0),r=.02)
def defs():
    for n,f in dict(chair=chair,stool=stool,cup=cup,dumb=dumb,kettle=kettle,plate=plate,books=books,pbA=ballp('matgold'),pbB=ballp('matsky'),pbC=ballp('matgreen'),pbD=ballp('matcoral'),foamA=cubefoam('matblue'),foamB=cubefoam('matsky'),foamC=cubefoam('matgold')).items(): defprop(n,f)
# ---------- shell ----------
def shell(floor, walls=('white','white','white'), ceil='ceiling', right=True):
    span(floor,(X0,-.05,Z0),(X1,0,Z1),r=0)
    span(ceil,(X0,C,Z0),(X1,C+.05,Z1),r=0)
    span(walls[1],(X1,0,Z0),(X1+.1,C,Z1),r=0); span(walls[2],(X0,0,Z0-.1),(X1,C,Z0),r=0); span(walls[0],(X0-.1,0,Z0),(X0,C,LZ),r=0)
    for a,b in (((X1-.02,0,Z0),(X1,.1,Z1)),((X0,0,Z0),(X0+.02,.1,LZ)),((X0,0,Z0),(X1,.1,Z0+.02))): span('powder',a,b,r=.003)
    # inner lining of the glazed fronts: pier, window upstands and the solid bay at the right, plus a shadow gap under the ceiling
    up=0 if floor=='parquet' else .49; gx=1.25 if floor=='parquet' else 6.32
    hd=3.29 if floor=='parquet' else 3.41
    span(walls[0],(gx,0,Z1),(X1,C,Z1+.025),r=0); span(walls[0],(X0-.025,hd,LZ),(X0,C,Z1),r=0); span(walls[0],(X0,hd,Z1),(gx,C,Z1+.025),r=0)
    if up: span(walls[0],(X0-.025,0,LZ),(X0,up,Z1),r=0); span(walls[0],(X0,0,Z1),(gx,up,Z1+.025),r=0); span('white',(X0-.2,up,LZ),(X0+.015,up+.02,Z1),r=.003)
    for a,b in (((X1-.014,C-.035,Z0),(X1,C,Z1)),((X0,C-.035,Z0),(X0+.014,C,LZ)),((X0,C-.035,Z0),(X1,C,Z0+.014))): span('powder',a,b,r=0)
    for x in(-6.6,6.6):
        for z in(-1.6,-9.6,-17.6): box('white',(.46,C,.46),(x,C/2,z),r=.02,seg=2); box('powder',(.49,.1,.49),(x,.05,z),r=.004)
    # lift and stair doors on the back wall
    with at(-8.1,0,Z0):
        box('steel',(1.5,2.35,.05),(0,1.175,.03),r=.01); box('iron',(1.24,2.14,.04),(0,1.07,.05),r=.004)
        for s in(1,-1): box('steel',(.60,2.1,.03),(s*.305,1.06,.075),r=.006)
        with detail(): box('screen',(.10,.24,.02),(.95,1.15,.02),r=.004); cyl('led',.014,.01,(.95,1.18,.032),rot=(PI/2,0,0))
    with at(-6.0,0,Z0): box('powder',(1.1,2.25,.06),(0,1.12,.02),r=.006); box('walnut',(.96,2.14,.05),(0,1.07,.05),r=.006); box('steel',(.025,.3,.05),(.38,1.05,.1),r=.008)
def frame_art(x,y,z,ry,w,h,a,b_):
    with at(x,y,z,ry=ry):
        box('oak',(w+.06,h+.06,.03),(0,0,.015),r=.005); box('cream',(w,h,.01),(0,0,.032),r=0); 
        with detail(): ball(a,w*.26,(-w*.08,h*.1,.038),(1,1,.02)); box(b_,(w*.62,h*.2,.006),(w*.05,-h*.2,.039),r=.002); ball('gold',w*.1,(w*.2,h*.26,.04),(1,1,.03))
def planter(x,z,l,ry=0,h=.62,kinds=('anthurium_a','calathea_a','fern_b')):
    with at(x,0,z,ry=ry):
        box('powder',(l,h,.36),(0,h/2,0),r=.012,seg=2); box('soil',(l-.05,.03,.31),(0,h-.02,0),r=0)
        n=max(2,int(l/.42))
        for i in range(n): prop(kinds[i%len(kinds)],-l/2+l*(i+.5)/n,h-.02,(R()-.5)*.08,R()*6,.85+R()*.3)
def bigplant(x,z,k=1.0,v='d'):
    lathe('ceramic',[(.0001,0),(.17,0),(.2,.03),(.25,.42),(.255,.46),(.235,.46),(.225,.40),(.0001,.39)],(x,0,z),seg=32); cyl('soil',.226,.02,(x,.40,z)); prop('pachira_'+v,x,.40,z,R()*6,k)
def sofa(x,z,ry,w=2.1,fab='navyfab'):
    with at(x,0,z,ry=ry):
        cushion(fab,(w,.30,.86),(0,.27,0),puff=.06,r=.05); cushion(fab,(w,.46,.22),(0,.56,-.36),rot=(-.14,0,0),puff=.12,r=.08)
        for s in(1,-1): cushion(fab,(.18,.52,.86),(s*(w/2-.02),.33,0),puff=.1,r=.07)
        n=2 if w>1.5 else 1
        for i in range(n): cushion(fab,((w-.22)/n-.01,.16,.70),(-(w-.22)/2+(w-.22)/n*(i+.5),.455,.06),puff=.4,r=.05); cushion(fab,((w-.24)/n,.40,.16),(-(w-.22)/2+(w-.22)/n*(i+.5),.69,-.24),rot=(-.2,0,0),puff=.7,r=.06)
        for s in(1,-1):
            for q in(.34,-.34): cyl('oak',.022,.12,(s*(w/2-.1),.06,q),r2=.03)
# ---------- cafe ----------
def round_table(x,z,items=True,r=.37):
    with at(x,0,z):
        cyl('oak',r,.032,(0,.735,0),seg=40,b=.01); cyl('powder',.03,.70,(0,.37,0)); lathe('powder',[(.0001,0),(.22,0),(.225,.008),(.06,.02),(.03,.06),(.0001,.06)],seg=32)
def cafe():
    shell('parquet',walls=('white','white','wallgreen'))
    # service zone: terrazzo, timber ceiling, tiled back bar
    span('terrazzo',(4.6,0,-15),(X1,.006,-1.4),r=0)
    for i in range(46): box('slat',(.045,.11,13.6),(4.72+i*.106,C-.11,-8.2),r=.004)
    with at(0,0,0):
        span('walnut',(6.02,.1,-13.2),(6.66,1.03,-2.6),r=.01); span('powder',(6.08,0,-13.15),(6.6,.1,-2.65),r=0)
        for i in range(int(10.5/.062)): box('slat',(.028,.92,.036),(6.0,.575,-13.14+i*.062),r=.004)
        span('marble',(5.86,1.03,-13.28),(6.84,1.075,-2.52),r=.012,seg=2)
        span('brass',(5.93,.16,-13.1),(5.96,.19,-2.7),r=.006)
        span('walnut',(8.92,.08,-14.6),(X1,.88,-2.0),r=.01); span('marble',(8.86,.88,-14.66),(X1,.925,-1.94),r=.01)
        for i in range(12): span('oak',(8.895,.12,-14.5+i*1.05),(8.925,.84,-13.5+i*1.05),r=.006); 
        span('tile',(9.57,.925,-14.6),(X1,2.5,-2.0),r=0)
        for y in(1.50,1.92):
            span('oak',(9.24,y,-14.2),(X1,y+.035,-2.6),r=.006)
            led(9.40,y-.012,-8.4,.02,11.2,9,(1,.78,.52),h=.012)
            for i in range(44):
                z=-13.9+i*.255
                if R()<.82: prop('cup' if (i//5)%2 else 'cupb',9.42+(R()-.5)*.08,y+.036,z,R()*6)
        for i in range(7):   # canisters
            lathe('ceramic' if i%2 else 'walnut',[(.0001,0),(.055,0),(.058,.01),(.058,.17),(.05,.18),(.05,.2),(.0001,.205)],(9.25,.925,-13.9+i*.19),seg=20)
    # espresso machine: barista stands at +x side
    with at(6.42,1.075,-5.4):
        box('steel',(.52,.06,.98),(0,.075,0),r=.015,seg=2); box('navy',(.40,.24,.98),(-.06,.33,0),r=.035,seg=3); box('steel',(.5,.035,1.0),(-.01,.47,0),r=.012,seg=2)
        box('iron',(.20,.015,.86),(.16,.112,0),r=.004); box('steel',(.03,.2,.9),(-.16,.2,0),r=.005)
        for s in(-.42,.42):
            for x in(-.2,.2): cyl('iron',.02,.05,(x,.025,s))
        with detail():
            for s in(-.25,.05):
                cyl('steel',.045,.06,(.15,.285,s)); cyl('steel',.036,.03,(.15,.24,s)); tube('plastic',[(.18,.24,s),(.27,.232,s),(.33,.215,s)],lambda t:.011+.004*t,10); tube('steel',[(.15,.225,s),(.15,.205,s-.0)],.007,8)
            for s in(-.46,.44): tube('steel',[(.13,.36,s),(.2,.33,s),(.22,.24,s),(.20,.16,s)],.006,8,smooth=5)
            for s in(-.25,.05,.3): cyl('gold',.017,.014,(.145,.40,s),rot=(0,0,PI/2)); 
            cyl('ceramic',.03,.012,(.145,.36,.42),rot=(0,0,PI/2)); tube('brass',[(-.24,.53,-.48),(-.24,.53,.48)],.006,8)
            for s in(-.48,.48): tube('brass',[(-.24,.53,s),(.2,.53,s),(.2,.49,s)],.006,8)
        for i in range(9): prop('cupb',-.2+(i%3)*.11,.487,-.38+i*.095,R()*6)
    for z in(-4.3,-3.95):
        with at(6.45,1.075,z):
            box('powder',(.24,.3,.17),(0,.15,0),r=.02,seg=2); box('steel',(.2,.02,.15),(.03,.02,0),r=.005)
            with detail(): lathe('screen',[(.03,.3),(.05,.33),(.085,.47),(.08,.475),(.0001,.475)],seg=20); tube('steel',[(.12,.19,0),(.19,.18,0)],.01,8)
    # pastry case
    with at(6.34,1.075,-9.3):
        box('walnut',(.64,.05,2.2),(0,.025,0),r=.006); box('brass',(.66,.012,2.22),(0,.055,0),r=.003); box('brass',(.66,.018,2.22),(0,.50,0),r=.004)
        for s in(-1.1,1.1):
            for x in(-.32,.32): box('brass',(.014,.45,.014),(x,.28,s),r=.003)
        box('marble',(.5,.012,2.12),(.02,.28,0),r=.003); led(0,.488,0,.02,2.1,6,(1,.82,.58),h=.01)
        for i in range(6): prop('croissant',-.12+(i%2)*.24,.062,-.95+i*.13,1.2+R()*.5,1.1)
        for i,(n,k) in enumerate((('carrot_cake',1),('straw_cake',1),('carrot_cake',.9))): prop(n,0,.066,-.05+i*.42,R()*6,k); 
        for i in range(8): prop('croissant',-.1+(i%2)*.22,.288,-.9+i*.12,1.2+R()*.6,1)
        for i in range(3): prop('straw_cake',0,.288,.3+i*.3,R()*6,.85)
    with at(6.35,1.075,-11.9): box('screen',(.03,.24,.34),(.08,.20,0),r=.008,rot=(0,0,.35)); box('steel',(.16,.02,.2),(.08,.01,0),r=.006)
    for z in(-2.95,-12.8): prop('vase_a',6.3,1.075,z,0,.8)
    for i in range(5):
        z=-3.6-i*2.15
        with detail(): cyl('powder',.008,1.02,(5.95,C-.62,z)); lathe('navy',[(.018,.24),(.03,.235),(.05,.19),(.16,.09),(.19,0),(.186,0),(.155,.085),(.045,.18),(.0001,.19)],(5.95,C-1.32,z),seg=28); lathe('gold',[(.184,.002),(.153,.083),(.043,.178)],(5.95,C-1.322,z),seg=28); ball('bulb',.035,(5.95,C-1.25,z))
        lamps.append(('SPOT',(5.95,C-1.24,z),.06,1.9,42,(1,.78,.52)))
    for i in range(4): prop('stool',5.52,0,-3.4-i*1.05,PI/2)
    # seating
    for x,z in ((-4.3,-1.0),(-4.4,-5.2),(-4.3,-8.4),(1.6,-.6),(3.6,1.6)):      # square tables between the round ones
        box('oak',(.72,.034,.72),(x,.735,z),r=.014,seg=2); cyl('powder',.03,.70,(x,.37,z)); cyl('powder',.23,.016,(x,.008,z),seg=32)
        prop('chair',x,0,z-.72,.08*(R()-.5)); prop('chair',x,0,z+.72,PI+.1*(R()-.5)); prop('plant_small',x+.2,.752,z+.02,R()*6,.7)
        if R()<.6: prop('cup',x-.1,.752,z-.15,1); prop('cup',x-.05,.752,z+.2,3)
    span('rug',(-.2,0,2.2),(3.0,.012,5.3),r=.005); prop('lounge',.5,0,3.3,PI/2-.5,.95); prop('lounge',.6,0,4.6,PI/2+.3,.95); prop('coffee_table',1.9,0,4.0,0,.62); prop('cup',1.8,.305,3.9); prop('books',2.0,.305,4.15,.7)
    # oak ribs and trailing planters break up the long ceiling
    for z in(1.6,-3.0,-7.6,-12.2): box('slat',(13.2,.16,.07),(-2.9,C-.08,z),r=.006); box('slat',(13.2,.16,.07),(-2.9,C-.08,z-.5),r=.006)
    for z in(-5.0,-9.4):
        box('powder',(2.6,.16,.3),(-2.9,C-.82,z),r=.012); [tube('powder',[(-2.9+s*1.1,C,z),(-2.9+s*1.1,C-.75,z)],.006,6) for s in(1,-1)]
        for i in range(7): prop(('fern_b','calathea_a')[i%2],-4.0+i*.37,C-.76,z,R()*6,.75+R()*.3)
    for x,z in ((-1.1,-2.3),(1.9,-4.6),(-1.3,-6.9),(1.9,-9.2),(-1.3,-11.6),(2.1,-13.6)):
        round_table(x,z); prop('chair',x-.72,0,z,PI/2+.1*(R()-.5)); prop('chair',x+.72,0,z,-PI/2+.1*(R()-.5))
    for x,z,a in ((-1.1,-2.3,1),(1.9,-4.6,1),(-1.3,-6.9,0),(1.9,-9.2,1),(-1.3,-11.6,0)):
        prop('plant_small',x+.02,.751,z+.17,R()*6,.7)
        if a: prop('cup',x+.2,.751,z-.08,1); prop('cup',x-.22,.751,z+.02,4)
    # upholstered window bench along the glazed side
    span('walnut',(-9.45,0,-7.4),(-8.75,.36,4.6),r=.012)
    for i in range(6): cushion('greenfab',(.68,.13,1.94),(-9.08,.425,-6.38+i*1.98),puff=.45,r=.045); cushion('greenfab',(.14,.42,1.94),(-9.40,.68,-6.38+i*1.98),rot=(0,0,-.12),puff=.5,r=.05)
    for i,z in enumerate((3.2,.6,-2.0,-4.6)):
        box('oak',(.68,.035,.66),(-8.15,.735,z),r=.012,seg=2); cyl('powder',.03,.70,(-8.15,.37,z)); cyl('powder',.2,.016,(-8.15,.008,z),seg=32); prop('chair',-7.48,0,z,-PI/2)
        if i!=1: cushion(('goldfab','cream','navyfab')[i%3],(.42,.15,.42),(-9.16,.70,z+.62),rot=(1.35,1.2,0),puff=1.1,r=.07)
        prop('cup',-8.05,.753,z+.1,2)
    # planter screen, then the quiet reading nook
    planter(-7.6,-13.6,3.4,h=.72); planter(-3.5,-13.6,2.6,h=.72)
    span('rug',(-8.7,.0,-22.8),(-3.3,.014,-15.3),r=.006); 
    for y in(.02,.48,.94,1.40,1.86,2.32): span('oak',(-9.58,y,-22.6),(-9.24,y+.035,-15.0),r=.004)
    for i in range(8): span('oak',(-9.58,0,-22.6+i*1.08),(-9.24,2.36,-22.565+i*1.08),r=.004)
    for y in(.06,.52,.98,1.44,1.90):
        for i in range(7):
            z=-22.5+i*1.08
            if R()<.8: prop('books',-9.40,y,z+.08,-PI/2+PI,1.05)
            if R()<.55: prop('books',-9.40,y,z+.55,-PI/2+PI,1)
            elif R()<.6: prop('plant_small',-9.38,y,z+.75,R()*6,.9)
    for y in(.915,1.375): led(-9.28,y,-18.8,.012,7.4,5,(1,.76,.5),h=.01)
    sofa(-8.2,-19.0,PI/2); cushion('goldfab',(.44,.15,.44),(-8.24,.72,-18.35),rot=(1.3,1.35,0),puff=1.1,r=.07)
    prop('lounge',-4.5,0,-17.6,-PI/2-.35); prop('lounge',-4.5,0,-20.2,-PI/2+.35); prop('coffee_table',-6.3,0,-18.9,0,.8); prop('side_table',-8.3,0,-16.9,PI/2,.9)
    prop('cup',-6.15,.395,-18.7); prop('books',-6.5,.395,-19.15,.4)
    for x,z in((-8.35,-16.75),): 
        lathe('brass',[(.0001,0),(.05,0),(.055,.01),(.012,.03),(.012,.26),(.0001,.26)],(x,.5,z)); 
        with detail(): lathe('cream',[(.13,0),(.09,.17),(.088,.17),(.127,0)],(x,.73,z),seg=28); ball('bulb',.03,(x,.78,z))
        lamp(x,.95,z,.1,.1,14,(1,.72,.44)); 
    # community table
    with at(3.4,0,-19.6):
        box('oak',(1.0,.055,4.0),(0,.735,0),r=.02,seg=2)
        for s in(-1.5,1.5): box('powder',(.72,.05,.08),(0,.68,s),r=.005); [box('powder',(.06,.70,.08),(q,.35,s),r=.005) for q in(-.34,.34)]
        for s in(-1,1):
            for i in range(4): prop('chair',s*.78,0,-1.45+i*.97,-s*PI/2)
        for z in(-1.2,0,1.2):
            with detail(): cyl('powder',.007,1.25,(0,C-.72,z)); ball('bulb',.085,(0,C-1.42,z)); cyl('brass',.03,.06,(0,C-1.33,z))
            lamp(0,C-1.5,z,.12,.12,22,(1,.76,.5))
        prop('vase_b',0,.765,.3,0,.8); prop('cup',-.3,.765,-.9); prop('cup',.3,.765,.55)
    for z in(-16.5,-18.7,-20.9): frame_art(X1-.01,1.65,z,-PI/2,.8,1.1,*(('navy','wallgreen'),('wallgreen','gold'),('gold','navy'))[int(-z)%3])
    bigplant(8.7,-23.9,1.1); bigplant(-5.2,4.9,1.15); bigplant(5.2,4.9,1.1,'d'); bigplant(-9.0,-24.2,1.0,'c'); bigplant(5.3,-15.6,1.05,'d'); bigplant(-5.6,-9.9,1.0,'c')
    span('rubber',(-5.5,.0,3.4),(-2.3,.012,6.0),r=.004)
    for x in(-7.4,-3.2,.9):
        for z in(3.4,-1.2,-5.8,-10.4,-15.0,-19.6): led(x,C-.012,z,.06,2.2,34,(1,.91,.80))
# ---------- gym ----------
def treadmill(x,z,ry):
    with at(x,0,z,ry=ry):
        box('powder',(.86,.20,1.95),(0,.13,0),r=.03,seg=2); box('plastic',(.54,.02,1.62),(0,.235,.05),r=.004)
        for s in(1,-1): box('steel',(.13,.03,1.8),(s*.345,.24,.03),r=.01); tube('iron',[(s*.39,.2,-.72),(s*.40,.85,-.80),(s*.38,1.22,-.78)],.033,12,smooth=5); tube('iron',[(s*.38,1.02,-.80),(s*.39,1.0,-.45),(s*.39,.98,-.22)],.022,10,smooth=4)
        box('powder',(.84,.13,.16),(0,1.20,-.80),r=.03,seg=2); box('plastic',(.70,.42,.05),(0,1.44,-.84),r=.02,rot=(-.22,0,0),seg=2)
        with detail(): box('screen',(.60,.33,.01),(0,1.445,-.812),r=.004,rot=(-.22,0,0)); box('ledcool',(.1,.02,.006),(0,1.22,-.716),r=.002)
        cyl('powder',.07,.56,(0,.17,-.9),rot=(0,0,PI/2))
def bike(x,z,ry):
    with at(x,0,z,ry=ry):
        for s in(.5,-.5): box('powder',(.52,.05,.08),(0,.03,s),r=.015,seg=2)
        tube('iron',[(0,.05,.5),(0,.32,.2),(0,.34,-.2),(0,.05,-.5)],.035,12,smooth=5); cyl('steel',.235,.035,(0,.36,-.34),rot=(0,0,PI/2),seg=40); cyl('plastic',.1,.06,(0,.36,-.34),rot=(0,0,PI/2))
        tube('iron',[(0,.34,.1),(0,.84,.26)],.026,12); cushion('blackleather',(.2,.08,.28),(0,.88,.28),puff=.6,r=.03)
        tube('iron',[(0,.34,-.2),(0,1.0,-.36)],.028,12); tube('plastic',[(-.22,1.06,-.52),(-.2,1.04,-.38),(0,1.03,-.36),(.2,1.04,-.38),(.22,1.06,-.52)],.016,10,smooth=5); box('screen',(.2,.14,.03),(0,1.16,-.42),r=.01,rot=(-.5,0,0))
        cyl('powder',.07,.1,(0,.33,-.02),rot=(0,0,PI/2))
def bench(x,z,ry,inc=0):
    with at(x,0,z,ry=ry):
        cushion('blackleather',(.30,.08,.86),(0,.45,-.22 if inc==0 else -.02),rot=(0,0,0) if inc==0 else (0,0,0),puff=.3,r=.03) if inc==0 else None
        if inc==0: cushion('blackleather',(.30,.08,.36),(0,.45,.42),puff=.3,r=.03)
        else: cushion('blackleather',(.30,.08,.40),(0,.45,.34),puff=.3,r=.03); cushion('blackleather',(.30,.08,.84),(0,.76,-.20),rot=(1.02,0,0),puff=.3,r=.03); tube('powder',[(0,.38,-.1),(0,.72,-.34)],.025,10)
        box('powder',(.07,.06,1.2),(0,.38,0),r=.01)
        for s in(.5,-.5): box('powder',(.44,.05,.07),(0,.03,s),r=.012); box('powder',(.06,.34,.06),(0,.21,s),r=.008)
def uprights(x,z,ry,h=2.35,w=1.2,d=1.3):
    with at(x,0,z,ry=ry):
        for s in(1,-1):
            for q in(-d/2,d/2): box('powder',(.075,h,.075),(s*w/2,h/2,q),r=.008); 
            box('powder',(.075,.06,d+.5),(s*w/2,.03,.05),r=.01); box('powder',(.075,.075,d),(s*w/2,h-.04,0),r=.008)
            box('steel',(.05,.07,.12),(s*w/2,1.16,d/2+.07),r=.008); 
            for i in range(14): 
                with detail(): cyl('steel',.012,.077,(s*w/2,.5+i*.12,d/2),rot=(PI/2,0,0),seg=8)
            for i in range(3): prop('plate',s*(w/2+.07),.42+i*.5,-d/2,0,1-.13*i)
        for q in(-d/2,d/2): box('gold',(w,.075,.075),(0,h-.04,q),r=.008)
def gym():
    shell('rubber',walls=('white','wallnavy','wallnavy'),ceil='blackceil')
    span('turf',(-2.6,0,-22.5),(.5,.018,3.2),r=.004)
    with detail():
        for i in range(6): span('line',(-2.5,.018,2.2-i*4.6),(.4,.0195,2.26-i*4.6),r=0)
        for x in(-2.52,.37): span('line',(x,.018,-22.4),(x+.06,.0195,3.1),r=0)
    for i in range(4): treadmill(-7.5,3.3-i*1.55,PI/2)
    for i in range(3): bike(-7.9,-3.6-i*1.15,PI/2)
    # mirror wall with dumbbell rack
    for i in range(7): span('mirror',(X1-.03,.35,-13.9+i*2.02),(X1-.01,2.75,-11.9+i*2.02),r=.002)
    with at(8.95,0,-6.4):
        for s in(-1.7,1.7): box('powder',(.5,.06,.08),(0,.03,s),r=.01); tube('powder',[(-.18,.04,s),(.16,1.02,s)],.035,8)
        for j,(x,y) in enumerate(((-.16,.32),(-.02,.66),(.12,1.0))):
            box('powder',(.3,.03,3.5),(x,y-.09,0),r=.006,rot=(0,0,.28))
            for i in range(11): prop('dumb',x,y,-1.6+i*.32,0,(1.15,.95,.72)[j])
    bench(6.9,-3.6,PI/2); bench(6.9,-9.2,PI/2,1)
    # bench press station (moving bar is driven by code)
    bench(4.3,-1.6,PI)
    with at(4.3,0,-1.6,ry=PI):
        for s in(1,-1): box('powder',(.07,1.12,.07),(s*.56,.56,-.72),r=.01); box('powder',(.07,.06,.8),(s*.56,.03,-.55),r=.01); box('steel',(.06,.1,.09),(s*.56,1.10,-.66),r=.012)
        box('gold',(1.12,.06,.05),(0,.3,-.74),r=.008)
    # cable crossover
    with at(4.9,0,-12.6):
        for s in(1,-1):
            with at(s*1.75,0,0):
                for q in(-.24,.24): box('powder',(.08,2.5,.08),(0,1.25,q),r=.01)
                box('powder',(.5,.08,.9),(0,.04,0),r=.015,seg=2); box('gold',(.1,.12,.62),(0,2.46,0),r=.02)
                for i in range(13): box('iron',(.16,.042,.34),(0,.34+i*.047,0),r=.006)
                with detail(): cyl('steel',.012,2.2,(0,1.3,-.08)); cyl('steel',.012,2.2,(0,1.3,.08)); cyl('steel',.05,.05,(-s*.1,2.3,0),rot=(PI/2,0,0)); box('steel',(.1,.14,.1),(-s*.1,1.0,.24),r=.02)
        box('powder',(3.5,.1,.1),(0,2.46,0),r=.015); tube('steel',[(-.5,2.46,.05),(-.48,2.38,.22),(.48,2.38,.22),(.5,2.46,.05)],.016,10,smooth=4)
    uprights(4.4,-18.6,PI); uprights(7.4,-18.6,PI)
    with at(4.4,0,-18.6,ry=PI):
        cyl('steel',.014,2.2,(0,1.25,.74),rot=(0,0,PI/2)); [prop('plate',s*.78,1.25,.74) for s in(1,-1)]; [prop('plate',s*.84,1.25,.74) for s in(1,-1)]
    # boxing corner
    span('matblue',(-9.2,0,-17.6),(-3.6,.045,-10.9),r=.02,seg=2); 
    with at(-5.9,0,-14.2):
        box('powder',(.12,.12,3.0),(0,C-.1,0),r=.01); 
    for z in(-16.9,-11.6): box('powder',(.08,C,.08),(-9.4,C/2,z),r=.01)
    for i,y in enumerate((.45,.9,1.35)): tube('goldfab' if i!=1 else 'line',[(-9.3,y,-16.9),(-9.3,y-.015,-14.2),(-9.3,y,-11.6)],.018,10)
    with at(-8.4,0,-19.6):
        for y in(.28,.72,1.16,1.6): box('oak',(1.7,.03,.42),(0,y-.13,0),r=.006)
        for s in(-.86,.86): box('powder',(.05,1.75,.44),(s,.87,0),r=.008)
        for y,m in((.3,'matcoral'),(.74,'plastic'),(1.18,'matgreen')):
            for i in range(5): ball(m,.135-.012*i,(-.66+i*.33,y-.0+.0,0))
    for i in range(6): prop('kettle',-6.9+i*.34,0,-20.4,R(),.8+.07*i)
    for i,(s,h) in enumerate(((.75,.75),(.6,.6),(.5,.45))): box('oak',(s,h,s),(-4.0,h/2,-19.0-i*.95),r=.01)
    for i in range(3): ball('matsky' if i%2 else 'springedge',.33,(-4.1+i*.05,.33,-22.2-i*.75))
    for i in range(5): cyl(('matgreen','matblue','matgold')[i%3],.075,.62,(-8.9+i*.19,.31,-24.6),seg=24)
    # rowing machines beside the turf, leg press and a second cardio row
    for i in range(3):
        with at(-4.6,0,2.6-i*1.5,ry=PI/2):
            box('steel',(.10,.06,2.1),(0,.36,.1),r=.012); cyl('powder',.26,.16,(0,.42,-1.0),rot=(0,0,PI/2),seg=36); cyl('gold',.18,.165,(0,.42,-1.0),rot=(0,0,PI/2),seg=36); cushion('blackleather',(.26,.07,.24),(0,.44,.55),puff=.4,r=.03)
            for z in(-1.0,1.0): box('powder',(.5,.05,.07),(0,.03,z),r=.01); tube('powder',[(0,.05,z),(0,.36,z)],.03,10)
            box('screen',(.2,.15,.03),(0,.86,-.86),r=.01,rot=(-.3,0,0)); tube('powder',[(0,.5,-1.0),(0,.8,-.88)],.02,8); [box('plastic',(.11,.03,.28),(s*.14,.30,-.66),r=.01,rot=(-.6,0,0)) for s in(1,-1)]
    with at(7.3,0,1.2,ry=-PI/2):
        for s in(1,-1): tube('powder',[(s*.42,.06,-1.1),(s*.42,.10,.5),(s*.42,1.25,1.15)],.045,12); tube('steel',[(s*.25,.34,-.5),(s*.25,1.3,.95)],.028,12)
        for z in(-1.1,.55): box('powder',(1.1,.07,.09),(0,.05,z),r=.012)
        cushion('blackleather',(.5,.12,.5),(0,.42,-.75),rot=(.35,0,0),puff=.3,r=.04); cushion('blackleather',(.5,.12,.8),(0,.72,-1.22),rot=(1.0,0,0),puff=.3,r=.04); box('powder',(.72,.05,.5),(0,1.15,.62),r=.02,rot=(-.95,0,0),seg=2)
        for s in(1,-1): [prop('plate',s*(.5+k*.055),1.0,.62) for k in range(3)]
    span('matgreen',(-9.0,0,-23.9),(-5.2,.03,-21.3),r=.012); 
    # towels / water
    with at(-1.0,0,-24.6): box('walnut',(2.2,.95,.55),(0,.475,0),r=.01); box('marble',(2.26,.04,.6),(0,.97,0),r=.008); [cushion('line',(.3,.07,.22),(-.7+(i%3)*.34,1.03+.07*(i//3),0),puff=.5,r=.03) for i in range(6)]
    lathe('matsky',[(.0001,1.0),(.12,1.0),(.13,1.03),(.13,1.3),(.05,1.38),(.0001,1.38)],(-.3,0,-24.6)); 
    bigplant(8.8,4.9,1.1); bigplant(-5.0,5.2,1.0,'c'); bigplant(8.8,-24.2,1.1)
    with at(6.9,0,4.3): box('walnut',(2.4,1.05,.6),(0,.525,0),r=.012); box('marble',(2.5,.045,.7),(0,1.07,0),r=.01); box('gold',(2.3,.02,.01),(0,.2,.305),r=0); box('screen',(.5,.3,.03),(.5,1.27,0),r=.01,rot=(-.1,PI,0)); cyl('powder',.02,.1,(.5,1.12,0))
    for x in(-7.6,-5.0,2.4,5.0,7.6):
        for z in(3.0,-2.6,-8.2,-13.8,-19.4): led(x,C-.1,z,.07,3.6,44,(1,.94,.86),'ledcool')
    for x in(-2.75,.65): led(x,C-.1,-9.6,.045,24,70,(1,.80,.52))
    tube('steel',[(-3.9,C-.34,5.4),(-3.9,C-.34,-24.9)],.2,20)
    with detail():
        for i in range(10): tube('iron',[(-3.9+math.cos(a*PI/10)*.212,C-.34+math.sin(a*PI/10)*.212,4-i*3) for a in range(20)],.012,6,closed=True)
# ---------- gymnastics ----------
def mat(m,x0,z0,x1,z1,h=.2,y=0):
    span(m,(x0,y,z0),(x1,y+h,z1),r=.035,seg=3)
    with detail(): span('line',(x0+.02,y+h*.5-.004,z0-.002),(x1-.02,y+h*.5+.004,z1+.002),r=0)
def gymnastic():
    shell('vinyl',walls=('white','white','wallsky'))
    span('spring',(-8.4,0,-10.4),(3.0,.085,4.4),r=.02); 
    with detail():
        for a,b in(((-8.3,.085,-10.3),(2.9,.087,-9.8)),((-8.3,.085,3.8),(2.9,.087,4.3)),((-8.3,.085,-9.8),(-7.8,.087,3.8)),((2.4,.085,-9.8),(2.9,.087,3.8))): span('springedge',a,b,r=0)
    # beam with base mats
    with at(5.2,0,-2.4):
        mat('matblue',-1.15,-3.2,1.15,3.2,.12)
        box('cream',(.10,.16,5.0),(0,1.17,0),r=.035,seg=3); box('oak',(.085,.05,4.96),(0,1.08,0),r=.008)
        for s in(-1.75,1.75): box('powder',(.09,.92,.12),(0,.60,s),r=.012); tube('powder',[(-.55,.15,s),(0,.72,s),(.55,.15,s)],.028,10); box('powder',(1.3,.05,.1),(0,.145,s),r=.012); [cyl('rubber',.05,.02,(q,.13,s)) for q in(-.6,.6)]
    # uneven bars
    with at(5.3,0,-12.6):
        mat('matblue',-2.3,-2.6,2.3,2.6,.20)
        for z,h in((-.85,1.65),(.85,2.45)):
            cyl('oak',.021,2.4,(0,h,z),rot=(0,0,PI/2),seg=16)
            for s in(-1.2,1.2): tube('steel',[(s,.2,z),(s,h+.03,z)],.026,12); cyl('powder',.045,.09,(s,h,z),rot=(0,0,PI/2)); box('powder',(.3,.03,.5),(s,.215,z),r=.01); 
            with detail(): 
                for s in(-1,1): tube('steel',[(s*1.2,h-.05,z),(s*2.15,.22,z+(.7 if z>0 else -.7))],.006,6)
        for s in(-1.2,1.2): tube('steel',[(s,1.1,-.85),(s,1.1,.85)],.018,10)
    # rings in their own frame (rings themselves move)
    with at(-4.6,0,-14.6):
        mat('matblue',-2.0,-1.6,2.0,1.6,.20)
        for s in(-1.45,1.45):
            tube('powder',[(s,.0,-1.35),(s*.985,3.12,-.06),(s*.985,3.12,.06),(s,.0,1.35)],.04,14); box('powder',(.16,.03,.3),(s,.015,-1.4),r=.01); box('powder',(.16,.03,.3),(s,.015,1.4),r=.01); tube('powder',[(s*.994,1.25,-.83),(s*.994,1.25,.83)],.022,10)
        tube('gold',[(-1.43,3.12,0),(1.43,3.12,0)],.045,14)
    # parallel bars, low beam and wall padding
    with at(3.6,0,-17.2):
        mat('matblue',-1.3,-1.9,1.3,1.9,.12)
        for s in(-.25,.25): 
            cyl('oak',.024,3.0,(s,1.45,0),rot=(PI/2,0,0),seg=16); [tube('steel',[(s*1.5,.12,z),(s*1.5,1.3,z),(s,1.45,z)],.024,12,smooth=3) for z in(-1.0,1.0)]
        for z in(-1.0,1.0): box('powder',(1.0,.06,.14),(0,.15,z),r=.012)
        box('powder',(.12,.05,2.2),(-.4,.145,0),r=.01); box('powder',(.12,.05,2.2),(.4,.145,0),r=.01)
    with at(3.55,0,-2.6): box('matcream',(.12,.22,3.2),(0,.17,0),r=.035,seg=3); [box('powder',(.5,.06,.14),(0,.03,z),r=.01) for z in(-1.3,1.3)]
    for i in range(9): span(('matblue','matsky')[i%2],(X0,.1,-24.9+i*1.9+.01),(X0+.07,1.55,-24.9+(i+1)*1.9-.01),r=.03,seg=3)
    for i in range(9): 
        if i>2: span(('matblue','matsky')[i%2],(-9.0+i*2.05+.01,.1,Z0),(-9.0+(i+1)*2.05-.01,1.55,Z0+.07),r=.03,seg=3)
    # pennants in the brand colours
    for z in(-5.0,-15.2):
        tube('line',[(x,C-.30-.16*(1-(x/9)**2),z) for x in np.linspace(-9.4,9.4,40)],.006,6)
        with detail():
            for i,x in enumerate(np.linspace(-9,9,37)): y=C-.30-.16*(1-(x/9)**2); m=('navy','gold','wallgreen','line')[i%4]; quad(m,[(x-.13,y,z),(x,y-.26,z+.01),(x+.13,y,z)]); quad(m,[(x+.13,y,z),(x,y-.26,z+.01),(x-.13,y,z)])
    # vault + springboard + run-up
    span('springedge',(7.35,0,-14),(8.45,.03,4.6),r=.01)
    with at(7.9,0,-16.1): mat('matblue',-1.25,-4.6,1.25,-.75,.32); box('powder',(.6,.06,1.0),(0,.03,0),r=.02); box('powder',(.18,.75,.3),(0,.42,0),r=.03); cushion('matcoral',(.95,.30,1.15),(0,.96,0),rot=(-.06,0,0),puff=.35,r=.12)
    with at(7.9,0,-14.4): box('oak',(.62,.03,1.15),(0,.13,0),r=.01,rot=(-.13,0,0)); box('springedge',(.6,.012,1.1),(0,.152,0),r=.004,rot=(-.13,0,0)); [tube('steel',[(s*.2+math.cos(t)*.035,.02+t*.0042,-.3+math.sin(t)*.035) for t in np.linspace(0,22,60)],.005,6) for s in(1,-1)]
    # wall bars, barre and mirror
    for k in range(3):
        with at(X1-.12,0,-21.6+k*1.1):
            for s in(-.5,.5): box('oak',(.12,2.7,.05),(0,1.35,s),r=.008)
            for i in range(14): cyl('oak',.018,1.0,(-.05,.28+i*.175,0),rot=(PI/2,0,0),seg=12)
    for i in range(4): span('mirror',(X1-.03,.2,-10.6+i*2.3),(X1-.01,2.5,-8.32+i*2.3),r=.002)
    tube('oak',[(9.32,1.0,-10.5),(9.32,1.0,-1.5)],.022,12); [tube('steel',[(9.32,1.0,-10.2+i*2.8),(9.5,1.0,-10.2+i*2.8),(9.58,1.0,-10.2+i*2.8)],.012,8) for i in range(4)]
    # foam pit
    for a,b in(((-9.3,0,-18.2),(1.4,.62,-17.7)),((-9.3,0,-24.6),(1.4,.62,-24.1)),((-9.3,0,-24.1),(-8.8,.62,-18.2)),((.9,0,-24.1),(1.4,.62,-18.2))): span('matblue',a,b,r=.09,seg=3)
    span('matsky',(-8.8,0,-24.1),(.9,.16,-18.2),r=0)
    for i in range(430): prop(random.choice(['foamA','foamB','foamB','foamC']),-8.65+R()*9.4,.24+R()*.24,-24+R()*5.7,R()*3,1,R()*3,R()*3)
    # stacks and soft shapes
    for i in range(5): mat(('matblue','matgold','matblue','matgreen','matblue')[i],3.0,-24.4,5.2,-22.9,.14,i*.142)
    lathe('matgreen',[(.28,0),(.5,.03),(.53,.1),(.53,.9),(.5,.97),(.28,1.0),(.28,0)],(-7.6,.62,-12.1),seg=40,rot=(PI/2,0,0))
    V=[(0,0,0),(1.0,0,0),(1.0,0,1.5),(0,0,1.5),(0,.5,0),(1.0,.5,0)]
    with at(.6,.085,-9.3): mesh('matgold',V,[(0,1,2,3),(4,3,2,5),(0,4,5,1),(0,3,4),(1,5,2)])
    with at(-8.9,0,5.2): box('oak',(.5,.42,1.6),(.2,.21,-.3),r=.02); 
    bench_(4.3,4.9)
    with at(4.2,0,1.2): lathe('ceramic',[(.0001,.0),(.2,0),(.22,.02),(.06,.06),(.05,.55),(.24,.66),(.26,.76),(.24,.76),(.2,.69),(.0001,.67)],seg=28); cyl('line',.215,.02,(0,.71,0))
    bigplant(-9.0,-11.2,1.0,'c'); bigplant(8.9,5.2,1.1); bigplant(8.8,-24.3,1.0)
    for x in(-6.8,-2.7,1.4,5.5,8.4):
        for z in(3.2,-2.2,-7.6,-13,-18.4,-22.9): led(x,C-.012,z,.34,1.5,46,(1,.96,.91),'ledcool')
    for z in(5.2,.1,-5,-10.1,-15.2,-20.3): box('white',(19.1,.24,.22),(0,C-.12,z),r=.01)
def bench_(x,z):
    with at(x,0,z):
        box('oak',(2.2,.05,.36),(0,.45,0),r=.015,seg=2); [box('powder',(.05,.42,.3),(s*.9,.21,0),r=.008) for s in(1,-1)]
# ---------- playground ----------
def post(x,z,h,m,y=0): cyl(m,.075,h,(x,y+h/2,z),seg=18,b=.02)
def netting(a,b,h,y0,step=.11):
    a=Vector((a[0],0,a[1]));b=Vector((b[0],0,b[1]));L=(b-a).length;d=(b-a)/L
    with group('D'):
        n=int((L+h)/step)
        for i in range(n):
            t=i*step
            for s in(0,1):
                p0=(t,0) if t<L else (L,t-L); p1=(t-h,h) if t>h else (0,t)
                if s: p0=(L-p0[0],p0[1]);p1=(L-p1[0],p1[1])
                A=a+d*p0[0];B=a+d*p1[0]; w=.0035
                n_=Vector((-d.z,0,d.x))*.003
                A=Vector((A.x,y0+p0[1],A.z))+n_*(1 if s else -1);B=Vector((B.x,y0+p1[1],B.z))+n_*(1 if s else -1)
                q=(B-A).normalized().cross(Vector((-d.z,0,d.x))).normalized()*w; quad('net',[A-q,B-q,B+q,A+q]); 
def slide(x,z,h,l,w,m,ry=0):
    with at(x,0,z,ry=ry):
        pts=[(0,h)]+[(t*l,h*(1-(3*t*t-2*t**3)*.96)+.0) for t in np.linspace(.05,1,18)]+[(l+.5,h*.04)]
        V=[];F=[]; prof=[(-w/2-.06,.24),(-w/2-.06,.27),(-w/2,.27),(-w/2+.03,.05),(-w/2+.10,0),(w/2-.10,0),(w/2-.03,.05),(w/2,.27),(w/2+.06,.27),(w/2+.06,.24),(w/2+.04,-.05),(-w/2-.04,-.05)]; n=len(prof)
        for zz,y in pts:
            for px,py in prof: V.append((px,y+py+.06,zz))
        for i in range(len(pts)-1):
            for j in range(n): a=i*n+j;b_=i*n+(j+1)%n; F.append((a,a+n,b_+n,b_))
        F.append(tuple(range(n)));F.append(tuple(range((len(pts)-1)*n,len(pts)*n))[::-1]); mesh(m,V,F)
def playground():
    shell('playfloor',walls=('wallsky','white','white'))
    # curved colour fields in the floor and hills on the long wall
    def blob(m,cx,cz,rx,rz,y,ph=0):
        n=56; quad(m,[(cx+math.cos(a)*rx*(1+.13*math.sin(3*a+ph)),y,cz-math.sin(a)*rz*(1+.13*math.sin(2*a+ph))) for a in np.linspace(0,2*PI,n,endpoint=False)])
    with group('L'): blob('playfloorb',-4.2,-6.6,5.0,3.9,.004,1); blob('playfloorg',5.6,-9.2,3.6,5.2,.006,2); blob('playfloorg',-3.6,2.4,3.6,1.9,.005,.5)
    def hills(m,y0,amp,ph,d):
        n=60;V=[];F=[]
        for i in range(n+1): z=Z0+(Z1-Z0)*i/n; V+= [(X1-d,.1,z),(X1-d,y0+amp*math.sin(z*.38+ph)+amp*.5*math.sin(z*.9+ph*2),z)]
        for i in range(n): a=i*2; F.append((a,a+2,a+3,a+1))
        mesh(m,V,F)
    hills('wallsky',2.0,.35,0,.012); hills('wallgreen',1.15,.3,1.7,.02)
    # castle: two levels of padded posts, decks, nets, slides
    cx=[-9.1,-6.6,-4.1,-1.6,.9]; cz=[-23.6,-20.9,-18.2,-15.5,-12.8]; cols=['matgold','matsky','matgreen','matcoral']
    for i,x in enumerate(cx):
        for j,z in enumerate(cz):
            if (i in(1,2,3)) and j in(1,2,3): post(x,z,1.35,cols[(i+j)%4])
            else: post(x,z,3.05,cols[(i+j)%4])
    for i in range(4):
        for j in range(4):
            x0,x1,z0,z1=cx[i],cx[i+1],cz[j],cz[j+1]
            if not(i==2 and j==3): span(('matblue','matsky')[(i+j)%2],(x0+.03,1.22,z0+.03),(x1-.03,1.36,z1-.03),r=.05,seg=3)
            span(('matcream','matsky')[(i+j)%2],(x0+.05,0,z0+.05),(x1-.05,.05,z1-.05),r=.02,seg=2)
    def rail(a,b,y,m): tube(m,[(a[0],y,a[1]),(b[0],y,b[1])],.055,14)
    for i in range(4):
        x0,x1=cx[i],cx[i+1]
        for z in(cz[0],cz[-1]):
            rail((x0,z),(x1,z),2.95,cols[i%4]); rail((x0,z),(x1,z),1.3,cols[(i+1)%4])
            if not(z==cz[-1] and i in(0,2)): rail((x0,z),(x1,z),2.05,cols[(i+2)%4])
            if z==cz[-1] and i not in(0,2): netting((x0,z),(x1,z),1.55,1.38)
        for x in(cx[0],cx[-1]):
            z0,z1=cz[i],cz[i+1]; rail((x,z0),(x,z1),2.95,cols[(i+1)%4]); rail((x,z0),(x,z1),1.3,cols[i%4]); rail((x,z0),(x,z1),2.05,cols[(i+3)%4]); netting((x,z0),(x,z1),1.55,1.38)
    for i in(0,1,3): rail((cx[i],cz[-1]),(cx[i+1],cz[-1]),.62,cols[(i+3)%4])
    for i in(1,3): netting((cx[i],cz[-1]),(cx[i+1],cz[-1]),1.2,.06)
    # roofs: soft gables with a flag
    for i,m in((0,'matcoral'),(2,'matgold')):
        x0,x1=cx[i]-.2,cx[i+1]+.2
        for s in(1,-1): 
            with at((x0+x1)/2,3.0,-14.15): box(m,(1.72,.10,3.0),(s*.70,.16,0),r=.045,rot=(0,0,-s*.34),seg=3)
    slide(cx[0]+1.25,cz[-1]+.05,1.34,3.0,1.0,'matgold'); slide(cx[2]+1.25,cz[-1]+.05,1.34,3.2,1.5,'matcoral')
    # foam steps up to the deck, punch rollers below
    for i in range(4): span(cols[i],(.98,0,-15.4-i*.55),(2.3,.33*(i+1),-14.85-i*.55),r=.06,seg=3)
    for k in range(5): cyl(cols[k%4],.13,1.05,(-3.95+k*.5,.62,-13.4),seg=20,b=.04)
    # ball pit with padded wall
    for a in np.linspace(0,2*PI,28,endpoint=False):
        with at(-5.6+math.cos(a)*2.3,0,-6.4+math.sin(a)*1.9,ry=-a+PI/2*0):
            box(('matcream','matsky')[int(a*28/2/PI+.5)%2],(.26,.56,.50),(0,.28,0),r=.08,seg=3)
    cyl('matsky',2.2,.03,(-5.6,.02,-6.4),seg=40)
    for i in range(900):
        a=R()*2*PI;q=math.sqrt(R()); prop('pb'+'ABCD'[i%4],-5.6+math.cos(a)*q*2.08,.10+R()*.27,-6.4+math.sin(a)*q*1.70,0,1)
    # swing frame (seats move)
    with at(5.7,0,-6.2):
        for s in(-1.75,1.75): tube('matgold',[(s,0,-1.05),(s,2.55,0),(s,0,1.05)],.06,14); tube('matgold',[(s,.9,-.68),(s,.9,.68)],.035,10)
        tube('matsky',[(-1.95,2.58,0),(1.95,2.58,0)],.07,16); mat('matgreen',-1.7,-1.7,1.7,1.7,.07)
    # trampoline
    with at(6.2,0,-12.6):
        tube('steel',[(math.cos(a)*1.3,.42,math.sin(a)*1.3) for a in np.linspace(0,2*PI,40,endpoint=False)],.03,10,closed=True); lathe('matblue',[(1.02,.44),(1.06,.475),(1.34,.475),(1.38,.44),(1.34,.41)],seg=48); cyl('net',1.04,.012,(0,.43,0),seg=40)
        for i in range(6): a=i*PI/3; tube('steel',[(math.cos(a)*1.3,.42,math.sin(a)*1.3),(math.cos(a)*1.36,0,math.sin(a)*1.36)],.025,10); post(math.cos(a)*1.36,math.sin(a)*1.36,1.75,'matgold',.42)
    # soft building blocks
    B=[(2.6,-2.6,.5,.5,.5,'matgold'),(3.15,-2.55,.5,.5,.5,'matsky'),(2.9,-2.58,.5,.5,.5,'matcoral'),(1.5,-1.3,.8,.35,.4,'matgreen'),(3.9,-3.5,.45,.45,.45,'matcream')]
    for k,(x,z,w,h,d,m) in enumerate(B): box(m,(w,h,d),(x,h/2+(.5 if k==2 else 0),z),r=.05,seg=3,rot=(0,.3*k,0))
    cyl('matcoral',.22,.9,(1.3,.22,-3.0),rot=(0,.4,PI/2),b=.05,seg=28)
    # adult corner
    s=sofa; s(8.5,2.6,-PI/2,2.1,'greenfab'); s(8.5,.0,-PI/2,1.1,'greenfab'); prop('coffee_table',6.9,0,2.4,0,.75); prop('cup',6.85,.37,2.1); prop('cup',7.0,.37,2.75); span('rug',(5.9,0,-.9),(8.95,.014,4.1),r=.006)
    cushion('goldfab',(.44,.15,.44),(8.52,.72,3.2),rot=(1.3,-1.35,0),puff=1.1,r=.07); prop('chair',5.9,0,1.9,PI/2); prop('chair',5.9,0,2.9,PI/2)
    # low tables and mushroom stools
    for x,z in((-6.2,2.6),(-2.6,2.3)):
        cyl('matcream',.55,.05,(x,.50,z),seg=40,b=.02); cyl('oak',.05,.48,(x,.25,z)); cyl('oak',.25,.03,(x,.015,z),seg=32)
        for i in range(4): a=i*PI/2+.5; q=(x+math.cos(a)*.86,z+math.sin(a)*.86); cyl('matcream',.085,.24,(q[0],.12,q[1])); lathe(cols[i],[(.0001,.22),(.16,.22),(.2,.26),(.18,.33),(.1,.37),(.0001,.38)],(q[0],0,q[1]),seg=28)
    # cubbies
    for y in(.0,.44,.88,1.32): span('oak',(X0+.02,y,-10.9),(X0+.40,y+.035,-8.1),r=.005)
    for i in range(7): span('oak',(X0+.02,0,-10.9+i*.46),(X0+.40,1.35,-10.865+i*.46),r=.005)
    bigplant(8.9,5.3,1.1); bigplant(-9.0,5.2,1.0,'c'); bigplant(9.0,-24.2,1.1)
    # cloud lamps
    for x,z,k in((-5.5,-5.6,1.1),(.8,-2.2,.9),(5.9,-9.6,1.0),(-3.2,1.8,.8),(2.6,-15.5,1.0),(6.2,1.6,.8),(4.8,-20.5,1)):
        with detail():
            for dx,dy,dz,r in((0,0,0,.30),(.34,-.04,.05,.22),(-.34,-.05,-.03,.23),(.12,.1,-.16,.22),(-.14,.06,.18,.2)): ball('cloud',r*k,(x+dx*k,C-.62+dy*k,z+dz*k),(1,.72,1),seg=22)
            cyl('powder',.006,.5,(x,C-.25,z))
        lamp(x,C-.9,z,.7*k,.5*k,55*k,(1,.90,.76))
    for x in(-7.4,-2.4,2.6,7.6):
        for z in(3.4,-2.2,-7.8,-11.7 if x<0 else -13.4,-18.4,-23): cyl('ledcool',.11,.02,(x,C-.01,z),seg=24); lamp(x,C-.04,z,.24,.24,36,(1,.93,.84))
FLOORS=[cafe,gym,gymnastic,playground]
