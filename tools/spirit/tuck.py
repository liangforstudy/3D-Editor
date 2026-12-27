# Reshapes her underside for when she is folded down, along the line the user drew: python3 tools/spirit/tuck.py
# Order after a change to her: prep, make, tuck.mjs, tuck.py, make.
import os,sys; HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); os.chdir(os.path.join(HERE,'../../out/spirit'))
import json,base64,numpy as np
from scipy.sparse import coo_matrix,diags; from scipy.sparse.csgraph import dijkstra; from scipy.spatial import cKDTree; from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
o=json.load(open('pose.json')); P=np.array(o['P']).reshape(-1,3); F=np.array(o['I']).reshape(-1,3); si=np.array(o['si']).reshape(-1,4); w=np.array(o['sw']).reshape(-1,4)/255; w/=w.sum(1,keepdims=True)
M=np.array(o['M']).reshape(-1,4,4).transpose(0,2,1); B=np.einsum('nk,nkab->nab',w,M[si]); R=B[:,:3,:3]; Q=np.einsum('nab,nb->na',R,P)+B[:,:3,3]; Ri=np.linalg.inv(R)
# [y, z] in the folded pose: the red line, from her tummy to behind her cat chest. The ends run on into the skin already there.
LINE=np.array([[.534,.239],[.494,.199],[.451,.159],[.411,.119],[.371,.078],[.339,-.002],[.330,-.082],[.330,-.163],[.345,-.244],[.356,-.324],[.373,-.405],[.394,-.485]])
# The user's second drawing: her whole outline from the side, as [y, z] again. TOP is her back from the shoulders, BOTTOM her underside from the throat.
TOP=np.array([[0.787,0.755],[0.807,0.725],[0.834,0.696],[0.86,0.666],[0.876,0.636],[0.885,0.607],[0.883,0.577],[0.883,0.548],[0.881,0.518],[0.881,0.489],[0.881,0.459],[0.883,0.43],[0.881,0.4],[0.883,0.371],[0.883,0.341],[0.878,0.312],[0.873,0.282],[0.87,0.253],[0.865,0.223],[0.86,0.194],[0.854,0.164],[0.848,0.135],[0.843,0.105],[0.838,0.076],[0.829,0.046],[0.821,0.017],[0.814,-0.013],[0.803,-0.042],[0.788,-0.072],[0.802,-0.101],[0.812,-0.131],[0.825,-0.16],[0.836,-0.19],[0.845,-0.22],[0.853,-0.249],[0.86,-0.279],[0.865,-0.308],[0.871,-0.338],[0.874,-0.367],[0.878,-0.397],[0.878,-0.426],[0.878,-0.456],[0.876,-0.485],[0.873,-0.515],[0.869,-0.544],[0.862,-0.574],[0.856,-0.603],[0.848,-0.633],[0.838,-0.662]])
BOTTOM=np.array([[0.645,0.835],[0.616,0.805],[0.594,0.776],[0.576,0.746],[0.561,0.717],[0.546,0.687],[0.535,0.658],[0.526,0.628],[0.516,0.599],[0.512,0.569],[0.507,0.54],[0.505,0.51],[0.505,0.481],[0.499,0.451],[0.498,0.422],[0.499,0.392],[0.501,0.363],[0.499,0.333],[0.497,0.304],[0.488,0.274],[0.479,0.245],[0.459,0.215],[0.439,0.186],[0.42,0.156],[0.399,0.127],[0.386,0.097],[0.368,0.068],[0.352,0.038],[0.341,0.009],[0.33,-0.02],[0.326,-0.05],[0.326,-0.08],[0.326,-0.109],[0.327,-0.139],[0.337,-0.168],[0.341,-0.198],[0.35,-0.227],[0.357,-0.257],[0.363,-0.286],[0.37,-0.316],[0.377,-0.345],[0.384,-0.375],[0.39,-0.404],[0.394,-0.434],[0.397,-0.464],[0.401,-0.493],[0.403,-0.523],[0.406,-0.552]])
# The lines were drawn before her human half slid back (SLIDE in main.js), so the part in front of the waist moves back with it
import re; SL=float(re.search(r'const SLIDE=([.\d]+)',open(os.path.join(HERE,'main.js'),encoding='utf8').read())[1])
for l in (LINE,TOP,BOTTOM): l[:,1]-=SL*(lambda x:x*x*(3-2*x))(np.clip((l[:,1]+.14)/.50,0,1))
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
for _ in range(40): new+=.5*area*((A@new)-new); pass
def normals(X): N=np.zeros_like(X); c=np.cross(X[G[:,1]]-X[G[:,0]],X[G[:,2]]-X[G[:,0]]); [np.add.at(N,G[:,i],c) for i in range(3)]; return N/np.maximum(1e-12,np.linalg.norm(N,axis=1,keepdims=True))
# Then every slice of her is stretched to sit between the two drawn lines
z0=np.arange(-.72,.90,.01); torso=p[:,1]<1.50
def outline(X,top):
    v=np.full(len(z0),np.nan); k=np.round((X[:,2]-z0[0])/.01).astype(int)
    for i in range(len(z0)):
        y=X[torso&(abs(X[:,2]-z0[i])<.006),1]; y=y[y>.2] if len(y) else y
        if len(y): v[i]=y.max() if top else y.min()
    g=~np.isnan(v); return np.interp(z0,z0[g],v[g])
