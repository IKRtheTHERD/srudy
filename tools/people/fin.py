# Dressed .blend -> optimised atlas mesh + GLB. usage: fin.py name [render]
import bpy,bmesh,os,sys,json,math,numpy as np
from mathutils import Vector,Matrix,noise
from mathutils.bvhtree import BVHTree
W=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,W)
from cast import CAST
import cv2
name=sys.argv[1];c=CAST[name];D=W+'/mh/data/';TMP=f'{W}/ppl/{name}_t/';os.makedirs(TMP,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=f'{W}/ppl/{name}.blend')
bn,rn=json.load(open(f'{W}/ppl/{name}.json'));b=bpy.data.objects[bn];rig=bpy.data.objects[rn]
SC=bpy.context.scene
objs=[o for o in bpy.data.objects if o.type=='MESH' and o is not b]
ward=[o for o in objs if o.get('kind')=='clothes']
def only(*a):
    bpy.ops.object.select_all(action='DESELECT')
    for o in a:o.select_set(True)
    bpy.context.view_layer.objects.active=a[0]
for o in objs+[b]:
    for m in list(o.modifiers): o.modifiers.remove(m)
    mw=o.matrix_world.copy();o.parent=None;o.matrix_world=mw;only(o);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
only(rig);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# --- body: drop helpers
me=b.data;gi=b.vertex_groups['body'].index
def drop(o,keepv):
    bm=bmesh.new();bm.from_mesh(o.data);bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not keepv[v.index]],context='VERTS');bm.to_mesh(o.data);bm.free();o.data.update()
for o in objs+[b]:
    if o.data.shape_keys:
        for q in o.data.shape_keys.key_blocks:q.value=0
LIP=[v.co.copy() for v in me.vertices if any(b.vertex_groups[g.group].name=='lips' for g in v.groups)]
k=np.zeros(len(me.vertices),bool)
for v in me.vertices:
    for g in v.groups:
        if g.group==gi: k[v.index]=True
drop(b,k)
def tree(os_,f=None):
    V=[];F=[]
    for o in os_:
        n=len(V);V+=[v.co.copy() for v in o.data.vertices]
        arm=[sum(g.weight for g in v.groups if o.vertex_groups[g.group].name[:5] in('upper','lower','hand_'))>.35 for v in o.data.vertices] if f else None
        F+=[[n+i for i in p.vertices] for p in o.data.polygons if not f or not any(arm[i] for i in p.vertices)]
    return BVHTree.FromPolygons(V,F)
bone=lambda n:rig.data.bones[n]
Hz=max(v.co.z for v in b.data.vertices);S=Hz/1.75
bodyT=tree([b]);wearT=tree(ward)
def newmesh(n,V,F,UV,src,kind='made'):
    m=bpy.data.meshes.new(n);m.from_pydata(V,[],F);m.update();uv=m.uv_layers.new(name='UVMap')
    for l in m.loops: uv.data[l.index].uv=UV[l.vertex_index]
    for p in m.polygons:p.use_smooth=True
    o=bpy.data.objects.new(n,m);SC.collection.objects.link(o);o['kind']=kind;o['src']=src
    return o
def weights(o,srcs):
    only(o);
    for s in srcs:s.select_set(True)
    for g in b.vertex_groups:
        if g.name in rig.data.bones and g.name not in o.vertex_groups:o.vertex_groups.new(name=g.name)
    from mathutils.kdtree import KDTree
    L=[(s,v) for s in srcs for v in s.data.vertices];kd=KDTree(len(L))
    for i,(s,v) in enumerate(L):kd.insert(v.co,i)
    kd.balance()
    for v in o.data.vertices:
        acc={};tot=0
        for co,i,d in kd.find_n(v.co,6):
            w=1/(d+.004);s,sv=L[i]
            for g in sv.groups:
                n=s.vertex_groups[g.group].name
                if n in rig.data.bones: acc[n]=acc.get(n,0)+g.weight*w
        tot=sum(acc.values()) or 1
        for n,w in acc.items():
            if w/tot>.01:o.vertex_groups[n].add([v.index],w/tot,'REPLACE')
