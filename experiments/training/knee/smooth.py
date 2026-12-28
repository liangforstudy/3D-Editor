# Refine the end of the push until he lands inside the zone where the standing formula can hold him. No training wheels.
import sys,time; A0=sys.argv; sys.argv=['x','0','0']; from tv import *; from multiprocessing import Pool; from settle import S,place,feet
import ilqr as I
def main():
    lim=float(A0[1]);out=A0[2];EXT=int(A0[3]);src=A0[4];Z=np.load(src);X0,V0,C0=Z['X'],Z['V'],Z['C'];ZT=dict(np.load(src));from scipy.ndimage import gaussian_filter1d as gf
    # the calm version of the same movement: from the kneel on, his joints without the shaking
    SG=float(A0[9]);Xs=gf(X0[:,7:],SG,axis=0,mode='nearest');ub=np.clip((np.arange(len(X0))-112)/25,0,1)[:,None];ub=ub*ub*(3-2*ub);ZT['X']=X0.copy();ZT['X'][:,7:]=X0[:,7:]*(1-ub)+Xs*ub;ZT['V']=V0.copy();ZT['V'][:,6:]=V0[:,6:]*(1-ub)+gf(np.gradient(Xs,.02,axis=0),2,axis=0,mode='nearest')*ub;ZT['V'][:,3:6]=V0[:,3:6]*(1-ub)+gf(V0[:,3:6],SG,axis=0,mode='nearest')*ub
    uc=ub[:-1];ZT['C']=C0*(1-uc)+gf(C0,SG,axis=0,mode='nearest')*uc;WLEG=float(A0[10]);Qb=I.Q.copy();F=feet(X0[-1]);jq=m.jnt_qposadr[m.actuator_trnid[:20,0]]
    c=[]
    for s in S:
        st,err=place(s[2:45],F);c.append((err,st,s))
    c.sort(key=lambda t:t[0]);print('stances by fit',[round(x[0],3) for x in c[:4]]);err,st,s=c[int(A0[5]) if len(A0)>5 else 0]
    P0=s[895:].reshape(84,84).copy();P0=.5*(P0+P0.T);a,b=s[5:9],st[3:7];th=2*(np.arctan2(b[3],b[0])-np.arctan2(a[3],a[0]));T=np.eye(84);cc,ss=np.cos(th),np.sin(th);r=np.array([[cc,ss],[-ss,cc]]);T[:2,:2]=r;T[42:44,42:44]=r;PT=T.T@P0@T
    for i in range(nv):
        if 'tail' in m.joint(m.dof_jntid[i]).name: PT[i]=PT[:,i]=PT[nv+i]=PT[:,nv+i]=0
    val=lambda q,v:(lambda e:np.log(e@PT@e+1e-9))(np.r_[diff(st,q),v]); print('zone: under 2 takes over, over 3.4 lets go. Now',val(X0[-1],V0[-1]).round(2))
    cs=st[jq].copy();cs[:10]=s[45:55];N0=len(C0);N=N0+EXT;Xr=np.r_[X0,np.repeat(st[None],EXT,0)];Vr=np.r_[V0,np.zeros((EXT,nv))];Cr=np.r_[C0,np.repeat(cs[None],EXT,0)];w=np.ones(N+1);w[90:]=float(A0[8]);w[N0-50:]=.05;Xi,Vi,Ci=Xr.copy(),Vr.copy(),Cr.copy()
    Xr[:N0+1],Vr[:N0+1],Cr[:N0]=ZT['X'],ZT['V'],ZT['C']
    # the back: straightens before the push and then stays still
    bj=[7,8,9,10,25,26,27,28];T0,T1=100,140;Qt=[];lev=[float(x) for x in A0[7].split(',')];WBK=1.;QB=[]
    for t in range(N+1):
        u=np.clip((t-T0)/(T1-T0),0,1);u=u*u*(3-2*u);q=np.zeros((nx,nx))
        for j in bj:
            Xr[t][j]*=1-u;Vr[t][j-1]*=1-u;q[j-1,j-1]+=u*WBK;q[42+j-1,42+j-1]+=u*WBK*.01
        ul=np.clip((t-112)/25,0,1)*WLEG
        for j in list(range(13,17))+list(range(19,23))+list(range(31,35))+list(range(37,41)):
            g=1. if j<25 else .3; q[j-1,j-1]+=ul*g; q[42+j-1,42+j-1]+=ul*g*.02
        QB.append(q)
    for i_ in(0,1,10,11): Cr[T0:,i_]*=(1-np.clip((np.arange(T0,N)-T0)/(T1-T0),0,1))
    TW=float(A0[6]) if len(A0)>6 else 20.;R=1.;RT=np.where(np.arange(N0+EXT)<112,1.,float(A0[11]))
    def roll(X,V,C,K,k,al,x0=None):
        d=mujoco.MjData(m);d.qpos[:]=X[0] if x0 is None else x0;d.qvel[:]=V[0];fl=C[0]/np.where(C[0]>0,UP,DN);Xn=[d.qpos.copy()];Vn=[d.qvel.copy()];Cn=[];J=0
        for t in range(N):
            e=np.r_[diff(Xr[t],d.qpos),d.qvel-Vr[t]];u=C[t]-(K[t]@np.r_[diff(X[t],d.qpos),d.qvel-V[t]]+al*k[t]);n=u/np.where(u>0,UP,DN);o=np.clip((n-.5*fl)/.5,-2,2);fl=.5*fl+.5*o;u=fl*np.where(fl>0,UP,DN);Cn.append(u);J+=.5*e@Qt[t]@e+.5*R*((u-Cr[t])**2).sum()*RT[t]
            d.ctrl[:]=full(u);d.qacc_warmstart[:]=0
            for _ in range(5): mujoco.mj_step(m,d)
            Xn.append(d.qpos.copy());Vn.append(d.qvel.copy())
            if not np.isfinite(d.qpos).all() or abs(d.qvel).max()>200: return 1e9,None,None,None
        e=np.r_[diff(st,d.qpos),d.qvel];return J+TW*.5*e@PT@e,np.array(Xn),np.array(Vn),np.array(Cn)
    def bk(L,X,V,C,mu,Rr=None):
        tr=Rr is not None;P=TW*PT.copy();sx=P@np.r_[diff(st,X[N]),V[N]];
        if tr: P=20*Qb+PT;sx=np.zeros(nx)
        K=[];k=[]
        for t in range(N-1,-1,-1):
            a,b,_=L[t];q=(Qb+Qt[t]-w[t]*Qb) if tr else Qt[t];rr=Rr if tr else R*RT[t];H=rr*np.eye(20)+b.T@P@b+mu*np.eye(20);gu=(0 if tr else rr*(C[t]-Cr[t]))+b.T@sx;G=np.linalg.solve(H,b.T@P@a);g=np.linalg.solve(H,gu);e=0*sx if tr else np.r_[diff(Xr[t],X[t]),V[t]-Vr[t]];Pn=q+a.T@P@a-(a.T@P@b)@G;sx=q@e+a.T@sx-(a.T@P@b)@g;P=.5*(Pn+Pn.T);K.append(G);k.append(g)
        return np.array(K[::-1]),np.array(k[::-1])
    t0=time.time()
    with Pool(1) as p:
        lt=lambda:p.map(job,[(X[t],V[t],C[t],None) for t in range(N)],chunksize=8)
        X,V,C=Xi,Vi,Ci;Qt[:]=[w[t]*Qb+lev[0]*QB[t] for t in range(N+1)];K,_=bk(lt(),X,V,C,0,3.);J,X,V,C=roll(X,V,C,K,np.zeros((N,20)),0);mu=0.;bestv=9;print('start',round(J,1),val(X[-1],V[-1]).round(2));miss=0
        stage=0;cnt=0
        while time.time()-t0<lim:
            L=lt();best=None
            for mu_ in(mu,mu*4+.1,mu*20+1,mu*100+10,mu*1000+100,mu*1e4+1e3):
                K2,k2=bk(L,X,V,C,mu_)
                for al in(1,.6,.3,.1,.03,.01):
                    r=roll(X,V,C,K2,k2,al)
                    if r[0]<J*(1-1e-4) and (best is None or r[0]<best[0][0]): best=(r,mu_)
                if best: break
            cnt+=1
            if not best or cnt>9:
                stage+=1;cnt=0
                if stage>=len(lev): print('done');break
                Qt[:]=[w[t]*Qb+lev[stage]*QB[t] for t in range(N+1)];mu=0.;K,_=bk(L,X,V,C,0,3.);J,X,V,C=roll(X,V,C,K,np.zeros((N,20)),0);print('back',lev[stage],round(J,1));continue
            (J,X,V,C),mu=best;mu/=4;v=val(X[-1],V[-1]);sp=np.degrees(X[T1:,[7,9,25,27]].sum(1));print(f'{time.time()-t0:.0f} s cost {J:.1f} zone {v:.2f} height {X[-1,2]:.2f} back {sp.min():.0f} to {sp.max():.0f}',flush=True)
            if v<2.2: cc_=int(time.time()*10)%10**7;np.savez(f'cand/{A0[2]}_{cc_}.npz',X=X,V=V,C=C,zone=v)
            if v<3.6: np.savez(out,X=X,V=V,C=C,zone=v)
            
if __name__=='__main__': main()
