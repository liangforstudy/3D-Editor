// Once he is up on two feet: one small brain keeps him standing still, another one makes him walk. Both work on top of the catching brain and the reflex (two-feet.js), and both move the two dogs together, so yellow helps with his legs too.
// They learned from real arrivals, on different floors and strengths, with points off for hopping on one paw in any direction and for both paws in the air. Made in ../training/two-feet/steady/.
const clamp=(x,a,b)=>x<a?a:x>b?b:x, LAG=[0,2,5,12], FR=48, TAU=6.2831853, DUTY=.6;
export function makeSteady(D,o,reflex,waist,hips,net){
  const brain=n=>({think:net(n),x:new Float32Array(n.sizes[0])}), stand=brain(o), stroll=brain(o.walk), G=o.walk.guide, BEAT=G[8]; let t=0, last=-1, at=-99; const air=[0,0];
  const paw=k=>{ const X=D.geom_xpos, p=reflex.feet[k]; let a=0, b=0, z=9; for(const [g] of p){ a+=X[3*g]/p.length; b+=X[3*g+1]/p.length; z=Math.min(z,X[3*g+2]); } return [a,b,z-.035]; };
  // what he feels. How the reflex held him is from a moment ago, so ask before it works out its next order.
  function feel(x,hist){ LAG.forEach((l,k)=>{ x.set(hist[0][l],k*FR); x.set(hist[1][l],(4+k)*FR); }); const R=D.xmat, q=D.qpos, v=D.qvel, w=9*waist, b=9*hips, y=Math.atan2(R[w+3],R[w]), c=Math.cos(y), s=Math.sin(y); let n=2*4*FR;
    x[n++]=1; x[n++]=1; for(let i=0;i<3;i++) x[n++]=R[b+6+i]; for(let i=0;i<3;i++) x[n++]=clamp(.5*v[3+i],-4,4); x[n++]=c*v[0]+s*v[1]; x[n++]=-s*v[0]+c*v[1]; x[n++]=clamp(v[2],-4,4); for(let i=0;i<3;i++) x[n++]=R[w+6+i]; x[n++]=5*(q[2]-.9); x[n++]=reflex.g; x[n++]=+reflex.hold; x[n++]=clamp(.3*reflex.V,-1,3);
    for(const k of [0,1]){ const [a,d,z]=paw(k), dx=a-q[0], dy=d-q[1]; x[n++]=4*(c*dx+s*dy); x[n++]=4*(-s*dx+c*dy); x[n++]=clamp(8*z,-1,4); } x[n++]=last<0?0:last?1:-1; x[n++]=Math.exp(-(t-at)*.04); return n; }
  return { start(){ t=0; last=-1; at=-99; air.fill(0); }, get lifted(){ return Math.max(paw(0)[2],paw(1)[2]); },
    still(hist){ feel(stand.x,hist); return Array.from(stand.think(stand.x),u=>clamp(u,-1.5,1.5)); },
    // One step of walking: a simple stepping pattern (lean over one paw, lift the other, put it down), a share of the catching brain and the reflex, and his own corrections. speed in m/s, turn in radians a second.
    walk(hist,soft,caught,speed,turn){ const f=TAU*t/BEAT, x=stroll.x; let n=feel(x,hist); x[n++]=3*speed; x[n++]=2*turn; x[n++]=Math.sin(f); x[n++]=Math.cos(f); x[n++]=1; const own=stroll.think(x), a=new Float64Array(20);
      for(let i=0;i<10;i++){ a[i]=clamp(caught[i],-2,2); a[10+i]=.85*soft[1][i]; } if(D.xmat[9*waist+8]>.8&&D.qpos[2]>.7){ const r=reflex.order(0,soft[0]), q=t<20?1-t/20:0, g=q+(1-q)*G[7]*reflex.g, c=q+(1-q)*G[6]; for(let i=0;i<10;i++) a[i]=g*r[i]+(1-g)*c*a[i]; } else reflex.rest();
      const on=Math.min(1,t/40), pp=t/BEAT%1, v=speed/.3, sway=Math.sin(TAU*(pp-.55+G[1])), ys=on*Math.sin(TAU*(pp-.55+G[1]+G[10])); a[1]+=on*G[5]*sway; a[0]+=on*v*G[13]; a[11]+=G[9]*ys;
      for(const k of [0,1]){ const p=(pp+.5*k)%1, u=p>DUTY?(p-DUTY)/(1-DUTY):-1, l=u>=0?on*Math.sin(3.14159*u):0, b=2+4*k; a[b]+=on*G[0]*sway*(u>=0?1-G[15]:1); a[b+1]-=G[2]*l+on*v*(u>=0?G[11]:G[12])*(u>=0?-Math.cos(3.14159*u):1-2*p/DUTY)*.5; a[b+2]+=G[3]*l; a[b+3]-=G[4]*l; a[12+4*k]+=G[9]*ys; a[13+4*k]+=G[14]*(k?-1:1)*ys; }
      return Array.from(a,(u,i)=>u+clamp(own[i],-2.5,2.5)); },
    // after each step: which paw came down last
    felt(){ t++; for(const k of [0,1]){ const z=paw(k)[2]; if(z>.015) air[k]++; else if(z<.008){ if(air[k]>=2){ last=k; at=t; } air[k]=0; } } } }; }
