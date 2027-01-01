# Builds one dressed, rigged person and saves a .blend + preview. usage: hum.py name [render]
import bpy,os,sys,json,math,importlib,numpy as np
from mathutils import Vector
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cast import CAST
W=os.path.dirname(os.path.abspath(__file__));D=W+'/mh/data/'
name=sys.argv[1];c=CAST[name]
bpy.ops.wm.read_factory_settings(use_empty=True)
import addon_utils
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
P='bl_ext.user_default.mpfb.services.'
H=importlib.import_module(P+'humanservice').HumanService;T=importlib.import_module(P+'targetservice').TargetService
race=c.get('race',dict(caucasian=.75,asian=.2,african=.05))
macro=dict(gender=c['g'],age=c['age'],muscle=c.get('mus',.5),weight=c.get('wt',.5),proportions=c.get('prop',.6),height=c.get('h',.5),cupsize=.35,firmness=.5,race=race)
b=H.create_human(mask_helpers=True,detailed_helpers=True,extra_vertex_groups=True,macro_detail_dict=macro)
TG=W+'/mh/mpfbsrc/data/targets/'
for t,v in c.get('tg',{}).items(): T.load_target(b,TG+t+'.target.gz',weight=v)
rig=H.add_builtin_rig(b,'game_engine')
def asset(kind,n,typ='Clothes'):
    d=D+kind+'/'+n;f=[x for x in os.listdir(d) if x.endswith('.mhclo')][0]
    o=H.add_mhclo_asset(d+'/'+f,b,asset_type=typ,subdiv_levels=0,material_type='MAKESKIN');o['kind']=kind;o['src']=n;return o
parts=[]
for n in c['wear']: parts.append(asset('clothes',n))
if c.get('hair'): parts.append(asset('hair',c['hair'],'Hair'))
parts.append(asset('eyebrows',c.get('brow','eyebrow001'),'Eyebrows'));parts.append(asset('eyelashes','eyelashes01','Eyelashes'))
e=asset('eyes','low-poly','Eyes');parts.append(e);parts.append(asset('teeth','teeth_base','Teeth'))
# expression morphs measured by refitting everything
def snap(): 
    dg=bpy.context.evaluated_depsgraph_get();r={}
    for o in [b]+parts:
        if o is b:
            k=o.shape_key_add(name='_m',from_mix=True);a=np.empty(len(o.data.vertices)*3);k.data.foreach_get('co',a);o.shape_key_remove(k)
        else: a=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',a)
        r[o.name]=a
    return r
base=snap();EX=TG+'expression/units/caucasian/'
ex={'blink':[('eye-left-closure',1),('eye-right-closure',1)],'smile':[('mouth-corner-puller',.75)],'talk':[('mouth-open',.45)]}
mor={}
for m,l in ex.items():
    for t,v in l: T.load_target(b,EX+t+'.target.gz',weight=v,name=t)
    H.refit(b);s=snap();mor[m]={k:s[k]-base[k] for k in s}
    for t,v in l: b.data.shape_keys.key_blocks[t].value=0
H.refit(b)
T.bake_targets(b)
for m in mor:
    for o in [b]+parts:
        d=mor[m][o.name]
        if np.abs(d).max()<1e-5 and o is not b: continue
        if not o.data.shape_keys: o.shape_key_add(name='Basis')
        k=o.shape_key_add(name=m,from_mix=False);a=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',a);k.data.foreach_set('co',a+d);k.value=0
print('GROUPS',[m.name+':'+m.type+':'+getattr(m,'vertex_group','') for m in b.modifiers],rig.name,len(b.data.vertices))
print('H',max((b.matrix_world@v.co).z for v in b.data.vertices),[ (o.name,len(o.data.vertices),o['src'],[m.name for m in o.data.materials]) for o in parts])
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=f'{W}/ppl/{name}.blend')
json.dump([b.name,rig.name],open(f'{W}/ppl/{name}.json','w'))
