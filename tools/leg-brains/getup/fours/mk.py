import json,numpy as np
d=json.load(open('/home/claude/3d-editor/examples/reverse-catdog.json')); P={}
for j in d['joints']:
    x,y,z=j['at']
    if j.get('mirror'): P[j['name']+' L']=np.array([z,x,y]); P[j['name']+' R']=np.array([z,-x,y])
    else: P[j['name']]=np.array([z,x,y])
f=lambda v:'%.4f %.4f %.4f'%tuple(v)
acts=[]
CL=''
def cap(a,b,r): return f'<geom type="capsule" size="{r}" fromto="{f(a)} {f(b)}" {CL}/>'
def jt(n,ax,lo,hi,kp,fr,act=1,dmp=None):
    if act: acts.append(f'<position name="{n}" joint="{n}" kp="{kp}" forcerange="-{fr} {fr}"/>')
    return f'<joint name="{n}" axis="{ax}" range="{lo} {hi}" damping="{dmp or kp*.05}" armature=".02"'+('' if act else f' stiffness="{kp}"')+'/>'
tails=[]
def TJ(k,py):
    for n,a in((k+'tailP',py),(k+'tailY','0 0 1')): tails.append(f'<position name="{n}" joint="{n}" kp="40" forcerange="-12 12"/>')
    return f'<joint name="{k}tailP" axis="{py}" range="-140 140" damping=".6" armature=".01"/><joint name="{k}tailY" axis="0 0 1" range="-120 120" damping=".6" armature=".01"/>'
