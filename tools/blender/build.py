"""bpy -- build.py <0..3|ext|props> [bake] [samples] [size]: builds, bakes indirect light with Cycles and exports GLB + light data"""
import sys,time; sys.path.insert(0,__import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import kit; from kit import *
import rooms, outside
WHAT=sys.argv[1]; BAKE='bake' in sys.argv; nums=[int(a) for a in sys.argv[2:] if a.isdigit()]; SPP=nums[0] if nums else 96; SIZE=nums[1] if len(nums)>1 else 2048
PH=os.environ['PH']; OUT=os.environ['OUT']; os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); SC=bpy.context.scene
S2B=lambda p:(p[0],-p[2],p[1]); CONV=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)))
SUN=Vector((-.50,.60,.62)).normalized()
def material(n):
    m=bpy.data.materials.get(n)
    if m: return m
    m=bpy.data.materials.new(n); d=MATS.get(n,{'c':[.5,.5,.5],'r':.5}); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value=(*[min(1,c) for c in d['c']],1); p.inputs['Roughness'].default_value=d.get('r',.5); p.inputs['Metallic'].default_value=d.get('m',0)
    if 'e' in d: p.inputs['Emission Color'].default_value=(*d['c'],1); p.inputs['Emission Strength'].default_value=0
    return m
def realise(name,bk,mats,uv2=False,org=(0,0,0)):
    V=np.concatenate([np.concatenate(b.V) for b in bk])-np.array(org); F=[];U=[];MI=[];o=0
    for k,b in enumerate(bk): F+=[[i+o for i in f] for f in b.F]; U+=b.U; MI+=[k]*len(b.F); o+=b.n
    V=V@np.array(CONV.to_3x3()).T; me=bpy.data.meshes.new(name); me.from_pydata(V.tolist(),[],F); uv=me.uv_layers.new(name='UVMap'); uv.data.foreach_set('uv',np.array(U,dtype=np.float32).ravel())
    for m in mats: me.materials.append(material(m))
    me.polygons.foreach_set('material_index',MI); me.polygons.foreach_set('use_smooth',[True]*len(F)); me.update()
    ob=bpy.data.objects.new(name,me); SC.collection.objects.link(ob)
    bm=bmesh.new(); bm.from_mesh(me)
    for e in bm.edges: e.smooth = len(e.link_faces)==2 and e.calc_face_angle(0)<.9
    bm.to_mesh(me); bm.free(); bpy.context.view_layer.objects.active=ob
    w=ob.modifiers.new('w','WEIGHTED_NORMAL'); w.keep_sharp=True; w.weight=100; [o_.select_set(False) for o_ in bpy.context.selected_objects]; ob.select_set(True); bpy.ops.object.modifier_apply(modifier='w')
    return ob
NODES={'anthurium_a':('anthurium_botany_01',['anthurium_botany_01_b']),'calathea_a':('calathea_orbifolia_01',['calathea_orbifolia_01_a']),'fern_b':('fern_02',['fern_02_b']),
 'pachira_c':('pachira_aquatica_01',['pachira_aquatica_01_bark_c','pachira_aquatica_01_leaves_c']),'pachira_d':('pachira_aquatica_01',['pachira_aquatica_01_bark_d','pachira_aquatica_01_leaves_d']),
 'croissant':('croissant',None),'carrot_cake':('carrot_cake',None),'straw_cake':('strawberry_chocolate_cake',None),'vase_a':('ceramic_vase_01',None),'vase_b':('ceramic_vase_03',None),'plant_small':('potted_plant_04',None),
 'lounge':('mid_century_lounge_chair',None),'coffee_table':('coffee_table_round_01',None),'side_table':('side_table_01',None),'aircon':('exterior_aircon_unit',['exterior_aircon_unit']),
 'shrub_a':('shrub_03',['shrub_03_a']),'shrub_b':('shrub_03',['shrub_03_b']),'shrub_c':('shrub_03',['shrub_03_c']),'shrub_d':('shrub_03',['shrub_03_d'])}
