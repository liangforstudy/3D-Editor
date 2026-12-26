import sys,numpy as np,mujoco,strip as S
m,d=S.m,S.d
def st(q): d.qpos[:]=q; mujoco.mj_forward(m,d); return -d.xmat[1][6],min(d.body('Bpelvis').xpos[2],d.body('Tpelvis').xpos[2]),sum(d.xpos[m.body(f).id][2]<.12 for f in ('BtoeL','BtoeR','TtoeL','TtoeR'))
R=[]
for k in range(40):
    Q=S.film(sys.argv[1],k,31); a=st(Q[0]); E=np.array([st(q) for q in Q[-100:]]); up=next((i*.02 for i,q in enumerate(Q) if st(q)[1]>.5),None); R.append((a[0],E[:,0].mean(),E[:,1].min(),E[:,2].mean(),up if up else 99))
R=np.array(R); print('starts belly-down>.5:',(R[:,0]>.5).sum(),'on side:',(abs(R[:,0])<=.5).sum(),'on back:',(R[:,0]<-.5).sum()); print('last 2 s: hips stay high',(R[:,2]>.5).sum(),'belly down',(R[:,1]>.75).sum(),'mean paws low',R[:,3].mean().round(2),'median time up',np.median(R[:,4]).round(2))
