import sys,numpy as np,mujoco,strip as S
m,d=S.m,S.d; J=lambda n:m.jnt_qposadr[m.joint(n).id]; b=[J(x) for x in ('BbellyP','BwaistP','TbellyP','TwaistP','BbellyR','BwaistR','TbellyR','TwaistR')]; side=[];pit=[];n=[];z=[];mx=[]
for k in range(16):
    Q=S.film(sys.argv[1],k); d.qpos[:]=Q[-1]; mujoco.mj_forward(m,d); s=d.sensordata; z.append(d.qpos[2]); mx.append(np.degrees(np.abs(Q[:,b])).max())
    c=0
    for f in ('BtoeL','BtoeR','TtoeL','TtoeR'):
        X=d.xmat[m.body(f).id].reshape(3,3); side.append(abs(np.degrees(np.arcsin(X[2,1])))); pit.append(abs(np.degrees(np.arcsin(X[2,0]))))
print(sys.argv[1],'height',np.mean(z).round(2),'paws tipped sideways',np.mean(side).round(0),'heel to toe',np.mean(pit).round(0),'worst',np.max(side).round(0),np.max(pit).round(0),'sharpest back joint',max(mx).__round__())
