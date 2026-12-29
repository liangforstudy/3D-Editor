// Changing between two feet and four. His own muscles lift him up; coming down, gravity does the work.
// Up: he steps into the pose where the lift begins (drawn, here), then the trained lift does the rest (knee.js: one paw forward, the other knee down, push).
// Down: he goes down on one knee (drawn: the lift played backwards), and from there he lets himself fall forwards. That part is real physics, with his muscles catching him (descend in sim.js).
import {makeLegs,mood,swing} from './idle.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=x=>{ x=clamp(x,0,1); return x*x*x*(x*(6*x-15)+10); }, lerp=(a,b,k)=>a+(b-a)*k, mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e];
const slerp=(a,b,k)=>{ let d=a.reduce((s,v,i)=>s+v*b[i],0); if(d<0){ b=b.map(v=>-v); d=-d; } const t=Math.acos(Math.min(1,d)), s=Math.sin(t), [x,y]=s<1e-5?[1-k,k]:[Math.sin((1-k)*t)/s,Math.sin(k*t)/s], r=a.map((v,i)=>x*v+y*b[i]), l=Math.hypot(...r); return r.map(v=>v/l); };
export const LETGO=90;      // the moment of the lift, counted in steps of the clock, where he lets go on the way down. Later than 95 he falls too far and lands on his belly
export const HOLD=[[-.6,-.2],[.6,-.7]];      // how high blue's and yellow's tails are held: going up, coming down. Measured: with these he made it every time, with yellow's tail up on the way down almost never
export const NAMES5={60:'Going down on one knee',61:'Getting ready to push himself up'};
export function makeSwitch(api,ref,{DT=.02,rand=Math.random}={}){
  const {hinges,M}=api, legs=makeLegs(M,api), hq=Object.fromEntries(hinges.map(h=>[h.name,h.q])), body=hinges.filter(h=>!/tail/.test(h.name)), {Q,W,N}=ref, mid=P=>[0,1,2].map(a=>P.reduce((s,p)=>s+p[a],0)/P.length);
  const pose=k=>{ const i=Math.min(Math.floor(k),N-1), f=k-i, a=Array.from(Q.subarray(43*i,43*i+43)), b=Array.from(Q.subarray(43*i+43,43*i+86)), q=a.map((v,j)=>lerp(v,b[j],f)), r=slerp(a.slice(3,7),b.slice(3,7),f); for(let j=0;j<4;j++) q[3+j]=r[j]; return q; };
  let down,q0,q,t,face0,turn,c,s,off,feet,tails,k,goal,left;
  const place=p=>{ const o=[...p]; o[0]=c*p[0]-s*p[1]+off[0]; o[1]=s*p[0]+c*p[1]+off[1]; const r=mul([Math.cos(turn/2),0,0,Math.sin(turn/2)],p.slice(3,7)); for(let i=0;i<4;i++) o[3+i]=r[i]; return o; };
  // which way he looks (standing) or lies (on four, from yellow's end to blue's)
  const way=(p,up)=>{ if(up){ const [w,x,y,z]=p.slice(3,7); return Math.atan2(2*(x*y+w*z),1-2*(y*y+z*z)); } const a=legs.hips(p,'BL').o, b=legs.hips(p,'BR').o, d=legs.hips(p,'TL').o, e=legs.hips(p,'TR').o; return Math.atan2(a[1]+b[1]-d[1]-e[1],a[0]+b[0]-d[0]-e[0]); };
  function start(live,isDown,moods){ down=isDown; q0=Array.from(live); q=[...q0]; t=0; k=down?N:0; const e=pose(k), use=down?['BL','BR']:['BL','BR','TL','TR']; turn=way(q0,down)-way(e,down); c=Math.cos(turn); s=Math.sin(turn); off=[0,0]; const a=mid(use.map(l=>mid(legs.pads(q0,l)))), b=mid(use.map(l=>mid(legs.pads(place(e),l)))); off=[a[0]-b[0],a[1]-b[1]]; goal=place(e); face0=down?face(goal):0;
    // two paws at a time on four legs (opposite corners), one at a time on two
    const when=down?{BL:[.08,.36],BR:[.46,.36]}:{BL:[.05,.34],TR:[.05,.34],BR:[.42,.34],TL:[.42,.34]}; feet=use.map(l=>({name:l,A:legs.pads(q0,l).map(p=>[...p]),B:legs.pads(goal,l).map(p=>[...p]),at:when[l]}));
    tails=['B','T'].map((n,i)=>({p:hq[n+'tailP'],y:hq[n+'tailY'],p0:q0[hq[n+'tailP']],now:0,...mood(moods[i],q0[hq[n+'tailY']],rand)})); }
  // which way blue's belly faces
  const face=p=>{ const R=legs.hips(p,'BL').R; return Math.atan2(R[3],R[0]); }, feetMid=(p,l)=>mid(legs.pads(p,l));
  const STEP=.88, pace=k=>k>165?1:k>108?2.2:1;
  // returns the pose, until done
  function advance(){ t+=DT; if(t<=STEP+1e-9){ const u=ease(t/STEP), was=q; q=q0.map((v,i)=>lerp(v,goal[i],u)); const r=slerp(q0.slice(3,7),goal.slice(3,7),u); for(let i=0;i<4;i++) q[3+i]=r[i]; const soft=[...q];
      for(const f of feet){ const js=['hipR','hipP','knee','hock','ankle','toe'].map(j=>hq[f.name[0]+j+f.name[1]]), x=clamp((t-f.at[0])/f.at[1],0,1), P=f.A.map((p,i)=>p.map((v,a)=>lerp(v,f.B[i][a],ease(x))+(a===2?.07*Math.sin(Math.PI*x)**1.5:0))); js.forEach(j=>{ q[j]=was[j]; }); legs.solve(q,f.name,P,16,true,0,0,down&&x>0&&x<1?.6:0); const w=ease((t-STEP+.2)/.2); js.forEach(j=>{ q[j]=lerp(was[j]+clamp(q[j]-was[j],-.3,.3),soft[j],w); }); } }
    else if(down){ k=Math.max(LETGO,k-pace(k)); const p=pose(k), before=[feetMid(q,'BL'),feetMid(q,'BR')];
      // In the lift he twists round a quarter turn as he pushes up. Going down he keeps facing the same way: the twist is taken out again, round the paw he stands on, which stays where it is.
      turn+=face0-face(place(p)); c=Math.cos(turn); s=Math.sin(turn); q=place(p); const i=+(before[1][2]<before[0][2]), a=feetMid(q,i?'BR':'BL'); off=[off[0]+before[i][0]-a[0],off[1]+before[i][1]-a[1]]; q=place(p); }
    // his tails: on the way down he only throws them into place as he lets go, and that swing helps him over
    tails.forEach((T,i)=>{ const calm=down?1-ease((t-STEP)/.7):1-ease(t/STEP), g=swing(T,t); T.ph+=6.283*DT*g.hz; q[T.y]=calm*g.amp*Math.sin(T.ph); q[T.p]=lerp(T.p0,down?.05:HOLD[0][i],ease(t/STEP)); }); return [...q]; }
  // how fast every part of him moves when he lets go
  function speed(){ const v=Array.from(W.subarray(42*LETGO,42*LETGO+42),x=>-x), [x,y]=v; v[0]=c*x-s*y; v[1]=s*x+c*y; return v; }
  return {start,advance,speed,get done(){ return down?t>STEP&&k<=LETGO:t>=STEP-1e-9; },get down(){ return down; },tail(i){ const T=tails[i], g=swing(T,t); return {ph:T.ph,amp:g.amp,v:6.283*g.hz*g.amp*Math.cos(T.ph)}; },do:()=>false,steer(){},busy:true,get doing(){ return down?60:61; },sigh:0,miss:0,going:{on:false,v:0,yaw:0,D:1},feet:[]};
}
