import sys; ARG=sys.argv; sys.argv=['x','0','0']; import ilqr as I; from tv import *; from multiprocessing import Pool
if __name__=='__main__':
    Z=np.load(ARG[1]);X,V,C=Z['X'],Z['V'],Z['C'];N=len(C)
    with Pool(2) as p: L=p.map(job,[(X[t],V[t],C[t],None) for t in range(N)],chunksize=8)
    I.N=N;I.Xr,I.Vr,I.Cr,I.R=X,V,C,float(ARG[2]);K,_=I.back_(L,X,V,C,0)
    for i in range(nv):
        if 'tail' in m.joint(m.dof_jntid[i]).name: K[:,:,i]=K[:,:,nv+i]=0
    X=X.copy();X[:,3:7]/=np.linalg.norm(X[:,3:7],axis=1,keepdims=True);np.r_[float(N),X.ravel(),V.ravel(),C.ravel(),K.ravel()].tofile('base.bin');X.tofile('ref.q')
