import mujoco,numpy as np,cma,json,time,sys
m=mujoco.MjModel.from_xml_path('/home/claude/train3/m.xml'); d=mujoco.MjData(m); G=1.35
m.actuator_gainprm[:20]*=G; m.actuator_biasprm[:20]*=G; m.actuator_forcerange[:20]*=G
jid=m.actuator_trnid[:20,0]; qa=m.jnt_qposadr[jid]; lo,hi=m.jnt_range[jid].T
IDX=[(0,),(3,7),(4,8),(5,9),(10,),(13,17),(14,18),(15,19)]
base=np.radians([-35,-70,60,0,-35,-70,60,0.])
STAGE=0; CAP=9; LAZY=0
def ctrl(x,phi,out):
    b=np.array([1,np.cos(phi),np.sin(phi),np.cos(2*phi),np.sin(2*phi)]); s=base+x.reshape(8,5)@b
    for v,I in zip(s,IDX):
        for i in I: out[i]=min(hi[i],max(lo[i],v))
def roll(x,seed,T=6.,rec=None,kick=2.5,full=False):
    rng=np.random.default_rng(seed); mujoco.mj_resetData(m,d); d.qpos[qa]+=rng.normal(size=20)*.05; p=.3+.4*rng.random(); d.qpos[2]=.95; d.qpos[3:7]=[np.cos(p/2),0,np.sin(p/2),0]; d.qvel[4]=kick; d.qvel[0]=1.; d.ctrl[[2,6,12,16]]=[.12,-.12,.12,-.12]
    phi=p; cost=0; gain=0; n=int(T/.02)
    for k in range(n):
        ctrl(x,phi,d.ctrl); mujoco.mj_step(m,d,5); R=d.xmat[1].reshape(3,3); w=R@d.qvel[3:6]; phi+=w[1]*.02
        y=abs(R[1,1]); cost+=(1-y)*.02; P=np.abs(d.actuator_force[:20]*d.qvel[m.jnt_dofadr[jid]]).sum(); gain+=.02*(w[1]/6.283 if STAGE==0 else np.clip(w[1],-2,CAP)/CAP-.25*max(0,w[1]-CAP-1.5)-LAZY*P+.25*np.exp(-((d.qpos[2]-.7)/.25)**2)*(w[1]>1.5))
        if rec is not None and k%5==4: rec.append(d.qpos.copy())
        if y<.4 or not np.isfinite(phi): break
    return (gain-.6*cost+(.0)) if not full else ((phi-p)/6.283,k*.02,float(d.qpos[0]))
if __name__=='__main__':
    lim=float(sys.argv[1]); x=np.zeros(40); g=0
    for STAGE,CAP,LAZY,secs,sg in ((0,9,0,75,.45),(1,20,0,35,.12),(1,15,0,45,.12),(1,11.5,1e-5,60,.12),(1,9,2e-5,60,.12),(1,7.2,3e-5,80,.12),(1,6,4e-5,lim,.12)):
        es=cma.CMAEvolutionStrategy(x,sg,{'popsize':18,'verbose':-9,'seed':5+STAGE}); t0=time.time()
        while time.time()-t0<secs:
            X=es.ask(); es.tell(X,[-np.mean([roll(q,1000+g*2+s) for s in(0,1)])+.01*float(q@q) for q in X]); g+=1
            if g%15==0: x=es.result.xfavorite; tt=[roll(x,s,full=True) for s in range(8)]; print(f'stage cap {CAP}: turns in 6 s',np.round([t[0] for t in tt],1),'lasted',np.round([t[1] for t in tt],1),f'sigma {es.sigma:.2f}',flush=True); np.save(f'roll{CAP}.npy' if STAGE else 'roll0.npy',x)
        x=es.result.xfavorite