CH=sum(v.z for v in LIP)/len(LIP)-.047*S;head=bone('head').head_local.copy();head.z=CH;neck=bone('neck_01').head_local
if c.get('hijab'):
    # Shell of rays around the head, open at the face, then a loose drape over neck, shoulders and chest.
    hv=[v.co for v in b.data.vertices if v.co.z>head.z+.02*S]
    top=max(v.z for v in hv);fy=min(v.y for v in hv);by=max(v.y for v in hv)
    R=(top-head.z)/2;C=Vector((0,fy+.098*S,head.z+R*1.0));A=72;V=[];UV=[];F=[]
    ax=Vector((0,-1,0));up=Vector((0,0,1));rt=Vector((1,0,0));NR=20;prof=[]
    def cast(d):
        h=bodyT.ray_cast(C+d*.6,-d);return (h[0]-C).length if h[0] else R
    for j in range(NR+1):
        t=j/NR;row=[]
        for i in range(A):
            a=2*math.pi*i/A+math.pi;u=math.cos(a);q=math.sin(a)
            op=(.86 if u>0 else 1.16)*abs(u)**1.5+.93*(1-abs(u)**1.5);th=op+(math.pi-op)*t
            d=(ax*math.cos(th)+(up*u+rt*q)*math.sin(th)).normalized();row.append([d,cast(d)])
        prof.append(row)
    r=np.array([[x[1] for x in q] for q in prof]);dz=np.array([[x[0].z for x in q] for q in prof])
    cap=R*np.where(dz<-.2,1.05,1.32);r=np.minimum(r,cap)
    r0=r[0].copy()
    for _ in range(4): r=(r*2+np.roll(r,1,1)+np.roll(r,-1,1)+np.vstack([r[:1],r[:-1]])+np.vstack([r[1:],r[-1:]]))/6
    r=np.maximum(r,np.minimum(np.array([[x[1] for x in q] for q in prof]),cap)-.002);r[0]=np.maximum(r0,r[0]-.004)
    for j in range(NR+1):
        for i in range(A):
            d=prof[j][i][0];t=j/NR;a=2*math.pi*i/A+math.pi
            f=.0045*S*math.sin(t*22+2.2*math.sin(a*2)+a)*min(1,t*4)*(1-t)+.005*S*noise.noise(d*4)*min(1,t*4)
            roll=.006*S*(1 if j==1 else .0)
            V.append(C+d*(r[j][i]+.010*S+f+roll));UV.append((i/A*3,t*1.2))
    for j in range(NR):
        for i in range(A):
            p=j*A+i;q=j*A+(i+1)%A
            if max(V[x].z for x in (p,q,p+A,q+A))<head.z-.015*S and j>1:continue
            F.append((p,q,q+A,p+A))
    shell=newmesh('hijabA',V,F,UV,'hijab')
    both=tree([b]+[w for w in ward if 'shoe' not in w['src']]);V=[];UV=[];F=[];N=30;cy=neck.y*.6+(fy+.098*S)*.4;Z0=neck.z+.03*S
    sh=Vector((0,0,-1))
    for j in range(N):
        t=j/(N-1)
        for i in range(A):
            a=2*math.pi*i/A+math.pi;dx=math.sin(a);dy=-math.cos(a);fr=max(0,math.cos(a));side=abs(math.sin(a))
            topz=head.z+(.055-.064*fr**.7)*S;k_=min(1,t/.36);z=topz+(Z0-topz)*k_
            h=bodyT.ray_cast(Vector((dx*.4,cy+dy*.4,z)),Vector((-dx,-dy,0)));rn=(h[0]-Vector((0,cy,z))).length if h[0] else .06*S
            rn=min(rn,(.078 if z<head.z else .092)*S)+.010*S
            if fr>.3 and t<.12:rn=min(rn,.066*S+t*.1)
            out=max(0,(t-.30)/.70);rr=rn+(.105+.055*side+.02*fr)*S*out**1.1
            x=dx*rr;y=cy+dy*rr*(1-.1*fr*out);fold=(.0065*math.sin(a*4+t*8+1.4*math.sin(a*2))+.0035*math.sin(a*9-t*13))*min(1,t*3)*S
            if t>.28:
                h=both.ray_cast(Vector((x,y,head.z-.03*S)),sh);zz=(h[0].z if h[0] else -9);zz=max(zz,Z0-(.19*fr+.13)*S*out)+.017*S
                z=max(zz,Z0-(Z0-zz)*min(1,out*2.5)) if zz<Z0 else zz
            V.append(Vector((x+dx*fold,y+dy*fold,z+abs(fold)*.5)));UV.append((i/A*3,1.3+t*1.2))
    P=np.array([tuple(v) for v in V]).reshape(N,A,3)
    for _ in range(2):
        Q=(P+np.roll(P,1,1)+np.roll(P,-1,1)+np.concatenate([P[:1],P[:-1]])+np.concatenate([P[1:],P[-1:]]))/5;Q[0]=P[0];P=P*.4+Q*.6
    V=[Vector(x) for x in P.reshape(-1,3)]
    for j in range(N-1):
        for i in range(A):
            p=j*A+i;q=j*A+(i+1)%A;F.append((p,p+A,q+A,q))
    drape=newmesh('hijabB',V,F,UV,'hijab')
    for o in (shell,drape):
        weights(o,[b]+[w for w in ward if 'shoe' not in w['src']]);only(o)
        m=o.modifiers.new('s','SOLIDIFY');m.thickness=.004*S;m.offset=1;bpy.ops.object.modifier_apply(modifier='s')
        ward.append(o);objs.append(o)
