// The hand-written idle on two feet. Blue stands, yellow is upside down on top. Written as an animation, not physics, like the idle on four legs (idle.js), and it uses the same legs and the same tail moods.
// His brains never get him calm on two feet, so it doesn't wait for that. It takes over in the middle of a wobble: every part of him carries on at the speed it had and eases into the drawn pose (carry), while his feet step back in under him.
// Paws on the floor are pinned. His weight is what is steered: the rest of the body is placed so that his weight ends up there. So when yellow leans or kicks, blue makes up for it by himself.
import {makeLegs,mood,swing} from './idle.js';
export const MOVES2={shift2:'Weight on one foot',foot2:'One foot up',reach2:'Yellow stretches up',paddle2:'Yellow paddles',look2:'Yellow looks round',wobble2:'Nearly fell over!',wag2:'Wagging'}, FIRST=20;      // FIRST: where these names start in the list of everything he can be doing
export const NAMES2={[FIRST-1]:'Finding his balance',...Object.fromEntries(Object.values(MOVES2).map((n,i)=>[FIRST+i,n]))};
const OFTEN={shift2:3,foot2:2,reach2:2,paddle2:2.5,look2:2.5,wobble2:.5,wag2:1.5};      // how often he picks each by himself. The wobble is rare
const clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=x=>{ x=clamp(x,0,1); return x*x*x*(x*(6*x-15)+10); }, lerp=(a,b,k)=>a+(b-a)*k;
const mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e], about=(ax,t)=>{ const s=Math.sin(t/2); return [Math.cos(t/2),ax[0]*s,ax[1]*s,ax[2]*s]; }, inv=([w,x,y,z])=>[w,-x,-y,-z];
const turnOf=q=>{ if(q[0]<0) q=q.map(v=>-v); const n=Math.hypot(q[1],q[2],q[3]), k=n<1e-9?2:2*Math.atan2(n,q[0])/n; return [q[1]*k,q[2]*k,q[3]*k]; }, turned=r=>{ const n=Math.hypot(...r); return n<1e-9?[1,0,0,0]:about(r.map(v=>v/n),n); };
const PAD=.035, FALL=3.2;      // FALL: how fast he tips over, for his height. Speed divided by this is how far ahead of his weight a foot must land to catch him
const STAND={half:.155,z:.955,long:.655,hip:.26};      // half: each paw this far from the middle. z: how high his waist is. long: hip to paw with a soft knee. hip: how far his hips are below his waist
// Yellow's legs, in the air. rest: loosely folded, the way legs hang when he is upside down. long: stretched up with the toes pointed.
const REST={hipR:0,hipP:-.62,knee:.95,hock:-.35,ankle:0,toe:.05}, LONG={hipR:0,hipP:.05,knee:-.22,hock:.62,ankle:0,toe:.45};
const LEGJ=Object.keys(REST);

