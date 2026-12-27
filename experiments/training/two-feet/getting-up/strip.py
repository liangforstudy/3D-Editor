import sys,subprocess,json,glob,os,numpy as np,mujoco
from PIL import Image,ImageDraw,ImageFont
m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m); I=lambda n:mujoco.mj_name2id(m,mujoco.mjtObj.mjOBJ_BODY,n)
def film(brain,k,seed=5,lo=0,hi=700,prog='./up2'):
    subprocess.run([prog,'film','1',brain,str(seed),str(k),'/tmp/u.q',str(lo),str(hi)],check=True); return np.fromfile('/tmp/u.q').reshape(-1,m.nq)
def row(q):
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); r=list(q)
    for a,b in(('Bpelvis','Btail'),('Tpelvis','Ttail')):
        n=np.zeros(4); u=np.zeros(4); mujoco.mju_negQuat(n,d.xquat[I(a)]); mujoco.mju_mulQuat(u,n,d.xquat[I(b)]); r+=list(u)
    return r+[0]*7
def yaw(q):
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); R=d.xmat[I('waist')].reshape(3,3); return float(np.arctan2(R[1,0],R[0,0]))
def make(rows,out,cw=300,pitch=.1,dist=3.9):
    fr=[]; 
    for lab,Q,ids in rows:
        y=yaw(Q[ids[0]])
        for i in ids: fr.append({'row':[float(v) for v in row(Q[i])],'cam':[y+.95,pitch,dist]})
    json.dump(fr,open('/tmp/fu.json','w')); [os.remove(f) for f in glob.glob('/tmp/us-*.jpg')]; subprocess.run(['node','shot.mjs','/tmp/fu.json','/tmp/us'],check=True)
    f=sorted(glob.glob('/tmp/us-*.jpg')); H=cw+56; W=Image.new('RGB',(cw*11,H*len(rows)),'#1a1514'); D=ImageDraw.Draw(W); P='/usr/share/fonts/truetype/dejavu/DejaVuSans'; F1=ImageFont.truetype(P+'-Bold.ttf',28); F2=ImageFont.truetype(P+'.ttf',18)
    for r,(lab,Q,ids) in enumerate(rows):
        D.text((14,r*H+12),lab,fill='#fbf4ee',font=F1)
        for c in range(11): W.paste(Image.open(f[r*11+c]).resize((cw,cw),Image.LANCZOS),(c*cw,r*H+56)); D.text((c*cw+10,r*H+62),f'{ids[c]*.02:.1f} s',fill='#fff',font=F2)
    W.save(out,quality=90)
if __name__=='__main__':
    b,out,lab,ks,lo,hi,T=sys.argv[1:8]; rows=[]
    for k in map(int,ks.split(',')):
        Q=film(b,k,lo=int(lo),hi=int(hi)); n=min(len(Q),int(float(T)/.02)); rows.append((f'{lab}, try {len(rows)+1}',Q,np.linspace(0,n-1,11).round().astype(int)))
    make(rows,out)