if c.get('apron'):
    wT=tree([x for x in ward if 'shoe' not in x['src']],True);V=[];UV=[];F=[];A=30;N=34;zt=neck.z-.17*S;zb=bone('thigh_l').head_local.z-.36*S
    cy=bone('spine_02').head_local.y;R_=np.zeros((N,A))
    for j in range(N):
        z=zt+(zb-zt)*j/(N-1);waist=min(1,max(0,(j/(N-1)-.22)/.12))
        for i in range(A):
            a=(i/(A-1)-.5)*2*(.62+.75*waist);d=Vector((math.sin(a),-math.cos(a),0));h=wT.ray_cast(Vector((0,cy,z))+d*.6,-d)
            R_[j,i]=(h[0]-Vector((0,cy,z))).length if h[0] else 0
    for j in range(1,N):  # hangs from the widest point above
        R_[j]=np.maximum(R_[j],R_[j-1]-.012) if j>N*.3 else R_[j]
        R_[j][R_[j]==0]=R_[j-1][R_[j]==0]
    for _ in range(4): P=np.pad(R_,1,mode='edge');R_=(P[1:-1,1:-1]*2+P[:-2,1:-1]+P[2:,1:-1]+P[1:-1,:-2]+P[1:-1,2:])/6
    for j in range(N):
        z=zt+(zb-zt)*j/(N-1);waist=min(1,max(0,(j/(N-1)-.22)/.12))
        for i in range(A):
            a=(i/(A-1)-.5)*2*(.62+.75*waist);rr=R_[j,i]+.013*S+.004*math.sin(a*9)*max(0,j/N-.45)
            V.append(Vector((math.sin(a)*rr,cy-math.cos(a)*rr,z)));UV.append((i/(A-1)*1.5,j/(N-1)*2))
    for j in range(N-1):
        for i in range(A-1):p=j*A+i;F.append((p,p+A,p+A+1,p+1))
    ap=newmesh('apron',V,F,UV,'apron')
    weights(ap,[w for w in ward if 'shoe' not in w['src']]);only(ap);m=ap.modifiers.new('s','SOLIDIFY');m.thickness=.004;m.offset=1;bpy.ops.object.modifier_apply(modifier='s')
    ward.append(ap);objs.append(ap)
# --- remove skin hidden by clothing (and hair hidden by a scarf)
def hide(o,T,reach,tuck=.007):
    n=len(o.data.vertices);h=np.zeros(n,bool)
    for v in o.data.vertices:
        r=T.ray_cast(v.co+v.normal*.0005,v.normal,reach*S);r2=T.ray_cast(v.co-v.normal*.02*S,v.normal,.022*S)
        h[v.index]=bool(r[0]) or bool(r2[0])
    full=h.copy()
    for _ in range(2):   # keep a margin near openings
        k=h.copy()
        for e in o.data.edges:
            a,b_=e.vertices
            if h[a]!=h[b_]: k[a]=k[b_]=False
        h=k
    N_=[v.normal.copy() for v in o.data.vertices]
    for i in np.nonzero(full&~h)[0]:   # and tuck that margin under the cloth, so it cannot poke through when a limb bends
        d=N_[i]*(-tuck*S); o.data.vertices[i].co+=d
        if o.data.shape_keys:
            for q in o.data.shape_keys.key_blocks: q.data[i].co+=d
    drop(o,~h)
