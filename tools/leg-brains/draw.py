import mujoco,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m)
def load(f): return np.fromfile(f).reshape(-1,m.nq)
rows=[('No brain','no.q',np.linspace(0,1,11)),('Trained, can only feel his legs','blind.q',None),('Trained, also knows which way is up','up.q',None)]
fig,ax=plt.subplots(3,1,figsize=(16,9.4))
for a,(t,f,_) in zip(ax,rows):
    Q=load(f); n=len(Q); ids=np.unique(np.linspace(0,n-1,11).round().astype(int)); feetdrift=[]
    for c,i in enumerate(ids):
        d.qpos[:]=Q[i]; mujoco.mj_kinematics(m,d); mujoco.mj_comPos(m,d); 
        x0=c*1.35
        order=sorted(range(1,m.ngeom),key=lambda g:d.geom_xpos[g][1]*-1)
        for g in order:
            b=m.geom_bodyid[g]; nm=m.body(b).name; p=d.geom_xpos[g]; R=d.geom_xmat[g].reshape(3,3); h=m.geom_size[g][1] if m.geom_type[g]==mujoco.mjtGeom.mjGEOM_CAPSULE else 0
            e=R[:,2]*h; col='#e0a21b' if nm.startswith('T') else '#3a4a63' if nm.startswith('B') else '#888'
            if nm.endswith('R'): col='#b98210' if nm[0]=='T' else '#6f83a3'
            xb=d.qpos[0]
            a.plot([x0+p[0]-xb-e[0],x0+p[0]-xb+e[0]],[p[2]-e[2],p[2]+e[2]],color=col,lw=m.geom_size[g][0]*2*72,solid_capstyle='round')
        a.text(x0,-.16,f'{(i+1)*.1:.1f} s',ha='center',fontsize=14)
    a.axhline(0,color='#999',lw=1); a.set_xlim(-.75,14.3); a.set_ylim(-.27,2.0); a.set_aspect('equal'); a.axis('off'); a.set_title(t,loc='left',fontsize=19)
    print(t,n*.1,'s; wandered',np.round(Q[-1][:2]-Q[0][:2],2),'height range',Q[:,2].min().round(2),Q[:,2].max().round(2))
plt.tight_layout(); plt.savefig('First training test - strips.png',dpi=90)
