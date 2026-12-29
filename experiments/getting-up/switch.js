// Getting up from four legs onto two. He steps into the pose where the lift begins (drawn, here), then the trained lift does the rest with his own muscles (knee.js: one paw forward, the other knee down, push). Coming down is in tumble.js.
import {makeLegs,mood,swing} from './idle.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=x=>{ x=clamp(x,0,1); return x*x*x*(x*(6*x-15)+10); }, lerp=(a,b,k)=>a+(b-a)*k, mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e];
const slerp=(a,b,k)=>{ let d=a.reduce((s,v,i)=>s+v*b[i],0); if(d<0){ b=b.map(v=>-v); d=-d; } const t=Math.acos(Math.min(1,d)), s=Math.sin(t), [x,y]=s<1e-5?[1-k,k]:[Math.sin((1-k)*t)/s,Math.sin(k*t)/s], r=a.map((v,i)=>x*v+y*b[i]), l=Math.hypot(...r); return r.map(v=>v/l); };
export const HOLD=[-.6,-.2];      // how high blue's and yellow's tails are held on the way up. Measured: with these he made it every time
export const NAMES5={61:'Getting ready to push himself up'};
export function makeSwitch(api,ref,{DT=.02,rand=Math.random}={}){
  const {hinges,M}=api, legs=makeLegs(M,api), hq=Object.fromEntries(hinges.map(h=>[h.name,h.q])), body=hinges.filter(h=>!/tail/.test(h.name)), {Q,N}=ref, mid=P=>[0,1,2].map(a=>P.reduce((s,p)=>s+p[a],0)/P.length);
  const pose=k=>{ const i=Math.min(Math.floor(k),N-1), f=k-i, a=Array.from(Q.subarray(43*i,43*i+43)), b=Array.from(Q.subarray(43*i+43,43*i+86)), q=a.map((v,j)=>lerp(v,b[j],f)), r=slerp(a.slice(3,7),b.slice(3,7),f); for(let j=0;j<4;j++) q[3+j]=r[j]; return q; };
  let q0,q,t,turn,c,s,off,feet,tails,goal;
  const place=p=>{ const o=[...p]; o[0]=c*p[0]-s*p[1]+off[0]; o[1]=s*p[0]+c*p[1]+off[1]; const r=mul([Math.cos(turn/2),0,0,Math.sin(turn/2)],p.slice(3,7)); for(let i=0;i<4;i++) o[3+i]=r[i]; return o; };
  // which way he lies, from yellow's end to blue's
  const way=p=>{ const a=legs.hips(p,'BL').o, b=legs.hips(p,'TL').o; return Math.atan2(a[1]-b[1],a[0]-b[0]); };
  function start(live,moods){ q0=Array.from(live); q=[...q0]; t=0; const e=pose(0), use=['BL','BR','TL','TR']; turn=way(q0)-way(e); c=Math.cos(turn); s=Math.sin(turn); off=[0,0]; const a=mid(use.map(l=>mid(legs.pads(q0,l)))), b=mid(use.map(l=>mid(legs.pads(place(e),l)))); off=[a[0]-b[0],a[1]-b[1]]; goal=place(e);
    // two paws at a time, opposite corners
    const when={BL:[.05,.34],TR:[.05,.34],BR:[.42,.34],TL:[.42,.34]}; feet=use.map(l=>({name:l,A:legs.pads(q0,l).map(p=>[...p]),B:legs.pads(goal,l).map(p=>[...p]),at:when[l]}));
    tails=['B','T'].map((n,i)=>({p:hq[n+'tailP'],y:hq[n+'tailY'],p0:q0[hq[n+'tailP']],now:0,...mood(moods[i],q0[hq[n+'tailY']],rand)})); }
  const STEP=.88;
  // returns the pose, until done
  function advance(){ t+=DT; const u=ease(t/STEP), was=q; q=q0.map((v,i)=>lerp(v,goal[i],u)); const r=slerp(q0.slice(3,7),goal.slice(3,7),u); for(let i=0;i<4;i++) q[3+i]=r[i]; const soft=[...q];
      for(const f of feet){ const js=['hipR','hipP','knee','hock','ankle','toe'].map(j=>hq[f.name[0]+j+f.name[1]]), x=clamp((t-f.at[0])/f.at[1],0,1), P=f.A.map((p,i)=>p.map((v,a)=>lerp(v,f.B[i][a],ease(x))+(a===2?.07*Math.sin(Math.PI*x)**1.5:0))); js.forEach(j=>{ q[j]=was[j]; }); legs.solve(q,f.name,P,16,true); const w=ease((t-STEP+.2)/.2); js.forEach(j=>{ q[j]=lerp(was[j]+clamp(q[j]-was[j],-.3,.3),soft[j],w); }); }
    tails.forEach((T,i)=>{ const calm=1-ease(t/STEP), g=swing(T,t); T.ph+=6.283*DT*g.hz; q[T.y]=calm*g.amp*Math.sin(T.ph); q[T.p]=lerp(T.p0,HOLD[i],ease(t/STEP)); }); return [...q]; }
  return {start,advance,get done(){ return t>=STEP-1e-9; },tail(i){ const T=tails[i], g=swing(T,t); return {ph:T.ph,amp:g.amp,v:6.283*g.hz*g.amp*Math.cos(T.ph)}; },do:()=>false,steer(){},busy:true,doing:61,sigh:0,miss:0,going:{on:false,v:0,yaw:0,D:1},feet:[]};
}