LIMIT={'carrot_cake':1400,'straw_cake':2200,'vase_a':900,'vase_b':900,'plant_small':2400,'pachira_c':9000,'pachira_d':12000,'croissant':700,'aircon':2200,'anthurium_a':2600,'calathea_a':2200,'lounge':5000,'coffee_table':2200,'fern_b':2384}
_pm={}
def propmesh(n):
    """Mesh for an instanced prop (Poly Haven CC0 or made here), y-up data converted to Blender axes"""
    if n in _pm: return _pm[n]
    if n in NODES:
        f,w=NODES[n]; old=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/{f}/{f}.gltf'); new=[o for o in bpy.data.objects if o not in old]; nn=[o.name for o in new]
        ms=[o for o in new if o.type=='MESH' and (w is None or o.name.split('.')[0] in w)]
        for o in ms: 
            M=o.matrix_world.copy(); base=Vector((M.translation.x,M.translation.y,0)) if w else Vector((0,0,0)); o.parent=None; o.data=o.data.copy(); o.data.transform(Matrix.Translation(-base)@M); o.matrix_world=Matrix()
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in ms]; bpy.context.view_layer.objects.active=ms[0]
        if len(ms)>1: bpy.ops.object.join()
        o=ms[0]; t=sum(len(p.vertices)-2 for p in o.data.polygons)
        if t>LIMIT.get(n,1e9): m=o.modifiers.new('d','DECIMATE'); m.ratio=LIMIT[n]/t; bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
        me=o.data; [bpy.data.objects.remove(bpy.data.objects[x]) for x in nn if x in bpy.data.objects]
    else:
        bk=[(m,b) for (g,m),b in buckets.items() if g=='X:'+n]; o=realise('X_'+n,[b for _,b in bk],[m for m,_ in bk]); me=o.data; bpy.data.objects.remove(o)
    me.name='prop_'+n; _pm[n]=me; return me
rooms.defs()
def export(obs,path):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.ops.export_scene.gltf(filepath=path,use_selection=True,export_format='GLB',export_animations=False,export_materials='EXPORT',export_tangents=False,export_normals=True)
import street
for _n,_f in(('palm',street.palm),('treeA',lambda:street.tree(1)),('treeB',lambda:street.tree(7,5.0)),('lamp',street.lamp),('pickup',lambda:street.vehicle('pickup')),('car',lambda:street.vehicle('sedan'))):
    if WHAT in('street','props'):
        with group('X:'+_n): _f()
if WHAT=='props':
    names=sorted({g[2:] for g,_ in buckets if g.startswith('X:')}|{'cupb'}|set(NODES))
    with group('X:cupb'): rooms.cup(False)
    obs=[]
    for n in names: o=bpy.data.objects.new(n,propmesh(n)); SC.collection.objects.link(o); obs.append(o); print(n,sum(len(p.vertices)-2 for p in o.data.polygons))
    export(obs,OUT+'/props_raw.glb'); sys.exit()
with group('X:cupb'): rooms.cup(False)
ext=WHAT in('ext','street'); i=None if ext else int(WHAT); t0=time.time()
if WHAT=='street': street.scene(); quad('soil',[(0,-.6,0),(.1,-.6,0),(.1,-.6,.1)])
elif ext: outside.building(); outside.leaves(); outside.glass()
else: rooms.FLOORS[i]()
G=lambda g:[(m,b) for (gg,m),b in buckets.items() if gg==g]
L=realise('L',[b for _,b in G('L')],[m for m,_ in G('L')]); DT=realise('D',[b for _,b in G('D')],[m for m,_ in G('D')]); parts=[]
for g in sorted({g for g,_ in buckets if g.startswith('P:')}):
    n=g[2:]; o=realise(n,[b for _,b in G(g)],[m for m,_ in G(g)],org=origin.get(n,(0,0,0))); o.location=S2B(origin.get(n,(0,0,0))); parts.append(o)