# tops worn over the waistband: lift the hem clear of what is below, then remove the covered cloth
over=[o for o in ward if any(x in o['src'] for x in('sweater','polo'))];low=[o for o in ward if any(x in o['src'] for x in('pants','skirt'))]
if over and low:
    TL=tree(low)
    for o in over:
        me_=o.data;D_=np.zeros(len(me_.vertices))
        for v in me_.vertices:
            r=TL.ray_cast(v.co-v.normal*.002,v.normal,.07*S)
            if r[0] is not None and r[1].dot(v.normal)>-.2: D_[v.index]=r[3]+.006*S
        E_=np.array([e.vertices[:] for e in me_.edges])
        for _ in range(4): K=D_.copy();np.maximum.at(K,E_[:,0],D_[E_[:,1]]*.8);np.maximum.at(K,E_[:,1],D_[E_[:,0]]*.8);D_=K
        NN=[v.normal.copy() for v in me_.vertices]
        for i,d in enumerate(D_): me_.vertices[i].co+=Vector((NN[i].x,NN[i].y,0))*float(d)
        me_.update()
    TO=tree(over)
    for o in low: hide(o,TO,.06,.010)
T=tree(ward)
hide(b,T,.05)
if c.get('hijab') and 1:   # anything of the head behind the scarf
    k=np.ones(len(b.data.vertices),bool)
    for v in b.data.vertices:
        if v.co.z>head.z+.01*S and v.co.y>C.y+.05*S:k[v.index]=False
    drop(b,k)
    k=np.ones(len(b.data.vertices),bool);hz=max(v.co.z for v in b.data.vertices)   # and the crown, which would show through at the front edge
    for v in b.data.vertices:
        if v.co.z>hz-.05*S:
            h=T.ray_cast(v.co-v.normal*.01*S,v.normal,.05*S)
            if h[0]: v.co-=v.normal*(.011*S); k[v.index]=v.co.z<hz-.022*S
    drop(b,k)
for o in objs:
    if o['src']=='teeth_base': only(o);o.shape_key_clear();m=o.modifiers.new('d','DECIMATE');m.ratio=.16;bpy.ops.object.modifier_apply(modifier='d')
# --- textures
def rd(p,a=False):
    im=cv2.imread(p,cv2.IMREAD_UNCHANGED);im=im if im.ndim==3 else cv2.cvtColor(im,cv2.COLOR_GRAY2BGR)
    return im.astype(np.float32)/255
lin=lambda x:np.where(x<=.04045,x/12.92,((x+.055)/1.055)**2.4);srgb=lambda x:np.where(x<=.0031308,x*12.92,1.055*np.clip(x,0,None)**(1/2.4)-.055)
def find(d,*k):
    for kk in k:
        for f in sorted(os.listdir(d)):
            if kk in f.lower() and f.lower().endswith(('.png','.jpg')):return d+'/'+f
def mhmat(d,key):
    for f in os.listdir(d):
        if f.endswith('.mhmat'):
            for l in open(d+'/'+f,errors='ignore'):
                s=l.split()
                if len(s)>1 and s[0].lower()==key.lower():
                    p=d+'/'+os.path.basename(' '.join(s[1:]))
                    if os.path.exists(p):return p
def img(arr,n,cs='sRGB'):
    p=TMP+n+'.png';cv2.imwrite(p,np.clip(arr*255,0,255).astype(np.uint8));i=bpy.data.images.load(p,check_existing=False);i.colorspace_settings.name=cs;return i
def tint(im,col,con=1.0):
    L=lin(im[...,:3]);y=L@np.array([.114,.587,.299],np.float32);al=im[...,3] if im.shape[2]==4 else np.ones_like(y);m=y[al>.3].mean()
    f=np.clip(y/max(m,1e-3),0,3)**con;out=srgb(np.clip(f[...,None]*np.array(col[::-1],np.float32),0,1));return np.dstack([out,im[...,3]]) if im.shape[2]==4 else out
