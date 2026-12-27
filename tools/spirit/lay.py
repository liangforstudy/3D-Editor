# One smooth sweep from her tummy to her belly when she lies down in the slither, at Front up 50% and 0%, so her cat chest doesn't bulge out: python3 tools/spirit/lay.py
# Order after a change to her or to how she lies: make, lay.mjs, lay.py, make.
import os,sys; HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.join(HERE,'../../out/spirit'))
import json,base64,numpy as np
from scipy.ndimage import gaussian_filter,gaussian_filter1d; from scipy.interpolate import RegularGridInterpolator,PchipInterpolator; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix,diags
LOW=.55; S=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1)); b64=lambda a:base64.b64encode(a.tobytes()).decode()
def shape(lift,A0,A1,show=False):
    """A0, A1: where the sweep starts and ends, measured along her from her hips to her neck"""
    o=json.load(open(f'lay{lift}.json')); P=np.array(o['P']).reshape(-1,3); F=np.array(o['I']).reshape(-1,3); si=np.array(o['si']).reshape(-1,4); w=np.array(o['sw']).reshape(-1,4)/255; w/=w.sum(1,keepdims=True)
    M=np.array(o['M']).reshape(-1,4,4).transpose(0,2,1); B=np.einsum('nk,nkab->nab',w,M[si]); R=B[:,:3,:3]; Q=np.einsum('nab,nb->na',R,P)+B[:,:3,3]
    _,first,back=np.unique(P.round(5),axis=0,return_index=True,return_inverse=True); back=back.ravel(); G=back[F]; p,q=P[first],Q[first]; n=len(p)
    E=np.unique(np.sort(np.r_[G[:,:2],G[:,1:],G[:,[0,2]]],1),axis=0); E=E[E[:,0]!=E[:,1]]; A=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A=diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
    def normals(X): N=np.zeros_like(X); c=np.cross(X[G[:,1]]-X[G[:,0]],X[G[:,2]]-X[G[:,0]]); [np.add.at(N,G[:,i],c) for i in range(3)]; return N/np.maximum(1e-12,np.linalg.norm(N,axis=1,keepdims=True))
    # A line through her middle, from her hips to her neck, standing and lying. Each point is read standing, where no skin folds over: how far along, which way round. Then it is laid out evenly along the lying line
    def middle(J):
        t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(J,axis=0),axis=1))]; u=np.arange(0,t[-1],.004); L=np.stack([PchipInterpolator(t,J[:,i])(u) for i in(0,1)],1); L=gaussian_filter1d(L,16,axis=0,mode='nearest')
        u=np.r_[0,np.cumsum(np.linalg.norm(np.diff(L,axis=0),axis=1))]; T=np.gradient(L,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); return u,L,T,np.c_[-T[:,1],T[:,0]]      # the last one points to her tummy side
    def read(X,J):
        u,L,T,V=middle(J); k=cKDTree(L).query(X[:,1:])[1]; d=X[:,1:]-L[k]; return u[k]+(d*T[k]).sum(1),(d*V[k]).sum(1),(k>1)&(k<len(L)-2)
    pick=[9,8,7,5,3,2]; J0=np.array(o['X0'])[pick][:,1:]; J1=np.array(o['X'])[pick][:,1:]; ok=p[:,1]<1.42; x=q[:,0]
    s0,a0,in0=read(p,J0); s1,a1,in1=read(q,J1); ok&=in0; deg=np.degrees(np.arctan2(a0,p[:,0])); r1=np.hypot(a1,x)
    N=normals(p); skin=(N[:,1]**2+N[:,2]**2+N[:,0]**2>0)&(np.hypot(a0,p[:,0])>.05)
    # where the two ends lie now, read all the way round her
    def ring(at):
        use=ok&skin&(abs(s0-at)<.02); th=np.arange(-180,180,4); w=np.exp(-.5*(((deg[use][None]-th[:,None]+180)%360-180)/7)**2)+1e-9; w/=w.sum(1,keepdims=True); return w@s1[use],w@r1[use],w@np.degrees(np.unwrap(np.radians(np.arctan2(a1[use],x[use])*57.29578-deg[use]+0),period=2*np.pi))
    e=[A0-.05,A0,A1,A1+.05]; rg=[ring(t) for t in e]; th=np.r_[np.arange(-180,180,4),180]; wrap=lambda v:np.r_[v,v[:1]]
    look=lambda v:np.interp(deg,th,wrap(v)); K=np.array(e); Sv=np.stack([look(v[0]) for v in rg]); Rv=np.stack([look(v[1]) for v in rg]); Rv_=[float(v[1][67]) for v in rg]
    def run(Y):      # a smooth curve through the four, for each point
        t=np.clip((s0-A0)/(A1-A0),0,1); D=A1-A0; m0=np.clip((Y[1]-Y[0])/.05,-1.2,1.2)*D; m1=np.clip((Y[3]-Y[2])/.05,-1.2,1.2)*D; return (2*t**3-3*t**2+1)*Y[1]+(t**3-2*t**2+t)*m0+(3*t**2-2*t**3)*Y[2]+(t**3-t**2)*m1
    D=A1-A0; t=np.clip((s0-A0)/D,0,1); at=Sv[1]+(Sv[2]-Sv[1])*(t*.6+.4*S(t)); rad=Rv[1]+(Rv[2]-Rv[1])*S(t)
    u,L,T,V=middle(J1); l=lambda M_,s:np.stack([np.interp(s,u,M_[:,i]) for i in(0,1)],1); c,v=l(L,at),l(V,at); v/=np.linalg.norm(v,axis=1,keepdims=True); aim=np.c_[rad*np.cos(np.radians(deg)),c+v*(rad*np.sin(np.radians(deg)))[:,None]]
    if lift==0: under=Rv_[1]+(Rv_[2]-Rv_[1])*S(t); gap=c[:,0]+v[:,0]*under-(o['floor']-.012); aim[:,1]-=np.maximum(0,gap)*S((np.sin(np.radians(deg))+.35)/1.1)      # right down, all of her tummy lies on the floor
    side=ok*S((np.sin(np.radians(deg))+LOW)/.8)*S((s0-A0)/.10)*S((A1-s0)/.10); new=q+(aim-q)*side[:,None]
    if show: print(lift,'ends, along and thickness on the tummy side:',[(round(float(v[0][67]),2),round(float(v[1][67]),2)) for v in rg])
    mv=new-q
    for _ in range(12): mv=.4*mv+.6*(A@mv)
    new=q+mv; on=S(np.linalg.norm(mv,axis=1)/.02)[:,None]
    wide=np.maximum(on[:,0],ok*S((s0-A0+.05)/.12)*S((A1+.06-s0)/.12)*S((np.sin(np.radians(deg))+.9)/.6))[:,None]*{50:.6,25:1,0:1}[lift]
    for _ in range(170): new+=.6*wide*(A@new-new)      # crinkles where the skin was folded
    lo=o['floor']-.02; sink=np.minimum(0,new[:,1]-lo); new[:,1]-=sink*S((q[:,2]+.85)/.15)      # nothing deeper in the floor than 2 cm. Her tail is left alone: main.js lays it down (TAIL_Y)
    mv=new-q; print(lift,'moves by up to',np.linalg.norm(mv,axis=1).max().round(3))
    # Kept as she lies, not as she stands: where she folds hardest her skin is squashed flat, and a correction made before posing would be too. The normal's length says how much of it to use
    fix=mv[back]; N=normals(new)
    for _ in range(3): N=A@N
    N/=np.maximum(1e-9,np.linalg.norm(N,axis=1,keepdims=True)); turn=(N*S(np.linalg.norm(mv,axis=1)/.006)[:,None])[back]
    s=float(abs(fix).max()); return dict(s=s,p=b64(np.round(fix/s*32767).astype('<i2')),n=b64(np.round(turn*127).astype('i1')))
if __name__=='__main__':
    out=json.load(open('data.json')); A0,A1=(float(v) for v in (sys.argv[1:] or (.34,1.17))); out['lay']=[shape(v,A0,A1,True) for v in(50,25,0)]; json.dump(out,open('data.json','w'),separators=(',',':'))
