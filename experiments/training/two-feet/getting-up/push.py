import strip as S,numpy as np,mujoco
m,d=S.m,S.d; J=lambda n:mujoco.mj_name2id(m,mujoco.mjtObj.mjOBJ_JOINT,n); Q=lambda n:m.jnt_qposadr[J(n)]
pads={s:[g for g in range(m.ngeom) if m.geom_type[g]==2 and abs(m.geom_size[g,0]-.035)<1e-9 and m.body(m.geom_bodyid[g]).name in('Tfoot'+s,'Ttoe'+s)] for s in 'LR'}
P=[]
for k in range(14):
    q=S.film('twofeet.bin',k,prog='./join'); low={'L':[], 'R':[]}; com=[]
    for i in range(len(q)):
        d.qpos[:]=q[i]; mujoco.mj_kinematics(m,d); mujoco.mj_comPos(m,d); com.append(d.subtree_com[1][2])
        for s in 'LR': low[s].append(d.geom_xpos[pads[s],2].min()-.035<.008)
    com=np.array(com)
    for s in 'LR':
        i=0
        while i<len(q):
            if low[s][i]:
                j=i
                while j+1<len(q) and low[s][j+1]: j+=1
                if q[i:j+1,2].max()>.5 and j-i>=2:
                    kn=np.degrees(q[i:j+1,Q('Tknee'+s)]); b=int(kn.argmax()); P.append([(j-i+1)*.02,kn[0],kn.max()-kn[0],kn[b]-kn[b:].min(),(com[j]-com[i:j+1].min())*100])
                i=j+1
            else: i+=1
P=np.array(P); print(len(P),'touches by a yellow foot while blue is half up or higher')
for n,c in zip(['how long s','knee bend when it lands, degrees','bends further by','then straightens by','his body rises cm meanwhile'],P.T): print(f'{n:36s} typical {np.median(c):6.2f}   most between {np.percentile(c,10):.2f} and {np.percentile(c,90):.2f}')
print('bends 15+ and then straightens 15+ degrees: %.0f%%'%(100*np.mean((P[:,2]>15)&(P[:,3]>15)))); print('lands with a nearly straight knee (under 20): %.0f%%'%(100*np.mean(P[:,1]<20)))
