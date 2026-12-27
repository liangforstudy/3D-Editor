import subprocess,numpy as np,mujoco,os,sys
os.environ['NOISE']='0'; m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m)
pads=[[i for i in range(m.ngeom) if m.geom_type[i]==2 and m.geom_size[i,0]<.04 and m.body(m.geom_bodyid[i]).name[0]==k[0] and m.body(m.geom_bodyid[i]).name[-1]==k[1]] for k in('BL','BR','TL','TR')]; T=[m.body(b).id for b in('BtoeL','BtoeR','TtoeL','TtoeR')]
for b,P,F in (('start',1,1),('start',1.5,1.2),('a-best',1,1),('b-best',1.5,1.2)):
    os.environ['PADS']=str(P); os.environ['FUR']=str(F); S=[];A=[];U=[];K=[];tl=[]
    for k in range(60):
        subprocess.run(['./gt','film','1',b+'.bin','131',str(k),'/tmp/s.q'],check=True); Q=np.fromfile('/tmp/s.q').reshape(-1,m.nq); X=[]
        for q in Q: d.qpos[:]=q; mujoco.mj_kinematics(m,d); X.append([[*d.geom_xpos[g][:,:2].mean(0),d.geom_xpos[g][:,2].min()-.035] for g in pads])
        tl+=[np.degrees(np.arccos(min(1,abs(d.xmat[t][8])))) for t in T]; X=np.array(X); lo=(X[1:,:,2]<.012)&(X[:-1,:,2]<.012); v=np.linalg.norm(np.diff(X[:,:,:2],axis=0),axis=2)/.02*lo; up=next((i for i in range(len(Q)) if Q[i,2]>.55),150)+25
        S.append(v[:up].sum(0).mean()*2); A.append(((v[:up]>.5).sum(1)>=3).sum()*.02); W=(v[up:]*.02).sum(0).mean()*100; U.append(W); K.append(((v[:up]>.5).sum(1)>=3).sum()*.02>.1)
    print(b,P,F,f'| getting up: each paw slides {np.mean(S):.0f} cm, 3+ paws sliding at once for {np.mean(A):.2f} s a try, more than 0.1 s in {np.mean(K)*100:.0f}% of tries | after that {np.mean(U):.0f} cm | paws at the end tilted {np.mean(tl):.1f} deg, over 15: {np.mean(np.array(tl)>15)*100:.0f}%',flush=True)
