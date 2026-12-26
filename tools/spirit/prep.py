# Packs her body and the paw shapes for the page: python3 tools/spirit/prep.py  (needs numpy scipy trimesh fast-simplification rtree)
import os; os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../out/spirit'))
import json,base64,numpy as np,trimesh,fast_simplification as fs
from scipy.spatial import cKDTree
ps={p['name']:p for p in json.load(open('m.json'))}; pads={p['name']:p for p in json.load(open('pads.json'))}
def arr(p): return np.array(p['P']).reshape(-1,3),np.array(p['F']).reshape(-1,3)
b64=lambda a:base64.b64encode(a.tobytes()).decode()
# her slither, from slither.mjs: the app shows her smaller and moved, so its bone moves are turned back into the recipe's own size
SL=json.load(open('slither.json')); SP={p['name']:p for p in SL['parts']}
A=np.array(SP['Body']['P']).reshape(-1,3); B=arr(ps['Body'])[0]; sc=np.ptp(A,axis=0).max()/np.ptp(B,axis=0).max(); off=A.mean(0)-sc*B.mean(0); print('fit',sc.round(4),cKDTree(sc*B+off).query(A)[0].max().round(5))
to=np.diag([sc,sc,sc,1.]); to[:3,3]=off; inv=np.linalg.inv(to); FR=np.array(SL['frames']).reshape(len(SL['frames']),SL['bones'],4,4).transpose(0,1,3,2); FR=np.einsum('ij,fbjk,kl->fbil',inv,FR,to)
def wear(name,P):      # the app lists the points in another order, so they are matched by place
    p=SP[name]; d,k=cKDTree((np.array(p['P']).reshape(-1,3)-off)/sc).query(P); print('  ',name,'matched within',d.max().round(4)); return dict(si=b64(np.array(p['si']).reshape(-1,4)[k].astype('u1')),sw=b64(np.round(np.array(p['sw']).reshape(-1,4)[k]*255).astype('u1')))
def pack(P,F,C=None):
    lo=P.min(0); s=np.maximum(np.ptp(P,axis=0),1e-6); q=np.round((P-lo)/s*65535).astype('<u2'); d=dict(lo=lo.round(6).tolist(),s=s.round(6).tolist(),p=b64(q),i=b64(F.astype('<u2' if len(P)<65536 else '<u4')),n=len(P))
    if C is not None: d['c']=b64(np.round(np.sqrt(np.clip(C,0,1))*255).astype('u1'))
    return d
out={'body':[]}
for n in ['Body','Eyes','Nose','Paw pads','Whiskers']:
    P,F=arr(ps[n]); C=np.array(ps[n]['C']).reshape(-1,3)
    if n=='Body':
        P2,F2=fs.simplify(P.astype('f4'),F.astype('i4'),target_count=118000); _,k=cKDTree(P).query(P2); C=C[k]; P,F=P2.astype(float),F2; print('body',len(P),len(F))
    out['body'].append(dict(name=n,shine=(ps[n].get('finish') or {}).get('shine',.2),**pack(P,F,C),**wear(n,P)))
N=(48,80,48); out['limbs']=[]; out['N']=N; vol=[]; cre=[]
allv=[trimesh.Trimesh(*arr(pads[n]),process=True) for n in pads]; padm=trimesh.util.concatenate(allv)
for name,want in [('Ghost hands',lambda b:b[0][0]>0),('Ghost paws',lambda b:b[0][0]>0 and b[1][2]>-.3),('Ghost paws',lambda b:b[0][0]>0 and b[1][2]<-.3)]:
    m=[c for c in trimesh.Trimesh(*arr(ps[name]),process=True).split(only_watertight=False) if want(c.bounds)][0]
    lo,hi=m.bounds; c=(lo+hi)/2; h=(hi-lo)/2+.022; m.apply_translation(-c)
    ax=[(np.arange(n)+.5)/n*2*h[a]-h[a] for a,n in enumerate(N)]; Z,Y,X=np.meshgrid(ax[2],ax[1],ax[0],indexing='ij'); Q=np.stack([X,Y,Z],-1).reshape(-1,3)
    S,fi=trimesh.sample.sample_surface(m,150000,seed=1); t=cKDTree(S); d,k=t.query(Q,k=6); ins=(np.einsum('nka,nka->n',Q[:,None]-S[k],m.face_normals[fi][k])<0); d=d[:,0]; d=np.where(ins,-d,d)
    pm=[g for g in padm.split(only_watertight=False) if np.all(abs(g.centroid-c)<h)]; SP=np.concatenate([trimesh.sample.sample_surface(g,4000,seed=1)[0] for g in pm])-c; dp,_=cKDTree(SP).query(Q)
    print(name,c.round(3),h.round(3),'pads',len(pm),'pad y',SP[:,1].min().round(3),SP[:,1].max().round(3),'z',SP[:,2].min().round(3),SP[:,2].max().round(3),'inside',ins.mean().round(3))
    # width profile, to find the wrist
    for y in np.linspace(-h[1]+.022,h[1]-.022,14): s=abs(S[:,1]-y)<.012; print('   y',round(y,3),'x',np.ptp(S[s][:,0]).round(3),'z',np.ptp(S[s][:,2]).round(3))
    e=lambda x,r:np.clip(np.round((x/r*.5+.5)*255),0,255).astype('u1'); vol.append(np.stack([e(d,.05),e(dp-.03,.03)],-1))
    from scipy.ndimage import gaussian_filter
    g3=d.reshape(N[2],N[1],N[0]); vx=[2*h[2]/N[2],2*h[1]/N[1],2*h[0]/N[0]]; crease=g3-gaussian_filter(g3,[.011/v for v in vx],mode='nearest')   # above 0 in the creases between toes
    near=abs(g3)<.006; print('   crease',np.percentile(crease[near],[1,25,50,75,90,99]).round(4)); cre.append(np.clip(np.round((crease/.012*.5+.5)*255),0,255).astype('u1'))
    P,F=m.vertices,m.faces; P2,F2=fs.simplify(P.astype('f4'),F.astype('i4'),target_count=min(9000,len(F)-2))
    out['limbs'].append(dict(c=c.round(5).tolist(),h=h.round(5).tolist(),**pack(P2.astype(float),F2)))
out['slither']=dict(frames=len(FR),bones=SL['bones'],m=b64(FR[:,:,:3,:].astype('<f4'))); out['crease']=b64(np.stack(cre)); out['sdf']=b64(np.stack(vol)); s=json.dumps(out,separators=(',',':')); open('data.json','w').write(s); print(len(s)/1e6,'MB')
