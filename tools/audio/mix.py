"""Cuts the CC0 field recordings into seamless room-tone loops and a sprite of short sounds.
usage: mix.py <folder with the Freesound mp3s + meta.json> <public/audio>"""
import sys,json,subprocess,os,numpy as np
from scipy.signal import butter,sosfiltfilt
S,O=sys.argv[1:3]; R=44100; used=set()
def load(i,ch=2):
    f=f'{S}/{i}.mp3'
    if not os.path.exists(f) or os.path.getsize(f)<3000: return None
    used.add(str(i)); a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac',str(ch),'-ar',str(R),'-'],capture_output=True).stdout,np.float32); return a.reshape(-1,ch).astype(np.float64)
def eq(a,lo=None,hi=None):
    if lo: a=sosfiltfilt(butter(2,lo,'high',fs=R,output='sos'),a,axis=0)
    if hi: a=sosfiltfilt(butter(2,hi,'low',fs=R,output='sos'),a,axis=0)
    return a
def steady(a,L):
    """quietest, most even stretch: no single event stands out when it repeats"""
    n=R//4; e=np.sqrt((a[:len(a)//n*n].mean(1).reshape(-1,n)**2).mean(1))+1e-7; w=int((L+3)*4)
    if len(e)<=w: return a
    sc=[np.log(e[i:i+w]).std()+.25*np.log(e[i:i+w].max()/np.median(e[i:i+w])) for i in range(len(e)-w)]; i=int(np.argmin(sc)); return a[i*n:(i+w)*n]
def enc(a,n,br): subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac',str(a.shape[1]),'-i','-','-c:a','libmp3lame','-b:a',br,f'{O}/{n}.mp3'],input=a.astype(np.float32).tobytes(),check=True)
def loop(n,src,L,lo,hi,db,soft=True):
    a=next((x for x in map(load,src) if x is not None),None)
    if a is None: print('missing',n); return
    a=eq(steady(a,L),lo,hi); X=2*R; L=min(L,(len(a)-X)//R); N=L*R; b=a[:N].copy(); k=np.linspace(0,np.pi/2,X)[:,None]; b[:X]=b[:X]*np.sin(k)+a[N:N+X]*np.cos(k)
    g=10**(db/20)/np.sqrt((b**2).mean()); b*=g
    if soft: t=10**(db/20)*4; b=np.tanh(b/t)*t        # rounds off stray peaks
    p=R//5; out=np.concatenate([b[-p:],b,b[:p]]); enc(out,n,'80k'); IDX['loops'][n]=[.2,.2+N/R]; print(n,L,'s peak',round(float(abs(out).max()),2))
IDX={'loops':{},'fx':{}}
loop('city',[444660,631975],24,60,9000,-26); loop('wind',[383506],20,80,5000,-26); loop('cafe',[404478,370973],28,120,9000,-27); loop('gym',[360629,248247],26,70,10000,-29)
loop('hall',[248247,381411],26,70,5200,-33); loop('play',[263568,705006],28,160,9000,-29); loop('night',[451946,396763],26,120,9000,-31); loop('belt',[503197,243654],12,90,7000,-26)
bank=[]; at=.1
def fx(n,i,t0,t1,lo=None,hi=None,peak=-6,fade=.06,rate=1):
    global at
    a=load(i,1)
    if a is None: return
    a=eq(a[int(t0*R):int(t1*R)],lo,hi)
    if rate!=1: a=np.interp(np.arange(0,len(a)-1,rate),np.arange(len(a)),a[:,0])[:,None]
    f=min(len(a)//2,int(fade*R)); i0=min(len(a)//8,int(.004*R)); a[:i0]*=np.linspace(0,1,i0)[:,None]; a[-f:]*=np.linspace(1,0,f)[:,None]**1.5; a*=10**(peak/20)/abs(a).max()
    bank.append((at,a)); IDX['fx'].setdefault(n,[]).append([round(at,4),round(len(a)/R,4)]); at+=len(a)/R+.12
def onsets(i,n,L,thr=.25,gap=.5,lo=None):
    a=load(i,1)
    if a is None: return []
    h=R//200; e=abs(eq(a,lo))[:len(a)//h*h,0].reshape(-1,h).max(1); o=[];last=-9
    for k in np.argsort(-e):
        t=k/200
        if all(abs(t-x)>gap for x in o) and t+L<len(a)/R: o.append(t)
        if len(o)>=n: break
    return sorted(max(0,t-.02) for t in o)
for t in(20,62,118): fx('steam',628843,t,t+2.6,300,11000,-13,.9)
fx('cup',568758,0,.7,peak=-12); [fx('cup',455010,t,t+.5,150,peak=-14) for t in onsets(455010,3,.5)]
[fx('stir',455010,t,t+1.5,200,peak=-17,fade=.3) for t in(2.5,5.1)]
fx('page',166193,1.25,2.6,200,peak=-17,fade=.3); fx('page',166193,3.0,4.6,200,peak=-17,fade=.3)
[fx('clank',766862,t,t+1.1,90,9000,-10,.5) for t in onsets(766862,2,1.1)]; [fx('clank',655899,t,t+.9,90,9000,-12,.4) for t in onsets(655899,2,.9)]
[fx('thud',53985,t,t+.42,45,6500,-7,.2) for t in onsets(53985,5,.42)]
[fx('land',74488,t,t+.5,35,1500,-8,.25,.72) for t in onsets(74488,4,.5)]
[fx('creak',168640,t,t+1.1,180,6000,-21,.35) for t in(3.0,14.2,21.4,29.8)]
[fx('boing',540276,t,t+.7,40,4000,-10,.3) for t in onsets(540276,4,.7)] or [fx('boing',74488,t,t+.45,35,900,-10,.25,.6) for t in onsets(74488,3,.45)]
[fx('splash',553890,t,t+1.2,200,9000,-12,.5) for t in onsets(553890,4,1.2,gap=1)]
if 'splash' not in IDX['fx']: 
    # many small light knocks: cups and plastic, pitched up and scattered
    a=load(568758,1)
    for v in range(3):
        rg=np.random.default_rng(v); o=np.zeros((int(1.1*R),1))
        for k in range(34):
            r=rg.uniform(.55,1.0); x=np.interp(np.arange(0,.05*R,r),np.arange(len(a)),a[:,0]); x*=np.exp(-np.arange(len(x))/R*90)*rg.uniform(.2,1); s=int(min(.95,rg.gamma(2,.14))*R); o[s:s+len(x),0]+=x[:len(o)-s]
        o=eq(o,200,3500); o*=10**(-14/20)/abs(o).max(); bank.append((at,o)); IDX['fx'].setdefault('splash',[]).append([round(at,4),1.1]); at+=1.25
b=np.zeros((int((at+.1)*R),1))
for t,a in bank: i=int(t*R); b[i:i+len(a)]+=a
enc(b,'foley','96k'); json.dump(IDX,open(f'{O}/index.json','w'),separators=(',',':'))
M=json.load(open(f'{S}/meta.json')); json.dump([dict(title=M[i]['title'],author=M[i]['author'],url=M[i]['url']) for i in sorted(used)],open(f'{O}/credits.json','w'),indent=1,ensure_ascii=False)
print({k:len(v) for k,v in IDX['fx'].items()},len(used),'sources')
