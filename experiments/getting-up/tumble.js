// Going over: walkovers and handsprings, and tipping forwards onto four legs. Drawn, like the gaits.
// All of it is one movement, a wheel. He turns end over end, and whichever half is underneath stands on its paws. Everything follows from how far he has turned (at, in radians):
// upright on blue, level with all four paws down, upright on yellow, level again. Tipping towards his belly he gets there belly down; tipping the other way it is a bridge, belly up.
// Backwards he does a little hop (HOP), so for a moment no paw is on the floor. Slow: one pair of paws lands before the other leaves (a walkover). Fast: he pushes off and flies in between (a handspring). On two feet the fast one has half a twist in the air, so he lands facing the way he runs.
import {makeLegs,mood,swing,tailState} from './idle.js';
import {OUT,SIDE,BACK} from './four.js';
const clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=x=>{ x=clamp(x,0,1); return x*x*x*(x*(6*x-15)+10); }, lerp=(a,b,k)=>a+(b-a)*k, PI=Math.PI, Q=PI/2;
const mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e], about=(ax,t)=>{ const s=Math.sin(t/2); return [Math.cos(t/2),ax[0]*s,ax[1]*s,ax[2]*s]; }, inv=([w,x,y,z])=>[w,-x,-y,-z];
const turnOf=q=>{ if(q[0]<0) q=q.map(v=>-v); const n=Math.hypot(q[1],q[2],q[3]), k=n<1e-9?2:2*Math.atan2(n,q[0])/n; return [q[1]*k,q[2]*k,q[3]*k]; }, turned=r=>{ const n=Math.hypot(...r); return n<1e-9?[1,0,0,0]:about(r.map(v=>v/n),n); };
// The legs on top after a landing: when his body stops turning, they swing on (drive), and come back like a pendulum (w, damp)
const WHIP={drive:1.1,w:6,damp:.5};
const PAD=.035, LEGS=['BL','BR','TL','TR'], LEGJ=['hipR','hipP','knee','hock','ankle','toe'], G=9.81;
export const NAMES6={65:'Flipping forwards',66:'Backflip!',69:'Flipping backwards',67:'Handspring!',68:'Coming down onto four legs',70:'Coming up onto two feet'};
// speed: how fast he goes round, radians a second. fly: seconds in the air. off: how far he has tipped when he pushes off. far: metres a second in the air
const SLOW={two:2.7,four:2.9}, FAST={two:{speed:5.4,fly:.30,off:.85,far:2.0},four:{speed:5.2,fly:.27,off:.95,far:2.3}};
// The hop: a crouch, a short jump, and over in the air. squat: how deep he crouches first, and for how long
const HOP={two:{speed:5,fly:.32,off:.72,far:.5,squat:[.085,.52]},four:{speed:4.6,fly:.28,off:.85,far:.6,squat:[.03,.4]}};
const HIGH={stand:.775,four:.585,bridge:.60}, ARCH=.40;      // how high his standing hips are, and how far each joint of his back bends in the bridge
const UP={hipR:.07,hipP:-.5,knee:.55,hock:-.05,ankle:0,toe:.2};      // the legs that swing over the top

// Both halves of him are the same: turned half round about the way his belly faces, yellow is where blue was. So everything made for standing on blue works on yellow too. This swaps their places in a list of angles (or speeds, off: 1).
export function makeSwap(hinges){ const at=Object.fromEntries(hinges.map(h=>[h.name,h.q])), pair=hinges.map(h=>{ const n=h.name, o=(n[0]==='B'?'T':'B')+(/[a-z][LR]$|[RP][LR]$/.test(n)&&!/^.(belly|waist|tail)/.test(n)?n.slice(1,-1)+(n.endsWith('L')?'R':'L'):n.slice(1)); return [h.q,at[o],/tailY/.test(n)?-1:1]; });
  return (q,off=0)=>{ const o=Array.from(q); for(const [a,b,s] of pair) o[a-off]=s*q[b-off]; if(off){ o[4]=-q[4]; o[5]=-q[5]; } else { const r=mul(q.slice(3,7),[0,1,0,0]); for(let i=0;i<4;i++) o[3+i]=r[i]; } return o; }; }

