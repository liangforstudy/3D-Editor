# Draws the closed fist from five sides on a coloured background, to see if fingers pass through. From the repo's top folder: python3 tools/spirit/fist-check.py
# colour = which part it is; anything passing through the arm or palm turns magenta
import trimesh,numpy as np,cv2,json
from scipy.spatial import cKDTree
m=trimesh.load('out/spirit/fist.ply',process=False); V=np.array(m.vertices); F=np.array(m.faces); N=m.face_normals
ps={p['name']:p for p in json.load(open('out/spirit/m.json'))}; P=np.array(ps['Ghost hands']['P']).reshape(-1,3); g=[c for c in trimesh.Trimesh(P,np.array(ps['Ghost hands']['F']).reshape(-1,3),process=True).split(only_watertight=False) if c.bounds[0][0]>0][0]; O=np.array(g.vertices); c0=(O.min(0)+O.max(0))/2; O=O-c0
mv=np.linalg.norm(V-O,axis=1); y=O[:,1]; part=np.zeros(len(V),int); part[mv>.004]=2; part[(mv>.004)&(O[:,2]>.052)&(y>-.13)]=1; part[(part==0)&(y>.02)]=3   # 0 palm 1 thumb 2 fingers 3 arm
still=trimesh.Trimesh(V,F[(part[F]==0).all(1)|(part[F]==3).all(1)],process=False); S,fi=trimesh.sample.sample_surface(still,60000,seed=1); d,k=cKDTree(S).query(V); inside=(np.einsum('ij,ij->i',V-S[k],still.face_normals[fi][k])<-.003)&(d<.03)&(part>0)&(part<3)
col=np.array([[210,190,60],[60,200,90],[40,150,255],[230,120,40]],float)[part]; col[inside]=(255,0,255); fc=col[F].mean(1); print('moving points inside the palm or arm:',inside.sum(),'of',(np.isin(part,[1,2])).sum())
def view(R,s=520,z=1500):
    Q=V@R.T; L=np.clip(.35+.65*(N@R.T)[:,2],.18,1); im=np.full((s,s,3),(70,45,35),np.uint8); o=np.argsort(Q[F].mean(1)[:,2]); p=np.stack([s/2+Q[:,0]*z,s*.42-Q[:,1]*z],-1).astype(np.int32)
    for f in o: cv2.fillConvexPoly(im,p[F[f]],(fc[f]*L[f]).tolist(),cv2.LINE_AA)
    return im
def rx(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a)); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(a): c,s=np.cos(np.radians(a)),np.sin(np.radians(a)); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
I=[]
for n,R in [('palm side',ry(90)),('back',ry(-90)),('front, thumb side',ry(0)),('knuckles',rx(-90)@np.eye(3)),('three-quarter',rx(15)@ry(50))]: im=view(R); cv2.putText(im,n,(14,30),0,.8,(255,255,255),2,cv2.LINE_AA); I.append(im)
cv2.imwrite('out/spirit/fist.png',np.hstack(I))