def shift(line,top,a,b):      # how far the outline has to go, fading out past the ends of the line
    line=line[np.argsort(line[:,1])]; d=np.interp(z0,line[:,1],line[:,0])-outline(new,top); return gaussian_filter1d(d,2.5,mode='nearest')*s((z0-a)/.10)*s((b-z0)/.08)
def fit(n):
    global new
    for r in range(n):      # stretch, evened out over the skin, and again for what is left
        lo,hi=outline(new,False),outline(new,True); dl,dh=shift(BOTTOM,False,-.60,.83-SL),shift(TOP,True,-.70,.62-SL); at=lambda v:np.interp(new[:,2],z0,v)
        print('outline off by: under',abs(dl).max().round(3),'at z',z0[abs(dl).argmax()].round(2),' back',abs(dh).max().round(3),'at z',z0[abs(dh).argmax()].round(2))
        u=s((new[:,1]-at(lo))/np.maximum(.05,at(hi)-at(lo))); keep=1-s((p[:,1]-1.42)/.10); up=keep*(at(dl)*(1-u)+at(dh)*u)
        for _ in range(40): up=.4*up+.6*(A@up)
        new[:,1]+=up
fit(3)
# small pits and streaks where the skin bunched up are evened out, then the lines are met once more
from even import even
lo,hi=outline(new,False),outline(new,True); yc=np.interp(new[:,2],z0,gaussian_filter1d((lo+hi)/2,6)); N=normals(new); use=p[:,1]<1.50; use&=new[:,1]>.25
wt=s((new[:,2]+.22)/.14)*s((.76-SL-new[:,2])/.08)*(1-s((p[:,1]-1.42)/.07)); x,y=even(new[:,2],new[:,0],new[:,1]-yc,(N[:,0],N[:,1]),use,wt,(-.24,.80-SL),size=(.012,9),times=4,finish=(.011,7)); new=np.c_[x,y+yc,new[:,2]]
fit(3)
move=new-q
unit=lambda v:v/np.maximum(1e-9,np.linalg.norm(v,axis=1,keepdims=True)); fix=np.einsum('nab,nb->na',Ri,move[back]); turn=unit(np.einsum('nab,nb->na',Ri,normals(new)[back]))-normals(p)[back]
on=s(np.linalg.norm(fix,axis=1)/.004); turn*=on[:,None]; print('points moved',int((on>0).sum()),'furthest',np.linalg.norm(fix,axis=1).max().round(3))
S=float(abs(fix).max()); b=lambda a:base64.b64encode(a.tobytes()).decode(); out=json.load(open('data.json')); out['tuck']=dict(s=S,p=b(np.round(fix/S*32767).astype('<i2')),n=b(np.round(turn/2*127).astype('i1'))); json.dump(out,open('data.json','w'),separators=(',',':'))
np.savez('tuck.npz',before=Q,after=new[back],want=want,pose=pose)
