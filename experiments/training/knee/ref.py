# The guide movement, solved frame by frame: Calmer's stand -> paw forward, knee down -> body upright -> push -> two feet. x points from blue towards yellow.
import numpy as np, mujoco, sys
from scipy.optimize import least_squares
m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m); J={m.joint(i).name:m.jnt_qposadr[i] for i in range(1,m.njnt)}; B=lambda n:m.body(n).id
Q=np.fromfile('../stands.q').reshape(-1,43); S=np.fromfile('/home/claude/3d-editor/experiments/training/two-feet/standing/stances.bin').reshape(-1,2+43+10+840+84*84)
def pads(k): return [g for g in range(m.ngeom) if m.geom_bodyid[g] in(B(k[0]+'foot'+k[1]),B(k[0]+'toe'+k[1])) and m.geom_type[g]==2 and abs(m.geom_size[g,0]-.035)<1e-6]
P={k:pads(k) for k in('BL','BR','TL','TR')}
def fk(q): d.qpos[:]=q; mujoco.mj_kinematics(m,d); mujoco.mj_comPos(m,d)
# the typical stand, turned so yellow is at +x and blue's hips are at 0
fk(Q[0]); q0=Q[np.argmin(((Q[:,7:]-np.median(Q[:,7:],0))**2).sum(1))].copy(); fk(q0); R=d.xmat[1].reshape(3,3); a=-np.arctan2(R[1,2],R[0,2]); yq=np.array([np.cos(a/2),0,0,np.sin(a/2)]); h=d.xpos[B('Bpelvis')].copy()
r=np.zeros(4); mujoco.mju_mulQuat(r,yq,q0[3:7]); q0[3:7]=r; c,s=np.cos(a),np.sin(a); v=q0[:2]-h[:2]; q0[:2]=[c*v[0]-s*v[1],s*v[0]+c*v[1]]; q0[J['BtailP']]=q0[J['BtailY']]=q0[J['TtailP']]=q0[J['TtailY']]=0; fk(q0)
start={k:d.geom_xpos[P[k]].copy() for k in P}; hip0=d.xpos[B('Bpelvis')].copy(); pit0=np.arccos(d.xmat[1].reshape(3,3)[2,2])
print('hips',hip0.round(2),'pitch',np.degrees(pit0).round(),{k:v.mean(0).round(2).tolist() for k,v in start.items()})
sm=lambda t,a,b:(lambda u:u*u*u*(u*(6*u-15)+10))(np.clip((t-a)/(b-a),0,1)); lerp=lambda a,b,u:a+(b-a)*u
KX,PX,PY=.03,.30,-.13           # hips over the knee; where the front paw lands
s8=min(range(len(S)),key=lambda i:abs(S[i,0]+.12)+abs(S[i,1]-.34)); stand=S[s8,2:45]; print('ends in stance',s8,S[s8,:2].round(2))
f_=np.array([[-.05,-.04,0],[-.05,.04,0],[.12,-.05,0],[.12,.05,0]])
flat={}; qz=np.zeros(43); qz[2]=1; qz[3]=1; fk(stand); 
for k in('BL','BR'): p=d.geom_xpos[P[k]]; flat[k]=p-p.mean(0)
sR=d.geom_xpos[P['BR']].mean(0); sL=d.geom_xpos[P['BL']].mean(0); hipS=d.xpos[B('Bpelvis')]-sR; standp=d.xmat[1].reshape(3,3)[2,2]
T={'step':(.15,1.0),'down':(.35,1.25),'up':(1.25,2.7),'push':(3.0,4.2),'left':(3.5,4.15)}; END=4.45; DT=.02
tr=np.array([.0,.0]); fr=[]; q=q0.copy(); names=[m.joint(i).name for i in range(1,m.njnt)]; free=[7+i for i,n in enumerate(names) if 'tail' not in n and 'toe' not in n and 'ankle' not in n]+[J['BtoeL']]+[J[n] for n in names if 'ankle' in n]
lo=np.array([m.jnt_range[m.jnt_qposadr.tolist().index(i)][0] for i in free]); hi=np.array([m.jnt_range[m.jnt_qposadr.tolist().index(i)][1] for i in free])
tuck={'ThipPL':-.5,'ThipPR':-.5,'TkneeL':1.0,'TkneeR':1.0,'ThockL':-.2,'ThockR':-.2,'ThipRL':0,'ThipRR':0}
back=[J[n] for n in('BbellyP','BwaistP','TbellyP','TwaistP','BbellyR','BwaistR','TbellyR','TwaistR')]
legJ=[J[k+j+s] for k in 'BT' for j in('hipR','hipP','knee','hock') for s in 'LR']
landR=np.array([PX,PY,.035]); info=[]
for n in range(int(END/DT)+1):
    t=n*DT; u=sm(t,*T['step']); dn=sm(t,*T['down']); up=sm(t,*T['up']); pu=sm(t,*T['push']); lf=sm(t,*T['left'])
    st=start['BR']; c0=st.mean(0); shape=lerp(st-c0,flat['BR'],u); tR=shape+lerp(c0,landR,u)+[0,0,.10*np.sin(np.pi*u)]
    L0=start['BL']; endL=landR+(sL-sR); 
    if lf<=0: tL=L0; wL=np.array([0.,0,1,1])
    else: tL=lerp(L0-L0.mean(0),flat['BL'],lf)+lerp(L0.mean(0),endL,lf)+[0,0,.07*np.sin(np.pi*lf)]; wL=np.ones(4)
    if dn<.02: wL=np.ones(4)
    hip=lerp(hip0,np.array([KX,.03,.425]),dn); hip=lerp(hip,landR+hipS,pu); pitch=lerp(pit0,.24,up); pitch=lerp(pitch,np.arccos(min(1,standp)),pu)
    qp=q.copy(); bk=q0[back]*(1-sm(t,.4,2.2)); lift=sm(t,1.5,1.9) # yellow lets go
    side=hip[1]
    def put(x):
        z=qp.copy(); z[:3]=x[:3]; w=x[3:6]; dq=np.zeros(4); an=np.linalg.norm(w); mujoco.mju_axisAngle2Quat(dq,w/an if an>1e-12 else np.array([1.,0,0]),an); o=np.zeros(4); mujoco.mju_mulQuat(o,dq,qp[3:7]); z[3:7]=o; z[free]=x[6:]; return z
    def res(x):
        z=put(x); fk(z); R=d.xmat[1].reshape(3,3); e=[]
        e+=list(30*(d.geom_xpos[P['BR']]-tR).ravel()); e+=list(30*((d.geom_xpos[P['BL']]-tL)*wL[:,None]).ravel())
        e+=list(np.array([12,2,25])*(d.xpos[B('Bpelvis')]-hip)); kn=d.xpos[B('BshinL')][2]-.082
        if .98<dn and pu<=0: e.append(40*kn)
        else: e.append(40*min(0,kn-.002))
        e+=list(12*(R[:,2]-np.array([np.sin(pitch),0,np.cos(pitch)]))); e+=[6*R[1,0]]
        e+=list(6*(z[back]-bk)); 
        for k in('TL','TR'): e+=list(30*(1-lift)*(d.geom_xpos[P[k]]-start[k]).ravel()*(1 if lift<.02 else .0)); 
        e+=[3*lift*(z[J[a]]-b) for a,b in tuck.items()]
        com=d.subtree_com[0]
        if up>.5: e+=[14*(com[0]-lerp(.17,landR[0]-.02,min(1,1.5*pu))),14*(com[1]-lerp(.02,PY+.10,min(1,1.3*pu)))]
        e+=list(.35*(z[7:]-qp[7:])); e+=list(.15*z[legJ][:8]); e+=list(2*x[3:6])
        e+=[3*z[J[a]] for a in('BankleL','BankleR')]
        return np.array(e)
    x0=np.r_[q[:3],0,0,0,np.clip(q[free],lo+1e-4,hi-1e-4)]
    o=least_squares(res,x0,bounds=(np.r_[-9*np.ones(6),lo],np.r_[9*np.ones(6),hi]),max_nfev=40); q=put(o.x); fr.append(q.copy()); fk(q); kn=d.xpos[B('BshinL')][2]-.082
    lowest=min(d.geom_xpos[g][2]-m.geom_size[g][0]-(abs(d.geom_xmat[g][8])*m.geom_size[g][1] if m.geom_type[g]==3 else 0) for g in range(1,m.ngeom))
    if n%15==0: print(f't {t:.2f} hip {d.xpos[B("Bpelvis")].round(2)} pitch {np.degrees(np.arccos(d.xmat[1].reshape(3,3)[2,2])):.0f} knee {kn:.3f} R err {np.abs(d.geom_xpos[P["BR"]]-tR).max():.3f} L err {np.abs((d.geom_xpos[P["BL"]]-tL)*wL[:,None]).max():.3f} com {d.subtree_com[0].round(2)} lowest {lowest:.3f} Tpaw z {d.geom_xpos[P["TL"]][:,2].min()-.035:.2f} knees {np.degrees(q[J["BkneeL"]]):.0f} {np.degrees(q[J["BkneeR"]]):.0f} spine {np.degrees(q[back[:4]].sum()):.0f}',flush=True)
np.array(fr).tofile('ref.q')
