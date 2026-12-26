# Fills dents and folds in a tube-like stretch of her: her skin is read as a distance from a line through her middle, low places come up, and every point lands on the result
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.interpolate import RegularGridInterpolator
s=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def even(along,a,b,N,use,weight,span,size=(.03,14),times=6,finish=(.012,6),step=(.006,2.)):
    """along: place on the line; a,b: the two directions across it (angle 0 is +b); N: outward normal as (a,b); use: points to read; weight: 0-1 for each point; size/finish: smoothing along (m) and around (degrees)"""
    ang=np.degrees(np.arctan2(a,b)); r=np.hypot(a,b); us=np.arange(span[0],span[1]+step[0],step[0]); n=int(360/step[1]); out=(N[0]*a+N[1]*b)/np.maximum(r,1e-6)>.15; ok=use&out&(along>=span[0])&(along<=span[1])
    i=np.clip(np.round((along-us[0])/step[0]).astype(int),0,len(us)-1); j=np.round((ang+180)/step[1]).astype(int)%n; S=np.zeros((len(us),n)); C=S.copy(); np.add.at(S,(i[ok],j[ok]),r[ok]); np.add.at(C,(i[ok],j[ok]),1)
    mode=['nearest','wrap']; g=lambda q,z:gaussian_filter(q,(z[0]/step[0],z[1]/step[1]),mode=mode); R=np.where(C>0,S/np.maximum(C,1),0); has=(C>0).astype(float)
    for _ in range(30): f=g(has,(.007,2.4)); R=np.where(has>0,R,np.where(f>1e-4,g(R*has,(.007,2.4))/np.maximum(f,1e-9),0)); has=np.maximum(has,(f>1e-4)*1.)
    Q=R.copy()
    for _ in range(times): Q=np.maximum(Q,g(Q,size))
    Q=g(Q,finish); W=np.c_[Q[:,-1:],Q,Q[:,:1]]; f=RegularGridInterpolator((us,(np.arange(n+2)-1)*step[1]-180),W,bounds_error=False,fill_value=None)
    want=f(np.c_[np.clip(along,us[0],us[-1]),ang]); k=1+weight*(want/np.maximum(r,1e-6)-1); k=np.where(weight>0,k,1); print('   evened: up to',(weight*(want-r)*ok).max().round(3),'out,',(weight*(r-want)*ok).max().round(3),'in'); return a*k,b*k