export function makeTumble(api,{rand=Math.random,DT=.02}={}){
  const {M,hinges}=api, legs=makeLegs(M,api), hq=Object.fromEntries(hinges.map(h=>[h.name,h.q])), by=Object.fromEntries(hinges.map(h=>[h.name,h])), SPINE=hinges.filter(h=>/belly|waist/.test(h.name)), mid=P=>[0,1,2].map(a=>P.reduce((s,p)=>s+p[a],0)/4), print=(name,c,h)=>api.flatShape(name).map(([f,a])=>[c[0]+f*h[0]-a*h[1],c[1]+f*h[1]+a*h[0],PAD]);
  let glide=null,brisk=false,vin=0,out=0,push=0,q,t,kind,s,fast,hop,yaw,f,n,o0,y0,p0,p,rate,total,S0,feet,tails,carry,seed,wait,vel,last,lastO,miss,air,F,running,quickIn,whip;
  // ---- the wheel. tilt: -90 degrees (bridge) to 90 (belly down on four), 0 upright. Gives where his middle is, seen from the paws he stands on: ahead (towards his belly) and up
  const bend=a=>a>=0?BACK*Math.sin(a):-ARCH*Math.sin(a);
  const body=a=>{ const u=Math.abs(a)/Q, z=lerp(HIGH.stand,a>0?HIGH.four:HIGH.bridge,Math.sin(a)**2), x=Math.sign(a)*((a>0?OUT:.12)*u+.26*u*u*(u-1)), r=Array(M.nq).fill(0), R=about([0,1,0],a); for(let i=0;i<4;i++) r[3+i]=R[i]; for(const h of SPINE) if(/P$/.test(h.name)) r[h.q]=bend(a); const h=legs.hips(r,'BL').o; return [x-h[0]+lead(a),z-h[2]]; };
  const lead=a=>-.03*Math.cos(a);      // upright, his weight is a little in front of or behind his middle because of the tails
  // which half stands, how far it is tipped, and which way it faces, when he has turned p
  const stand=v=>Math.round((v-S0)/PI), twisted=k=>fast&&kind==='two'&&k%2!==0, tilt=(v,k)=>{ const d=s*(v-S0-k*PI); return k%2===0||twisted(k)?d:-d; }, face=k=>k%2===0||twisted(k)?1:-1;
  let O=[];      // where the paws of each stand are, along the way he faces at the start
  const cut=v=>{ if(!F) return null; const k=Math.floor((v-S0)/PI), j=S0+k*PI+Q; if(!flies(k)) return null; return {k,j,a:j-Q+F.off,b:j-Q+F.off+F.speed*F.fly}; }, flies=k=>kind==='two'?k===0||hop&&k>=0:k%2===0&&k>=0;
  function origin(k){ if(k<=0) return o0; if(O[k]!==undefined) return O[k]; const a=origin(k-1), g=face(k-1); if(F&&flies(k-1)){ const c=cut(S0+(k-1)*PI+.01), A=body(tilt(c.a,k-1)), B=body(tilt(c.b,k)); return O[k]=a+g*A[0]+s*F.far*F.fly-face(k)*B[0]; } return O[k]=a+g*2*body(g*s*Q)[0]; }
  const along=(v,k)=>{ const [x,z]=body(clamp(tilt(v,k),-Q-.3,Q+.3)); return [origin(k)+face(k)*x,z]; };
  // the path of his middle: over the paws he stands on, and in the air the way anything thrown goes. TAU: he crouches into the push and sinks into the landing over this many seconds
  const soon=v=>{ const c=cut(v); return c&&c.j<total?c:null; };      // the jump he is near, if he is really going to make it
  const TAU=.17, MEET=.3;
  function path(v,r){ const c=soon(v); if(c){ const {a,b,k}=c, A=along(a,k), B=along(b,k+1), e=.01, up0=(B[1]-A[1])/F.fly+G*F.fly/2, vA=along(a-e,k).map((x,i)=>(A[i]-x)/e*r), vB=along(b+e,k+1).map((x,i)=>(x-B[i])/e*r), fx=s*F.far;
      if(v>a&&v<b){ const T=(v-a)/(b-a)*F.fly; return [A[0]+fx*T,A[1]+up0*T-G*T*T/2]; }
      if(v<=a){ const w=1-(a-v)/r/TAU, X=along(v,k); if(w>0){ const m=(w**3-w**2)*TAU; X[0]+=m*(fx-vA[0]); X[1]+=m*(up0-vA[1]); } return X; }
      const w=(v-b)/r/TAU, X=along(v,k+1); if(w<1){ const m=(w**3-2*w**2+w)*TAU; X[0]+=m*(fx-vB[0]); X[1]+=m*(up0-G*F.fly-vB[1]); } return X; }
    // with all his paws down his weight moves over from one pair to the other
    const j=S0+Math.floor((v-S0)/PI)*PI+Q, k=Math.round((j-Q-S0)/PI); if(Math.abs(v-j)<MEET&&k>=0&&j<total-.01){ const w=ease((v-j)/(2*MEET)+.5), A=along(v,k), B=along(v,k+1); return [lerp(A[0],B[0],w),lerp(A[1],B[1],w)]; }
    return along(v,stand(v)); }
  const twist=v=>{ if(!fast||kind!=='two') return 0; const c=cut(S0+.01); return PI*ease((v-c.a+.25)/(c.b-c.a+.3)); };
  // his whole body, without the legs, when he has turned v
  function pose(v,r,base){ const d=[...base], k=stand(v), [x,z]=path(v,r), R=mul(about([0,0,1],yaw),mul(about([0,1,0],s*(v-S0)),about([0,0,1],twist(v)))); d[0]=f[0]*x+n[0]*y0; d[1]=f[1]*x+n[1]*y0; d[2]=z; for(let i=0;i<4;i++) d[3+i]=R[i]; const c=soon(v); let b; if(c&&v>c.a&&v<c.b){ b=lerp(bend(tilt(c.a,c.k)),bend(tilt(c.b,c.k+1)),ease((v-c.a)/(c.b-c.a))); } else b=bend(clamp(tilt(v,k),-Q,Q)); for(const h of SPINE) d[h.q]=/P$/.test(h.name)?clamp(b,h.lo,h.hi):0; return d; }

  // ---- the legs. Each half has stands: it lands before one and leaves after it. first: that leg of the pair goes first
  const half=l=>l[0]==='B'?0:1, FEW=.11, first=l=>(l[1]==='L')===(seed>.5);
  const lands=(l,k)=>{ if(F&&flies(k-1)) return cut(S0+(k-1)*PI+.01).b+(first(l)?-.02:.22); return S0+k*PI-Q-(first(l)?FEW:.03); }, leaves=(l,k)=>{ if(last_(k)) return 1e9; if(F&&flies(k)) return cut(S0+k*PI+.01).a+(first(l)?-.22:0); return S0+k*PI+Q+(first(l)?.05:.2); };
  const last_=k=>S0+k*PI+Q+.01>total;      // he ends on these paws
  // the spot for a paw at stand k
  const spot=(l,k)=>{ const g=face(k), side=(l[1]==='L'?1:-1)*(twisted(k)?-1:1)*(kind==='two'?.15:SIDE), x=origin(k); return print(l,[f[0]*x+n[0]*(y0+side),f[1]*x+n[1]*(y0+side)],[f[0]*g,f[1]*g]); };
  const JQ=Object.fromEntries(LEGS.map(l=>[l,LEGJ.map(j=>hq[l[0]+j+l[1]])]));
  const upPose=l=>LEGJ.map(j=>UP[j]+(j==='hipP'?(first(l)?-1:1)*.38*(running||kind==='four'?1:.6):0)).map((v,i)=>i?v:v*((l[1]==='R')===(l[0]==='T')?1:-1));
  function nextStand(l,v){ for(let k=Math.max(0,Math.floor((v-S0)/PI)-1);k<40;k++) if((k%2)===half(l)&&lands(l,k)>v+1e-6) return lands(l,k)<total?k:null; return null; }
  function plan(o,v){ o.from=JQ[o.l].map(j=>q[j]); o.p1=v; o.k=nextStand(o.l,v); o.to=null; if(o.k!==null){ o.p2=lands(o.l,o.k); const d=pose(o.p2,rate||SPEED(),q), g=upPose(o.l); JQ[o.l].forEach((j,i)=>{ d[j]=g[i]; }); o.P=spot(o.l,o.k); legs.solve(d,o.l,o.P,90); o.to=JQ[o.l].map(j=>d[j]); } else o.p2=o.p1+Math.max(.9,total-o.p1); folds(o); }
  // a leg in the air, when he has turned v: from how it left, over the top, to how it lands. The knee folds on the way up and on the way down (o.fold), just enough to keep the paw clear of the floor
  function swinging(o,v){ const w=clamp((v-o.p1)/(o.p2-o.p1||1),0,1), A=1-ease(w/.55), B=o.to?ease((w-.4)/.6):0, m=upPose(o.l), fold=o.fold[0]*Math.sin(PI*clamp(w/.5,0,1)**.7)+(o.to?o.fold[1]*Math.sin(PI*clamp((w-.45)/.55,0,1)**1.4):0); return LEGJ.map((j,i)=>{ const h=by[o.l[0]+j+o.l[1]]; return clamp(lerp(lerp(m[i],o.from[i],A),o.to?o.to[i]:m[i],B)+fold*FOLD[i],h.lo,h.hi); }); }
  const FOLD=[0,-.45,1,-.2,0,0];
  function folds(o){ o.fold=[0,0]; const N=24, at=Array.from({length:N},(_,i)=>pose(lerp(o.p1,o.p2,(i+.5)/N),SPEED(),q)); for(const side of [0,1]){ if(side&&!o.to) break; let best=null; for(const f of [0,.2,.4,.6,.8,1,1.25,1.5]){ o.fold[side]=f; let low=0; for(let i=side?N/2:0;i<(side?N:N/2);i++){ const v=lerp(o.p1,o.p2,(i+.5)/N), d=at[i]; swinging(o,v).forEach((x,k)=>{ d[JQ[o.l][k]]=x; }); low=Math.min(low,Math.min(...legs.pads(d,o.l).map(P=>P[2]))-PAD); } const score=Math.max(0,-low-.004)+.004*f; if(!best||score<best[0]) best=[score,f]; } o.fold[side]=best[1]; } }
  const SPEED=()=>F?F.speed:SLOW[kind]*(quickIn||1);

  // live: how he is now. how: {kind:'two'|'four'|'down', s: 1 towards his belly or -1, fast}. down: which paws are on the floor. before: how he was a moment ago, for his speed
  function start(live,before,moods,how){ q=Array.from(live); kind=how.kind==='down'?'two':how.kind==='up'?'four':how.kind; s=how.s; fast=!!how.fast; hop=!fast&&how.kind!=='down'&&how.kind!=='up'&&!!how.back; F=fast?FAST[kind]:hop?HOP[kind]:null; vin=how.v||0; out=how.out||0; brisk=!!how.moving;
    // Going fast he keeps his speed: the leap gets longer. On two feet, out of a walk it is only a small one
    if(fast&&kind==='two'){ const k=clamp((vin-.6)/1,0,1), fly=lerp(.25,.31,k); F={...F,fly,off:Q-F.speed*fly/2+.09,far:clamp(1.7*vin-.6,.35,2.6)}; } if(fast&&kind==='four') F={...F,fly:.33,off:Q-F.speed*.33/2,far:clamp(3*vin-2.2,1.5,3.6)}; O=[]; t=0; seed=rand(); miss=0; running=how.v>.3; vel=0; whip={x:0,v:0,lag:0}; quickIn=how.kind==='down'?1.1+.35*clamp((how.v||0)-.5,0,1.2):how.kind==='up'?.86:kind==='four'?1+.75*clamp((vin-.6)/.7,0,1):1;
    const planted=how.down.filter(l=>l[0]==='B'||kind==='four'), P=Object.fromEntries(LEGS.map(l=>[l,legs.pads(q,l)])), mine=planted.filter(l=>l[0]==='B'), use=mine.length?mine:['BL','BR'], c=[0,1].map(a=>use.reduce((m,l)=>m+mid(P[l])[a],0)/use.length);
    if(kind==='four'){ const b=legs.hips(q,'BL').o, d=legs.hips(q,'TL').o; yaw=Math.atan2(d[1]-b[1],d[0]-b[0]); } else { const [w,x,y,z]=q.slice(3,7); yaw=Math.atan2(2*(x*y+w*z),1-2*(y*y+z*z)); }
    f=[Math.cos(yaw),Math.sin(yaw)]; n=[-f[1],f[0]]; o0=c[0]*f[0]+c[1]*f[1]; y0=use.length>1?c[0]*n[0]+c[1]*n[1]:lerp(q[0]*n[0]+q[1]*n[1],c[0]*n[0]+c[1]*n[1],.3);
    S0=kind==='four'?Q:0; p=0; total=how.kind==='down'||how.kind==='up'?Q:kind==='four'?2*PI:PI; rate=0; wait=how.v>.3?0:how.moving?.14:hop?.3:.16; air=how.kind;
    feet=LEGS.map(l=>{ const o={l,on:planted.includes(l),P:P[l].map(v=>[...v]),bend:0}; return o; });
    tails=['B','T'].map((k,i)=>({p:hq[k+'tailP'],y:hq[k+'tailY'],p0:moods[i].p0??clamp(q[hq[k+'tailP']],-.9,.9),x:q[hq[k+'tailP']]-(moods[i].p0??clamp(q[hq[k+'tailP']],-.9,.9)),v:0,now:0,...mood(moods[i],q[hq[k+'tailY']],rand)}));
    rate=running?SPEED()*.55:0; for(const o of feet) if(!o.on){ if(o.l[0]==='B'&&!(fast&&kind==='two')){ o.k=0; o.A=o.P; o.P=spot(o.l,0); o.step=.2; o.at=0; } else plan(o,0); }      // the other paw he stands on, if it was still in the air, finishes its step first
    else o.k=half(o.l)?-1:0;
    // Coming up out of a walk: his standing paws keep stepping, so they are under him again when he is upright. glide: how far he gets meanwhile, from the speed he has to a walk
    glide=null; if(air==='up'){ const g=clamp(.35+.35*how.v,.45,.95), T=.92; glide={T,g,v0:Math.min(how.v,1.6),v1:.45}; const B=feet.filter(o=>o.l[0]==='B'), at=o=>mid(o.P)[0]*f[0]+mid(o.P)[1]*f[1], one=B.find(o=>!o.on)||(at(B[0])<at(B[1])?B[0]:B[1]), two=B.find(o=>o!==one), to=(o,x)=>spot(o.l,0).map(v=>[v[0]+f[0]*x,v[1]+f[1]*x,v[2]]); for(const o of B){ o.step=0; o.on=true; o.k=0; o.A=null; o.P=P[o.l].map(v=>[...v]); } one.walk=[{t:0,d:.28,to:to(one,g*.5)},{t:.56,d:.28,to:to(one,g)}]; two.walk=[{t:.28,d:.28,to:to(two,g*.97)}]; }
    // what is different between how he is and where this begins fades out, his speed with it
    const g=pose(0,SPEED(),q), g1=pose(rate*DT,SPEED(),q), b=before||q, diff=(a,c)=>[a[0]-c[0],a[1]-c[1],a[2]-c[2],...turnOf(mul(a.slice(3,7),inv(c.slice(3,7)))),...SPINE.map(h=>a[h.q]-c[h.q])], now=diff(q,g), was=diff(b,pose(0,SPEED(),q)), go=diff(g1,g); if(glide){ go[0]+=f[0]*glide.v0*DT; go[1]+=f[1]*glide.v0*DT; }
    carry=now.map((x,i)=>({x,v:clamp((x-was[i]-go[i])/DT,-2.6,2.6)})); last=[...q]; lastO=null;
    push=0; if(out>.3){ const e=.01, z=total-STOP(), A=path(z-e,SPEED())[0], B=path(z,SPEED())[0], r1=Math.sqrt(2*(F?20:9)*STOP()); push=clamp(s*out-(B-A)/e*Math.min(r1,SPEED()),-3,3); } }

  const STOP=()=>kind==='two'?.2:.1;      // STOP: how much of the turn is left when he runs on
  function advance(){ t+=DT; wait-=DT; const R=SPEED(), rem=total-p, u=Math.abs(tilt(clamp(p,0,total),stand(p)))/Q, want=wait>0?0:R*(F?1:lerp(.8,1.12,u)), brake=Math.sqrt(2*(F?20:9)*Math.max(0,rem))+.06; const r0=rate; rate+=clamp(want-rate,-60*DT,(fast?42:hop?32:11)*DT); rate=Math.min(rate,brake);
    if(kind==='two'&&air!=='down'&&air!=='up'&&total-p<Q-.2){ const k=stand(total-.01), side=s*face(k); whip.v+=side*Math.max(0,r0-rate)*WHIP.drive; for(let i=0;i<2;i++){ const h=DT/2; whip.v-=h*(WHIP.w**2*whip.x+2*WHIP.damp*WHIP.w*whip.v); whip.x+=h*whip.v; } whip.lag+=(whip.x-whip.lag)*.25; } p=Math.min(total,p+rate*DT);
    const was=[...q], d=pose(p,R,q); const W=running||brisk?11:8.5; for(const c of carry){ const h=(c.v+W*c.x)*Math.exp(-W*DT); const x=(c.x+(c.v+W*c.x)*DT)*Math.exp(-W*DT); c.v=(x-c.x)/DT; c.x=x; }
    // the last moment before he runs on: up to the speed he goes on with (out)
    if(out>.3&&!glide&&air!=='down'){ const a=2*(F?20:9), top=rate, r0=Math.max(0,total-p), near=Math.max(top*top/a,STOP()), s1=Math.max(0,r0-near)/Math.max(.5,top)+2/a*(Math.sqrt(a*Math.min(r0,near))-Math.sqrt(a*STOP())), TT=.26, w=1-s1/TT; if(w>0){ const m=(w**3-w**2)*TT*push; d[0]+=f[0]*m; d[1]+=f[1]*m; } }
    if(glide){ const {T,g,v0,v1}=glide, x=Math.min(1,t/T), y=g*x*x*(3-2*x)+T*(v0*x*(1-x)**2-v1*x*x*(1-x))+v1*Math.max(0,t-T); d[0]+=f[0]*y; d[1]+=f[1]*y; }
    for(let i=0;i<3;i++) d[i]+=carry[i].x; if(hop&&!running) d[2]-=F.squat[0]*Math.sin(PI*clamp(t/F.squat[1],0,1))**2; { const r=mul(turned(carry.slice(3,6).map(c=>c.x)),d.slice(3,7)), l=Math.hypot(...r); for(let i=0;i<4;i++) d[3+i]=r[i]/l; } SPINE.forEach((h,i)=>{ d[h.q]=clamp(d[h.q]+carry[6+i].x,h.lo,h.hi); }); q=d; miss=0;
    for(const o of feet){ const js=JQ[o.l], before=js.map(j=>was[j]);
      if(o.walk?.length&&t>=o.walk[0].t){ const w=o.walk[0], x=clamp((t-w.t)/w.d,0,1), k=lerp(ease(x),x,.25); w.A??=o.P.map(v=>[...v]); o.P=w.A.map((v,i)=>v.map((y,c)=>lerp(y,w.to[i][c],c===2?ease(x):k)+(c===2?.075*Math.sin(PI*x)**1.4:0))); legs.solve(q,o.l,o.P,14,true,0,0,.6*(1-ease((x-.6)/.4))); js.forEach((j,i)=>{ q[j]=before[i]+clamp(q[j]-before[i],-.4,.4); }); if(x>=1){ o.P=w.to; o.walk.shift(); } continue; }
      if(o.step){ o.at+=DT; const x=clamp(o.at/o.step,0,1), k=ease(x), T=o.A.map((v,i)=>v.map((y,c)=>lerp(y,o.P[i][c],k)+(c===2?.04*Math.sin(PI*x):0))); legs.solve(q,o.l,T,14,true,0,0,.4*(1-x)); js.forEach((j,i)=>{ q[j]=before[i]+clamp(q[j]-before[i],-.36,.36); }); if(x>=1){ o.step=0; o.on=true; o.soft=4; } continue; }
      if(o.on){ const out=leaves(o.l,o.k), up=ease((p-out+.35)/.35); if(p>=out){ o.on=false; plan(o,p); } else { const sm=o.soft>0?o.soft--:0, X0=legs.solve(q,o.l,o.P,14,true,Math.min(.95,1.0*up),0,p-out>-.5?.5:0), X=sm?(js.forEach((j,i)=>{ q[j]=before[i]+clamp(q[j]-before[i],-.26,.26); }),legs.pads(q,o.l)):X0, a=up>.02?[0,1,2].map(k=>(X[2][k]+X[3][k])/2):mid(X), b=up>.02?[0,1,2].map(k=>(o.P[2][k]+o.P[3][k])/2):mid(o.P); o.pull=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]); miss=Math.max(miss,o.pull); if(o.pull>.012&&o.k<=0&&p<S0+Q-.5&&kind==='two'&&feet.some(g=>g!==o&&g.on&&g.l[0]===o.l[0])&&!last_(o.k)){ o.on=false; plan(o,p); } } }
      if(!o.on){ swinging(o,p).forEach((v,i)=>{ q[js[i]]=v+(o.to?0:[0,1,0,0,0,0][i]*whip.x+[0,0,-.5,.3,0,.3][i]*whip.lag); });
        js.forEach((j,i)=>{ const h=by[o.l[0]+LEGJ[i]+o.l[1]]; q[j]=clamp(before[i]+clamp(q[j]-before[i],-.36,.36),h.lo,h.hi); }); if(o.to&&p>=o.p2-1e-9){ o.on=true; o.soft=5; } } }
    // tails trail behind the turn
    tails.forEach((T,i)=>{ const g=swing(T,t); T.ph+=6.283*DT*g.hz; const pull=clamp(-s*rate*.13,-.7,.7)*(i?-1:1); T.v+=DT*(70*(pull-T.x)-9*T.v); T.x+=DT*T.v; q[T.y]=g.amp*Math.sin(T.ph); q[T.p]=clamp(T.p0+T.x,-1.6,1.6); });
    vel=((q[0]-was[0])*f[0]+(q[1]-was[1])*f[1])/DT; last=was; return [...q]; }
  const over=()=>p>=total-1e-6&&feet.filter(o=>half(o.l)===((stand(total-.01)%2+2)%2)).every(o=>o.on);
  return {start,advance,get last(){ return last; },
    // keep going round: another flip the same way, while there is still time to roll into it
    more(){ if(fast||air==='down'||air==='up'||total-p<.5) return false; total+=kind==='four'?2*PI:PI; for(const o of feet) if(!o.on&&!o.to&&!o.step) plan(o,p); return true; },
    get done(){ return air==='up'?total-p<.03&&t>=.84:over()||(out>.3||running)&&(kind==='two'&&air!=='down'&&total-p<STOP()||air==='down'&&total-p<.12||kind==='four'&&total-p<STOP())&&feet.filter(o=>half(o.l)===((stand(total-.01)%2+2)%2)||kind==='four'||air==='down').every(o=>o.on); },
    get onYellow(){ return ((stand(total-.01)%2)+2)%2===1; },get v(){ return vel; },get out(){ return out; },get face(){ return yaw; },get progress(){ return p; },get total(){ return total; },get kind(){ return air; },get running(){ return running; },
    tail(i){ return tailState(tails[i],t); },do:()=>false,steer(){},halt(){},busy:true,back:false,get doing(){ return air==='down'?68:air==='up'?70:fast?67:kind==='four'?this.back?69:65:s<0?66:65; },sigh:0,get miss(){ return miss; },going:{on:false,v:0,yaw:0,D:1},feet:[],get paws(){ return feet; }};
}
