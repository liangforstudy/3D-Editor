import numpy as np,mujoco,subprocess,os
m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m); rng=np.random.default_rng(1); B=np.fromfile('bows-page.q').reshape(-1,43); S=[]
for k in range(16):
    subprocess.run(['./gt5','film','1','part1/s-last.bin','9',str(k),'/tmp/st.q'],check=True,env={**os.environ,'NOISE':'0','S3':'0'}); q=np.fromfile('/tmp/st.q').reshape(-1,43)[-1]; d.qpos[:]=q; mujoco.mj_kinematics(m,d)
    if min(d.body('Bpelvis').xpos[2],d.body('Tpelvis').xpos[2])>.5: S.append(q)
def head(q): d.qpos[:]=q; mujoco.mj_kinematics(m,d); v=d.body('Tpelvis').xpos-d.body('Bpelvis').xpos; return np.arctan2(v[1],v[0])
def low(q):
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); lo=9
    for g in range(1,m.ngeom):
        if m.geom_contype[g]: lo=min(lo,d.geom_xpos[g][2]-m.geom_size[g][0]-(abs(d.geom_xmat[g][8])*m.geom_size[g][1] if m.geom_type[g]==3 else 0))
    return lo
def yaw(q,a):
    z=np.array([np.cos(a/2),0,0,np.sin(a/2)]); r=np.zeros(4); mujoco.mju_mulQuat(r,z,q[3:7]); q=q.copy(); q[3:7]=r; return q
O=[]; H=[]
for k in range(2000):
    b=B[rng.integers(len(B))]; O.append(b); s=S[rng.integers(len(S))]; s=yaw(s,head(b)-head(s)); a=(.05+.95*rng.random()**1.4); q=b+(s-b)*a; t=s[3:7]*np.sign(np.dot(s[3:7],b[3:7])); q[3:7]=b[3:7]*(1-a)+t*a; q[3:7]/=np.linalg.norm(q[3:7]); q[2]-=low(q)-.002; O.append(q); low(q); H.append([a,*sorted([d.body('Bpelvis').xpos[2],d.body('Tpelvis').xpos[2]])])
np.array(O).tofile('bows.q'); H=np.array(H); print(len(S),'stands')
for l in (.1,.3,.5,.7,.9): h=H[(H[:,0]>=l)&(H[:,0]<l+.1)]; print(l,h.mean(0).round(2))
