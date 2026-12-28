# base.bin (the movement and its formula) + the practised brain -> knee.json
import json,base64,numpy as np,sys
K='/home/claude/lab/k/';D=np.fromfile(K+'base.bin');N=int(D[0]);k=1
def take(*s):
    global k
    n=int(np.prod(s));a=D[k:k+n].reshape(s);k+=n;return a
X,V,C,G=take(N+1,43),take(N+1,42),take(N,20),take(N,20,84);UP=np.tile([.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5],2);DN=np.tile([.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5],2)
def sd(a): a=np.asarray(a,float).ravel(); s=float(np.abs(a).max()) or 1.; return {'s':s,'d':base64.b64encode(np.round(a/s*32767).astype('<i2').tobytes()).decode()}
a=np.fromfile(sys.argv[1],np.float32);SZ=[405,160,96,10];L=[];j=0
for l in range(3):
    for n in(SZ[l]*SZ[l+1],SZ[l+1]): L.append(sd(a[j:j+n]));j+=n
json.dump({'steps':N,'length':N+1,'q':sd(X),'v':sd(V),'c':sd(C/np.where(C>0,UP,DN)),'kq':sd(G[:,:,:42]),'kv':sd(G[:,:,42:]),'brain':{'inputs':405,'layers':L}},open('/home/claude/lab/page/getting-up/knee.json','w'));print(N,abs(G).max())