IO=[]
for n,m in insts:
    o=bpy.data.objects.new('i_'+n,propmesh(n)); SC.collection.objects.link(o); o.matrix_world=CONV@m@CONV.inverted(); IO.append(o)
tri=lambda o:sum(len(p.vertices)-2 for p in o.data.polygons)
area=sum(p.area for p in L.data.polygons); print(WHAT,'L',tri(L),'D',tri(DT),'parts',sum(map(tri,parts)),'props',len(IO),sum(map(tri,IO)),'area %.0f'%area,'%.1fs'%(time.time()-t0))
# ---------- lightmap UVs: charts are packed once and kept in TEXCOORD_1 ----------
me=L.data; lu=me.uv_layers.new(name='LM'); me.uv_layers.active=lu; bpy.ops.object.select_all(action='DESELECT'); L.select_set(True); bpy.context.view_layer.objects.active=L
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0,correct_aspect=False,scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(margin_method='FRACTION',margin=1.6/SIZE,rotate=True,shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
print('uv %.1fs'%(time.time()-t0))
def save_inst():
    d={}
    for n,m in insts: d.setdefault(n,[]).extend([round(v,4) for c in m.transposed() for v in c])
    json.dump({'inst':d,'area':area},open(f'{OUT}/{WHAT}.json','w'),separators=(',',':'))
save_inst(); export([L,DT]+parts,f'{OUT}/{WHAT}_raw.glb'); print('export %.1fs'%(time.time()-t0))
def render(path,cam,look,lens=20,res=(640,360),spp=10):
    c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);SC.collection.objects.link(co);SC.camera=co;c.lens=lens;co.location=S2B(cam);co.rotation_euler=(Vector(S2B(look))-Vector(S2B(cam))).to_track_quat('-Z','Y').to_euler();SC.render.resolution_x,SC.render.resolution_y=res;SC.cycles.samples=spp;SC.render.filepath=path;bpy.ops.render.render(write_still=True)
# ---------- light ----------
SC.render.engine='CYCLES'; SC.cycles.device='CPU'; SC.render.threads_mode='FIXED'; SC.render.threads=int(os.environ.get('THREADS','4')); SC.cycles.max_bounces=8; SC.cycles.diffuse_bounces=6; SC.cycles.caustics_reflective=False; SC.cycles.sample_clamp_indirect=6
w=bpy.data.worlds.new('w'); SC.world=w; w.use_nodes=True; nt=w.node_tree; bg=nt.nodes['Background']
tc=nt.nodes.new('ShaderNodeTexCoord'); sx=nt.nodes.new('ShaderNodeSeparateXYZ'); rp=nt.nodes.new('ShaderNodeValToRGB'); mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-.25; mr.inputs[2].default_value=1
nt.links.new(tc.outputs['Generated'],sx.inputs[0]); nt.links.new(sx.outputs[2],mr.inputs[0]); nt.links.new(mr.outputs[0],rp.inputs[0]); nt.links.new(rp.outputs[0],bg.inputs[0])
e=rp.color_ramp.elements; e[0].position=.17; e[0].color=(.30,.26,.21,1); e[1].position=1; e[1].color=(.20,.36,.68,1); q=e.new(.23); q.color=(.86,.90,.95,1); q=e.new(.5); q.color=(.38,.56,.86,1)
bg.inputs[1].default_value=1.25
sl=bpy.data.lights.new('sun','SUN'); sl.angle=.02; sl.color=(1,.91,.78); SL=bpy.data.objects.new('sun',sl); SL.rotation_euler=Vector(S2B(-SUN)).to_track_quat('-Z','Y').to_euler(); SC.collection.objects.link(SL)
LO=[]
for k,p,sxx,szz,pw,col in lamps:
    if k=='SPOT': l=bpy.data.lights.new('l','SPOT'); l.spot_size=szz; l.spot_blend=.6; l.shadow_soft_size=sxx; l.energy=pw*4
    else: l=bpy.data.lights.new('l','AREA'); l.shape='RECTANGLE'; l.size=max(sxx,.02); l.size_y=max(szz,.02); l.energy=pw
    l.color=col; o=bpy.data.objects.new('l',l); o.location=S2B(p); SC.collection.objects.link(o); LO.append(o)
