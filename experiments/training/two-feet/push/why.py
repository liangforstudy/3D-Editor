import numpy as np,mujoco,glob,sys
m=mujoco.MjModel.from_xml_path('m.xml');d=mujoco.MjData(m);B=lambda n:mujoco.mj_name2id(m,mujoco.mjtObj.mjOBJ_BODY,n)
R=[];ex=[]
for f in sorted(glob.glob(sys.argv[1]+'/*.q')):
    A=np.fromfile(f).reshape(-1,49);Q=A[:,:43];L=A[:,43:48]
    P=[]
    for q in Q:
        d.qpos[:]=q;mujoco.mj_kinematics(m,d);x=d.xpos
        P.append([x[B('Tpelvis')][2],x[B('Bpelvis')][2],x[B('waist')][2],*[np.linalg.norm(x[B('Tfoot'+s)]-x[B('Tthigh'+s)]) for s in 'LR'],*[x[B('Tfoot'+s)][2] for s in 'LR'],d.xmat[B('Tpelvis')][8],d.xmat[B('waist')][8]])
    P=np.array(P)
    for s in(0,1):
        on=L[:,s]>5;i=0
        while i<len(on):
            if on[i]:
                j=i
                while j+1<len(on) and on[j+1]:j+=1
                if i>=4 and j-i>=3 and Q[i,2]>.3 and not A[i,48]:
                    k=np.degrees(Q[i:j+1,33+6*s]);R.append([(j-i+1)*.02,k[0],k.max(),k[-1],P[i,3+s]*100,P[i:j+1,3+s].min()*100,P[j,3+s]*100,(P[j,0]-P[i,0])*100,(P[j,1]-P[i,1])*100,(P[j,2]-P[i,2])*100,L[i:j+1,s].max(),L[i:j+1,s].sum()*.02,L[i:j+1,2].sum()*.02,P[i,7],P[j,7],P[i,8],P[j,8],np.degrees(Q[i,32+6*s]),np.degrees(Q[j,32+6*s])])
                i=j+1
            else:i+=1
R=np.array(R);print(len(R))
for n,c in zip('secs,knee land,knee max,knee leave,leg len land,min,leave,yellow hip rises,blue hip rises,waist rises,max load,impulse yellow,impulse blue,Tup land,Tup leave,waist up land,leave,hip land,hip leave'.split(','),R.T):print(f'{n:18s}{np.percentile(c,25):8.2f}{np.median(c):8.2f}{np.percentile(c,75):8.2f}')