export function makeIdleTwo(api,{rand=Math.random,DT=.02}={}){
  const {M,hinges}=api, hq=Object.fromEntries(hinges.map(h=>[h.name,h.q])), byName=Object.fromEntries(hinges.map(h=>[h.name,h])), legs=makeLegs(M,api), total=Array.from(M.body_mass).reduce((a,b)=>a+b,0);
  const UPPER=hinges.filter(h=>!/^B(hip|knee|hock|ankle|toe)|tail/.test(h.name));      // the back and yellow's legs: drawn. Blue's legs follow from where his paws are
  const mid=P=>[0,1,2].map(a=>P.reduce((s,p)=>s+p[a],0)/4), com=p=>api.com(p).map(v=>v/total), print=(name,c,h)=>api.flatShape(name).map(([f,a])=>[c[0]+f*h[0]-a*h[1],c[1]+f*h[1]+a*h[0],PAD]);
  let q,t,e,n,yaw,feet,steps,c,z,zv,rel,spin,carry,tails,wag,doing,act,wait,last,seed,dip,miss,sigh,shown,drag,lean,calmT;

  // He is clearly falling: his weight is heading further away than a step could reach. Then it stays physics, so it never looks as if an invisible hand caught him.
  function falling(q,v){ const m=com(q), w=[m[0]+v[0]/FALL,m[1]+v[1]/FALL], [A,B]=['BL','BR'].map(l=>mid(legs.pads(q,l))), d=[B[0]-A[0],B[1]-A[1]], k=clamp(((w[0]-A[0])*d[0]+(w[1]-A[1])*d[1])/(d[0]**2+d[1]**2||1),0,1), up=1-2*(q[4]**2+q[5]**2); return Math.hypot(w[0]-A[0]-k*d[0],w[1]-A[1]-k*d[1])>.27||q[2]<.8||v[2]<-.6||up<.9; }

  function start(live,vel,moods=[{},{}]){ q=Array.from(live); const v=Array.from(vel), [w,x,y,k]=q.slice(3,7); t=0; seed=rand()*100; doing=FIRST-1; act=null; last=''; wait=9; dip=0; miss=0; sigh=0; wag=[0,0]; drag=[0,0]; lean=[0,0]; calmT=0;
    yaw=Math.atan2(2*(x*y+w*k),1-2*(y*y+k*k)); e=[Math.cos(yaw),Math.sin(yaw),0]; n=[-e[1],e[0],0];
    const m=com(q); c=[0,1].map(a=>({x:m[a],v:clamp(v[a],-1.1,1.1)})); rel=[m[0]-q[0],m[1]-q[1]]; z=q[2]; zv=clamp(v[2],-.6,.6);
    const R=[1-2*(y*y+k*k),2*(x*y-w*k),2*(x*k+w*y),2*(x*y+w*k),1-2*(x*x+k*k),2*(y*k-w*x),2*(x*k-w*y),2*(y*k+w*x),1-2*(x*x+y*y)], o=v.slice(3,6);      // MuJoCo gives his spin seen from himself
    spin={x:turnOf(mul(q.slice(3,7),inv(about([0,0,1],yaw)))),v:[0,1,2].map(r=>clamp(R[3*r]*o[0]+R[3*r+1]*o[1]+R[3*r+2]*o[2],-3,3))};
    carry=UPPER.map(h=>({h,x:null,v:clamp(v[h.q-1],-5,5)}));      // q has one number more than v, because of how it stores his turn
    feet=['BL','BR'].map((name,i)=>{ const P=legs.pads(q,name); return {name,i,side:i?-1:1,P:P.map(p=>[...p]),up:mid(P)[2]-PAD,flat:P.every(p=>p[2]-PAD<.006),down:false,go:null,bend:0}; }); for(const f of feet) f.down=f.flat;
    tails=['B','T'].map((k,i)=>({p:hq[k+'tailP'],y:hq[k+'tailY'],p0:clamp(q[hq[k+'tailP']],-.9,.9),off:q[hq[k+'tailP']]-clamp(q[hq[k+'tailP']],-.9,.9),v:clamp(v[hq[k+'tailP']-1],-6,6),now:0,...mood(moods[i],q[hq[k+'tailY']],rand)}));
    // First his feet. The loose one lands where his weight is heading, then the other comes in next to it. Both step, because his knees are bent backwards and can only swing forwards in the air.
    const to=heading(), loose=Math.abs(feet[0].up-feet[1].up)>.012?+(feet[1].up>feet[0].up):+(far(feet[1],to)>far(feet[0],to)); steps=[{i:loose,d:feet[loose].up>.03?.3:.34,catch:true},{i:1-loose,d:.36,beside:true,rest:.05}]; if(rand()<.6) steps.push({i:loose,d:.4,beside:true,rest:.35}); }
  const far=(f,p)=>Math.hypot(mid(f.P)[0]-p[0],mid(f.P)[1]-p[1]), heading=()=>c.map(o=>o.x+o.v/FALL);
  const between=()=>{ const [A,B]=feet.map(f=>mid(f.go?f.go.B:f.P)); return [(A[0]+B[0])/2,(A[1]+B[1])/2]; };
  const at=(f,p,out=0)=>[p[0]+n[0]*f.side*(STAND.half+out),p[1]+n[1]*f.side*(STAND.half+out)];

  // ---- one paw: up, over and down flat. From any shape it had, so a tipped paw straightens in the air.
  function lift(f,to,d,o={}){ const A=f.P.map(p=>[...p]), cA=mid(A), len=Math.hypot(to[0]-cA[0],to[1]-cA[1]); f.go={A,cA,fA:print(f.name,cA,e),B:print(f.name,to,e),to,t:0,d,high:o.high??.03+.14*Math.min(len,.4),hold:o.hold||0,toe:o.toe??.35}; f.down=false; }
  function fly(f){ const g=f.go; g.t+=DT; const rise=g.d*.45, T=g.d+g.hold, x=g.t, L=x<rise?ease(x/rise):x<rise+g.hold?1:1-ease((x-rise-g.hold)/(g.d-rise)), k=g.hold?ease((x-rise-g.hold*.8)/(g.d*.5+g.hold*.2)):ease(x/(g.d*.92)), back=1-ease(x/(g.d*.6)), droop=g.hold?g.toe*L+.05*Math.sin(5*x)*L:g.toe*Math.sin(Math.PI*Math.min(1,x/(T*.85))), tuck=g.hold?.05*L:0;
    const C=[0,1].map(a=>lerp(g.cA[a],g.to[a],k)-e[a]*tuck), zA=Math.max(0,g.cA[2]-PAD); f.P=api.flatShape(f.name).map(([u,s],i)=>{ const uu=u*Math.cos(droop), dz=-u*Math.sin(droop)+Math.abs(Math.sin(droop))*.0885; return [C[0]+uu*e[0]-s*e[1],C[1]+uu*e[1]+s*e[0],PAD+g.high*L+Math.max(0,dz)].map((p,j)=>p+(g.A[i][j]-(j<2?g.fA[i][j]:PAD))*back*(j===2&&zA>0?1:1)); });
    f.bend=ease(x/.16)*(1-ease((x-T+.22)/.2)); if(x>=T){ f.P=g.B; f.go=null; f.down=true; f.flat=true; f.bend=0; } }

  // ---- what he does now and then. Each move is a small function of time; when it returns true it is over.
  // pull: where his weight goes. over: added to the drawn pose of the back and yellow's legs (names as in the physics, without the letter for whose).
  const env=(x,a,hold,b)=>ease(x/a)*(1-ease((x-a-hold)/b));
  const both=(o,m)=>{ for(const s of 'LR') for(const j in m) o['T'+j+s]=(o['T'+j+s]||0)+m[j]; };
  const DO={
    shift2(a,o){ const T=3.4+a.r, k=env(a.t,.9,T-1.9,1); a.pull=[0,a.s*.7*STAND.half*k]; o.roll=a.s*.05*k; o.TwaistR=a.s*.05*k; o.z=-.006*k; return a.t>T; },
    foot2(a,o){ const f=feet[a.s>0?1:0], T=1.2+a.r, go=ease(a.t/.75); a.back??=0; if(a.up&&!f.go) a.back+=DT; const k=go*(1-ease(a.back/.9)); a.pull=[0,a.s*STAND.half*k]; o.roll=a.s*.035*k; o.TwaistR=-a.s*.07*k; for(const s of 'LR'){ o['ThipR'+s]=(s==='L'?1:-1)*.22*k; o['Tknee'+s]=-.2*k; } if(!a.up&&a.t>.7&&Math.abs(along(n)-a.s*STAND.half)<.03){ a.up=true; lift(f,mid(f.P),.9,{high:.13,hold:T,toe:.55}); } if(!a.up&&a.t>2.5) return true; return a.back>.9; },
    reach2(a,o){ for(const [i,s] of ['L','R'].entries()){ const k=env(a.t-(i?a.r*.3:.3-a.r*.3),1.1,1.3,1.2), shake=Math.max(0,env(a.t-1.1,.4,.6,.3))*(.014*Math.sin(43*a.t+i)); for(const j of LEGJ) o['T'+j+s]=(LONG[j]-REST[j])*k+(j==='hipP'||j==='knee'?shake:0); } const k=env(a.t,1.1,1.5,1.3); o.TbellyP=.05*k; o.TwaistP=.07*k; o.z=.012*k; sigh=.9*env(a.t,1.2,1,.9); a.pull=[-.012*k,0]; return a.t>4.1; },
    paddle2(a,o){ const T=4.6+2*a.r, k=env(a.t,.9,T-2,1.1), w=6.283*(.62+.25*a.r); for(const [i,s] of ['L','R'].entries()){ const p=w*a.t+Math.PI*i; o['ThipP'+s]=k*(.12+.42*Math.sin(p)); o['Tknee'+s]=k*(-.05+.42*Math.sin(p-1.1)); o['Thock'+s]=k*(.25*Math.sin(p-1.9)); o['Ttoe'+s]=k*.25*Math.sin(p-2.5); } o.TwaistR=.045*k*Math.sin(w*a.t); return a.t>T; },
    look2(a,o){ const k=env(a.t,.8,.9,.9), g=env(a.t-2,1,.9,1), f=k-g*(a.r>.35?1:0); o.TbellyR=a.s*.16*f; o.TwaistR=a.s*.23*f; o.TbellyP=.08*(k+g); o.TwaistP=.12*(k-.4*g); o.BwaistR=-a.s*.05*f; for(const s of 'LR'){ o['ThipP'+s]=.18*(k+g)*(s==='L'?1:.4); o['ThipR'+s]=-a.s*.12*f; } return a.t>5; },
    // He tips, yellow throws his legs out, a foot shoots out to catch him, and then he pulls himself together.
    wobble2(a,o){ const side=a.s, f=feet[side>0?0:1], x=a.t, tip=ease(x/.5)*(1-ease((x-.62)/.75)), fling=env(x-.22,.28,.25,1.1); a.pull=[.05*tip,side*(STAND.half+.04)*tip]; o.roll=-side*.10*tip; o.pitch=.05*tip; o.TbellyR=side*.13*fling; o.TwaistR=side*.2*fling; for(const s of 'LR'){ const out=s==='L'?1:-1; o['ThipR'+s]=out*.42*fling; o['ThipP'+s]=(s==='L'?.55:-.25)*side*fling; o['Tknee'+s]=-.55*fling; } o.z=-.03*env(x-.5,.2,.15,.8);
      if(!a.out&&x>.3){ a.out=true; a.home=mid(f.P); lift(f,[a.home[0]+n[0]*side*.17+e[0]*.06,a.home[1]+n[1]*side*.17+e[1]*.06],.3); } if(a.out&&!a.back&&x>2.1&&!f.go){ a.back=true; lift(f,a.home,.42); } return a.back&&!f.go&&x>3; },
    wag2(a){ const k=a.t<2.6; wag=k?(a.s>0?[1,.35]:[.35,1]):[0,0]; return a.t>3.2; } };
  const along=d=>{ const m=between(); return (c[0].x-m[0])*d[0]+(c[1].x-m[1])*d[1]; };
  function choose(m){ last=m; doing=FIRST+Object.keys(MOVES2).indexOf(m); act={m,t:0,s:rand()<.5?-1:1,r:rand()}; }

  function advance(){ t+=DT; const s=t+seed, o={}; let to=between(), pull=[0,0]; sigh=0;
    // his feet first
    if(steps.length&&!feet.some(f=>f.go)){ const p=steps[0]; p.rest=(p.rest||0)-DT; if(!(p.rest>0)){ steps.shift(); const f=feet[p.i], g=feet[1-p.i]; if(p.catch){ let h=heading(); const G=mid(g.P), w=((h[0]-G[0])*n[0]+(h[1]-G[1])*n[1])*f.side; if(w<STAND.half) h=h.map((v,a)=>v+n[a]*f.side*(STAND.half-w)*.8); lift(f,at(f,h),p.d,{high:.03}); } else { const G=mid(g.P), a=(rand()-.5)*.05; lift(f,[0,1].map(k=>G[k]+n[k]*f.side*(2*STAND.half+.02*rand())+e[k]*a),p.d); } } }
    if(!steps.length&&!feet.some(f=>f.go)&&doing===FIRST-1){ calmT+=DT; if(calmT>.5){ doing=0; wait=1.2+1.5*rand(); } }
    // then a move
    if(!doing&&(wait-=DT)<=0){ const ks=Object.keys(OFTEN).filter(k=>k!==last); let x=rand()*ks.reduce((a,k)=>a+OFTEN[k],0), i=0; while((x-=OFTEN[ks[i]])>0&&i<ks.length-1) i++; choose(ks[i]); }
    if(act){ act.t+=DT; const over=DO[act.m](act,o); pull=act.pull||pull; if(over){ act=null; doing=0; wait=1.6+3*rand(); } }
    // while a foot is in the air to be put right, his weight goes some way over the other one
    const air=feet.find(f=>f.go&&!act); if(air){ const g=mid(feet[1-air.i].P); to=to.map((v,a)=>lerp(v,g[a],.45)); }
    // Swaying. Slow drifting from foot to foot, and on top of it the small quick corrections of someone who has to work at it.
    const k=ease(t/2.5), slow=act&&act.pull?.25:1, sx=.011*Math.sin(.83*s)+.006*Math.sin(2.1*s+1), sy=slow*(.036*Math.sin(.41*s+2)+.02*Math.sin(.67*s))+.006*Math.sin(2.6*s+.5); to=to.map((v,a)=>v+e[a]*(sx*k+pull[0])+n[a]*(sy*k+pull[1]));
    const W=act?.m==='wobble2'?7:steps.length||air?4.6:4, was=c.map(o=>o.v); for(const [a,o] of c.entries()) for(let i=0;i<2;i++){ const h=DT/2; o.v+=h*(W*W*(to[a]-o.x)-2*W*o.v); o.x+=h*o.v; }
    const acc=[0,1].map(a=>(c[a].v-was[a])/DT), fwd=acc[0]*e[0]+acc[1]*e[1], sid=acc[0]*n[0]+acc[1]*n[1]; drag[0]+=(clamp(fwd,-3,3)-drag[0])*.12; drag[1]+=(clamp(sid,-3,3)-drag[1])*.12;      // yellow's legs and hips lag behind when blue moves under them
    // the drawn pose
    const pose={BbellyP:.012*Math.sin(.41*s),BwaistP:.03+.014*Math.sin(.37*s+1),BbellyR:0,BwaistR:.02*Math.sin(.41*s+2.3)*slow-.02*drag[1],TbellyP:.02*Math.sin(.33*s+2),TwaistP:.03*Math.sin(.47*s)-.03*drag[0],TbellyR:.02*Math.sin(.39*s+4),TwaistR:.03*Math.sin(.53*s+1)+.03*drag[1]};
    for(const [i,sd] of ['L','R'].entries()) for(const j of LEGJ) pose['T'+j+sd]=REST[j]+(j==='hipP'?.09*Math.sin(.57*s+2.1*i)-.07*drag[0]:j==='knee'?.12*Math.sin(.49*s+1.7*i+1)+.05*drag[0]:j==='hock'?.07*Math.sin(.71*s+i):j==='hipR'?(i?-1:1)*.07+.05*drag[1]:0);
    for(const j in o) if(j in pose) pose[j]+=o[j];
    for(const C of carry){ const h=C.h, g=pose[h.name]||0; if(C.x===null) C.x=q[h.q]-g; for(let i=0;i<2;i++){ const d=DT/2, w=4.6; C.v+=d*(-w*w*C.x-2*w*C.v); C.x+=d*C.v; } q[h.q]=clamp(g+C.x,h.lo,h.hi); }
    for(let a=0;a<3;a++) for(let i=0;i<2;i++){ const d=DT/2, w=5; spin.v[a]+=d*(-w*w*spin.x[a]-2*w*spin.v[a]); spin.x[a]+=d*spin.v[a]; }
    lean[0]+=((o.pitch||0)+.006*Math.sin(.53*s)-.012*drag[0]-lean[0])*.3; lean[1]+=((o.roll||0)-.35*sy*k-lean[1])*.3;
    const r=mul(turned(spin.x),mul(about([0,0,1],yaw),mul(about([0,1,0],lean[0]),about([1,0,0],lean[1])))), l=Math.hypot(...r); for(let i=0;i<4;i++) q[3+i]=r[i]/l;
    // his weight is over the spot when the waist is this far from it
    { const p=[...q]; const m=com(p); for(let a=0;a<2;a++){ rel[a]+=(m[a]-q[a]-rel[a])*(t<.05?1:.4); q[a]=c[a].x-rel[a]; } }
    // height: as tall as his legs allow with his paws where they are, and a little lower as his knees go soft
    { q[2]=z; let top=STAND.z-.018*ease(t/7)+.004*api.breath()+(o.z||0); for(const f of feet){ if(f.go&&f.go.hold) continue; const h=legs.hips(q,f.name).o, P=mid(f.go?f.go.B:f.P), d=Math.hypot(h[0]-P[0],h[1]-P[1]); top=Math.min(top,q[2]-h[2]+PAD+Math.sqrt(Math.max(.2,STAND.long**2-d*d))); } const w=act?.m==='wobble2'?9:t<1?6:5; for(let i=0;i<2;i++){ const d=DT/2; zv+=d*(w*w*(top-z)-2*w*zv); z+=d*zv; } }
    for(const f of feet) if(f.go) fly(f); else if(!f.flat&&!f.down) for(const p of f.P) p[2]=Math.max(PAD,p[2]-DT*.25);
    // the legs. If a planted paw can't be reached, he comes down until it can, so no paw is ever dragged
    dip*=.95; const before=['BL','BR'].flatMap(l=>LEGJ.map(j=>byName['B'+j+l[1]])).map(h=>[h,q[h.q]]);
    for(let i=0;i<5;i++){ q[2]=z+dip; for(const [h,v] of before) q[h.q]=v; let bad=0; for(const f of feet){ const P=legs.solve(q,f.name,f.P,14,true,0,0,f.bend); if(!f.go&&f.flat) { const a=mid(P), b=mid(f.P); bad=Math.max(bad,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])); } } miss=bad;      // the middle of the paw: its toes may turn a little, because no joint in the leg can turn it back
      if(bad<.004||i===4) break; dip=Math.max(-.12,dip-clamp(bad,.002,.006)); }
    for(const [h,v] of before) q[h.q]=v+clamp(q[h.q]-v,-.2,.2);
    // a paw in the air never dips through the floor: its knee folds a little more until it is clear
    for(const f of feet) if(f.go){ const K=byName['Bknee'+f.name[1]], H=byName['BhipP'+f.name[1]]; for(let i=0;i<12&&Math.min(...legs.pads(q,f.name).map(p=>p[2]))<PAD-.004;i++){ q[K.q]=clamp(q[K.q]+.05,K.lo,K.hi); q[H.q]=clamp(q[H.q]-.03,H.lo,H.hi); } }
    tails.forEach((T,i)=>{ T.now+=(wag[i]-T.now)*.05; const g=swing(T,t); T.ph+=6.283*DT*g.hz; for(let j=0;j<2;j++){ const d=DT/2, w=6; T.v+=d*(-w*w*T.off-2*w*T.v); T.off+=d*T.v; } const kk=ease(t/1.6); q[T.y]=g.amp*Math.sin(T.ph)+kk*.05*Math.sin(.31*s+i); q[T.p]=T.p0+T.off+kk*.05*Math.sin(.43*s+2*i)-.03*drag[0]*(i?1:-1); });
    return shown=[...q]; }

  return {start,advance,falling,tail(i){ const T=tails[i], g=swing(T,t); return {ph:T.ph,amp:g.amp,v:6.283*g.hz*g.amp*Math.cos(T.ph)}; },do(m){ if(!DO[m]||doing===FIRST-1||feet.some(f=>f.go)||act?.m==='wobble2'&&!act.back) return false; act=null; wag=[0,0]; choose(m); return true; },get busy(){ return doing===FIRST-1; },get doing(){ return doing; },get sigh(){ return sigh; },get miss(){ return miss; },get feet(){ return feet; },get dip(){ return dip; }};
}