fab=rd(W+'/ph/t/cotton_jersey_d.jpg');fabn=W+'/ph/t/cotton_jersey_n.jpg'
RO={'skin':.5,'eyes':.06,'teeth':.2,'hijab':.82,'apron':.85,'shoes':.5}
def mat(o,imc,nrm=None,ro=.85,alpha=False,flip=False,nsc=1):
    m=bpy.data.materials.new(o.name+'_m');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();N=nt.nodes.new;L=nt.links.new
    out=N('ShaderNodeOutputMaterial');p=N('ShaderNodeBsdfPrincipled');t=N('ShaderNodeTexImage');t.image=imc;L(t.outputs[0],p.inputs['Base Color']);p.inputs['Roughness'].default_value=ro
    if nrm:
        tn=N('ShaderNodeTexImage');tn.image=bpy.data.images.load(nrm,check_existing=True);tn.image.colorspace_settings.name='Non-Color';nm=N('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=nsc;L(tn.outputs[0],nm.inputs['Color']);L(nm.outputs[0],p.inputs['Normal'])
    L(p.outputs[0],out.inputs[0]);o.data.materials.clear();o.data.materials.append(m)
    for q in o.data.polygons:q.material_index=0
    return m
H_=[]
for o in objs:
    if o['kind']=='hair' and len(o.data.vertices)<5000:
        keys=bool(o.data.shape_keys);only(o)
        if keys:o.shape_key_clear()
        m=o.modifiers.new('s','SUBSURF');m.levels=1;bpy.ops.object.modifier_apply(modifier='s')
for o in [b]+objs:
    k=o.get('kind','skin');s=o.get('src','');d=f'{D}{k}/{s}'
    while len(o.data.uv_layers)>1:o.data.uv_layers.remove(o.data.uv_layers[-1])
    o.data.uv_layers[0].name='UVMap'
    for p in o.data.polygons:p.use_smooth=True
    if o is b:
        sd=D+'skins/'+c['skin'];im=rd(mhmat(sd,'diffuseTexture'))[...,:3];q=c.get('tone')
        if q: im=srgb(np.clip(lin(im)*np.array(q[::-1]),0,1))
        mat(o,img(im,'skin'),ro=RO['skin'])
    elif k=='eyes':
        f=D+'eyes/materials/'+c.get('eye','brown')+'_eye.png'
        if not os.path.exists(f):f=[D+'eyes/materials/'+x for x in os.listdir(D+'eyes/materials') if 'brown' in x and x.endswith('.png')][0]
        im=rd(f);im=im[...,:3]*(im[...,3:]if im.shape[2]==4 else 1)+(1-(im[...,3:] if im.shape[2]==4 else 1))*.0;mat(o,img(im*np.float32(.93),'eye'),ro=.06)
    elif k=='teeth': mat(o,img(rd(mhmat(d,'diffuseTexture'))[...,:3]*.9,'teeth'),ro=.25)
    elif k in('hair','eyebrows','eyelashes'):
        im=rd(mhmat(d,'diffuseTexture'))
        if im.shape[2]==3: im=np.dstack([im,np.ones(im.shape[:2],np.float32)])
        H_.append((o,tint(im,c.get('hcol',(.03,.02,.014)) if k!='eyelashes' else (.012,.009,.008),.8)))
    elif k=='made':
        col=c['hijab'] if s=='hijab' else c['apron'];im=tint(fab,col,.35);mat(o,img(im,s),fabn,RO[s],nsc=.5)
    else:
        f=mhmat(d,'diffuseTexture') or find(d,'diff','color');im=rd(f)[...,:3]
        if c.get('nologo') and s in c['nologo']:
            hs=cv2.cvtColor((im*255).astype(np.uint8),cv2.COLOR_BGR2HSV);mk=((hs[...,0]<22)&(hs[...,1]>90)&(hs[...,2]>90)).astype(np.uint8);x0,y0,x1,y1=c['nologo'][s];M=np.zeros_like(mk);h_,w_=mk.shape;M[int(y0*h_):int(y1*h_),int(x0*w_):int(x1*w_)]=1
            sm=cv2.resize((im*255).astype(np.uint8),(512,512));mm=cv2.dilate(cv2.resize(mk*M,(512,512)),np.ones((9,9)));im=cv2.resize(cv2.inpaint(sm,mm,7,cv2.INPAINT_TELEA),(w_,h_)).astype(np.float32)/255*M[...,None]+im*(1-M[...,None])
        if s in c.get('flat',{}):
            fc=c['flat'][s][1];h_,w_=im.shape[:2];im=im[...,:3].copy()
            tl=np.tile(fab[...,:3],(2,2,1));tl=tint(cv2.resize(tl,(w_,h_)),fc,.35);L=lin(im)@np.array([.114,.587,.299]);md=cv2.GaussianBlur(L.astype(np.float32),(0,0),w_/60)
            for x0,y0,x1,y1 in ((0,0,1,.43),)+(((.72,.5,1,1),) if s.startswith('female') else ()):
                Y0,Y1,X0,X1=int(y0*h_),int(y1*h_),int(x0*w_),int(x1*w_);im[Y0:Y1,X0:X1]=tl[Y0:Y1,X0:X1]
        t=c.get('tint',{}).get(s)
        if t: im=tint(im,t,.28 if 'skirt' in s else .75)
        mat(o,img(im,s),mhmat(d,'normalmapTexture') or find(d,'norm'),RO['shoes'] if 'shoe' in s or 'boot' in s or 'flat' in s else .88)
        m=None
# hair card atlas: hair left 2/3, brows + lashes right
if H_:
    AT=np.zeros((768,1024,4),np.float32);slot={'hair':(0,0,768,768),'eyebrows':(768,0,256,256),'eyelashes':(768,256,256,256)}
    for o,im in H_:
        x,y,w,h=slot[o['kind']];r=cv2.resize(im,(w-4,h-4),interpolation=cv2.INTER_AREA);AT[y+2:y+h-2,x+2:x+w-2]=r
        # colour bleed under transparent texels
        a=(r[...,3:]>.05);mc=(r[...,:3]*a).sum((0,1))/max(a.sum(),1);AT[y+2:y+h-2,x+2:x+w-2,:3]=np.where(a,r[...,:3],mc)
        for l in o.data.uv_layers[0].data:
            u,v=l.uv;u=min(max(u,0),1);v=min(max(v,0),1);l.uv=((x+2+u*(w-4))/1024,1-(y+2+(1-v)*(h-4))/768)
    hi=img(AT,'hair');hm=mat(H_[0][0],hi,ro=.62);nt=hm.node_tree;nt.links.new([n for n in nt.nodes if n.type=='TEX_IMAGE'][0].outputs[1],[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0].inputs['Alpha']);hm.name='hair'
    for o,_ in H_[1:]:o.data.materials.clear();o.data.materials.append(hm)
lipz=sum(v.z for v in LIP)/len(LIP);lipy=min(v.y for v in LIP);lipx=max(abs(v.x) for v in LIP)
bd=b.data.attributes.new('beard','FLOAT','POINT')
if c.get('beard'):
    R_h=Hz-head.z
    for v in b.data.vertices:
        x,y,z=abs(v.co.x),v.co.y,v.co.z;back=(y-lipy)/R_h      # 0 at the mouth, ~.45 at the ear
        if z<head.z-.03*S or back>.56:continue
        line=lipz+.012*S+max(0,back-.14)*R_h*.62               # cheek line rises towards the sideburns
        m=1-np.clip((z-line+.004*S)/(.016*S),0,1);m*=np.clip((z-(lipz-.082*S))/(.02*S),0,1)
        inlip=(x<lipx*1.02) and abs(z-lipz)<.0105*S and back<.2
        under=(x<.016*S and lipz-.022*S<z<lipz-.01*S)
        bd.data[v.index].value=0 if inlip else m*(.7 if under else 1)*np.clip((.56-back)/.06,0,1)
    mt=b.data.materials[0];nt=mt.node_tree;p=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0];t=[n for n in nt.nodes if n.type=='TEX_IMAGE'][0]
    at=nt.nodes.new('ShaderNodeAttribute');at.attribute_name='beard';no=nt.nodes.new('ShaderNodeTexNoise');no.inputs['Scale'].default_value=900;tc=nt.nodes.new('ShaderNodeTexCoord')
    mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,.25);nt.links.new(tc.outputs['Object'],mp.inputs[0]);nt.links.new(mp.outputs[0],no.inputs['Vector'])
    f1=nt.nodes.new('ShaderNodeMapRange');f1.inputs[1].default_value=.35;f1.inputs[2].default_value=.62;f1.inputs[3].default_value=.45;nt.links.new(no.outputs[0],f1.inputs[0])
    mu=nt.nodes.new('ShaderNodeMath');mu.operation='MULTIPLY';nt.links.new(at.outputs['Fac'],mu.inputs[0]);nt.links.new(f1.outputs[0],mu.inputs[1])
    m2=nt.nodes.new('ShaderNodeMath');m2.operation='MULTIPLY';m2.inputs[1].default_value=c['beard'];nt.links.new(mu.outputs[0],m2.inputs[0])
    mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.inputs[7].default_value=(*c.get('bcol',(.02,.013,.009)),1);nt.links.new(m2.outputs[0],mx.inputs[0]);nt.links.new(t.outputs[0],mx.inputs[6]);nt.links.new(mx.outputs[2],p.inputs['Base Color'])
