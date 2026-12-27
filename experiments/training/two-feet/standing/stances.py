# The balancing reflex: for each way his two feet can stand, a balanced stance and what to order when he sways (LQR, 50 orders a second).
import numpy as np,mujoco,scipy.linalg as sl,scipy.optimize as so
m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m); nv=m.nv; nx=2*nv
A={m.actuator(i).name:i for i in range(m.nu)}; J={m.jnt(j).name:j for j in range(m.njnt)}; Q=lambda n:m.jnt_qposadr[J[n]]
def P4(s): return [g for g in range(m.ngeom) if m.geom_type[g]==2 and abs(m.geom_size[g,0]-.035)<1e-9 and m.body(m.geom_bodyid[g]).name in('Bfoot'+s,'Btoe'+s)]
PL,PR=P4('L'),P4('R'); pads=PL+PR; bel=[A['BbellyP'],A['BbellyR']]; UPK=np.array([.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5]); DNK=np.array([.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5]); legs=['L','R']
def pose(x):
    mujoco.mj_resetData(m,d)
    for i,s in enumerate(legs):
        hp,kn,hr=x[3*i:3*i+3]; d.qpos[Q('BhipP'+s)]=hp; d.qpos[Q('Bknee'+s)]=kn; d.qpos[Q('Bhock'+s)]=-(hp+kn)+x[6]*0; d.qpos[Q('BhipR'+s)]=hr; d.qpos[Q('Bankle'+s)]=-hr
    mujoco.mj_kinematics(m,d); mujoco.mj_comPos(m,d); return d.geom_xpos[PL].mean(0),d.geom_xpos[PR].mean(0),d.subtree_com[1].copy()
def solve(dx,dy):
    def c(x):
        l,r,o=pose(x); e=(l+r)/2; return np.r_[30*(l[2]-r[2]),20*(l[0]-r[0]-dx),20*(l[1]-r[1]-dy),20*(e[:2]-o[:2]),.5*(x[1]-.4),.5*(x[4]-.4),20*np.maximum(0,.12-x[[1,4]]),20*np.maximum(0,np.abs(x[[0,1,3,4]]+0)-2)]
    r=so.least_squares(c,[-.1,.4,.1,-.1,.4,-.1,0]); pose(r.x); d.qpos[2]-=d.geom_xpos[pads,2].min()-.0347; return d.qpos.copy(),np.abs(r.fun[:5]).max()
jw=np.zeros((3,nv))
def lqr(q0,u,cost=3):
    d.qpos[:]=q0; d.qvel[:]=0; d.ctrl[:]=u; mujoco.mj_forward(m,d); Am=np.zeros((nx,nx)); Bm=np.zeros((nx,m.nu)); mujoco.mjd_transitionFD(m,d,1e-6,True,Am,Bm,None,None)
    mujoco.mj_jacSubtreeCom(m,d,jw,1); jc=jw.copy(); F=[]
    for g in pads: a=np.zeros((3,nv)); mujoco.mj_jacGeom(m,d,a,None,g); F.append(a)
    jd=jc-np.mean(F,0); W=np.zeros((nx,nx)); W[:nv,:nv]=500*jd[:2].T@jd[:2]+.3*np.eye(nv); W[:6,:6]+=np.diag([0,0,50,5,5,1]); W+=1e-6*np.eye(nx); W[nv:,nv:]+=.01*np.eye(nv)
    a5=np.linalg.matrix_power(Am,5); s5=sum(np.linalg.matrix_power(Am,i) for i in range(5)); b=Bm[:,:10].copy(); b[:,0]+=Bm[:,bel[0]]; b[:,1]+=Bm[:,bel[1]]; b=s5@b; R=cost*np.eye(10); P=sl.solve_discrete_are(a5*.99999,b,W,R); return np.linalg.solve(R+b.T@P@b,b.T@P@a5),P
def start(q0):
    best=None
    for o in np.linspace(-.004,.001,101):
        d.qpos[:]=q0; d.qpos[2]+=o; d.qvel[:]=0; d.qacc[:]=0; mujoco.mj_inverse(m,d); f=d.qfrc_inverse.copy()
        if best is None or abs(f[2])<abs(best[0]): best=(f[2],o,f)
    q=q0.copy(); q[2]+=best[1]; u=np.zeros(m.nu)
    for i in range(m.nu): j=m.actuator_trnid[i,0]; u[i]=q[m.jnt_qposadr[j]]+best[2][m.jnt_dofadr[j]]/m.actuator_gainprm[i,0]
    u[0]=(u[0]+u[bel[0]])/2; u[1]=(u[1]+u[bel[1]])/2; u[bel]=u[:2]; u[10:20]=0; u[[A[t] for t in('BtailP','BtailY','TtailP','TtailY','TbellyP','TbellyR')]]=0; return q,u
