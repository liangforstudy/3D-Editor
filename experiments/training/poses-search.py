import sys; sys.path.insert(0,'/tmp'); from poses import *
import time
PO={p['name']:p for p in J['poses']}
def bones(P):
    pos={};rot={}
    for i,n in enumerate(names):
        p=J['joints'][i]['p']; p=np.array([p[2],p[0],p[1]]); q=conv(P['joints'].get(n,[0,0,0,1])); a=par[i]
        if a<0: rot[n]=q/np.linalg.norm(q); pos[n]=p
        else:
            pa=J['joints'][a]['p']; off=p-np.array([pa[2],pa[0],pa[1]]); r=np.zeros(3); mujoco.mju_rotVecQuat(r,off,rot[names[a]]); pos[n]=pos[names[a]]+r; rot[n]=mul(rot[names[a]],q)
    return pos
KEY=[(k+b+S,(t+n[0].lower()+n[1:] if t else n)+' '+S) for k,t in(('B',''),('T','Twin ')) for S in'LR' for b,n in(('shin','Knee'),('foot','Hock'),('toe','Ball'))]+[('waist','Waist')]
sym=lambda p:np.array([p[0],0,p[1],p[2],p[3],p[4],-p[1],p[2],p[3],p[4],p[5],0,p[6],p[7],p[8],p[9],-p[6],p[7],p[8],p[9]])
def start(d,root,t):
    mujoco.mj_resetData(m,d); d.qpos[3:7]=root/np.linalg.norm(root)
    for i in range(20): d.qpos[m.jnt_qposadr[m.actuator_trnid[i,0]]]=np.clip(t[i],*m.jnt_range[m.actuator_trnid[i,0]])
    mujoco.mj_kinematics(m,d); lo=min(d.geom_xpos[g][2]-m.geom_size[g][0]-(abs(d.geom_xmat[g][8])*m.geom_size[g][1] if m.geom_type[g]==3 else 0) for g in range(1,m.ngeom)); d.qpos[2]-=lo-.003; d.ctrl[:20]=t[:20]
def err(d,ref):
    A=np.array([d.body(b).xpos-d.body('waist').xpos for b,_ in KEY]); B=np.array([ref[n]-ref['Waist'] for _,n in KEY])
    h=A[:,0]@B[:,0]+A[:,1]@B[:,1]; k=A[:,1]@B[:,0]-A[:,0]@B[:,1]; a=np.arctan2(-k,h); c,s=np.cos(a),np.sin(a); A2=np.c_[c*A[:,0]-s*A[:,1],s*A[:,0]+c*A[:,1],A[:,2]]
    return np.sqrt(((A2-B)**2).sum(1).mean())
LO=np.radians([-78,0,-118,-15,-55]*2); HI=np.radians([78,25,55,120,55]*2)
def lim(p,ref):
    p=np.clip(p,LO,HI)
    if not ref: p[5:]=p[:5]
    return p
def search(name,p0,root,ref,secs,sd):
    d=mujoco.MjData(m); rng=np.random.default_rng(1); best=(9,p0); T0=time.time(); n=0
    def score(p):
        t=np.zeros(24); t[:20]=sym(p); start(d,root,t); e0=0
        for k in range(650):
            if k==250: d.qvel[1]+=.12; d.qvel[0]+=.1
            mujoco.mj_step(m,d)
            if k in(200,): e0=err(d,ref) if ref else 0
        drift=np.abs(d.qvel).max(); R=d.xmat[1].reshape(3,3); q=np.zeros(9); mujoco.mju_quat2Mat(q,root/np.linalg.norm(root)); q=q.reshape(3,3); tilt=np.arccos(np.clip((R[2]*q[2]).sum(),-1,1))
        return (err(d,ref) if ref else 0)+.5*e0+.6*tilt+.05*min(drift,10)+(0 if ref else .8*abs(d.qpos[2]-.66)+.25*np.abs(p-PF).mean())+ .01*np.abs(p[[1,6]]).sum()
    while time.time()-T0<secs:
        p=lim(best[1]+rng.normal(size=10)*sd*rng.choice([.1,.4,1,2]),ref); s=score(p) if n else score(p0); n+=1
        if s<best[0]: best=(s,p)
    s=score(best[1]); print(name,'score',round(best[0],3),'tries',n,'deg',np.degrees(best[1]).round(1).tolist(),'height',d.qpos[2].round(2),'speed',np.abs(d.qvel).max().round(3)); return best[1]
r=np.radians
PF=r(np.array([-4,9,-100,22,-4]*2)); four=search('All fours',PF,ax((0,1,0),np.pi/2),None,40,r(10))
Q=PO['Sit and rest']; t,root,_=targets(Q); yaw=ax((0,0,1),0); 
p0=np.array([t[0],.15,t[3],t[4],t[5],t[10],.1,t[13],t[14],t[15]]); rest=search('Sit and rest',lim(p0,1),root,bones(Q),150,r(18))
json.dump({'four':sym(four).tolist(),'rest':sym(rest).tolist(),'restRoot':root.tolist()},open('/home/claude/page/poses.json','w'))
