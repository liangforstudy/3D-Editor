# Spreads the bend at the base of her tail over more skin, so it isn't pulled long there: python3 tools/spirit/tail.py
# Run once on a fresh data.json, straight after prep.py and before tuck.py and lay.py.
import os,json,base64,numpy as np
from scipy.sparse import coo_matrix,diags
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../out/spirit'))
D=json.load(open('data.json')); assert not D.get('tailed'),'already done: start from a fresh data.json'
b=next(x for x in D['body'] if x['name']=='Body'); u=lambda s,t:np.frombuffer(base64.b64decode(s),t); S=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
P=np.array(b['lo'])+u(b['p'],'<u2').reshape(-1,3)/65535*np.array(b['s']); F=u(b['i'],'<u2').reshape(-1,3).astype(int); si=u(b['si'],'u1').reshape(-1,4).astype(int); sw=u(b['sw'],'u1').reshape(-1,4)/255; far=u(b['far'],'<u2')/65535*3
_,first,back=np.unique(P.round(5),axis=0,return_index=True,return_inverse=True); back=back.ravel(); G=back[F]; n=len(first); f=far[first]; J=len(D['joints'])
W=np.zeros((n,J)); np.add.at(W,(np.repeat(np.arange(n),4),si[first].ravel()),sw[first].ravel()); W/=W.sum(1,keepdims=True)
E=np.unique(np.sort(np.r_[G[:,:2],G[:,1:],G[:,[0,2]]],1),axis=0); E=E[E[:,0]!=E[:,1]]; A=coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(n,n)).tocsr(); A=diags(1/np.maximum(1,np.asarray(A.sum(1)).ravel()))@A
near=(S((f-1.50)/.14)*S((2.06-f)/.12)*(p2:=S((-.60-P[first][:,2])/.08)))[:,None]
for _ in range(int(os.environ.get('N','160'))): W+=.7*near*(A@W-W)
# a point can follow four bones: the fifth is taken off all of them, so none ever drops out with a jump
top=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,top,1); w=w-near*np.sort(W,1)[:,-5][:,None]; w=np.maximum(w,0); w/=w.sum(1,keepdims=True); q=np.floor(w*255).astype(int); q[:,0]+=255-q.sum(1)
b['si']=base64.b64encode(top[back].astype('u1').tobytes()).decode(); b['sw']=base64.b64encode(q[back].astype('u1').tobytes()).decode(); D['tailed']=1; json.dump(D,open('data.json','w'),separators=(',',':')); print('skin points changed',int((near>0).sum()))