hipz=bone('spine_01').head_local.z+.02*S
for o in [b]+objs:
    q=o.data.attributes.new('_part','FLOAT','POINT');s=o.get('src','');k=o.get('kind','skin')
    for v in o.data.vertices:
        val=0
        if k=='clothes':
            val=2 if any(x in s for x in('pants','skirt')) else 3 if any(x in s for x in('shoe','flat')) else 1
            if 'suit' in s and v.co.z<hipz:val=2
        elif s=='hijab':val=4
        elif s=='apron':val=5
        q.data[v.index].value=val
# --- join opaque parts, new atlas UV
cards=[o for o,_ in H_];solid=[b]+[o for o in objs if o not in cards]
for o in solid:
    kk=o.get('kind','skin');a=o.data.attributes.new('ws','FLOAT','POINT')
    for v in o.data.vertices:
        a.data[v.index].value=(2.1 if v.co.z>neck.z-.02*S else 1.15) if o is b else {'eyes':1.9,'teeth':.35}.get(kk,1.0)
print([(o.name,len(o.data.polygons)) for o in solid]);only(b,*solid[1:]);bpy.ops.object.join()
me=b.data;me.uv_layers.new(name='A');me.uv_layers.active=me.uv_layers['A'];me.uv_layers['A'].active_render=False;me.uv_layers['UVMap'].active_render=True
only(b);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
ws=me.attributes['ws'].data;uv=me.uv_layers['A'].data
bm=bmesh.new();bm.from_mesh(me);ul=bm.loops.layers.uv['A'];wl=bm.verts.layers.float['ws']
bm.faces.ensure_lookup_table();seen=set()
for f in bm.faces:   # scale whole islands
    if f.index in seen:continue
    st=[f];isl=[];seen.add(f.index)
    while st:
        g=st.pop();isl.append(g)
        for l in g.loops:
            n=l.link_loop_radial_next
            if n.face.index not in seen and (l[ul].uv-n.link_loop_next[ul].uv).length<1e-5:seen.add(n.face.index);st.append(n.face)
    s=sum(v[wl] for g in isl for v in g.verts)/sum(len(g.verts) for g in isl)
    for g in isl:
        for l in g.loops:l[ul].uv=l[ul].uv*s
