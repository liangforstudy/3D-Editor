import sys,time; sys.argv=['x','0','0']; import ilqr as I; from tv import *; I_=I
def main():
    Z=np.load('il1.npz');X0,V0,C0=Z['X'],Z['V'],Z['C'];N=len(C0);rng=np.random.default_rng(0);t0=time.time()
    ok=lambda X:X is not None and X[-1,2]>.85 and (1-2*(X[:,4]**2+X[:,5]**2))[125:].min()>.85
    # the refined run itself is now what he aims for
    I.Xr,I.Vr,I.Cr=X0,V0,C0;I.H[0]=0.
    with Pool(2) as p:
        for tr in range(8):
            I.R=[.3,1.,.1,3.][tr%4]; h=0.; X,V,C=X0,V0,C0; L=p.map(job,[(X[t],V[t],C[t],(0.,t)) for t in range(N)],chunksize=8);K,k=I.back_(L,X,V,C,0)
            al=1. if tr<4 else 0.; r=I.roll(X,V,C,K,k*0,al); print('try',tr,'R',I.R,'cost',r[0].round(1) if r[1] is not None else r[0],'height',None if r[1] is None else r[1][-1,2].round(3),'ok' if ok(r[1]) else '',round(time.time()-t0),flush=True)
            if ok(r[1]): J,X,V,C=r; L=p.map(job,[(X[t],V[t],C[t],(0.,t)) for t in range(N)],chunksize=8);K,_=I.back_(L,X,V,C,0);np.savez('zero.npz',X=X,V=V,C=C,K=K,R=I.R);X.tofile('zero.q');break
        else: return
        d=mujoco.MjData(m)
        for R in(.3,3.,10.,30.):
            I.R=R;I.Xr,I.Vr,I.Cr=X,V,C;K,_=I.back_(L,X,V,C,0)
            for ns in(0,.01,.02,.04):
                g=0;tip=[]
                for q in range(12 if ns else 1):
                    x=X[0].copy();x[7:]+=rng.normal(size=36)*ns;r=I.roll(X,V,C,K,np.zeros((N,20)),0,x0=x);g+=ok(r[1])
                print('R',R,'wobble at the start',ns,'all the way up:',f'{100*g/(12 if ns else 1):.0f}%',flush=True)
if __name__=='__main__': from multiprocessing import Pool; main()
