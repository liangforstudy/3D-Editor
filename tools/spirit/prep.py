# Packs her body and the paw shapes for the page: python3 tools/spirit/prep.py  (needs numpy scipy trimesh fast-simplification rtree)
import os; HERE=os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../out/spirit'))
import sys; sys.path.insert(0,HERE)
import json,base64,numpy as np,trimesh,fast_simplification as fs
from scipy.spatial import cKDTree
ps={p['name']:p for p in json.load(open('m.json'))}; pads={p['name']:p for p in json.load(open('pads.json'))}
def arr(p): return np.array(p['P']).reshape(-1,3),np.array(p['F']).reshape(-1,3)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
# her slither, from slither.mjs: the app shows her smaller and moved, so its bone moves are turned back into the recipe's own size
SL=json.load(open('slither.json')); SP={p['name']:p for p in SL['parts']}
A=np.array(SP['Body']['P']).reshape(-1,3); B=arr(ps['Body'])[0]; sc=np.ptp(A,axis=0).max()/np.ptp(B,axis=0).max(); off=A.mean(0)-sc*B.mean(0); print('fit',sc.round(4),cKDTree(sc*B+off).query(A)[0].max().round(5))
FR=np.array(SL['frames']).reshape(len(SL['frames']),SL['bones'],4,4).transpose(0,1,3,2)
real=lambda p:(np.array(p)-off)/sc
def middle(M):      # the turn in the middle of a swing
    u,_,v=np.linalg.svd(M.mean(0)); return u@np.diag([1,1,np.linalg.det(u@v)])@v
# How far along her each point is, from the crown of her head to the tip of her tail, measured over the skin. The slither and its glow both run on this.
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import dijkstra
bm=trimesh.Trimesh(*arr(ps['Body']),process=True); E=bm.edges_unique; L=bm.edges_unique_length; g=coo_matrix((np.r_[L,L],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(bm.vertices),)*2).tocsr()
top=np.where((bm.vertices[:,1]>1.70)&(abs(bm.vertices[:,0])<.03))[0]; far=dijkstra(g,indices=top,min_only=True); far[~np.isfinite(far)]=np.nanmax(far[np.isfinite(far)]); far=far/1.04
A2=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=g.shape).tocsr(); deg=np.maximum(1,np.asarray(A2.sum(1)).ravel())
for _ in range(60): far=.5*far+.5*(A2@far)/deg
ftree=cKDTree(bm.vertices); along=lambda P:far[ftree.query(P)[1]]
joints=[]
for i,j in enumerate(SL['joints']):
    p=real(j['p']); near=ftree.query(p,k=300)[1]; joints.append(dict(n=j['name'],up=j['parent'],p=p.round(5).tolist(),s=round(float(far[near].mean()),4),m=middle(FR[:,i,:3,:3]).round(5).ravel().tolist()))
for j in joints: j['s']={'Front':1.0,'Back':1.18}.get(j['n'],j['s'])      # where her back meets her upright half, skin on the inside of the bend is shorter: keep them in order
print('length',far.max().round(2),[(j['n'],j['s']) for j in joints if ' L' not in j['n'] and ' R' not in j['n']])
def wear(name,P):      # the app lists the points in another order, so they are matched by place
    p=SP[name]; d,k=cKDTree((np.array(p['P']).reshape(-1,3)-off)/sc).query(P); print('  ',name,'matched within',d.max().round(4)); return dict(si=b64(np.array(p['si']).reshape(-1,4)[k].astype('u1')),sw=b64(np.round(np.array(p['sw']).reshape(-1,4)[k]*255).astype('u1')))
def smoothed(P,F):      # her sides and back, where the arms went in: the edges of the closed-up arms are evened away. Her chest and tummy stay
    from even import even,s
    _,first,back=np.unique(P.round(5),axis=0,return_index=True,return_inverse=True); back=back.ravel(); p=P[first].copy(); G=back[F]; N=np.zeros_like(p); c=np.cross(p[G[:,1]]-p[G[:,0]],p[G[:,2]]-p[G[:,0]]); [np.add.at(N,G[:,i],c) for i in range(3)]; N/=np.maximum(1e-12,np.linalg.norm(N,axis=1,keepdims=True))
    mid=-.015; ang=abs(np.degrees(np.arctan2(p[:,0],p[:,2]-mid))); w=s((ang-42)/22)*s((p[:,1]-(.93+.05*s((ang-85)/40)))/(.09+.13*s((ang-85)/40)))*s((1.45-p[:,1])/.07)*(p[:,2]>-.24); x,z=even(p[:,1],p[:,0],p[:,2]-mid,(N[:,0],N[:,2]),p[:,2]>-.24,w,(.90,1.48))
    p[:,0]=x; p[:,2]=z+mid; return p[back]
