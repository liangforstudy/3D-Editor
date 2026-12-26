# Reshapes her underside for when she is folded down, along the line the user drew: python3 tools/spirit/tuck.py
# Order after a change to her: prep, make, tuck.mjs, tuck.py, make.
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../out/spirit'))
import json,base64,numpy as np
from scipy.sparse import coo_matrix,diags; from scipy.sparse.csgraph import dijkstra; from scipy.spatial import cKDTree; from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
o=json.load(open('pose.json')); P=np.array(o['P']).reshape(-1,3); F=np.array(o['I']).reshape(-1,3); si=np.array(o['si']).reshape(-1,4); w=np.array(o['sw']).reshape(-1,4)/255; w/=w.sum(1,keepdims=True)
M=np.array(o['M']).reshape(-1,4,4).transpose(0,2,1); B=np.einsum('nk,nkab->nab',w,M[si]); R=B[:,:3,:3]; Q=np.einsum('nab,nb->na',R,P)+B[:,:3,3]; Ri=np.linalg.inv(R)
# [y, z] in the folded pose: the red line, from her tummy to behind her cat chest. The ends run on into the skin already there.
LINE=np.array([[.534,.239],[.494,.199],[.451,.159],[.411,.119],[.371,.078],[.339,-.002],[.330,-.082],[.330,-.163],[.345,-.244],[.356,-.324],[.373,-.405],[.394,-.485]])
_,first,back=np.unique(P.round(5),axis=0,return_index=True,return_inverse=True); back=back.ravel(); G=back[F]; p=P[first]; q=Q[first]; n=len(p)
E=np.unique(np.sort(np.r_[G[:,:2],G[:,1:],G[:,[0,2]]],1),axis=0); E=E[E[:,0]!=E[:,1]]; L=np.linalg.norm(p[E[:,0]]-p[E[:,1]],axis=1)*(1+400*(abs(p[E]).max(1)[:,0]*0+abs(p[E][:,:,0]).max(1))**1.2)
g=coo_matrix((np.r_[L,L],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); mid=np.where(abs(p[:,0])<.012)[0]
under=mid[(q[mid,1]<.62)]; near=lambda t:under[np.argmin(np.linalg.norm(q[under][:,1:]-t,axis=1))]; a,c=near(LINE[0]),near(LINE[-1])
_,pre=dijkstra(g,indices=a,return_predecessors=True); path=[c]
while path[-1]!=a: path.append(pre[path[-1]])
path=np.array(path[::-1])
def even(X,k,s=0):
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(X,axis=0),axis=1))]; keep=np.r_[True,np.diff(t)>1e-7]; u=np.linspace(0,t[-1],k); Y=np.stack([np.interp(u,t[keep],X[keep][:,i]) for i in range(X.shape[1])],1)
    if s: e=Y.copy(); Y=gaussian_filter1d(Y,s,axis=0,mode='nearest'); f=np.clip(np.minimum(np.arange(k),np.arange(k)[::-1])/(2*s),0,1)[:,None]; Y=e*(1-f)+Y*f
    return Y,t[-1]
K=400; both,_=even(np.c_[p[path],q[path]],K); rest,pose=both[:,1:3],both[:,4:6]
want=LINE.copy(); want[0]=pose[0]; want[-1]=pose[-1]; want,_=even(want,K,18); D=want-pose; print('underside moves by up to',np.linalg.norm(D,axis=1).max().round(3)); D=gaussian_filter1d(D,6,axis=0,mode='nearest')
d,k=cKDTree(rest).query(p[:,1:]); s=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1)); edge=s(np.minimum(k,K-1-k)/K/.06); f=(1-s(d/.30))*edge
f[(p[:,1]>1.25)]=0; move=np.zeros((n,3)); move[:,1:]=D[k]*f[:,None]
A=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A=diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
for _ in range(25): move=.5*move+.5*(A@move)
# the skin itself is then evened out a little where it creased
new=q+move; area=(np.linalg.norm(move,axis=1)>.002)[:,None]*s(np.linalg.norm(move,axis=1)/.03)[:,None]
for _ in range(40): new+=.5*area*((A@new)-new); new-=.0*new
move=new-q
def normals(X): N=np.zeros_like(X); c=np.cross(X[G[:,1]]-X[G[:,0]],X[G[:,2]]-X[G[:,0]]); [np.add.at(N,G[:,i],c) for i in range(3)]; return N/np.maximum(1e-12,np.linalg.norm(N,axis=1,keepdims=True))
unit=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=1,keepdims=True)); fix=np.einsum('nab,nb->na',Ri,move[back]); turn=unit(np.einsum('nab,nb->na',Ri,normals(new)[back]))-normals(p)[back]
on=s(np.linalg.norm(fix,axis=1)/.004); turn*=on[:,None]; print('points moved',int((on>0).sum()),'furthest',np.linalg.norm(fix,axis=1).max().round(3))
S=float(abs(fix).max()); b=lambda a:base64.b64encode(a.tobytes()).decode(); out=json.load(open('data.json')); out['tuck']=dict(s=S,p=b(np.round(fix/S*32767).astype('<i2')),n=b(np.round(turn/2*127).astype('i1'))); json.dump(out,open('data.json','w'),separators=(',',':'))
np.savez('tuck.npz',before=Q,after=new[back],want=want,pose=pose)
