# Sentinel-2 + elevation, resampled onto the scene frame (x right, z front; metres from the pin)
import rasterio,math,numpy as np,urllib.request,io,sys
from rasterio.warp import reproject,Resampling,transform
from rasterio.transform import Affine
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
LAT,LON=35.5334851,45.4170741
S='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/38/S/NE/2026/4/S2B_38SNE_20260417_0_L2A/TCI.tif'
r=rasterio.open(S);x,y=transform('EPSG:4326',r.crs,[LON],[LAT]);X0,Y0=x[0],y[0];print(r.crs,X0,Y0,r.bounds)
ux,uy=-.859,.511   # scene +x in east,north ; +z = (.511,.859)
def grid(size,n):
    # pixel (c,r): X=(c-n/2)*s, Z=(r-n/2)*s ; E=ux*X+.511*Z ; N=.511*X+.859*Z
    s=size/n;return Affine(ux*s,.511*s,X0-(ux+.511)*size/2, .511*s,.859*s,Y0-(.511+.859)*size/2)
def img(size,n,out):
    d=np.zeros((3,n,n),'uint8');reproject(rasterio.band(r,[1,2,3]),d,dst_transform=grid(size,n),dst_crs=r.crs,resampling=Resampling.cubic if size/n<11 else Resampling.average)
    Image.fromarray(d.transpose(1,2,0)).save(out);return d
img(16000,2048,'geo/s2_near.png');img(64000,1600,'geo/s2_far.png')
# elevation: terrarium tiles
def tile(z,a,b):
    q=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{a}/{b}.png'
    im=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(q).read())).convert('RGB')).astype('f4');return a,b,im[...,0]*256+im[...,1]+im[...,2]/256-32768
def dem(z,half):
    n=1<<z;f=lambda la,lo:((lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
    dl=half/111000;a0,b1=f(LAT-dl,LON-dl*1.25);a1,b0=f(LAT+dl,LON+dl*1.25)
    A=range(int(a0),int(a1)+1);B=range(int(b0),int(b1)+1);m=np.zeros((len(B)*256,len(A)*256),'f4')
    with ThreadPoolExecutor(12) as ex:
        for a,b,v in ex.map(lambda t:tile(z,*t),[(a,b) for a in A for b in B]): m[(b-B[0])*256:(b-B[0]+1)*256,(a-A[0])*256:(a-A[0]+1)*256]=v
    W=40075016.686/n/256;T=Affine(W,0,A[0]*256*W-20037508.343,0,-W,20037508.343-B[0]*256*W);return m,T
def put(z,half,size,n,out):
    m,T=dem(z,half);d=np.zeros((n,n),'f4');reproject(m,d,src_transform=T,src_crs='EPSG:3857',dst_transform=grid(size,n),dst_crs=r.crs,resampling=Resampling.cubic if z>11 else Resampling.average);np.save(out,d);print(out,d.min(),d.max(),d[n//2,n//2])
put(13,13500,16000,512,'geo/d_near.npy');put(10,50000,64000,512,'geo/d_far.npy')
