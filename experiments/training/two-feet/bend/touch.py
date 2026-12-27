import strip as S,numpy as np,os,sys
m,d=S.m,S.d; mj=S.mujoco
pads={s:[g for g in range(m.ngeom) if m.geom_type[g]==2 and abs(m.geom_size[g,0]-.035)<1e-9 and m.body(m.geom_bodyid[g]).name in('Tfoot'+s,'Ttoe'+s)] for s in 'LR'}; KQ={'L':33,'R':39}
def touches(Q):
    out=[]
    low={s:[] for s in 'LR'}
    for q in Q:
        d.qpos[:]=q; mj.mj_kinematics(m,d)
        for s in 'LR': low[s].append(d.geom_xpos[pads[s],2].min()-.035<.012)
    for s in 'LR':
        i=0
        while i<len(Q):
            if low[s][i]:
                j=i
                while j+1<len(Q) and low[s][j+1]: j+=1
                if i>=8 and j-i>=3 and Q[i][2]>.35: k=np.degrees(Q[i:j+1,KQ[s]]); b=int(k.argmax()); out.append((i,j,k[0],k.max(),k.max()-k[b:].min()))
                i=j+1
            else: i+=1
    return out
def pick(brain,env,prog,n=40):
    for v in('SPR','B1','B2','N1','N2'): os.environ.pop(v,None)
    os.environ.update(env); L=[]
    for k in range(n):
        Q=S.film(brain,k,seed=901,prog=prog); t=touches(Q)
        L+=[(x,k,Q) for x in t]
    return L
if __name__=='__main__':
    rows=[]
    for lab,b,e in(('Before',"twofeet.bin",{}),('Now',"y-best.bin",dict(SPR='1',B1='1.2',B2='1.9',N1='5',N2='18'))):
        L=pick(b,e,'./bend',int(sys.argv[1])); a=np.array([x[0] for x in L]); print(lab,len(L),'touches: seconds %.2f, lands %.0f, deepest %.0f, straightens %.0f'%((np.median(a[:,1]-a[:,0])+1)*.02,*np.median(a[:,2:],0)))
        med=sorted(L,key=lambda x:x[0][4]+x[0][3]); c=[med[len(med)//2],med[int(len(med)*.8)]]
        for w,(x,k,Q) in zip(('typical','one of the best'),c): s=x[0]-6; rows.append((f"{lab}, {w}: the yellow foot lands in picture 4",Q,np.clip(s+2*np.arange(11),0,len(Q)-1)))
    S.make(rows,'strips/03.jpg')
