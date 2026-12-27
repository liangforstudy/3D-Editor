import numpy as np,json,base64,sys
def pack(f,name):
    a=np.fromfile(f,'<f4'); SZ=[389,160,96,10]; k=0; L=[]
    for l in range(3):
        for n in(SZ[l]*SZ[l+1],SZ[l+1]): v=a[k:k+n]; k+=n; s=float(abs(v).max()); L.append({'s':s,'d':base64.b64encode(np.round(v/s*32767).astype('<i2').tobytes()).decode()})
    assert k+10==len(a); return {'name':name,'layers':L,'spread':[0]*10}
out=sys.argv[1]; json.dump([pack(*x.split('=')) for x in sys.argv[2:]],open(out,'w'))
