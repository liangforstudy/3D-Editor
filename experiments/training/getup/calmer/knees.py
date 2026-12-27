import numpy as np,mujoco
exec(open('mids.py').read().split("O=[]; H=[]")[0]); K=[]; CT=[0]*4; N={s:[j for j in range(m.njnt) if m.joint(j).name[:1]==s and m.joint(j).name[1:4] in('hip','kne','hoc','ank','toe')] for s in 'BT'}
qa=m.jnt_qposadr
for k in range(40000):
    b=B[rng.integers(len(B))]; s=S[rng.integers(len(S))]; s=yaw(s,head(b)-head(s)); a=rng.uniform(.2,.6); q=b+(s-b)*a; t=s[3:7]*np.sign(np.dot(s[3:7],b[3:7])); q[3:7]=b[3:7]*(1-a)+t*a; q[3:7]/=np.linalg.norm(q[3:7])
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); w='B' if d.body('Bpelvis').xpos[2]<d.body('Tpelvis').xpos[2] else 'T'; side=rng.choice(['L','R'])
    for j in N[w]:
        lo,hi=m.jnt_range[j]
        if m.joint(j).name.endswith(side) : q[qa[j]]=np.clip(q[qa[j]]+rng.normal(0,.9),lo,hi)
    q[2]-=low(q)-.002; d.qpos[:]=q; mujoco.mj_kinematics(m,d); kn=d.body(w+'shin'+side).xpos[2]-.082; o='R' if side=='L' else 'L'
    h=d.body(w+'pelvis').xpos[2]; H=d.body(('T' if w=='B' else 'B')+'pelvis').xpos[2]
    f=[d.body(x+'toe'+y).xpos[2] for x in 'BT' for y in 'LR']
    st=(kn<.02,.2<h<.48,H>.35,sorted(f)[1]<.14); CT=[c+x for c,x in zip(CT,st)]
    if kn<.02 and .2<h<.48 and H>.35 and sorted(f)[1]<.14: K.append(q.copy())
K=np.array(K); print(CT,[len(v) for v in N.values()]); print(len(K),'kneeling starts'); O=np.fromfile('bows.q').reshape(-1,43); 
if len(K)>20:
    i=np.arange(1,len(O),4); O[i]=K[rng.integers(len(K),size=len(i))]; O.tofile('bows-knee.q')
