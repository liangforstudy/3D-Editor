import numpy as np,json,base64,sys
G='/home/claude/3d-editor/experiments/getting-up/'
def pack(f,SZ):
    a=np.fromfile(f,'<f4'); k=0; L=[]
    for l in range(3):
        for n in (SZ[l]*SZ[l+1],SZ[l+1]):
            v=a[k:k+n]; k+=n; s=float(abs(v).max()); L.append({'s':s,'d':base64.b64encode(np.round(v/s*32767).astype('<i2').tobytes()).decode()})
    assert k+SZ[3]==len(a); return {'sizes':SZ,'layers':L}
json.dump({**pack('/tmp/lab/stand-v1.bin',[411,160,96,20]),'walk':{**pack(sys.argv[1],[416,160,96,20]),'guide':[float(x) for x in open('/tmp/lab/guide.txt').read().split()]}},open(G+'steady.json','w'))
