import json,numpy as np,mujoco
J=json.load(open('/home/claude/page/skin.json')); names=[j['name'] for j in J['joints']]; par=[j['parent'] for j in J['joints']]
def mul(a,b):
    r=np.zeros(4);mujoco.mju_mulQuat(r,a,b);return r
def conj(a): return np.array([a[0],-a[1],-a[2],-a[3]])
conv=lambda q:np.array([q[3],q[2],q[0],q[1]])
ax=lambda v,t:np.concatenate([[np.cos(t/2)],np.sin(t/2)*np.array(v,float)])
def fit(q,a1,a2,w=None):
    best=None; c=[0,0]; s=1.6
    for it in range(9):
        g=[(c[0]+s*i/6,c[1]+s*j/6) for i in range(-6,7) for j in range(-6,7)]
        e=[1-abs(np.dot(mul(ax(a1,u),ax(a2,v)),q)) for u,v in g]; k=int(np.argmin(e)); c=g[k]; s*=.4
    return c,np.degrees(2*np.arccos(min(1,1-min(e))))
m=mujoco.MjModel.from_xml_path('/home/claude/page/body.xml'); ai={m.actuator(i).name:i for i in range(m.nu)}
def targets(P):
    q={n:conv(P['joints'].get(n,[0,0,0,1])) for n in names}; t=np.zeros(24); err={}
    for k,tw,sg in(('B','',1),('T','Twin ',-1)):
        N=lambda n:(tw+n[0].lower()+n[1:]) if tw else n
        rel=mul(q[N('Belly')],q[N('Hips')]); (p,r),e=fit(rel,(0,sg,0),(1,0,0)); t[ai[k+'waistP']]=p;t[ai[k+'waistR']]=r;err[k+'waist']=e
        for S in'LR':
            rel=mul(q[N('Hip')+' '+S],q[N('Thigh')+' '+S]); (r,p),e=fit(rel,(1,0,0),(0,sg,0)); t[ai[k+'hipR'+S]]=r;t[ai[k+'hipP'+S]]=p;err[k+'hip'+S]=e
            for a,b in(('knee','Knee'),('hock','Hock')):
                (p,_),e=fit(q[N(b)+' '+S],(0,sg,0),(0,0,1)); t[ai[k+a+S]]=p; err[k+a+S]=e
    root=q['Waist']; return t,root,err
if __name__=='__main__':
    for P in J['poses']:
        t,root,err=targets(P); print(P['name'],'root',root.round(2)); print('  ',{n:int(round(np.degrees(t[i]))) for n,i in ai.items() if 'tail' not in n}); print('   misfit',{k:int(v) for k,v in err.items() if v>12})
        d=mujoco.MjData(m); d.qpos[3:7]=root/np.linalg.norm(root)
        for i in range(20):
            d.qpos[m.jnt_qposadr[m.actuator_trnid[i,0]]]=t[i]
        mujoco.mj_kinematics(m,d); lo=min(d.geom_xpos[g][2]-m.geom_size[g][0]-(abs(d.geom_xmat[g][8])*m.geom_size[g][1] if m.geom_type[g]==3 else 0) for g in range(1,m.ngeom)); d.qpos[2]-=lo; d.ctrl[:]=t; 
        q0=d.qpos.copy()
        for k in range(1000): mujoco.mj_step(m,d)
        print('   after 4 s: height',q0[2].round(2),'->',d.qpos[2].round(2),'root',d.qpos[3:7].round(2),'speed',np.abs(d.qvel).max().round(2))