def twin(t):
    global CL; base=(5,2) if t else (1,6); CL=f'contype="{base[0]}" conaffinity="{base[1]}"'; body=CL
    g=lambda n:P[(t+n[0].lower()+n[1:] if t else n)]; k='T' if t else 'B'; s=-1 if t else 1  # the twin is turned about the front axis: sideways and up flip
    W=P['Waist']; hips=g('Hips'); o=[]
    py=f'0 {s} 0'
    bel=g('Belly'); sj=lambda n,a,r,kp,fr,dm: (tails.append(f'<position name="{n}" joint="{n}" kp="{kp}" forcerange="-{fr} {fr}"/>'), f'<joint name="{n}" axis="{a}" range="-{r} {r}" damping="{dm}" armature=".02"/>')[1]
    BACK=[]
    b=f'<body name="{k}belly" pos="{f(bel-W)}">'+sj(k+'bellyP',py,26,1500,350,40)+sj(k+'bellyR','1 0 0',11,1500,350,40)+f'<site name="{k}w" size=".01"/>'+cap(np.zeros(3),(hips-bel)*.8,.112)+''.join(f'<site name="{k}b{n}" type="box" size="{sz}" pos="{px} {s*py_} 0"/>' for n,sz,px,py_ in (('front','.12 .3 .3',.15,0),('back','.12 .3 .3',-.09,0),('left','.3 .1 .3',0,.16),('right','.3 .1 .3',0,-.16)))
    b+=f'<body name="{k}pelvis" pos="{f(hips-bel)}">'+jt(k+'waistP',py,-28,28,1500,350,1,40)+jt(k+'waistR','1 0 0',-14,14,1500,350,1,40)
    W=hips
    b+=''+''.join(f'<site name="{k}{n}" type="box" size="{sz}" pos="{px} {s*py_} 0"/>' for n,sz,px,py_ in (('front','.12 .3 .3',.165,0),('back','.12 .3 .3',-.075,0),('left','.3 .1 .3',0,.16),('right','.3 .1 .3',0,-.16)))+cap(hips-W+[0,-.05,0],hips-W+[0,.05,0],.11)
    t1=g('Tail 1');t2=g('Tail 2');t4=g('Tail tip')
    CL=''; b+=f'<body name="{k}tail" pos="{f(t1-W)}">'+TJ(k,py)+cap(np.zeros(3),t2-t1,.04).replace('<geom','<geom solimp=".02 .25 .1" solref=".06 1" priority="1"')+cap(t2-t1,t4-t1,.03).replace('<geom','<geom solimp=".02 .25 .1" solref=".06 1" priority="1"')+'</body>'
    for S in'LR':
        CL=f'contype="{base[0]+(8 if S=="L" else 0)}" conaffinity="{base[1]+(8 if S=="R" else 0)}"'
        q=[g(n+' '+S) for n in('Hip','Knee','Hock','Ball','Toes')]
        b+=f'<body name="{k}thigh{S}" pos="{f(q[0]-W)}">'+jt(k+'hipR'+S,'1 0 0',-45,45,600,250)+jt(k+'hipP'+S,py,-120,60,600,300)+f'<site name="{k}th{S}" type="box" size=".3 .3 .4"/>'+cap(np.zeros(3),q[1]-q[0],.08)
        b+=f'<body name="{k}shin{S}" pos="{f(q[1]-q[0])}">'+jt(k+'knee'+S,py,-20,130,600,300)+f'<site name="{k}sh{S}" type="box" size=".3 .3 .4"/>'+cap(np.zeros(3),q[2]-q[1],.055)
        b+=f'<body name="{k}foot{S}" pos="{f(q[2]-q[1])}">'+jt(k+'hock'+S,py,-60,60,500,250)+f'<joint name="{k}ankle{S}" axis="1 0 0" range="-40 40" stiffness="15" damping="2" armature=".01"/>'+cap(np.zeros(3),(q[3]-q[2])*.72,.045)
        up=s*np.array([0,0,1.]); B=q[3]-q[2]; fl=(-s*q[3][2] if False else 0)
        floor=(P['Waist'][2]*2 if t else 0)  # the sole's height at rest, for the upside-down twin too
        def pad(x,y,base_): p=np.array([x,q[3][1]+y,floor+s*.035]); return f'<geom type="sphere" size=".035" mass=".02" pos="{f(p-base_)}" {CL}/>'
        b+=pad(-.012,-.042,q[2])+pad(-.012,.042,q[2])+f'<site name="{k}ball{S}" type="box" size=".09 .1 .07" pos="{f(np.array([.01,q[3][1],floor+s*.035])-q[2])}"/>'
        b+=f'<body name="{k}toe{S}" pos="{f(B)}">'+jt(k+'toe'+S,py,-40,40,130,1,0)+pad(.112,-.052,q[3])+pad(.112,.052,q[3])+f'<geom type="capsule" size=".03" mass=".15" contype="0" conaffinity="0" fromto="0 0 0 {f((q[4]-q[3])*[1,1,0])}"/><site name="{k}toe{S}" type="box" size=".09 .11 .07" pos="{f(np.array([.1,q[3][1],floor+s*.035])-q[3])}"/></body>'
        b+='</body></body></body>'
    return b+'</body></body>'
x='<mujoco><compiler angle="degree"/><option timestep=".004" integrator="implicitfast" iterations="8"/><default><geom density="450" friction="1 .02 .001" contype="1" conaffinity="2"/></default><worldbody><geom type="plane" size="50 50 1" contype="2" conaffinity="1"/><body name="waist" pos="0 0 .98"><freejoint/><geom type="sphere" size=".1"/>'+twin('')+twin('Twin ')+'</body></worldbody><contact><exclude body1="Bpelvis" body2="Tpelvis"/><exclude body1="Bbelly" body2="Tbelly"/><exclude body1="Bbelly" body2="Tpelvis"/><exclude body1="Bpelvis" body2="Tbelly"/><exclude body1="Bpelvis" body2="waist"/><exclude body1="Tpelvis" body2="waist"/></contact><actuator>'+''.join(acts+tails)+'</actuator><sensor>'+''.join(''.join(f'<touch site="{k}{p}{S}"/>' for S in o for p in('ball','toe'))+f'<force site="{k}w"/><torque site="{k}w"/>'+''.join(f'<touch site="{k}{n}"/>' for n in ('front','back','left','right'))+''.join(f'<touch site="{k}{p}{S}"/>' for S in o for p in ('th','sh'))+''.join(f'<touch site="{k}b{n}"/>' for n in ('front','back','left','right')) for k,o in(('B','LR'),('T','RL')))+'</sensor></mujoco>'
open('m.xml','w').write(x); print(len(acts),'muscles')