def pack(P,F,C=None):
    lo=P.min(0); s=np.maximum(np.ptp(P,axis=0),1e-6); q=np.round((P-lo)/s*65535).astype('<u2'); d=dict(lo=lo.round(6).tolist(),s=s.round(6).tolist(),p=b64(q),i=b64(F.astype('<u2' if len(P)<65536 else '<u4')),n=len(P))
    if C is not None: d['c']=b64(np.round(np.sqrt(np.clip(C,0,1))*255).astype('u1'))
    return d
out={'body':[]}
for n in ['Body','Eyes','Nose','Paw pads','Whiskers']:
    P,F=arr(ps[n]); C=np.array(ps[n]['C']).reshape(-1,3)
    if n=='Body':
        P2,F2=fs.simplify(P.astype('f4'),F.astype('i4'),target_count=118000); _,k=cKDTree(P).query(P2); C=C[k]; P,F=P2.astype(float),F2; print('body',len(P),len(F))
    out['body'].append(dict(name=n,shine=(ps[n].get('finish') or {}).get('shine',.2),**pack(smoothed(P,F) if n=='Body' else P,F,C),**wear(n,P),far=b64(np.round(along(P)/3*65535).clip(0,65535).astype('<u2'))))
# Closing the ghost hand: her real hand's weights and finger joints, turned one after the other
J={j['n']:np.array(j['p']) for j in joints}; idx={j['n']:i for i,j in enumerate(joints)}; hd=SL['hands'][0]; HT=cKDTree(real(np.array(hd['P']).reshape(-1,3))); HI=np.array(hd['si']).reshape(-1,4); HW=np.array(hd['sw']).reshape(-1,4)
def turn(axis,deg,at): R=trimesh.transformations.rotation_matrix(np.radians(deg),axis); T=np.eye(4); T[:3,3]=at; U=np.eye(4); U[:3,3]=-np.array(at); return T@R@U
def fist(P):      # her fingers have two joints in the app, too few to close, so three bends are made along each
    K=J['Knuckles L']; d=J['Finger tips L']-K; d/=np.linalg.norm(d); bend=[(0,-76),(.040,-90),(.078,-42)]; Ms=[np.eye(4)]
    for t,deg in bend: Ms.append(Ms[-1]@turn([0,0,1],deg,K+d*t))
    H=J['Thumb L']; h=J['Thumb tip L']-H; h/=np.linalg.norm(h); t1=turn([1,0,0],25,H)@turn([0,0,1],-70,H); tp=(t1@np.r_[H+h*.040,1])[:3]; t2=turn([0,1,0],-85,tp)@t1      # her thumb folds in, then across the fingers
    ds,k=HT.query(P,k=4); w=1/(ds+1e-4); w/=w.sum(1,keepdims=True); W=np.zeros((len(P),len(joints)))
    for c in range(4):
        for e in range(4): np.add.at(W,(np.arange(len(P)),HI[k[:,c],e]),HW[k[:,c],e]*w[:,c])
    q=np.c_[P,np.ones(len(P))]; at=lambda M:(q@M.T)[:,:3]; t=(P-K)@d; sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1)); f=at(Ms[0])
    for i,(t0,_) in enumerate(bend): u=sm((t-t0)/.016+.5)[:,None]; f=f*(1-u)+at(Ms[i+1])*u
    wf=W[:,[idx['Knuckles L'],idx['Finger tips L']]].sum(1,keepdims=True); w1=W[:,[idx['Thumb L'],idx['Thumb tip L']]].sum(1,keepdims=True); u=sm(((P-H)@h-.040)/.022+.5)[:,None]; return P*(1-wf-w1)+f*wf+(at(t1)*(1-u)+at(t2)*u)*w1
