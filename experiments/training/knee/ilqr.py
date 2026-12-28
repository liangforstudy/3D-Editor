# Refine the good run until he does it entirely by himself: iLQR, with real physics and no help.
import numpy as np,mujoco,sys; from multiprocessing import Pool; from tv import *
Z=np.load('/tmp/tv.npz'); Xr,Vr,Cr=Z['X'],Z['V'],Z['C']; N=len(Cr)
Q=cost(); 
for n,wt in(('tail',0.),('toe',.05),('ankle',.05)):
    for i in range(nv):
        if n in m.joint(m.dof_jntid[i]).name: Q[i,i]=.3*wt;Q[nv+i,nv+i]=.01*wt+1e-4
Q[5,5]=5;Q[0,0]=Q[1,1]=20; QN=20*Q; R=.3; H=[.33]
def roll(X,V,C,K,k,al,d=None,x0=None,v0=None,fl0=None):
    d=d or mujoco.MjData(m);mujoco.mj_resetData(m,d);d.qpos[:]=X[0] if x0 is None else x0;d.qvel[:]=V[0] if v0 is None else v0;fl=C[0]/np.where(C[0]>0,UP,DN);Xn=[d.qpos.copy()];Vn=[d.qvel.copy()];Cn=[];J=0
    for t in range(N):
        e=np.r_[diff(Xr[t],d.qpos),d.qvel-Vr[t]];c=C[t]-(K[t]@np.r_[diff(X[t],d.qpos),d.qvel-V[t]]+al*k[t]);n=c/np.where(c>0,UP,DN);o=np.clip((n-.5*fl)/.5,-2,2);fl=.5*fl+.5*o;c=fl*np.where(fl>0,UP,DN);Cn.append(c);J+=.5*e@Q@e+.5*R*((c-Cr[t])**2).sum()
        d.ctrl[:]=full(c);d.qacc_warmstart[:]=0;wheels(d,(H[0],t))
        for _ in range(5): mujoco.mj_step(m,d)
        Xn.append(d.qpos.copy());Vn.append(d.qvel.copy())
        if not np.isfinite(d.qpos).all() or abs(d.qvel).max()>200: return 1e9,None,None,None
    e=np.r_[diff(Xr[N],d.qpos),d.qvel-Vr[N]];J+=.5*e@QN@e;return J,np.array(Xn),np.array(Vn),np.array(Cn)
def back_(L,X,V,C,mu=0):
    ex=lambda t:np.r_[diff(Xr[t],X[t]),V[t]-Vr[t]]
    P=QN.copy();s=QN@ex(N);K=[];k=[]
    for t in range(N-1,-1,-1):
        a,b,_=L[t];H=R*np.eye(20)+b.T@(P+mu*np.eye(nx)*.0)@b+mu*np.eye(20);gu=R*(C[t]-Cr[t])+b.T@s;G=np.linalg.solve(H,b.T@P@a);g=np.linalg.solve(H,gu);
        sx=Q@ex(t)+a.T@s;Pn=Q+a.T@P@a-(a.T@P@b)@G;s=sx-(a.T@P@b)@g;P=.5*(Pn+Pn.T);K.append(G);k.append(g)
    return np.array(K[::-1]),np.array(k[::-1])
if __name__=='__main__':
    LT=lambda p:p.map(job,[(X[t],V[t],C[t],(H[0],t)) for t in range(N)],chunksize=8)
    ok=lambda X:X is not None and X[-1,2]>.85 and (1-2*(X[:,4]**2+X[:,5]**2))[125:].min()>.85
    import time;T0=time.time();lim=float(sys.argv[1]);new=len(sys.argv)>3
    with Pool(2) as p:
        if new: Z=np.load(sys.argv[3]);X,V,C,K,k=[Z[n] for n in('X','V','C','K','k')];h0=float(Z['h'])
        else: X,V,C=Xr,Vr,Cr;H[0]=h0=.33;K,k=back_(LT(p),X,V,C,0);k=k*0
        good=(X,V,C,K,k);h=h0*.75
        while time.time()-T0<lim:
            H[0]=h;X,V,C,K,k=good;J,X1,V1,C1=roll(X,V,C,K,k*0,0);mu=0.
            if X1 is None: h=(h+h0)/2;continue
            X,V,C=X1,V1,C1
            for it in range(10):
                L=LT(p);best=None
                for mu_ in(mu,mu*10+.1):
                    K2,k2=back_(L,X,V,C,mu_)
                    for al in(1,.6,.3,.1,.03):
                        r=roll(X,V,C,K2,k2,al)
                        if r[0]<J*(1-3e-3) and (best is None or r[0]<best[0][0]): best=(r,al,mu_,K2,k2)
                    if best: break
                if not best: break
                (J,X,V,C),al,mu,K,k=best;mu/=4
                if ok(X) and J<30: break
            g=ok(X) and J<60;print(f'wheels {h:.4f} cost {J:.1f} rounds {it} height {X[-1,2]:.3f}','ok' if g else 'fell',f'{time.time()-T0:.0f} s',flush=True)
            if g:
                K,_=back_(LT(p),X,V,C,0);good=(X,V,C,K,k*0);h0=h;np.savez(sys.argv[2],X=X,V=V,C=C,K=K,k=k*0,h=h);X.tofile(sys.argv[2]+'.q')
                if h==0: print('NO WHEELS');break
                h=0. if h<.006 else h*.7
            else:
                h=(h+h0)/2
                if h0-h<2e-4: print('stuck');break
