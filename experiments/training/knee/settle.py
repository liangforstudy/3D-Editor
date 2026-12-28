# Add the catch at the end: after the push he settles into a stance he can hold.
import sys,time; A0=sys.argv; sys.argv=['x','0','0']; import ilqr as I; from tv import *; from multiprocessing import Pool; import tv
S=np.fromfile('stances.bin').reshape(-1,2+43+10+840+84*84); FT=['BtoeL','BfootL','BtoeR','BfootR']
def feet(q): W.qpos[:]=q;mujoco.mj_kinematics(m,W);return np.array([W.xpos[m.body(n).id][:2] for n in FT])
def place(st,F):      # put a stance where his feet are
    G=feet(st);g,f=G.mean(0),F.mean(0);a=G-g;b=F-f;th=np.arctan2((a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum(),(a*b).sum());c,s=np.cos(th),np.sin(th);q=st.copy();p=st[:2]-g;q[:2]=[c*p[0]-s*p[1]+f[0],s*p[0]+c*p[1]+f[1]];r=np.zeros(4);mujoco.mju_mulQuat(r,np.array([np.cos(th/2),0,0,np.sin(th/2)]),st[3:7]);q[3:7]=r;return q,np.abs(feet(q)-F).max()
def main():
    lim=float(A0[1]);EXT=int(A0[3]) if len(A0)>3 else 75;Z=np.load('zero.npz');X0,V0,C0=Z['X'],Z['V'],Z['C'];ref=np.fromfile('ref.q').reshape(-1,43)
    F=feet(X0[-1]);c=[place(s[2:45],F) for s in S];b=int(np.argmin([x[1] for x in c]));st,err=c[b];print('settles in stance',b,S[b,:2].round(2),'feet off by',err.round(3))
    jq=m.jnt_qposadr[m.actuator_trnid[:20,0]];cs=st[jq].copy();cs[:10]=S[b,45:55]; cs=np.clip(cs,-2*DN,2*UP)
    N0=len(C0);N=N0+EXT;I.N=N;I.Xr=np.r_[X0[:N0],np.repeat(st[None],EXT+1,0)];I.Vr=np.r_[V0[:N0],np.zeros((EXT+1,nv))];I.Cr=np.r_[C0,np.repeat(cs[None],EXT,0)]
    w=np.ones(N+1);w[N0-45:N0+25]=.15;w[N0+25:N0+45]=.5   # how strictly he follows: loose around the landing, he finds his own way there
    Qb=I.Q.copy();
    for t in range(N0-215+215,N0+EXT+2): pass
    while len(tv.RG)<N+3: W.qpos[:]=st;mujoco.mj_kinematics(m,W);tv.RG.append(W.xmat[1][6:9].copy())
    for t in range(N0,N+3): W.qpos[:]=st;mujoco.mj_kinematics(m,W);tv.RG[t]=W.xmat[1][6:9].copy()
    R=1.
    def roll(X,V,C,K,k,al,h,x0=None,v0=None):
        d=mujoco.MjData(m);d.qpos[:]=X[0] if x0 is None else x0;d.qvel[:]=V[0] if v0 is None else v0;fl=C[0]/np.where(C[0]>0,UP,DN);Xn=[d.qpos.copy()];Vn=[d.qvel.copy()];Cn=[];J=0
        for t in range(N):
            e=np.r_[diff(I.Xr[t],d.qpos),d.qvel-I.Vr[t]];c=C[t]-(K[t]@np.r_[diff(X[t],d.qpos),d.qvel-V[t]]+al*k[t]);n=c/np.where(c>0,UP,DN);o=np.clip((n-.5*fl)/.5,-2,2);fl=.5*fl+.5*o;c=fl*np.where(fl>0,UP,DN);Cn.append(c);J+=w[t]*.5*e@Qb@e+.5*R*((c-I.Cr[t])**2).sum()
            d.ctrl[:]=full(c);d.qacc_warmstart[:]=0;wheels(d,(h,t))
            for _ in range(5): mujoco.mj_step(m,d)
            Xn.append(d.qpos.copy());Vn.append(d.qvel.copy())
            if not np.isfinite(d.qpos).all() or abs(d.qvel).max()>200: return 1e9,None,None,None
        e=np.r_[diff(I.Xr[N],d.qpos),d.qvel];return J+10*e@Qb@e,np.array(Xn),np.array(Vn),np.array(Cn)
    def bk(L,X,V,C,mu,Rr=None,track=None):
        Rr=Rr or R;ex=lambda t:np.zeros(nx) if track else np.r_[diff(I.Xr[t],X[t]),V[t]-I.Vr[t]];P=20*Qb;s=P@ex(N);K=[];k=[]
        for t in range(N-1,-1,-1):
            a,b,_=L[t];q=(1. if track else w[t])*Qb;Hh=Rr*np.eye(20)+b.T@P@b+mu*np.eye(20);gu=(0 if track else Rr*(C[t]-I.Cr[t]))+b.T@s;G=np.linalg.solve(Hh,b.T@P@a);g=np.linalg.solve(Hh,gu);Pn=q+a.T@P@a-(a.T@P@b)@G;s=q@ex(t)+a.T@s-(a.T@P@b)@g;P=.5*(Pn+Pn.T);K.append(G);k.append(g)
        return np.array(K[::-1]),np.array(k[::-1])
    up=lambda X:1-2*(X[:,4]**2+X[:,5]**2)
    ok=lambda X:X is not None and X[-1,2]>.85 and up(X)[125:].min()>.8 and up(X)[-1]>.97
    t0=time.time()
    with Pool(2) as p:
        lt=lambda X,V,C,h:p.map(job,[(X[t],V[t],C[t],(h,t)) for t in range(N)],chunksize=8)
        X,V,C=I.Xr,I.Vr,I.Cr;K,k=bk(lt(X,V,C,1.),X,V,C,0,10.,True);good=None;h=1.;h0=None
        while time.time()-t0<lim:
            if good: X,V,C,K=good
            r=roll(X,V,C,K,np.zeros((N,20)),0,h)
            if r[1] is None: h=(h+h0)/2;continue
            J,X,V,C=r;mu=0.
            for it in range(12 if h0 else 25):
                if ok(X) and it>1 and J<80: break
                L=lt(X,V,C,h);best=None
                for mu_ in(mu,mu*10+.1,mu*100+3):
                    K2,k2=bk(L,X,V,C,mu_)
                    for al in(1,.6,.3,.1,.03):
                        r=roll(X,V,C,K2,k2,al,h)
                        if r[0]<J*(1-3e-3) and (best is None or r[0]<best[0][0]): best=(r,mu_)
                    if best: break
                if not best: break
                (J,X,V,C),mu=best;mu/=4;print('   ',it,round(J,1),flush=True) if h0 is None else 0
            g=ok(X);np.savez('/tmp/last.npz',X=X,V=V,C=C)
            if not g: print('up',up(X)[N0-40::8].round(2),'z',X[N0-40::8,2].round(2),'spd',abs(V[N0-40::8,:3]).max(1).round(1),'rot',abs(V[N0-40::8,3:6]).max(1).round(1))
            print(f'wheels {h:.4f} cost {J:.1f} rounds {it} height {X[-1,2]:.3f} upright {up(X)[-1]:.3f} speed {abs(V[-1,:6]).max():.2f}','ok' if g else 'fell',f'{time.time()-t0:.0f} s',flush=True)
            if g:
                K,_=bk(lt(X,V,C,h),X,V,C,0,10.,True);good=(X,V,C,K);h0=h;np.savez(A0[2],X=X,V=V,C=C,K=K,h=h)
                if h==0: print('NO WHEELS');X.tofile(A0[2]+'.q');break
                h=0. if h<.012 else h*.6
            else:
                if h0 is None: print('no start');break
                h=(h+h0)/2
                if h0-h<3e-4: print('stuck');break
if __name__=='__main__': main()