oy=0 if ext else i*DIM['FH']
if not ext:   # the storey shell around the room, so daylight only enters through the real openings
    off=lambda m,a,b:span(m,a,b,r=0); kit.buckets.clear(); F=DIM['FRONT']; y0,y1=outside.BANDS[i][0]-oy,outside.BANDS[i][1]-oy; x1=outside.G1 if i==0 else outside.GX1; LZ=DIM['LEFT_GLASS_Z']
    with group('S'):
        off('white',(-10,-.5,-25.5),(10,-.06,6.5)); off('white',(-10,C_:=DIM['CEIL']+.06,-25.5),(10,4,6.5)); 
        off('white',(-10,-.06,6.15),(-9,C_,6.6)); off('white',(x1,-.06,6.15),(10,C_,6.6)); off('white',(-9,-.06,6.15),(x1,y0,6.6)); off('white',(-9,y1,6.15),(x1,C_,6.6))
        off('white',(-10.1,-.06,LZ),(-9.65,y0,6.5)); off('white',(-10.1,y1,LZ),(-9.65,C_,6.5)); off('white',(-10,-.06,-25.5),(-9.72,C_,LZ)); off('white',(-10,-.06,-25.5),(10,C_,-25.22)); off('white',(9.72,-.06,-25.5),(10,C_,6.5))
        off('slate',(-40,-.4-oy,-40),(40,-.3-oy,40))
    sh=realise('S',[b for (g,_),b in kit.buckets.items()],[m for (_,m),b in kit.buckets.items()])
else:
    kit.buckets.clear()
    with group('S'): span('stone',(-60,-.5,-60),(60,-.34,7.9),r=0); span('slate',(-60,-.5,7.9),(60,-.36,60),r=0); span('oak',(-9.6,0,-25),(9.6,16,6),r=0)
    sh=realise('S',[b for (g,_),b in kit.buckets.items()],[m for (_,m),b in kit.buckets.items()])
if not BAKE:
    for o in LO+[SL]: pass
    sl.energy=4.2
    vm=[v.name for v in bpy.types.ColorManagedViewSettings.bl_rna.properties['view_transform'].enum_items]; SC.view_settings.view_transform='AgX' if 'AgX' in vm else 'Filmic' if 'Filmic' in vm else 'Standard'; SC.cycles.use_denoising=True
    for nn in ('led','ledcool','bulb','cloud'): 
        m=bpy.data.materials.get(nn)
        if m: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=MATS[nn]['e']*.35
    shots=json.loads(os.environ.get('SHOTS','[[[-3,1.9,5.4],[1,1.2,-14]]]'))
    for k,(c,l) in enumerate(shots): render(f'{OUT}/{WHAT}_v{k}.png',c,l,int(os.environ.get('LENS','20')))
    sys.exit()
for m in bpy.data.materials:
    if m.use_nodes and m.name not in MATS and m.name!='S': pass
for m in L.data.materials:
    n=m.node_tree; t=n.nodes.new('ShaderNodeTexImage'); t.name='BK'; u=n.nodes.new('ShaderNodeUVMap'); u.uv_map='LM'; n.links.new(u.outputs[0],t.inputs[0]); [setattr(x,'select',False) for x in n.nodes]; t.select=True; n.nodes.active=t
