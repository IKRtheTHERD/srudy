"""textures.py <poly haven dir> <out>: normalise scanned textures so one file serves several tints. c=colour/grey detail, n=normal.xy + roughness"""
import sys,json,cv2,numpy as np,os
src,out=sys.argv[1:3]; M=json.load(open(os.path.dirname(os.path.abspath(__file__))+'/mats.json')); os.makedirs(out,exist_ok=True); done=set()
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4); srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,0,None)**(1/2.4)-.055)
def one(t,gray,size=1024):
    im=lin(cv2.imread(f'{src}/{t}_d.jpg').astype(np.float32)/255); 
    if gray: im=(im@np.array([.114,.587,.299],np.float32))[...,None].repeat(3,2)
    low=cv2.GaussianBlur(cv2.copyMakeBorder(im,256,256,256,256,cv2.BORDER_WRAP),(0,0),120)[256:-256,256:-256]; im=im/low**.6*im.mean((0,1))**.6     # remove large blotches that reveal tiling
    im=im/im.mean((0,1))*.4; im=cv2.resize(im,(size,size),interpolation=cv2.INTER_AREA); cv2.imwrite(f'{out}/{t}_{"g" if gray else "c"}.webp',np.clip(srgb(np.clip(im,0,1))*255,0,255).astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,80])
    n=cv2.imread(f'{src}/{t}_n.jpg'); r=cv2.imread(f'{src}/{t}_r.jpg')[...,1].astype(np.float32); r=np.clip(r/max(r.mean(),1)*128,0,255).astype(np.uint8); o=np.dstack([r,n[...,1],n[...,2]]); o=cv2.resize(o,(768,768),interpolation=cv2.INTER_AREA); cv2.imwrite(f'{out}/{t}_n.webp',o,[cv2.IMWRITE_WEBP_QUALITY,82])
for n,m in M.items():
    if 't' in m and (m['t'],m.get('gray'))not in done: done.add((m['t'],m.get('gray'))); one(m['t'],m.get('gray'))
for t,g in(('asphalt_04',1),('gravel_floor_02',0),('gravel_ground_01',0),('concrete_pavers_02',1),('leafy_grass',0),('dirt_floor',0),('clay_roof_tiles_02',0)): one(t,g)
print(sum(os.path.getsize(out+'/'+f) for f in os.listdir(out))//1024,'KB',len(os.listdir(out)))
