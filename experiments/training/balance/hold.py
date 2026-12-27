# Can he hold a pose by himself, at half strength, with both dogs' muscles? First by just aiming his muscles at it, then with the balance formula on top.
# python3 hold.py poses.q   (43 numbers a pose, 8 bytes each, in the order of m.xml)
import numpy as np,mujoco,scipy.linalg as sl,sys
POWER=.5; m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m); nv=m.nv; nx=2*nv; N=[m.actuator(i).name for i in range(m.nu)]; A={n:i for i,n in enumerate(N)}
for i,n in enumerate(N):
    if 'tail' not in n: m.actuator_gainprm[i,0]*=POWER; m.actuator_biasprm[i,1]*=POWER; m.actuator_forcerange[i]*=POWER
bel=[A[k] for k in('BbellyP','BbellyR','TbellyP','TbellyR')]; src=[0,1,10,11]; tl=[i for i,n in enumerate(N) if 'tail' in n]; jq=m.jnt_qposadr[m.actuator_trnid[:,0]]
UP=np.tile([.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5],2); DN=np.tile([.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5],2)
kn=[m.body(k).id for k in('BshinL','BshinR','TshinL','TshinR')]; hip=[m.body(k).id for k in('Bpelvis','Tpelvis')]
def full(c): u=np.zeros(m.nu); u[:20]=c; u[bel]=c[src]; return u
def sim(q0,u0,K=None,qr=None,T=3,noise=0,push=0,rng=None,keep=False):
    mujoco.mj_resetData(m,d); d.qpos[:]=q0; 
    if noise: d.qpos[7:]+=rng.normal(size=36)*noise
    fl=u0/np.where(u0>0,UP,DN); mujoco.mj_forward(m,d); tr=[]
    while d.time<T:
        c=u0.copy()
        if K is not None: dq=np.zeros(nv); mujoco.mj_differentiatePos(m,dq,1,qr,d.qpos); c=c-K@np.r_[dq,d.qvel]
        n=c/np.where(c>0,UP,DN); o=np.clip((n-.5*fl)/.5,-2,2); fl=.5*fl+.5*o; d.ctrl[:]=full(fl*np.where(fl>0,UP,DN))
        if push and abs(d.time-1)<.011: a=rng.random()*6.28; d.qvel[:2]+=push*np.array([np.cos(a),np.sin(a)])
        for _ in range(5): mujoco.mj_step(m,d)
        if keep: tr.append(d.qpos.copy())
    return (d.qpos.copy(),np.array(tr)) if keep else d.qpos.copy()
def like(q,r):      # the same pose still? hips and tilt
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); a=np.r_[d.xpos[hip][:,2],d.xmat[1,6:9]]; d.qpos[:]=r; mujoco.mj_kinematics(m,d); b=np.r_[d.xpos[hip][:,2],d.xmat[1,6:9]]; return abs(a[:2]-b[:2]).max()<.07 and np.dot(a[2:],b[2:])>.94
def lqr(q,u):
    d.qpos[:]=q; d.qvel[:]=0; d.ctrl[:]=full(u); mujoco.mj_forward(m,d); a=np.zeros((nx,nx)); b=np.zeros((nx,m.nu)); mujoco.mjd_transitionFD(m,d,1e-6,True,a,b,None,None)
    B=b[:,:20].copy(); 
    for i,s in zip(bel,src): B[:,s]+=b[:,i]
    B=sum(np.linalg.matrix_power(a,i) for i in range(5))@B; a5=np.linalg.matrix_power(a,5); W=np.zeros((nx,nx)); W[:nv,:nv]=.3*np.eye(nv); W[:6,:6]+=np.diag([1,1,60,60,60,1]); W[nv:,nv:]+=.01*np.eye(nv); P=sl.solve_discrete_are(a5*.9999,B,W,3*np.eye(20)); return np.linalg.solve(3*np.eye(20)+B.T@P@B,B.T@P@a5)
def aim(q,rounds=8):      # muscles sag under his weight: aim a little past the pose until he sits in it
    u=np.clip(q[jq[:20]],-DN*2,UP*2); best=(9,u)
    for _ in range(rounds):
        r=sim(q,u,T=.4); e=q[jq[:20]]-r[jq[:20]]; s=abs(e).max(); best=min(best,(s,u),key=lambda t:t[0]); u=np.clip(u+.7*e,-DN*2,UP*2)
    return best[1]
if __name__=='__main__':
    Q=np.fromfile(sys.argv[1]).reshape(-1,43); rng=np.random.default_rng(0); R=[]
    for n,q in enumerate(Q):
        u=aim(q); r=sim(q,u,T=3); a=like(r,q); row=[a,0,0,0,0]
        if a:
            r2=sim(r,u,T=1)
            try: K=lqr(r2,u)
            except Exception: K=None
            t=lambda k,**w:np.mean([like(sim(r2,u,k,r2,T=3,rng=rng,**w),r2) for _ in range(6)])
            row=[a,t(None,push=.6),t(K,push=.6) if K is not None else np.nan,t(None,push=1),t(K,push=1) if K is not None else np.nan]
        R.append(row); print(n,'holds' if a else 'sinks or topples',*[f'{x*100:.0f}%' for x in row[1:]] if a else '',flush=True)
    R=np.array(R,float); g=R[:,0]>0; print(f'{int(g.sum())} of {len(R)} poses hold by themselves. Pushed (0.6 m/s): {np.nanmean(R[g,1])*100:.0f}% stay, with the formula {np.nanmean(R[g,2])*100:.0f}%. Pushed harder (1 m/s): {np.nanmean(R[g,3])*100:.0f}%, with the formula {np.nanmean(R[g,4])*100:.0f}%')
