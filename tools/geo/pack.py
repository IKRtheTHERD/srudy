"""pack.py <geo dir> <out>: web versions of the terrain, map, buildings and a ground material mask around the plot (scene frame, metres)"""
import sys,json,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance
src,out=sys.argv[1:3]; SITE=767.6
for n,px,crop,size in(('near',2048,1,16000),('far',1100,.6875,44000)):
    im=Image.open(f'{src}/s2_{n}.png').convert('RGB'); w=im.width; c=round(w*crop); o=(w-c)//2; im=im.crop((o,o,o+c,o+c)).resize((px,px),Image.LANCZOS) if c!=px else im
    im=ImageEnhance.Color(im).enhance(.82); im.save(f'{out}/{n}.webp',quality=82)
    d=np.load(f'{src}/d_{n}.npy'); k=d.shape[0]; c=round(k*crop); o=(k-c)//2; d=d[o:o+c,o:o+c]; d=np.asarray(Image.fromarray(d).resize((256,256),Image.BILINEAR)); ((d-SITE)*10).round().astype('<i2').tofile(f'{out}/{n}.bin')
    y,x=np.mgrid[:256,:256]; r=np.hypot(x-127.5,y-127.5)*size/256; print(n,'relief within 300 m',np.ptp(d[r<300]) if n=='near' else '',d.min(),d.max())
Image.open(f'{src}/map.png').convert('RGB').resize((3072,3072),Image.LANCZOS).save(f'{out}/map.webp',quality=86)
B=json.load(open(f'{src}/site_b.json')); R=json.load(open(f'{src}/site_r.json')); json.dump(B,open(f'{out}/buildings.json','w'),separators=(',',':'))
# mask: R asphalt, G paving, B green; 400 m square, 4096 px
S=400;N=4096;k=N/S;X=lambda x,z:((x+S/2)*k,(z+S/2)*k); a=Image.new('L',(N,N),0);p=Image.new('L',(N,N),0);g=Image.new('L',(N,N),0);l=Image.new('L',(N,N),0);da,dp,dg,dl=[ImageDraw.Draw(i) for i in(a,p,g,l)]
def line(d,q,w,f):
    d.line([X(*c) for c in q],fill=f,width=max(1,round(w*k)),joint='curve')
    for c in q: x,y=X(*c); r=w*k/2; d.ellipse((x-r,y-r,x+r,y+r),fill=f)
pts=lambda r:list(zip(r[1::2],r[2::2]))
for r in R: line(dp,pts(r),r[0]+4.2,255)
for r in R: line(dp,pts(r),r[0]+.2,0); 
for r in R: line(da,pts(r),r[0],255)
dg.rounded_rectangle([*X(-17,18.5),*X(34,20.6)],radius=12,fill=255); da.rounded_rectangle([*X(-17,18.5),*X(34,20.6)],radius=12,fill=0)           # planted median seen in the photographs
for cx,cz in((-27.7,19.3),(45.1,20.3)): dg.ellipse([*X(cx-4.6,cz-4.6),*X(cx+4.6,cz+4.6)],fill=255)
for b in B:
    q=list(zip(b[2::2],b[3::2])); cx=sum(c[0] for c in q)/len(q); cz=sum(c[1] for c in q)/len(q)
    if max(abs(cx),abs(cz))<190: dp.polygon([X(cx+(x-cx)*1.25,cz+(z-cz)*1.25) for x,z in q],fill=190)
dp.rectangle([*X(-17,-27.5),*X(14.5,11.3)],fill=255); da.rectangle([*X(-17,-27.5),*X(14.5,11.2)],fill=0)
for r in R:
    if r[0]>=9: 
        q=pts(r)
        for (x0,z0),(x1,z1) in zip(q,q[1:]):
            L=math.hypot(x1-x0,z1-z0); t=0
            while t<L: u=min(L,t+3); dl.line([X(x0+(x1-x0)*t/L,z0+(z1-z0)*t/L),X(x0+(x1-x0)*u/L,z0+(z1-z0)*u/L)],fill=255,width=2); t+=9
m=Image.merge('RGB',(a,p,g)).filter(ImageFilter.GaussianBlur(.8)); m.resize((2048,2048),Image.LANCZOS).save(f'{out}/ground.webp',quality=88); l.resize((2048,2048),Image.LANCZOS)