bm.to_mesh(me);bm.free()
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(margin=.004,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
SC.render.engine='CYCLES';SC.cycles.samples=1;SC.cycles.device='CPU';SC.render.bake.margin=6;SC.render.bake.use_clear=True
def bake(typ,n,size,samples=1,**kw):
    i=bpy.data.images.new(n,size,size,float_buffer=False);i.colorspace_settings.name='sRGB' if typ=='DIFFUSE' else 'Non-Color'
    for m in me.materials:
        t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=i;u=m.node_tree.nodes.new('ShaderNodeUVMap');u.uv_map='A';m.node_tree.links.new(u.outputs[0],t.inputs[0]);
        for q in m.node_tree.nodes:q.select=False
        t.select=True;m.node_tree.nodes.active=t
    SC.cycles.samples=samples;only(b);bpy.ops.object.bake(type=typ,**kw);p=TMP+n+'.png';i.filepath_raw=p;i.file_format='PNG';i.save();return p
for o in cards:o.hide_render=True
AS=1536
pc=bake('DIFFUSE','atlas_c',AS,pass_filter={'COLOR'});pn=bake('NORMAL','atlas_n',1024,uv_layer='A');pr=bake('ROUGHNESS','atlas_r',512)
SC.world=bpy.data.worlds.new('w');SC.world.light_settings.distance=.12
pa=bake('AO','atlas_a',1024,24)
ao=cv2.GaussianBlur(cv2.imread(pa)[...,:1],(0,0),2.2).astype(np.float32)/255;ao=cv2.resize(ao,(AS,AS))[...,None]
col=cv2.imread(pc).astype(np.float32)/255;cv2.imwrite(pc,np.clip(srgb(lin(col)*(ao*.62+.38)**np.array([1.15,1.08,.92]))*255,0,255))
# --- final materials
me.uv_layers.remove(me.uv_layers['UVMap']);me.uv_layers[0].name='UVMap';me.attributes.remove(me.attributes['ws']);me.attributes.remove(me.attributes['beard'])
m=bpy.data.materials.new('body');m.use_nodes=True;nt=m.node_tree;bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'][0]
def tx(p,cs):t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(p);t.image.colorspace_settings.name=cs;return t
nt.links.new(tx(pc,'sRGB').outputs[0],bs.inputs['Base Color']);nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(tx(pn,'Non-Color').outputs[0],nm.inputs['Color']);nt.links.new(nm.outputs[0],bs.inputs['Normal'])
sp=nt.nodes.new('ShaderNodeSeparateColor');nt.links.new(tx(pr,'Non-Color').outputs[0],sp.inputs[0]);nt.links.new(sp.outputs[1],bs.inputs['Roughness'])
me.materials.clear();me.materials.append(m)
for p in me.polygons:p.material_index=0
for o in cards:o.hide_render=False
if cards:
    for o in cards[1:]: pass
    only(*cards);bpy.ops.object.join();hr=cards[0];hr.name='hair'
    for v in list(hr.vertex_groups):
        if v.name not in rig.data.bones:hr.vertex_groups.remove(v)
b.name='body';ms=[b]+([hr] if cards else [])
for v in list(b.vertex_groups):
    if v.name not in rig.data.bones:b.vertex_groups.remove(v)
for o in ms:
    o.parent=rig;o.modifiers.new('a','ARMATURE').object=rig
    print(name,o.name,'verts',len(o.data.vertices),'tris',sum(len(p.vertices)-2 for p in o.data.polygons),[k.name for k in o.data.shape_keys.key_blocks] if o.data.shape_keys else '')
rig.name='rig';bpy.ops.wm.save_as_mainfile(filepath=f'{W}/ppl/{name}_f.blend')
only(rig,*ms);bpy.ops.export_scene.gltf(filepath=f'{W}/ppl/{name}.glb',use_selection=True,export_format='GLB',export_morph=True,export_morph_normal=False,export_skins=True,export_animations=False,export_tangents=False,export_attributes=True)
print('GLB',os.path.getsize(f'{W}/ppl/{name}.glb'),'height',Hz)
if len(sys.argv)>2:
    w=SC.world;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.85,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.8
    l=bpy.data.lights.new('s','SUN');l.energy=3.2;l.angle=.05;lo=bpy.data.objects.new('s',l);lo.rotation_euler=(.9,0,-.7);SC.collection.objects.link(lo)
    for s_,x in (('l',1),('r',-1)):
        pb=rig.pose.bones['upperarm_'+s_];pb.rotation_mode='XYZ';M=Matrix.Rotation(x*.85,4,'Y');pb.matrix=Matrix.Translation(pb.bone.head_local)@M@Matrix.Translation(-pb.bone.head_local)@pb.bone.matrix_local
    for o in ms:
        if o.data.shape_keys:
            for kk,vv in (('smile',.6),):
                if kk in o.data.shape_keys.key_blocks:o.data.shape_keys.key_blocks[kk].value=vv
    cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);SC.collection.objects.link(co);SC.camera=co;SC.view_settings.view_transform='AgX' if 'AgX' in [x.name for x in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items] else 'Filmic'
    SC.cycles.samples=32;SC.cycles.use_denoising=True
    def shot(n,t,dist,az,res,f=50):
        cam.lens=f;d=Vector((math.sin(az),-math.cos(az),.08));co.location=Vector(t)+d*dist;co.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler();SC.render.resolution_x,SC.render.resolution_y=res;SC.render.filepath=f'{W}/ppl/{name}_{n}.png';bpy.ops.render.render(write_still=True)
    shot('a',(0,0,Hz*.5),Hz*2.0,.45,(420,700),42);shot('b',(0,-.03,Hz*.92),.75*S,.45,(560,700),60)
    if len(sys.argv)>3:shot('k',(0,0,Hz*.5),Hz*2.0,3.5,(420,700),42)
