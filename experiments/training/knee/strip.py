# strips of 11 pictures from .q files, seen from his side
import numpy as np,mujoco,cairocffi as C,sys
m=mujoco.MjModel.from_xml_path('m.xml');d=mujoco.MjData(m); CW,CH=300,400; Z=185
def pic(c,q,x0,y0,yaw,label):
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); cx=d.qpos[0]*np.cos(yaw)+d.qpos[1]*np.sin(yaw)
    c.save(); c.rectangle(x0,y0,CW-6,CH-6); c.clip(); c.set_source_rgb(.12,.10,.10); c.paint(); gy=y0+CH-46; c.set_source_rgb(.30,.24,.22); c.rectangle(x0,gy,CW,60); c.fill()
    G=[]
    for g in range(1,m.ngeom):
        p=d.geom_xpos[g]; R=d.geom_xmat[g].reshape(3,3); h=m.geom_size[g][1] if m.geom_type[g]==3 else 0; a=p-R[:,2]*h; b=p+R[:,2]*h; f=lambda v:(v[0]*np.cos(yaw)+v[1]*np.sin(yaw)-cx,v[2],-v[0]*np.sin(yaw)+v[1]*np.cos(yaw)); G.append((f(p)[2],f(a),f(b),m.geom_size[g][0],m.body(m.geom_bodyid[g]).name))
    G.sort(key=lambda t:-t[0])
    c.set_line_cap(C.LINE_CAP_ROUND)
    for dep,a,b,r,n in G:
        far=dep>.03; col={'B':(.36,.60,.90),'T':(.95,.74,.25)}.get(n[0],(.8,.8,.8)); k=.62 if far else 1
        P=[(x0+CW/2-3+v[0]*Z,gy-v[1]*Z) for v in(a,b)]
        for w,cc in((2*r*Z+3,(.08,.06,.06)),(2*r*Z,tuple(k*v for v in col))):
            c.set_source_rgb(*cc); c.set_line_width(w); c.move_to(*P[0]); c.line_to(P[1][0]+.01,P[1][1]); c.stroke()
    c.set_source_rgb(1,.93,.88); c.select_font_face('DejaVu Sans'); c.set_font_size(20); c.move_to(x0+10,y0+CH-16); c.show_text(label); c.restore()
def face(q): # look from his right side, blue facing right
    d.qpos[:]=q; mujoco.mj_kinematics(m,d); y=d.xmat[m.body('Bpelvis').id].reshape(3,3)[:,1]; f=np.array([y[1],-y[0]]); return np.arctan2(f[1],f[0])
def make(rows,out):
    s=C.ImageSurface(C.FORMAT_RGB24,CW*11,len(rows)*(CH+44)); c=C.Context(s); c.set_source_rgb(.10,.08,.08); c.paint()
    for r,(lab,Q,ids) in enumerate(rows):
        yaw=face(Q[ids[0]]); c.set_source_rgb(1,.95,.92); c.select_font_face('DejaVu Sans',C.FONT_SLANT_NORMAL,C.FONT_WEIGHT_BOLD); c.set_font_size(26); c.move_to(12,r*(CH+44)+31); c.show_text(lab)
        for k,i in enumerate(ids): pic(c,Q[i],k*CW+3,r*(CH+44)+42,yaw,f'{i*.02:.1f} s')
    s.write_to_png('/tmp/s.png'); from PIL import Image; Image.open('/tmp/s.png').convert('RGB').save(out,quality=90)
if __name__=='__main__':
    Q=np.fromfile('ref.q').reshape(-1,43); make([('The guide',Q,np.linspace(0,len(Q)-1,11).round().astype(int))],'guide.jpg')
