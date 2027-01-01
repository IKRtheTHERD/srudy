import json,math,random,glob,numpy as np
import xml.etree.ElementTree as ET
from PIL import Image,ImageDraw,ImageFont,ImageFilter,features
LAT,LON=35.5334851,45.4170741;mx=111320*math.cos(math.radians(LAT));my=110950
print('raqm',features.check('raqm'))
N={};W={};P=[]
for f in glob.glob('geo/o?.xml'):
    t=ET.parse(f).getroot()
    for n in t.iter('node'):
        N[n.get('id')]=((float(n.get('lon'))-LON)*mx,(float(n.get('lat'))-LAT)*my)
        g={a.get('k'):a.get('v') for a in n.iter('tag')}
        if g: P.append((g,N[n.get('id')],n.get('id')))
    for w in t.iter('way'): W[w.get('id')]=({a.get('k'):a.get('v') for a in w.iter('tag')},[a.get('ref') for a in w.iter('nd')])
ways=[(g,[N[r] for r in p if r in N]) for g,p in W.values()];ways=[w for w in ways if len(w[1])>1]
ms=[(o['p']) for o in json.load(open('ms_near.json'))]
from shapely.geometry import Polygon,LineString,Point
from shapely.strtree import STRtree
osmb=[(g,Polygon(p)) for g,p in ways if 'building' in g and len(p)>3]; osmb=[(g,b.buffer(0)) for g,b in osmb]
T=STRtree([b for _,b in osmb]); msb=[]
for p in ms:
    q=Polygon(p).buffer(0)
    if all(osmb[i][1].intersection(q).area<.25*q.area for i in T.query(q)): msb.append(q)
RW=dict(motorway=24,trunk=18,primary=15,secondary=12,tertiary=9.5,unclassified=7,residential=7,living_street=6,service=4.5,primary_link=7,secondary_link=7,tertiary_link=7,trunk_link=7)
roads=[(g,p,float(g['width']) if g.get('width','').replace('.','').isdigit() else RW.get(g['highway'],0)) for g,p in ways if g.get('highway') in RW]
print(len(osmb),len(msb),len(roads))
sc=lambda e,n:(-.859*e+.511*n,.511*e+.859*n)
# ---------- brand map, north up, 3.2 km across
S=3200;n=4096;k=n/S;X=lambda p:(n/2+p[0]*k,n/2-p[1]*k)
im=Image.new('RGB',(n,n),'#ece7da');d=ImageDraw.Draw(im)
for g,p in ways:
    l=g.get('landuse') or g.get('leisure') or g.get('natural')
    c={'park':'#c3dcae','garden':'#c3dcae','grass':'#cfe2bd','pitch':'#b9d8a8','forest':'#b7d29f','residential':'#e9e3d5','commercial':'#ece0cf','retail':'#ece0cf','scrub':'#d3ddbd','wood':'#b7d29f','water':'#a9cfe6','cemetery':'#d3ddbd','playground':'#c3dcae'}.get(l)
    if c and len(p)>3:d.polygon([X(a) for a in p],fill=c)
def line(p,w,c):
    q=[X(a) for a in p];w=max(1,round(w*k));d.line(q,fill=c,width=w,joint='curve')
    for a in (q[0],q[-1]): d.ellipse((a[0]-w/2,a[1]-w/2,a[0]+w/2,a[1]+w/2),fill=c)
R=sorted(roads,key=lambda r:r[2])
for g,p,w in R: line(p,w+3.4,'#c9c0ad')
for g,p,w in R: line(p,w,'#f6cf7f' if w>11 else '#fdf3d8' if w>8 else '#ffffff')
for g,b in osmb: 
    for q in getattr(b,'geoms',[b]): d.polygon([X(a) for a in q.exterior.coords],fill='#cfc5b2',outline='#b9ad96')
for q in msb:
    for q in getattr(q,'geoms',[q]): d.polygon([X(a) for a in q.exterior.coords],fill='#dbd3c3',outline='#c8bea9')
F=lambda s,ar=False:ImageFont.truetype('fa.ttf' if ar else 'fl.ttf',s)
def label(t,x,y,s,c='#1b2743',ang=0):
    ar=any('\u0600'<=a<='\u06ff' for a in t);f=F(s,ar);b=f.getbbox(t,stroke_width=6);w,h=b[2]-b[0]+20,b[3]-b[1]+20
    L=Image.new('RGBA',(int(w),int(h)),(0,0,0,0));ImageDraw.Draw(L).text((10-b[0],10-b[1]),t,font=f,fill=c,stroke_width=6,stroke_fill='#fbf7ee')
    L=L.rotate(ang,expand=True,resample=3);im.paste(L,(int(x-L.width/2),int(y-L.height/2)),L)
seen=[]
for g,p,w in sorted(roads,key=lambda r:-r[2]):
    nm=g.get('name:en') or g.get('name')
    if not nm or w<9:continue
    l=LineString(p);m=l.interpolate(.5,True);a=l.interpolate(.45,True);b=l.interpolate(.55,True)
    if l.length<120 or max(abs(m.x),abs(m.y))>1450 or any(s[0]==nm and math.hypot(s[1]-m.x,s[2]-m.y)<900 for s in seen) or any(math.hypot(s[1]-m.x,s[2]-m.y)<260 for s in seen):continue
    an=math.degrees(math.atan2(b.y-a.y,b.x-a.x));an=an-180 if an>90 else an+180 if an<-90 else an
    label(nm,*X((m.x,m.y)),44,ang=an);seen.append((nm,m.x,m.y))
print(seen)
for g,(x,y),_ in P:
    nm=g.get('name:en') or g.get('name')
    if nm and max(abs(x),abs(y))<1450 and ('place' in g or g.get('amenity') in('place_of_worship','university','school','hospital') or g.get('shop')=='mall' or nm in('Lubnan city','Cihan market')):
        if any(math.hypot(s[1]-x,s[2]-y)<190 for s in seen) or math.hypot(x,y)<50 and 0:continue
        label(nm,*X((x,y)),52 if 'place' in g else 36,'#1b2743' if 'place' in g else '#4f5d3a');seen.append((nm,x,y))
im.save('geo/map.png')
# ---------- data for 3D surroundings (scene frame)
random.seed(4);B=[]
for g,b in [(g,b) for g,b in osmb]+[({},q) for q in msb]:
    for q in getattr(b,'geoms',[b]):
        c=sc(q.centroid.x,q.centroid.y);r=math.hypot(*c)
        if r>1100 or q.area<25: continue
        # keep clear of the Happy Land plot itself
        if -16<c[0]<16 and -30<c[1]<14: print('dropped on plot',c,q.area);continue
        h=float(g['height']) if g.get('height','').replace('.','').isdigit() else 3.3*int(g['building:levels']) if g.get('building:levels','').isdigit() else None
        kind='mosque' if g.get('religion')=='muslim' else 'flat' if g.get('building')=='apartments' else 'house'
        if h is None: h=random.choice([4,7,7,7.4,10]) if q.area<260 else random.choice([7,10,12])
        s=q.simplify(.4).exterior.coords[:-1];B.append([kind[0],round(h,1)]+[round(v,1) for a in s for v in sc(*a)])
json.dump(B,open('geo/site_b.json','w'),separators=(',',':'));print('buildings',len(B))
json.dump([[w]+[round(v,1) for a in p for v in sc(*a)] for g,p,w in roads if min(math.hypot(*a) for a in p)<1300],open('geo/site_r.json','w'),separators=(',',':'))
