import strip as S,numpy as np,glob
T=[]
for f in sorted(glob.glob('/tmp/q/*.q')):
    A=np.fromfile(f).reshape(-1,49);Q=A[:,:43];L=A[:,43:48];b=None
    st=next((i for i in range(len(Q)) if Q[i,2]>.85 and A[i,48]),None)
    if st is None: continue
    for s in(0,1):
        on=L[:,s]>5;i=0
        while i<st:
            if on[i]:
                j=i
                while j+1<len(on) and on[j+1]:j+=1
                k=np.degrees(Q[i:j+1,33+6*s]);m=int(k.argmax());p=k[m]-k[m:].min()
                if Q[i:j+1,2].max()>.3 and k[m]>23 and j-i>=3 and (b is None or p>b[0]):b=(p,i+m,k[0],k[m],(j-i+1)*.02,f)
                i=j+1
            else:i+=1
    if b:T.append((b,Q))
T.sort(key=lambda t:t[0][0]);n=len(T);print(n,'push degrees of the best touch per try: 25/50/75%',[round(T[int(n*p)][0][0]) for p in(.25,.5,.75)])
rows=[]
for r,p in enumerate((.4,.5,.6)):
    b,Q=T[int(n*p)];print(b);i=b[1]-8;rows.append((f'A typical try, {r+1}: deepest bend in picture 5, pushes {b[0]:.0f} degrees',Q,np.clip(i+2*np.arange(11),0,len(Q)-1)))
S.make(rows,'strips/04.jpg',dist=3.0)