N=(48,80,48); out['limbs']=[]; out['N']=N; vol=[]; cre=[]
allv=[trimesh.Trimesh(*arr(pads[n]),process=True) for n in pads]; padm=trimesh.util.concatenate(allv)
for name,want in [('Ghost hands',lambda b:b[0][0]>0),('Ghost paws',lambda b:b[0][0]>0 and b[1][2]>-.3),('Ghost paws',lambda b:b[0][0]>0 and b[1][2]<-.3),('Fist',None)]:
    if name!='Fist':
        m=[c for c in trimesh.Trimesh(*arr(ps[name]),process=True).split(only_watertight=False) if want(c.bounds)][0]
        lo,hi=m.bounds; c=(lo+hi)/2; h=(hi-lo)/2+.022
        if name=='Ghost hands': both=np.concatenate([m.vertices,fist(m.vertices)]); h=np.abs(both-c).max(0)+.022; hand=(m.copy(),c,h)
        m.apply_translation(-c)
    else:
        m,c,h=hand; m=trimesh.Trimesh(fist(m.vertices)-c,m.faces,process=False); m.export('fist.ply')
    ax=[(np.arange(n)+.5)/n*2*h[a]-h[a] for a,n in enumerate(N)]; Z,Y,X=np.meshgrid(ax[2],ax[1],ax[0],indexing='ij'); Q=np.stack([X,Y,Z],-1).reshape(-1,3)
    S,fi=trimesh.sample.sample_surface(m,150000,seed=1); t=cKDTree(S); d,k=t.query(Q,k=6); ins=(np.einsum('nka,nka->n',Q[:,None]-S[k],m.face_normals[fi][k])<0); d=d[:,0]; d=np.where(ins,-d,d)
    pm=[g for g in padm.split(only_watertight=False) if np.all(abs(g.centroid-c)<h)]; SP=np.concatenate([trimesh.sample.sample_surface(g,4000,seed=1)[0] for g in pm]); SP=(fist(SP) if name=='Fist' else SP)-c; dp,_=cKDTree(SP).query(Q)
    print(name,c.round(3),h.round(3),'pads',len(pm),'pad y',SP[:,1].min().round(3),SP[:,1].max().round(3),'z',SP[:,2].min().round(3),SP[:,2].max().round(3),'inside',ins.mean().round(3))
    # width profile, to find the wrist
    for y in []: s=abs(S[:,1]-y)<.012; print('   y',round(y,3),'x',np.ptp(S[s][:,0]).round(3),'z',np.ptp(S[s][:,2]).round(3))
    e=lambda x,r:np.clip(np.round((x/r*.5+.5)*255),0,255).astype('u1'); vol.append(np.stack([e(d,.05),e(dp-.03,.03)],-1))
    from scipy.ndimage import gaussian_filter
    g3=d.reshape(N[2],N[1],N[0]); vx=[2*h[2]/N[2],2*h[1]/N[1],2*h[0]/N[0]]; crease=g3-gaussian_filter(g3,[.011/v for v in vx],mode='nearest')   # above 0 in the creases between toes
    near=abs(g3)<.006; print('   crease',np.percentile(crease[near],[1,25,50,75,90,99]).round(4)); cre.append(np.clip(np.round((crease/.012*.5+.5)*255),0,255).astype('u1'))
    if name=='Fist': out['limbs'][0]['fist']=b64((fist(out0+c)-c).astype('<f4')); continue
    P,F=m.vertices,m.faces; P2,F2=fs.simplify(P.astype('f4'),F.astype('i4'),target_count=min(9000,len(F)-2))
    if name=='Ghost hands':
        out0=P2.astype(float); low=P2[P2[:,1]<P2[:,1].min()+.07]; zs=np.quantile(low[:,2],[.1,.37,.63,.9]); out['tips']=[low[abs(low[:,2]-z)<.009][np.argmin(low[abs(low[:,2]-z)<.009][:,1])].round(4).tolist() for z in zs]; print('tips',out['tips'])
    out['limbs'].append(dict(c=c.round(5).tolist(),h=h.round(5).tolist(),**pack(P2.astype(float),F2)))
out['joints']=joints; out['crease']=b64(np.stack(cre)); out['sdf']=b64(np.stack(vol)); s=json.dumps(out,separators=(',',':')); open('data.json','w').write(s); print(len(s)/1e6,'MB')