SC.render.bake.margin=3; SC.render.bake.margin_type='EXTEND'
# ambient-cube probes: six tiny faces per grid point, baked to vertex colours -> irradiance volume for people and props
NX,NY,NZ=(12,4,20) if not ext else (14,5,16); lo,hi=((-9.2,.12,-24.7),(9.2,3.1,5.8)) if not ext else ((-22,-.2,-36),(22,17.5,24))
gp=[(lo[0]+(hi[0]-lo[0])*a/(NX-1),lo[1]+(hi[1]-lo[1])*b/(NY-1),lo[2]+(hi[2]-lo[2])*c/(NZ-1)) for c in range(NZ) for b in range(NY) for a in range(NX)]
V=[];Fc=[];e_=.02; DI=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
for p in gp:
    for d in DI:
        d=Vector(d);a=Vector((0,1,0)) if abs(d.y)<.5 else Vector((1,0,0));t=d.cross(a);b_=d.cross(t);c=Vector(p)+d*e_;o=len(V);V+=[S2B(c+t*e_+b_*e_),S2B(c-t*e_+b_*e_),S2B(c-t*e_-b_*e_),S2B(c+t*e_-b_*e_)];n=(Vector(V[o+1])-Vector(V[o])).cross(Vector(V[o+2])-Vector(V[o]));Fc.append((o,o+1,o+2,o+3) if n.dot(Vector(S2B(d)))>0 else (o+3,o+2,o+1,o))
pm=bpy.data.meshes.new('probe');pm.from_pydata(V,[],Fc);pm.materials.append(bpy.data.materials.new('pm'));po=bpy.data.objects.new('probe',pm);SC.collection.objects.link(po);pm.color_attributes.new('c','FLOAT_COLOR','CORNER')
for a in('visible_diffuse','visible_glossy','visible_shadow','visible_transmission'): setattr(po,a,False)
def bake(tag,flt,spp):
    im=bpy.data.images.new(tag,SIZE,SIZE,float_buffer=True,alpha=False); im.colorspace_settings.name='Non-Color'
    for m in L.data.materials: m.node_tree.nodes['BK'].image=im
    t=time.time(); SC.cycles.samples=spp; bpy.ops.object.select_all(action='DESELECT'); L.select_set(True); bpy.context.view_layer.objects.active=L; L.data.uv_layers.active=L.data.uv_layers['LM']
    bpy.ops.object.bake(type='DIFFUSE',pass_filter=flt,target='IMAGE_TEXTURES'); a=np.empty(SIZE*SIZE*4,np.float32); im.pixels.foreach_get(a); a=a.reshape(SIZE,SIZE,4)[...,:3].copy(); bpy.data.images.remove(im)
    po.select_set(True); L.select_set(False); bpy.context.view_layer.objects.active=po; SC.cycles.samples=spp*3; bpy.ops.object.bake(type='DIFFUSE',pass_filter=flt,target='VERTEX_COLORS')
    c=np.empty(len(pm.loops)*4,np.float32); pm.color_attributes['c'].data.foreach_get('color',c); c=c.reshape(-1,4,4)[...,:3].mean(1).reshape(NZ,NY,NX,6,3)
    print('baked',tag,'%.0fs'%(time.time()-t),'mean %.3f max %.2f'%(a.mean(),a.max())); return a,c
def only(sky,sun,lamp): bg.inputs[1].default_value=1.25*sky; sl.energy=4.2*sun; [setattr(o,'hide_render',not lamp) for o in LO]; SL.hide_render=not sun
for o in SC.objects:
    if o.name.startswith(('signmain','P:signmain')): o.hide_render=True; print('left out of the bake',o.name)  # letters are cut out at run time, so the plate must not shade the wall
only(1,0,0); A,cA=bake('sky',{'DIRECT','INDIRECT'},SPP); only(0,1,0); b_,c_=bake('sun',{'INDIRECT'},SPP); A+=b_; cA+=c_
if LO: only(0,0,1); N_,cN=bake('lamps',{'DIRECT','INDIRECT'},SPP)
else: N_,cN=A*0,cA*0
np.savez_compressed(f'{OUT}/{WHAT}_light.npz',day=A.astype(np.float16),lamp=N_.astype(np.float16),vday=cA.astype(np.float16),vlamp=cN.astype(np.float16),lo=lo,hi=hi)
print('done %.0fs'%(time.time()-t0))
