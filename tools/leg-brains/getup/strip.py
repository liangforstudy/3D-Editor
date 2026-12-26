import sys,subprocess,mujoco,numpy as np; sys.path.insert(0,'/tmp'); from draw import strip
m=mujoco.MjModel.from_xml_path('m.xml'); d=mujoco.MjData(m)
def film(b,k,seed=5):
    subprocess.run(['./gt','film','1',b,str(seed),str(k),'/tmp/f.q'],check=True); return np.fromfile('/tmp/f.q').reshape(-1,m.nq)
def info(Q):
    d.qpos[:]=Q; mujoco.mj_forward(m,d); return round(float(d.qpos[2]),2),round(float(d.xmat[1][8]),2)
if __name__=='__main__':
    rows=[]
    for k in map(int,sys.argv[2].split(',')):
        Q=film(sys.argv[1],k); print(k,'start',info(Q[0]),'end',info(Q[-1]),len(Q)); n=int(sys.argv[4]) if len(sys.argv)>4 else len(Q); rows.append((f'try {k}, {n*.02:.1f} s',Q[:n]))
    strip(m,rows,sys.argv[3],step=1.9)
