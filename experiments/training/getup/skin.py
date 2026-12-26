import sys,json,subprocess,numpy as np,glob,os; sys.path.insert(0,'.'); import strip as S; from PIL import Image,ImageDraw,ImageFont
# rows: (label, brain, try, seconds, start)
def make(rows,out,cw=300):
    fr=[];meta=[]
    for lab,b,k,t0,t1,who in rows:
        Q=S.film(b,k); ids=np.linspace(t0/.02,min(len(Q)-1,t1/.02-1),11).round().astype(int); end=Q[min(len(Q)-1,int(t1/.02)-1)]
        import mujoco; S.d.qpos[:]=end; mujoco.mj_kinematics(S.m,S.d); R=S.d.xmat[1].reshape(3,3); yaw=float(np.arctan2(R[1,0],R[0,0]))
        for i in ids: fr.append({'q':Q[i].tolist(),'yaw':1.35+yaw,'who':who})
        meta.append((lab,ids*.02))
    json.dump(fr,open('/tmp/fr.json','w')); [os.remove(f) for f in glob.glob('/tmp/s3d*.png')]; subprocess.run(['node','strip3d.mjs','/tmp/fr.json','/tmp/s3d','1.3'],cwd='/home/claude/simtest',check=True)
    f=sorted(glob.glob('/tmp/s3d*.png')); ch=cw; H=ch+64; W=Image.new('RGB',(cw*11,H*len(rows)),'#1a1514'); D=ImageDraw.Draw(W); F1=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30); F2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
    for r,(lab,ts) in enumerate(meta):
        D.text((14,r*H+13),lab,fill='#fbf4ee',font=F1)
        for c in range(11):
            im=Image.open(f[r*11+c]).convert('RGB').resize((cw,cw),Image.LANCZOS); W.paste(im,(c*cw,r*H+58)); D.text((c*cw+10,r*H+64),f'{ts[c]:.1f} s',fill='#ffe6dc',font=F2)
    W.save(out,quality=90)
