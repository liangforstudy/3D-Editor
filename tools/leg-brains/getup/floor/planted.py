import os,subprocess,numpy as np,mujoco
os.environ['NOISE']='0'; m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m); T=[m.body(f).id for f in('BtoeL','BtoeR','TtoeL','TtoeR')]; pads=[[i for i in range(m.ngeom) if m.geom_type[i]==2 and m.geom_size[i,0]<.04 and m.geom_bodyid[i] in (t,m.body_parentid[t])] for t in T]
for g in ('.25','.4','1'):
  for b in ('h-last.bin','n-last.bin'):
    os.environ['GRIP']=g; A=[];H=[];S=[];W=[]
    for k in range(40):
        subprocess.run(['./fl','film','1',b,'31',str(k),'/tmp/p.q'],check=True); Q=np.fromfile('/tmp/p.q').reshape(-1,m.nq)[-100:]; low=[]
        for q in Q:
            d.qpos[:]=q; mujoco.mj_kinematics(m,d); low.append([min(d.geom_xpos[i][2] for i in p)<.037 for p in pads]); H.append(min(d.body('Bpelvis').xpos[2],d.body('Tpelvis').xpos[2])>.5)
        A.append(np.mean(np.all(low,1))); t=[np.degrees(np.arccos(min(1,abs(d.xmat[x][8])))) for x in T]; S.append(np.mean(t)); W.append(max(t))
    print('grip',g,b,'high',round(np.mean(H)*100),'% | all four paws on the floor',round(np.mean(A)*100),'% of last 2 s | paw tilt mean',round(np.mean(S),1),'tries with a paw over 15 deg:',sum(w>15 for w in W),'/40',flush=True)
