// Getting up from standing on four legs onto two, up on one knee. Drawn: his trained lift (knee.js) wobbled on his feet all the way up, and it is still what he uses out of a heap.
// Blue's front paw steps in under him, his other knee goes down, yellow's paws push off and swing up, he gathers himself, and then he pushes up with his legs and brings the back paw next to the front one.
// Paws on the floor are pinned. Walking on four he doesn't kneel: he comes up over his stepping paws (tumble.js, 'up').
import {makeLegs,mood,swing,tailState} from './idle.js';
import {BACK} from './four.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=x=>{ x=clamp(x,0,1); return x*x*x*(x*(6*x-15)+10); }, lerp=(a,b,k)=>a+(b-a)*k;
const mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e], about=(ax,t)=>{ const s=Math.sin(t/2); return [Math.cos(t/2),ax[0]*s,ax[1]*s,ax[2]*s]; }, inv=([w,x,y,z])=>[w,-x,-y,-z];
const turnOf=q=>{ if(q[0]<0) q=q.map(v=>-v); const n=Math.hypot(q[1],q[2],q[3]), k=n<1e-9?2:2*Math.atan2(n,q[0])/n; return [q[1]*k,q[2]*k,q[3]*k]; }, turned=r=>{ const n=Math.hypot(...r); return n<1e-9?[1,0,0,0]:about(r.map(v=>v/n),n); };
// a smooth line through [time, value] points that never overshoots them
const line=K=>{ const n=K.length, d=K.slice(1).map((k,i)=>(k[1]-K[i][1])/(k[0]-K[i][0])), m=K.map((_,i)=>i===0||i===n-1||d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i])); return t=>{ if(t<=K[0][0]) return K[0][1]; if(t>=K[n-1][0]) return K[n-1][1]; let i=0; while(t>K[i+1][0]) i++; const h=K[i+1][0]-K[i][0], u=(t-K[i][0])/h; return K[i][1]*(1+2*u)*(1-u)**2+K[i+1][1]*u*u*(3-2*u)+h*(m[i]*u*(1-u)**2-m[i+1]*u*u*(1-u)); }; };
const PAD=.035, LEGS=['BL','BR','TL','TR'], LEGJ=['hipR','hipP','knee','hock','ankle','toe'];
const UP={hipR:.07,hipP:-.6,knee:.85,hock:-.3,ankle:0,toe:.1};      // yellow's legs once they are up
export const NAMES5={61:'Up on one knee'};
const END=3.05;
export function makeSwitch(api,{DT=.02,rand=Math.random}={}){
  const {hinges,M}=api, legs=makeLegs(M,api), hq=Object.fromEntries(hinges.map(h=>[h.name,h.q])), by=Object.fromEntries(hinges.map(h=>[h.name,h])), SPINE=hinges.filter(h=>/belly|waist/.test(h.name)), JQ=Object.fromEntries(LEGS.map(l=>[l,LEGJ.map(j=>hq[l[0]+j+l[1]])]));
  const mid=P=>[0,1,2].map(a=>P.reduce((s,p)=>s+p[a],0)/4), print=(name,x,y)=>{ const c=[f[0]*x+n[0]*y,f[1]*x+n[1]*y]; return api.flatShape(name).map(([u,a])=>[c[0]+u*f[0]-a*f[1],c[1]+u*f[1]+a*f[0],PAD]); };
  let q,t,yaw,f,n,y0,X,Z,A,S,front,back,feet,tails,carry,last,miss;
  // his whole body without the legs, at time v. X and Z: the middle of his standing hips. A: how far he is tipped (90 degrees: level). S: how far his weight is to the side
  function pose(v,base){ const d=[...base], a=A(v), r=Array(M.nq).fill(0), R=about([0,1,0],a); for(let i=0;i<4;i++) r[3+i]=R[i]; const b=BACK*Math.sin(clamp(a,0,1.6))**.8; for(const h of SPINE) d[h.q]=r[h.q]=/P$/.test(h.name)?clamp(b,h.lo,h.hi):0; const h=legs.hips(r,'BL').o, x=X(v)-h[0], y=y0+S(v), W=mul(about([0,0,1],yaw),R); d[0]=f[0]*x+n[0]*y; d[1]=f[1]*x+n[1]*y; d[2]=Z(v)-h[2]; for(let i=0;i<4;i++) d[3+i]=W[i]; return d; }
  function start(live,before,moods){ q=Array.from(live); t=0; miss=0; last=[...q]; const b=legs.hips(q,'BL').o, d=legs.hips(q,'TL').o; yaw=Math.atan2(d[1]-b[1],d[0]-b[0]); f=[Math.cos(yaw),Math.sin(yaw)]; n=[-f[1],f[0]];
    const P=Object.fromEntries(LEGS.map(l=>[l,legs.pads(q,l)])), at=l=>{ const c=mid(P[l]); return [c[0]*f[0]+c[1]*f[1],c[0]*n[0]+c[1]*n[1]]; }, L=at('BL'), R=at('BR'), near=Math.abs(L[0]-R[0])<.03?rand()<.5:L[0]>R[0]; front=near?'BL':'BR'; back=near?'BR':'BL'; y0=(L[1]+R[1])/2;
    const rear=at(back)[0], knee=rear+.27, fx=knee+.21, side=front==='BL'?1:-1, x0=b[0]*f[0]+b[1]*f[1];
    X=line([[0,x0],[.8,knee+.01],[1.55,knee+.03],[1.9,knee+.05],[2.45,fx-.05],[2.8,fx-.015],[END,fx-.015]]); Z=line([[0,b[2]],[.8,.435],[1.55,.415],[1.85,.395],[2.2,.52],[2.62,.765],[2.82,.785],[END,.772]]);
    A=line([[0,1.57],[.55,1.45],[1,.95],[1.5,.10],[1.85,.20],[2.3,.17],[2.75,-.02],[END,0]]); S=line([[0,0],[.35,-side*.02],[.9,0],[1.6,side*.015],[2.1,side*.06],[2.4,side*.06],[2.85,0]]);
    const spot=l=>print(l,fx,y0+(l==='BL'?1:-1)*.15);
    feet=LEGS.map(l=>({l,P:P[l].map(p=>[...p]),free:0,on:true,step:l===front?{t:.1,d:.5,high:.09,to:spot(l)}:l===back?{t:2.22,d:.46,high:.07,to:spot(l)}:null,off:l[0]==='T'?(l[1]===front[1]?.86:.72):null}));
    tails=['B','T'].map((k,i)=>({p:hq[k+'tailP'],y:hq[k+'tailY'],p0:moods[i].p0??clamp(q[hq[k+'tailP']],-.9,.9),x:q[hq[k+'tailP']]-(moods[i].p0??clamp(q[hq[k+'tailP']],-.9,.9)),v:0,now:0,...mood(moods[i],q[hq[k+'tailY']],rand)}));
    // what is different between how he is and where this begins fades out, his speed with it
    const g=pose(0,q), p=before||q, diff=(a,c)=>[a[0]-c[0],a[1]-c[1],a[2]-c[2],...turnOf(mul(a.slice(3,7),inv(c.slice(3,7)))),...SPINE.map(h=>a[h.q]-c[h.q])], now=diff(q,g), was=diff(p,g); carry=now.map((x,i)=>({x,v:clamp((x-was[i])/DT,-1.5,1.5)})); }
  function advance(){ t+=DT; const was=q, d=pose(t,q), W=6; for(const c of carry){ const x=(c.x+(c.v+W*c.x)*DT)*Math.exp(-W*DT); c.v=(x-c.x)/DT; c.x=x; } for(let i=0;i<3;i++) d[i]+=carry[i].x; const r=mul(turned(carry.slice(3,6).map(c=>c.x)),d.slice(3,7)), l=Math.hypot(...r); for(let i=0;i<4;i++) d[3+i]=r[i]/l; SPINE.forEach((h,i)=>{ d[h.q]=clamp(d[h.q]+carry[6+i].x,h.lo,h.hi); }); q=d; miss=0;
    for(const o of feet){ const js=JQ[o.l], before=js.map(j=>was[j]);
      if(o.off&&t>=o.off&&!o.from){ o.on=false; o.from=before; }
      if(!o.on){ // yellow's legs: pushed off, and up
        const u=(t-o.off)/.85, k=ease(u), m=LEGJ.map((j,i)=>i?UP[j]:(o.l[1]==='R'?1:-1)*UP[j]), fold=Math.sin(Math.PI*clamp(u,0,1)); js.forEach((j,i)=>{ q[j]=lerp(o.from[i],m[i],k)+fold*[0,-.2,.45,-.1,0,0][i]; }); }
      else{ const s=o.step, x=s?(t-s.t)/s.d:-1; let bend=0;
        if(s&&x>=0){ if(!s.A){ s.A=legs.pads(q0(js,before),o.l).map(p=>[...p]); s.free=o.free; } const k=ease(x), L=Math.sin(Math.PI*clamp(x,0,1))**1.3; o.P=s.A.map((p,i)=>p.map((v,c)=>lerp(v,s.to[i][c],k)+(c===2?s.high*L:0))); o.free=s.free*(1-ease(x/.5)); bend=.4*(1-ease((x-.6)/.4)); if(x>=1){ o.P=s.to; o.step=null; } }
        else if(o.l===back&&s) o.free=.97*ease((t-.3)/.5);      // the heel comes up and the knee goes down
        else if(o.off) o.free=.8*ease((t-o.off+.35)/.35);
        const Y=legs.solve(q,o.l,o.P,16,true,o.free,0,bend); js.forEach((j,i)=>{ q[j]=before[i]+clamp(q[j]-before[i],-.3,.3); }); if(!(x>=0&&x<1)){ const e=o.free>.02?[0,1].map(k=>(Y[2][k]+Y[3][k]-o.P[2][k]-o.P[3][k])/2):[0,1].map(k=>mid(Y)[k]-mid(o.P)[k]); miss=Math.max(miss,Math.hypot(...e)); } } }
    tails.forEach((T,i)=>{ const g=swing(T,t); T.ph+=6.283*DT*g.hz; const pull=clamp((A(t)-A(t-DT))/DT*.16,-.5,.5)*(i?-1:1); T.v+=DT*(70*(pull-T.x)-9*T.v); T.x+=DT*T.v; q[T.y]=g.amp*Math.sin(T.ph); q[T.p]=clamp(T.p0+T.x,-1.6,1.6); });
    last=was; return [...q]; }
  const q0=(js,v)=>{ const p=[...q]; js.forEach((j,i)=>{ p[j]=v[i]; }); return p; };
  return {start,advance,get last(){ return last; },get done(){ return t>=END-1e-9; },kind:'kneel',onYellow:false,running:false,fast:false,v:0,get face(){ return yaw; },tail(i){ return tailState(tails[i],t); },do:()=>false,steer(){},halt(){},busy:true,doing:61,sigh:0,get miss(){ return miss; },going:{on:false,v:0,yaw:0,D:1},feet:[]};
}
