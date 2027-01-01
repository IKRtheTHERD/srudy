"""light.py <npz> <out dir> <name>: denoise, fill chart gutters, encode day/lamp lightmaps (sqrt, 8 bit WebP) and the irradiance volume (half float)"""
import sys,json,os,ctypes,glob
tb=glob.glob(sys.prefix+'/lib/**/oidn/**/libtbb.so.12*',recursive=True)
if tb: ctypes.CDLL(tb[0],mode=ctypes.RTLD_GLOBAL)
import numpy as np,cv2
from scipy import ndimage as nd
src,out,name=sys.argv[1:4]; z=np.load(src); meta={'lo':z['lo'].tolist(),'hi':z['hi'].tolist()}
def denoise(a):
    try:
        import oidn
        d=oidn.NewDevice(); oidn.CommitDevice(d); f=oidn.NewFilter(d,'RTLightmap'); r=np.zeros_like(a); oidn.SetSharedFilterImage(f,'color',a,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]); oidn.SetSharedFilterImage(f,'output',r,oidn.FORMAT_FLOAT3,a.shape[1],a.shape[0]); oidn.CommitFilter(f); oidn.ExecuteFilter(f); print('oidn ok'); return r
    except Exception as e: print('OIDN unavailable, bilateral instead:',e); return cv2.bilateralFilter(a,5,.15,2)
for k in('day','lamp'):
    a=np.ascontiguousarray(z[k].astype(np.float32)); mask=a.sum(2)>0
    if not mask.any(): meta[k]=0; continue
    i=nd.distance_transform_edt(~mask,return_distances=False,return_indices=True); a=np.ascontiguousarray(a[i[0],i[1]]); a=denoise(a)
    s=float(np.percentile(a[mask],99.85)); meta[k]=round(s,4); e=np.sqrt(np.clip(a/s,0,1)); e=(e*255+np.random.default_rng(1).random(e.shape)-.5)
    cv2.imwrite(f'{out}/{name}_{k}.webp',np.clip(e,0,255).astype(np.uint8)[::-1,:,::-1],[cv2.IMWRITE_WEBP_QUALITY,90]); print(k,'scale %.2f mean %.3f'%(s,a[mask].mean()),os.path.getsize(f'{out}/{name}_{k}.webp')//1024,'KB')
def fix(v):  # probes caught inside solid objects borrow from their neighbours
    v=v.astype(np.float32); bad=v.sum((3,4))<1e-3
    for _ in range(6):
        if not bad.any(): break
        w=(~bad).astype(np.float32); n=nd.uniform_filter(w,3,mode='constant')+1e-9; f=np.stack([np.stack([nd.uniform_filter(v[...,d,c]*w,3,mode='constant')/n for c in range(3)],-1) for d in range(6)],-2); ok=bad&(n>1e-3); v[ok]=f[ok]; bad&=~ok
    return v
a,b=fix(z['vday']),fix(z['vlamp']); meta['n']=list(a.shape[:3])[::-1]; np.stack([a,b]).astype('<f2').tofile(f'{out}/{name}_vol.bin'); print('volume mean day %.3f lamp %.3f'%(a.mean(),b.mean()))
json.dump(meta,open(f'{out}/{name}_gi.json','w'))
for k in('day','lamp'):      # half size copies for phones
    p=f'{out}/{name}_{k}.webp'
    if os.path.exists(p): a=cv2.imread(p); cv2.imwrite(f'{out}/{name}_{k}_s.webp',cv2.resize(a,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,88])
