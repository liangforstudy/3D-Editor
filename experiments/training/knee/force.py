# How hard each muscle must push at every moment of the guide, so his weight is carried: contact forces on whatever touches the floor, worked out from the movement. Writes the orders (ref.o).
import numpy as np,mujoco,sys
from scipy.optimize import nnls
from scipy.ndimage import gaussian_filter1d as gf
f=sys.argv[1] if len(sys.argv)>1 else 'ref.q'; m=mujoco.MjModel.from_xml_path('m.xml');d=mujoco.MjData(m);Q=np.fromfile(f).reshape(-1,43);N=len(Q);nv=m.nv
V=np.zeros((N,nv))
for n in range(N): a,b=max(0,n-1),min(N-1,n+1); mujoco.mj_differentiatePos(m,V[n],(b-a)*.02,Q[a],Q[b])
V=gf(V,2.5,axis=0,mode='nearest');A=np.gradient(V,.02,axis=0);A=gf(A,2,axis=0,mode='nearest');V[0]=A[0]=0
name=[m.actuator(i).name for i in range(m.nu)];aj=m.actuator_trnid[:,0];dof=m.jnt_dofadr[aj];kp=m.actuator_gainprm[:,0]
VW=[[0,1,2,3,4,5,6,7,8,9],[10,11,16,17,18,19,12,13,14,15]];UP=[.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5];DN=[.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5];BI={0:'BbellyP',1:'BbellyR',10:'TbellyP',11:'TbellyR'}
mus=[i for i,n in enumerate(name) if 'tail' not in n]; m.opt.disableflags|=mujoco.mjtDisableBit.mjDSBL_CONTACT|mujoco.mjtDisableBit.mjDSBL_ACTUATION
tl=[i for i in range(nv) if 'tail' in m.joint(m.dof_jntid[i]).name]; TAU=np.zeros((N,nv));bad=[];press=[]
for n in range(N):
    d.qpos[:]=Q[n];d.qvel[:]=V[n];d.qacc[:]=A[n];mujoco.mj_inverse(m,d);t=d.qfrc_inverse.copy();pts=[]
    for g in range(1,m.ngeom):
        if not m.geom_contype[g] or 'tail' in m.body(m.geom_bodyid[g]).name: continue
        p=d.geom_xpos[g].copy();r=m.geom_size[g][0]
        if m.geom_type[g]==3:
            z=d.geom_xmat[g].reshape(3,3)[:,2]*m.geom_size[g][1]; p=min((p-z,p+z),key=lambda v:v[2])
        if p[2]-r<.022: pts.append((g,np.r_[p[:2],0.]))
    C=[];own=[]
    for g,p in pts:
        J=np.zeros((3,nv));mujoco.mj_jac(m,d,J,None,p,m.geom_bodyid[g])
        for e in ((.7,0),(-.7,0),(0,.7),(0,-.7)): C.append(J.T@np.array([e[0],e[1],1.]));own.append(m.body(m.geom_bodyid[g]).name)
    C=np.array(C).T; w=np.full(nv,.02); w[:6]=5; w[tl]=0
    for i in range(nv):
        nm=m.joint(m.dof_jntid[i]).name
        if 'ankle' in nm or 'toe' in nm: w[i]=.15
    x,_=nnls(np.r_[C*w[:,None],np.eye(C.shape[1])*.03],np.r_[t*w,np.zeros(C.shape[1])]); r=t-C@x; TAU[n]=r; bad.append(np.abs(r[:6]).max()); P={}
    for o,v in zip(own,x): P[o]=P.get(o,0)+v
    press.append(P)
TAU=gf(TAU,2,axis=0,mode='nearest');O=np.zeros((N,20));jq=m.jnt_qposadr[aj]
for n in range(N):
    for w in(0,1):
        for i,a in enumerate(VW[w]):
            if a in BI: b=name.index(BI[a]); u=.5*(Q[n][jq[a]]+Q[n][jq[b]])+.5*(TAU[n][dof[a]]/kp[a]+TAU[n][dof[b]]/kp[b])
            else: u=Q[n][jq[a]]+TAU[n][dof[a]]/kp[a]
            O[n,w*10+i]=u/(UP[i] if u>0 else DN[i])
O.tofile(f.replace('.q','.o'))
if __name__=='__main__':
    print('worst leftover on the body (N or Nm)',max(bad).__round__(1),'strongest order',np.abs(O).max().round(2),'biggest force',np.abs(TAU[:,6:]).max().round())
    for n in range(0,N,12): print(f'{n*.02:.2f} s leftover {bad[n]:.0f}',{k:round(v) for k,v in press[n].items() if v>5},'back',TAU[n][[int(dof[name.index(k)]) for k in('BbellyP','BwaistP','TbellyP','TwaistP')]].round())
