// From four legs onto one knee, and up onto two feet: a movement with its own balance formula (worked out, not learned). For every moment it knows the pose he should pass through,
// what his muscles do there, and how to correct each sway. It only gives orders to his own muscles, so he carries his own weight and can fall. Made in ../training/knee/.
const clamp=(x,a,b)=>x<a?a:x>b?b:x, mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e];
const un=({s,d})=>{ const b=atob(d), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return Float32Array.from(new Int16Array(u.buffer),v=>v*s/32767); };
const UP=[.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5], DN=[.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5];
const VIEW=[[0,1,2,3,4,5,6,7,8,9],[10,11,16,17,18,19,12,13,14,15]];      // his joints in the order of the muscles
export function makeMove(M,D,o,waist){
  const N=o.steps, Q=un(o.q), W=un(o.v), C=un(o.c), KQ=un(o.kq), KV=un(o.kv), e=new Float64Array(84); let t=0, turn=0, x0=0, y0=0;
  const tail=[]; for(let j=0;j<M.njnt;j++) if(/tail/.test(M.jnt(j).name)) tail.push(M.jnt_dofadr[j]);
  const ahead=(w,x,y,z)=>Math.atan2(2*(y*z-w*x),2*(x*z+w*y));      // which way the other dog lies, seen from above
  return { ref:{Q,W,C,N}, get t0(){ return Math.max(0,t-1); }, done:()=>t>=N,
    start(){ t=0; const q=D.qpos; turn=ahead(Q[3],Q[4],Q[5],Q[6])-ahead(q[3],q[4],q[5],q[6]); x0=q[0]; y0=q[1]; },
    orders(soft){ const q=D.qpos, v=D.qvel, a=43*t, b=42*t, c=Math.cos(turn), s=Math.sin(turn), dx=q[0]-x0, dy=q[1]-y0;
      e[0]=c*dx-s*dy+Q[0]-Q[a]; e[1]=s*dx+c*dy+Q[1]-Q[a+1]; e[2]=q[2]-Q[a+2]; e[42]=c*v[0]-s*v[1]-W[b]; e[43]=s*v[0]+c*v[1]-W[b+1]; e[44]=v[2]-W[b+2];
      let d=mul([Q[a+3],-Q[a+4],-Q[a+5],-Q[a+6]],mul([Math.cos(turn/2),0,0,Math.sin(turn/2)],[q[3],q[4],q[5],q[6]])); if(d[0]<0) d=d.map(z=>-z); const n=Math.hypot(d[1],d[2],d[3]), k=n<1e-9?2:2*Math.atan2(n,d[0])/n;
      for(let i=0;i<3;i++){ e[3+i]=d[1+i]*k; e[45+i]=v[3+i]-W[b+3+i]; } for(let i=0;i<36;i++){ e[6+i]=q[7+i]-Q[a+7+i]; e[48+i]=v[6+i]-W[b+6+i]; } for(const i of tail) e[i]=e[42+i]=0;
      const out=[0,1].map(w=>Array.from({length:10},(_,i)=>{ const m=20*t+VIEW[w][i], f=C[m]; let u=f*(f>0?UP[i]:DN[i]); for(let j=0,p=42*m;j<42;j++) u-=KQ[p+j]*e[j]+KV[p+j]*e[42+j]; u/=u>0?UP[i]:DN[i]; return clamp((u-.5*soft[w][i])/.5,-2,2); })); t++; return out; },
    lost(){ const x=D.xmat, a=43*Math.min(t,N), w=Q[a+3], i=Q[a+4], j=Q[a+5], k=Q[a+6], g=[2*(i*k-w*j),2*(j*k+w*i),1-2*(i*i+j*j)]; return g.reduce((s,v,n)=>s+(x[9*waist+6+n]-v)**2,0)>.6||D.qpos[2]<Q[a+2]-.25; } }; }
