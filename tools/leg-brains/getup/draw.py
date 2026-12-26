import mujoco,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
def strip(m,rows,file,step=1.5,view=(0,2),follow=True):
    d=mujoco.MjData(m); fig,ax=plt.subplots(len(rows),1,figsize=(16,3.1*len(rows)),squeeze=False)
    for a,(t,Q) in zip(ax[:,0],rows):
        ids=np.unique(np.linspace(0,len(Q)-1,11).round().astype(int))
        for c,i in enumerate(ids):
            d.qpos[:]=Q[i]; mujoco.mj_kinematics(m,d); x0=c*step; oth=1-view[0]
            for g in sorted(range(1,m.ngeom),key=lambda g:-d.geom_xpos[g][oth]*(1 if view[0]==0 else -1)):
                nm=m.body(m.geom_bodyid[g]).name; p=d.geom_xpos[g]; R=d.geom_xmat[g].reshape(3,3); h=m.geom_size[g][1] if m.geom_type[g]==3 else 0; e=R[:,2]*h; col={'T':'#e0a21b','B':'#3a4a63'}.get(nm[0],'#888')
                if nm.endswith('R'): col='#b98210' if nm[0]=='T' else '#6f83a3'
                v=view[0]; xb=d.qpos[v] if follow else 0
                a.plot([x0+p[v]-xb-e[v],x0+p[v]-xb+e[v]],[p[2]-e[2],p[2]+e[2]],color=col,lw=m.geom_size[g][0]*2*72*16/(step*11+.6)*.93,solid_capstyle='round')
        a.axhline(0,color='#999',lw=1); a.set_xlim(-.9,step*10.6); a.set_ylim(-.1,2.); a.set_aspect('equal'); a.axis('off'); a.set_title(t,loc='left',fontsize=16)
    plt.tight_layout(); plt.savefig(file,dpi=70)
