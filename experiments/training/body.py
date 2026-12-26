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
    for n,a in((k+'tailP',py),(k+'tailY','0 0 1')): tails.append(f'<position name="{n}" joint="{n}" kp="60" forcerange="-25 25"/>')
    return f'<joint name="{k}tailP" axis="{py}" range="-85 75" damping=".6" armature=".01"/><joint name="{k}tailY" axis="0 0 1" range="-80 80" damping=".6" armature=".01"/>'
def twin(t):
    global CL; base=(5,2) if t else (1,6); CL=f'contype="{base[0]}" conaffinity="{base[1]}"'; body=CL
    g=lambda n:P[(t+n[0].lower()+n[1:] if t else n)]; k='T' if t else 'B'; s=-1 if t else 1  # the twin is turned about the front axis: sideways and up flip
    W=P['Waist']; hips=g('Hips'); o=[]
    py=f'0 {s} 0'
    b=f'<body name="{k}pelvis" pos="0 0 0">'+jt(k+'waistP',py,-80,80,900,350)+jt(k+'waistR','1 0 0',-35,35,900,350)
    b+=f'<site name="{k}w" size=".01"/>'+cap(np.zeros(3),hips-W,.115)+cap(hips-W+[0,-.05,0],hips-W+[0,.05,0],.11)
    t1=g('Tail 1');t2=g('Tail 2');t4=g('Tail tip')
    CL=''; b+=f'<body name="{k}tail" pos="{f(t1-W)}">'+TJ(k,py)+cap(np.zeros(3),t2-t1,.04)+cap(t2-t1,t4-t1,.03)+'</body>'
    for S in'LR':
        CL=f'contype="{base[0]+(8 if S=="L" else 0)}" conaffinity="{base[1]+(8 if S=="R" else 0)}"'
        q=[g(n+' '+S) for n in('Hip','Knee','Hock','Ball','Toes')]
        b+=f'<body name="{k}thigh{S}" pos="{f(q[0]-W)}">'+jt(k+'hipR'+S,'1 0 0',-45,45,600,250)+jt(k+'hipP'+S,py,-120,60,600,300)+cap(np.zeros(3),q[1]-q[0],.08)
        b+=f'<body name="{k}shin{S}" pos="{f(q[1]-q[0])}">'+jt(k+'knee'+S,py,-20,130,600,300)+cap(np.zeros(3),q[2]-q[1],.055)
        b+=f'<body name="{k}foot{S}" pos="{f(q[2]-q[1])}">'+jt(k+'hock'+S,py,-60,60,500,250)+cap(np.zeros(3),q[3]-q[2],.045)
        b+=f'<geom name="{k}ball{S}" type="sphere" size=".045" pos="{f(q[3]-q[2])}" {CL}/><site name="{k}ball{S}" type="sphere" size=".06" pos="{f(q[3]-q[2])}"/>'
        b+=f'<body name="{k}toe{S}" pos="{f(q[3]-q[2])}">'+jt(k+'toe'+S,py,-40,40,60,1,0)+f'<geom type="capsule" size=".04" fromto="{f((q[4]-q[3])*[1,1,0]+[0,.025,0])} {f((q[4]-q[3])*[1,1,0]-[0,.025,0])}" {CL}/><site name="{k}toe{S}" size=".08" pos="{f(q[4]-q[3])}"/></body>'
        b+='</body></body></body>'
    return b+'</body>'
x='<mujoco><compiler angle="degree"/><option timestep=".004" integrator="implicitfast" iterations="8"/><default><geom density="450" friction="1 .02 .001" contype="1" conaffinity="2"/></default><worldbody><geom type="plane" size="50 50 1" contype="2" conaffinity="1"/><body name="waist" pos="0 0 .98"><freejoint/><geom type="sphere" size=".12"/>'+twin('')+twin('Twin ')+'</body></worldbody><contact><exclude body1="Bpelvis" body2="Tpelvis"/></contact><actuator>'+''.join(acts+tails)+'</actuator><sensor>'+''.join(''.join(f'<touch site="{k}{p}{S}"/>' for S in o for p in('ball','toe'))+f'<force site="{k}w"/><torque site="{k}w"/>' for k,o in(('B','LR'),('T','RL')))+'</sensor></mujoco>'
open('m.xml','w').write(x); print(len(acts),'muscles')
