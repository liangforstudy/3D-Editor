# The balance formula for a whole movement (TVLQR): from one good run, how he sways at every moment and what his own muscles must do about it.
import numpy as np,mujoco,sys,subprocess,os,scipy.linalg as sl
m=mujoco.MjModel.from_xml_path('m.xml');nv=m.nv;nx=2*nv;W=nv and mujoco.MjData(m)
name=[m.actuator(i).name for i in range(m.nu)];A={n:i for i,n in enumerate(name)};bel=[A[k] for k in('BbellyP','BbellyR','TbellyP','TbellyR')];src=[0,1,10,11]
UP=np.tile([.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5],2);DN=np.tile([.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5],2)
VW=np.r_[0:10,[10,11,16,17,18,19,12,13,14,15]]; inv=np.argsort(VW)
def full(c): u=np.zeros(m.nu);u[:20]=c;u[bel]=c[src];return u
RG=[]
for _q in np.fromfile('ref.q').reshape(-1,43): W.qpos[:]=_q;mujoco.mj_kinematics(m,W);RG.append(W.xmat[1][6:9].copy())
def wheels(d,h):      # the training wheels, the same as in knee.c. h: (strength, which moment)
    d.xfrc_applied[1]=0
    if h and h[0]>0:
        mujoco.mj_kinematics(m,d) if h[2:] else None
        w,x,y,z=d.qpos[3:7];u=np.array([2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]);v=d.qvel[3:6];t=h[0]*(500*np.cross(RG[min(h[1]+1,len(RG)-1)],u)-60*(v-(v@u)*u));Rm=np.zeros(9);mujoco.mju_quat2Mat(Rm,d.qpos[3:7]);d.xfrc_applied[1][3:]=Rm.reshape(3,3)@t
def step(d,q,v,c,h=None):
    d.qpos[:]=q;d.qvel[:]=v;d.ctrl[:]=full(c);d.qacc_warmstart[:]=0;wheels(d,h)
    for _ in range(5): mujoco.mj_step(m,d)
    return d.qpos.copy(),d.qvel.copy()
def diff(a,b): r=np.zeros(nv);mujoco.mj_differentiatePos(m,r,1,a,b);return r
def add(q,dx): q=q.copy();mujoco.mj_integratePos(m,q,dx,1.);return q
def lin(d,q,v,c,h=None,e=1e-4):
    Am=np.zeros((nx,nx));Bm=np.zeros((nx,20));tail=[4+0]
    q1,v1=step(d,q,v,c,h)
    for i in range(nx):
        r=[]
        for s in(1,-1):
            if i<nv: dx=np.zeros(nv);dx[i]=s*e;a=step(d,add(q,dx),v,c,h)
            else: w=v.copy();w[i-nv]+=s*e*20;a=step(d,q,w,c,h)
            r.append(np.r_[diff(q1,a[0]),a[1]-v1])
        Am[:,i]=(r[0]-r[1])/(2*e*(1 if i<nv else 20))
    for i in range(20):
        r=[]
        for s in(1,-1): c2=c.copy();c2[i]+=s*e*10;a=step(d,q,v,c2,h);r.append(np.r_[diff(q1,a[0]),a[1]-v1])
        Bm[:,i]=(r[0]-r[1])/(20*e)
    return Am,Bm,(q1,v1)
def cost():
    Q=np.zeros((nx,nx));Q[:nv,:nv]=.3*np.eye(nv);Q[:6,:6]+=np.diag([2,2,60,60,60,1]);Q[nv:,nv:]=.01*np.eye(nv);return Q
def job(a): d=mujoco.MjData(m);return lin(d,*a)
def tvlqr(X,V,C,R=3.,cap=None):
    from multiprocessing import Pool
    with Pool(2) as p: L=p.map(job,[(X[t],V[t],C[t]) for t in range(len(C))],chunksize=8)
    Q=cost();P=20*Q;s=np.zeros(nx);K=[];k=[]
    for t in range(len(C)-1,-1,-1):
        a,b,(q1,v1)=L[t]; w=np.r_[diff(X[t+1],q1),v1-V[t+1]] if t+1<len(X) else np.zeros(nx)
        H=R*np.eye(20)+b.T@P@b; G=np.linalg.solve(H,b.T@P@a); g=np.linalg.solve(H,b.T@(P@w+s)); 
        s=(a-b@G).T@(P@w+s); P=Q+a.T@P@(a-b@G); P=.5*(P+P.T); K.append(G);k.append(g)
        if not np.isfinite(P).all(): raise SystemExit('blew up')
    return np.array(K[::-1]),np.array(k[::-1]),P
def run(X,V,C,K,k,x0,noise=0,rng=None,gain=1.,push=None):
    d=mujoco.MjData(m);q=X[0].copy() if x0 is None else x0
    if noise: q[7:]+=rng.normal(size=36)*noise
    d.qpos[:]=q;d.qvel[:]=0;fl=C[0]/np.where(C[0]>0,UP,DN);T=[]
    for t in range(len(C)):
        c=C[t]-gain*(K[t]@np.r_[diff(X[t],d.qpos),d.qvel-V[t]]+k[t]); n=c/np.where(c>0,UP,DN);o=np.clip((n-.5*fl)/.5,-2,2);fl=.5*fl+.5*o;d.ctrl[:]=full(fl*np.where(fl>0,UP,DN))
        if push and t==push[0]: a=rng.random()*6.28;d.qvel[:2]+=push[1]*np.array([np.cos(a),np.sin(a)])
        for _ in range(5): mujoco.mj_step(m,d)
        T.append(d.qpos.copy())
    return np.array(T)
if __name__=='__main__':
    brain,wh,seed,k=sys.argv[1],sys.argv[2],sys.argv[3],sys.argv[4]
    subprocess.run(['./knee','film','1',brain,seed,k,'/tmp/t.b'],env=dict(os.environ,AS=wh,FULL='1',SK='.5'),stdout=subprocess.DEVNULL,check=True)
    D=np.fromfile('/tmp/t.b').reshape(-1,43+42+20);X,V,C=D[:,:43],D[:,43:85],D[:,85:]; up=1-2*(X[:,4]**2+X[:,5]**2); print('run: tipped at',next((i for i in range(120,len(X)) if up[i]<.8),None),'height at 4.3 s',X[215,2].round(2))
    N=214;X,V,C=X[:N+1],V[:N+1],C[:N]; import time;t0=time.time();K,kk,P=tvlqr(X,V,C);print('formula',round(time.time()-t0),'s; strongest',abs(K).max().round(1),'feed',abs(kk).max().round(2));np.savez('/tmp/tv.npz',X=X,V=V,C=C,K=K,k=kk)
    rng=np.random.default_rng(0)
    for ns in(0,.01,.02,.03):
        r=[run(X,V,C,K,kk,None,ns,rng) for _ in range(1 if ns==0 else 10)]; h=[a[-1,2] for a in r]; u=[1-2*(a[:,4]**2+a[:,5]**2) for a in r]; print('noise',ns,'ends high',np.mean(np.array(h)>.8),'tips at',[next((round(i*.02,2) for i in range(120,N) if x[i]<.8),'-') for x in u])