def run(q0,u,K,T=6,noise=0,wave=0,push=0,rng=None,tail=0,top=0):
    mujoco.mj_resetData(m,d); d.qpos[:]=q0; d.qpos[7:25]+=(rng.normal(size=18)*noise if noise else 0); d.qpos[25:]+=(rng.normal(size=18)*top if top else 0); u10=u[:10]; fl=np.where(u10>0,u10/UPK,u10/DNK); ph=(rng.random(10)*6.28 if rng else np.zeros(10)); fq=(.3+rng.random(10) if rng else ph)
    while d.time<T:
        dq=np.zeros(nv); mujoco.mj_differentiatePos(m,dq,1,q0,d.qpos); c=u10-K@np.r_[dq,d.qvel]; n=np.where(c>0,c/UPK,c/DNK); o=np.clip((n-.5*fl)/.5,-2,2); fl=.5*fl+.5*o; c=np.where(fl>0,fl*UPK,fl*DNK); d.ctrl[:]=0; d.ctrl[:10]=c; d.ctrl[bel]=c[:2]; d.ctrl[10:20]=wave*np.sin(6.283*fq*d.time+ph)*min(1,d.time)*np.array([.3,.3]+[1]*8); d.ctrl[[A['BtailP'],A['TtailP']]]=tail; d.ctrl[[A['BtailY'],A['TtailY']]]=abs(tail)*np.sin(12*d.time); d.ctrl[A['TbellyP']]=d.ctrl[10]; d.ctrl[A['TbellyR']]=d.ctrl[11]
        if push and abs(d.time-1)<.005: d.qvel[:2]+=push
        for _ in range(5): mujoco.mj_step(m,d)
        if d.qpos[2]<.6: break
    return d.time,d.qpos.copy(),np.r_[c]
def level(q):      # turn and move him so his paws point forwards and stand round the middle
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); X=d.geom_xpos; t=[g for g in pads if 'toe' in m.body(m.geom_bodyid[g]).name]; b=[g for g in pads if g not in t]; v=X[t].mean(0)-X[b].mean(0); h=np.arctan2(v[1],v[0]); c,s=np.cos(-h),np.sin(-h); o=X[pads].mean(0); q=q.copy(); p=q[:2]-o[:2]; q[:2]=[c*p[0]-s*p[1],s*p[0]+c*p[1]]; r=np.zeros(4); mujoco.mju_mulQuat(r,np.array([np.cos(h/2),0,0,-np.sin(h/2)]),q[3:7].copy()); q[3:7]=r; d.qpos[:]=q; mujoco.mj_kinematics(m,d); l,r=X[PL].mean(0),X[PR].mean(0); return q,l[:2]-r[:2]
if __name__=='__main__':
    from multiprocessing import Pool
    def one(a):
        dx,dy=a; rng=np.random.default_rng(int(1000*(dx+1)+100000*dy)); best=(-1,)
        for cost in(12,40,150,3):
            try:
                q0,miss=solve(dx,dy); q,u=start(q0); K,P=lqr(q,u,cost); t,qe,ue=run(q,u,K,12)
                if t<11.99: continue
                q,f=level(qe); u=np.zeros(m.nu); u[:10]=ue; u[bel]=ue[:2]; K,P=lqr(q,u,cost)
            except Exception as e: continue
            n=np.mean([run(q,u,K,10,noise=.006*(1+k%3),wave=.12*(k%4),rng=rng,tail=[-.4,.3,0][k%3],top=.05)[0]>=9.99 for k in range(16)])
            if n>best[0]: q,f=level(q); best=(n,cost,np.concatenate([f,q,u[:10],K.ravel(),P.ravel()*3/cost]),q[2])
            if n==1: break
        print(f'forward {dx:+.2f} wide {dy:.2f}: '+('no' if best[0]<0 else f'{best[0]*100:.0f}% of 10 s, cost {best[1]}, height {best[3]:.2f}'),flush=True); return best
    G=[(dx,dy) for dy in(.2,.27,.34,.42) for dx in(0,.12,-.12,.24,-.24,.36,-.36,.48,-.48)]
    with Pool(2) as p: R=p.map(one,G,chunksize=1)
    out=[r[2] for r in R if r[0]>=.85]; np.array(out,'<f8').tofile('stances.bin'); print(len(out),'stances kept of',len(G))
