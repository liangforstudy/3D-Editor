// The hand-written idle on four legs. It takes over once he has got up and is calm, starting from exactly how he stands.
// Written as an animation, not physics: the paws are pinned to the floor, the body moves over them, and the leg joints follow (inverse kinematics).
// First every paw that isn't flat is lifted and put down again, one at a time, with his weight moved over the other three. Then he idles: breathing, swaying, and now and then a small move.
export const MOVES={shift:'Shifting his weight',foot:'One foot up',stretch:'Stretching',wag:'Wagging',leg:'Stretching a leg',bow:'Bowing',flop:'Flopped into a bow',cat:'The whole cat stretch',low:'Pointing a leg'}, NAMES=['','Putting his paws right',...Object.values(MOVES)];
const LEGJ=['hipR','hipP','knee','hock','ankle','toe'], LEGS=['BL','BR','TL','TR'], clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=x=>{ x=clamp(x,0,1); return x*x*x*(x*(6*x-15)+10); };
const mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e], about=(ax,t)=>{ const s=Math.sin(t/2); return [Math.cos(t/2),ax[0]*s,ax[1]*s,ax[2]*s]; };
const FAR=.27;      // a paw further from under its hip than this is stepped in
const OFTEN={shift:3,foot:2,stretch:3,wag:2,leg:1,bow:1,flop:.6,cat:.5,low:1};      // the big stretches are rare when he picks by himself
const BOW={bow:{out:.49,low:.235,deep:.205,down:.8,more:1.6,up:.7,calm:1.9},flop:{out:.61,low:.15,deep:.122,down:1,more:2.6,up:.85,calm:2.3}};      // how far out his paws land, how high his hips are, then pushed deeper; and the seconds for going down, pushing and getting up: up is the quick way, calm the slow one
const SLOW=[.32,.54,.36];      // the calm way up: when each paw leaves the floor and how long it takes, as a part of the whole
const calmly=x=>x*x*(3-2*x);      // a softer start and stop than ease, with a slower middle
const FIRM={r:.03,a:.02,t:.05};      // in the big poses the hip and ankle would rather give a little sideways than flip over
const SINK={most:.03,time:6,soft:.35,wait:1,knee:.04,damp:.12,off:.3};      // how far he lowers himself once the idle takes over, in metres, and how many seconds it takes. soft: how gently he goes up and down while he puts his paws right. wait: seconds before the first paw. knee, damp: how hard a lifted leg's knee is pulled forwards, and how slowly. off: seconds before landing when that lets go
const TIP=.008;      // a paw with a pad higher than this isn't standing properly

// One breath for both, because they share the belly. Quick just after getting up, then slower. x: seconds since he got up. Gives 0 (out) to 1 (in).
export function breath(x){ if(!(x>0)) return 0; const f=(.27*x+.75*6*(1-Math.exp(-x/6)))%1, v=f<.42?ease(f/.42):1-ease((f-.42)/.58); return v*ease(x/1.5); }

// The legs: given where the hips are and where a paw should be, find the angles of hip, knee, ankle and toes. The middle of the paw and its flat sole matter most; which way the toes point gives way first, because no joint in the leg turns the paw sideways.
function makeLegs(M,api){ const bp=Array.from(M.body_pos), gp=Array.from(M.geom_pos), ax=Array.from(M.jnt_axis), B=api.bodies, of=b=>api.hinges.filter(h=>h.body===b).map(h=>({q:h.q,lo:h.lo,hi:h.hi,a:ax.slice(3*h.j,3*h.j+3)}));
  const link=n=>({p:bp.slice(3*B[n],3*B[n]+3),js:of(B[n])}), chain=Object.fromEntries(LEGS.map(l=>{ const [k,s]=l, pads=api.padGoals(l,[[0,0],[0,0],[0,0],[0,0]]).map(o=>o.geom), gb=M.geom_bodyid; return [l,{top:[link(k+'belly'),link(k+'pelvis')],leg:['thigh','shin','foot','toe'].map(n=>link(k+n+s)),pads:pads.map(g=>({on:gb[g]===B[k+'toe'+s]?3:2,p:gp.slice(3*g,3*g+3)}))}]; }));
  const rot=(R,a,t)=>{ const c=Math.cos(t), s=Math.sin(t), [x,y,z]=a, i=y?1:x?0:2, g=(a[i]>0?s:-s), O=[...R], u=(i+1)%3, v=(i+2)%3; for(let r=0;r<3;r++){ const U=R[3*r+u], V=R[3*r+v]; O[3*r+u]=U*c+V*g; O[3*r+v]=V*c-U*g; } return O; };
  const on=(F,l,q)=>{ const {R,o}=F, p=l.p; let S=R; const w=[0,1,2].map(r=>o[r]+R[3*r]*p[0]+R[3*r+1]*p[1]+R[3*r+2]*p[2]); for(const j of l.js) S=rot(S,j.a,q[j.q]); return {R:S,o:w}; };
  const hips=(q,l)=>{ const [w,x,y,z]=q.slice(3,7); let F={o:q.slice(0,3),R:[1-2*(y*y+z*z),2*(x*y-w*z),2*(x*z+w*y),2*(x*y+w*z),1-2*(x*x+z*z),2*(y*z-w*x),2*(x*z-w*y),2*(y*z+w*x),1-2*(x*x+y*y)]}; for(const k of chain[l].top) F=on(F,k,q); return F; };
  const pads=(F,l,q)=>{ const at=[]; for(const k of chain[l].leg) at.push(F=on(F,k,q)); const out=chain[l].pads.map(d=>{ const {R,o}=at[d.on], p=d.p; return [0,1,2].map(r=>o[r]+R[3*r]*p[0]+R[3*r+1]*p[1]+R[3*r+2]*p[2]); }); out.knee=at[1].o[2]; out.hock=at[2].o[2]; return out; };
  // free: 0 keeps the whole sole on the floor. 1 pins only the toes, so the heel can come up when he goes down low and his leg lies out behind him.
  function solve(q,l,want,rounds,smooth,free=0,firm=0,bend=0){ const F=hips(q,l), js=chain[l].leg.flatMap(k=>k.js), n=6, knee=js[2].q, toe=js[5].q, res=()=>{ const P=pads(F,l,q), r=[], keep=1-free; if(free){ for(const a of [0,1]) r.push(2*free*((P[2][a]+P[3][a]-want[2][a]-want[3][a])/2)); for(const i of [2,3]) r.push(free*(P[i][2]-want[i][2])); for(const i of [0,1,2,3]) r.push(4*free*Math.min(0,P[i][2]-.034)); r.push(3*free*Math.min(0,P.knee-.09),3*free*Math.min(0,P.hock-.06)); } if(firm) r.push(FIRM.t*firm*Math.min(0,q[toe]+.1)); const kk=Math.max(keep,.004); if(free) r.push(free*.012*(q[knee]-.22),free*.01*(q[js[3].q]+.3),free*.012*q[js[4].q],free*.012*q[js[0].q]); for(const a of [0,1]) r.push(kk*2*(P.reduce((s,p,i)=>s+p[a]-want[i][a],0)/4)); P.forEach((p,i)=>{ r.push(Math.max(keep,.06)*.12*(p[0]-want[i][0]),Math.max(keep,.06)*.12*(p[1]-want[i][1]),kk*(p[2]-want[i][2])); }); r.push((.004+FIRM.r*firm)*q[js[0].q],FIRM.a*firm*q[js[4].q],.02*q[toe],.0015*(q[knee]-.35)); if(bend) r.push(SINK.knee*bend*(q[knee]-.35),SINK.damp*bend*(q[knee]-was[2]),SINK.damp*bend*(q[js[1].q]-was[1]),SINK.damp*bend*(q[js[3].q]-was[3])); if(smooth) js.forEach((j,i)=>r.push((i?.006:.03)*(q[j.q]-was[i]))); return r; }, was=js.map(j=>q[j.q]);
    for(let it=0;it<rounds;it++){ const r0=res(), J=[]; for(const j of js){ const v=q[j.q]; q[j.q]=v+1e-5; J.push(res().map((x,i)=>(x-r0[i])/1e-5)); q[j.q]=v; } const g=J.map(c=>-c.reduce((s,x,i)=>s+x*r0[i],0)), stuck=js.map((j,i)=>q[j.q]<=j.lo+1e-6&&g[i]<0||q[j.q]>=j.hi-1e-6&&g[i]>0), A=J.map((c,i)=>[...J.map((d,k)=>stuck[i]||stuck[k]?+(i===k):c.reduce((s,x,m)=>s+x*d[m],0)+(i===k?2e-6:0)),stuck[i]?0:g[i]]);
      for(let i=0;i<n;i++){ let m=i; for(let k=i+1;k<n;k++) if(Math.abs(A[k][i])>Math.abs(A[m][i])) m=k; [A[i],A[m]]=[A[m],A[i]]; for(let k=i+1;k<n;k++){ const f=A[k][i]/A[i][i]; for(let c=i;c<=n;c++) A[k][c]-=f*A[i][c]; } } const d=Array(n); for(let i=n-1;i>=0;i--){ let v=A[i][n]; for(let k=i+1;k<n;k++) v-=A[i][k]*d[k]; d[i]=v/A[i][i]; }
      const big=Math.max(...d.map(Math.abs)), f=big>.25?.25/big:1; js.forEach((j,i)=>{ q[j.q]=clamp(q[j.q]+f*d[i],j.lo,j.hi); }); if(big<1e-5) break; } return pads(F,l,q); }
  return {hips,pads:(q,l)=>pads(hips(q,l),l,q),solve}; }

export function makeIdle(api,{rand=Math.random,DT=.02}={}){
  const {M,bodies,hinges}=api, hq=Object.fromEntries(hinges.map(h=>[h.name,h.q])), byQ=Object.fromEntries(hinges.map(h=>[h.q,h])), legs=makeLegs(M,api), mass=Array.from(M.body_mass), total=mass.reduce((a,b)=>a+b,0);
  let q0,q,e,n,t,feet,ch,step=null,plan=[],doing=0,wait,last='',hold={},deep=0,firm=0,seed,tails,wag,miss=0,low=0,soft=1, tw=null, known={}, study=null, shown=null;
  const pads=(p,l)=>legs.pads(p,l);
  const mid=P=>[0,1,2].map(a=>P.reduce((s,p)=>s+p[a],0)/4), com=p=>{ const m=api.com(p); return [m[0]/total,m[1]/total]; };
  // soft springs: a target may jump, the body never does
  const CH={x:[3.4],y:[3.4],z:[3.4],yaw:[3],pitch:[3.2],roll:[3.2],bendB:[3.2],bendT:[3.2]}, want={};
  const pull=()=>{ gentle+=((doing===1?SINK.soft:1)-gentle)*(doing===1?1:.02); soft+=((deep?.78:1)-soft)*.04; firm+=clamp((deep||feet.some(f=>f.free>.02)?1:0)-firm,-DT*1.5,DT*3); for(const k in ch){ const c=ch[k], w=c.w*soft*(k==='z'?gentle:1); for(let i=0;i<2;i++){ const h=DT/2; c.v+=h*(w*w*(want[k]-c.x)-2*w*c.v); c.x+=h*c.v; } } };

  // A tail keeps the mood it had: how fast and how wide it wagged. It starts exactly where it was in its swing. Over about a minute it calms down; a sleepy tail never gets livelier.
  const TAIL={from:5,to:65,hz:3.5,amp:.65};      // seconds: when it starts to calm down and when it is calm. hz and amp: how far a happy wag may push it
  function mood({hz=.85,amp=.2,v=0},y){ const w=6.283*hz, A=Math.hypot(y,v/w); return {hz,amp,ph:Math.atan2(y,v/w),jolt:A-amp,calmHz:Math.min(hz,.7+.3*rand()),calmAmp:Math.min(amp,.16+.08*rand())}; }
  function swing(T){ const c=calmly(clamp((t-TAIL.from)/(TAIL.to-TAIL.from),0,1)), hz=T.hz+(T.calmHz-T.hz)*c, amp=T.amp+(T.calmAmp-T.amp)*c; return {hz:hz+T.now*clamp(TAIL.hz-hz,0,1.9),amp:amp+T.now*clamp(TAIL.amp-amp,0,.32)+T.jolt*Math.exp(-t/.7)}; }

  // He sinks onto softer knees so slowly that it hardly shows. low: how far down he is going. sunk: how far he is.
  const sink=()=>{ if(low!==sinking.to) sinking={from:sunk,to:low,t:0}; sinking.t+=DT; sunk=sinking.from+(low-sinking.from)*calmly(Math.min(1,sinking.t/SINK.time)); };
  function start(live,vel,moods=[{},{}]){ q0=Array.from(live); q=[...q0]; t=0; seed=rand()*100; miss=0; doing=1; step=null; over=null; deep=0; firm=0; tw=null; known={}; study=null; shown=null; tug=[0,0,0]; sunk=0; sinking={from:0,to:0,t:0}; hold={}; wag=[0,0]; plan=[]; last=''; const s=api.look(q0).b, B=s.slice(3*bodies.Bpelvis,3*bodies.Bpelvis+3), T=s.slice(3*bodies.Tpelvis,3*bodies.Tpelvis+3); const l=Math.hypot(B[0]-T[0],B[1]-T[1])||1; e=[(B[0]-T[0])/l,(B[1]-T[1])/l,0]; n=[-e[1],e[0],0];
    ch={}; for(const k in CH){ ch[k]={x:0,v:0,w:CH[k][0]}; want[k]=0; } ch.x.v=clamp(vel[0]*e[0]+vel[1]*e[1],-.3,.3); ch.y.v=clamp(vel[0]*n[0]+vel[1]*n[1],-.3,.3); ch.z.v=clamp(vel[2],-.3,.3);
    // paws: where the pads are now. Flat ones settle by a few millimetres; tipped ones stay as they are until their turn.
    feet=LEGS.map((name,i)=>{ const P=pads(q0,name), hi=Math.max(...P.map(p=>p[2]))-.035, h=3*bodies[name[0]+'thigh'+name[1]], c=mid(P), far=Math.hypot(c[0]-s[h],c[1]-s[h+1])>FAR, bad=hi>TIP||far; return {name,i,free:0,P,from:P,flat:api.flatAt(q0,name).map(p=>[...p,.035]),bad,far,hi}; });
    tails=['B','T'].map(k=>({p:hq[k+'tailP'],y:hq[k+'tailY'],p0:q0[hq[k+'tailP']],y0:q0[hq[k+'tailY']],now:0,...mood(moods[+(k==='T')],q0[hq[k+'tailY']])})); wag=[0,0];
    const bad=feet.filter(f=>f.bad).sort((a,b)=>b.far-a.far||b.hi-a.hi); low=soften(); plan=[{pause:SINK.wait}]; for(const f of bad) plan.push({leg:f.i,fix:true}); wait=1.6; }

  // the body: how he stood, plus the slow offsets
  function body(o){ const p=[...q]; for(let i=0;i<3;i++) p[i]=q0[i]+e[i]*o.x+n[i]*o.y; p[2]=q0[2]+o.z; const r=mul(about([0,0,1],o.yaw),mul(about(n,o.pitch),about(e,o.roll))), w=mul(r,q0.slice(3,7)), m=Math.hypot(...w); for(let i=0;i<4;i++) p[3+i]=w[i]/m;
    for(const [k,b] of [['B',o.bendB],['T',o.bendT]]) for(const j of ['bellyP','waistP']){ const h=hinges.find(h=>h.name===k+j); p[h.q]=clamp(q0[h.q]+b,Math.min(h.lo,q0[h.q]),Math.max(h.hi,q0[h.q])); } return p; }
  const solve=(p,rounds,but,smooth,from=q)=>{ for(const l of LEGS) for(const j of hinges) if(j.name[0]===l[0]&&j.name.endsWith(l[1])&&!/tail/.test(j.name)) p[j.q]=from[j.q]; for(const f of feet) if(!but||f===but) legs.solve(p,f.name,f.P,rounds,smooth,f.free,firm,f.bend); return p; };
  // how far a paw is from where it should be: its middle, and its sole
  const off=(p,f)=>{ const P=pads(p,f.name); if(f.free>.5){ const d=[0,1,2].map(a=>(P[2][a]+P[3][a]-f.P[2][a]-f.P[3][a])/2); return Math.hypot(...d); } const a=mid(P), b=mid(f.P); return Math.max(Math.hypot(a[0]-b[0],a[1]-b[1]),...P.map((v,i)=>Math.abs(v[2]-f.P[i][2]))); };
  // a flat paw at a spot: heading h (which way the toes point), centre c
  const print=(name,c,h)=>api.flatShape(name).map(([f,a])=>[c[0]+f*h[0]-a*h[1],c[1]+f*h[1]+a*h[0],.035]);
  const headOf=(P,name)=>{ const F=api.flatShape(name), c=mid(P); let x=0,y=0; P.forEach((p,i)=>{ x+=F[i][0]*(p[0]-c[0])+F[i][1]*(p[1]-c[1]); y+=F[i][0]*(p[1]-c[1])-F[i][1]*(p[0]-c[0]); }); const l=Math.hypot(x,y)||1; return [x/l,y/l]; };
  // Where a tipped paw goes: right under itself if the leg can stand flat there, otherwise a little nearer to under his hip.
  function spot(f){ const s=api.look(restBody()).b, hip=s.slice(3*bodies[f.name[0]+'thigh'+f.name[1]],3*bodies[f.name[0]+'thigh'+f.name[1]]+2), other=feet[f.i^1], oc=mid(other.P), side=Math.sign((hip[0]-oc[0])*n[0]+(hip[1]-oc[1])*n[1])||1, inw=f.name[0]==='B'?-1:1, c=mid(f.flat), h=headOf(f.P,f.name), ideal=[0,1].map(a=>hip[a]+n[a]*side*.05+e[a]*inw*.02), keep=f.P; let best=null;
    for(const k of [0,.2,.4,.6,.8,1]){ const cc=c.slice(0,2).map((v,a)=>v+(ideal[a]-v)*k); let hh=[h[0]+(e[0]*inw-h[0])*k*.6,h[1]+(e[1]*inw-h[1])*k*.6]; const l=Math.hypot(...hh)||1; hh=hh.map(v=>v/l); f.P=print(f.name,cc,hh); let r=solve(restBody(),40,f); hh=headOf(pads(r,f.name),f.name); f.P=print(f.name,cc,hh); r=solve(restBody(),40,f); const r2=solve(body(vals()),40,f), d=Math.max(off(r,f),off(r2,f)), ankle=Math.abs(r[hq[f.name[0]+'ankle'+f.name[1]]]), score=d+Math.max(0,ankle-.45)*.05+Math.max(0,Math.hypot(cc[0]-hip[0],cc[1]-hip[1])-FAR+.05)+Math.max(0,.2-r[hq[f.name[0]+'knee'+f.name[1]]])*.03+k*.004; if(!best||score<best.score) best={score,P:f.P}; } f.P=keep; return best.P; }
  // He gets up with his knees locked. To idle he lets himself down a little until every knee is soft, so he has room to move without a paw being pulled along.
  function soften(top=0,placed=false){ const was=feet.map(f=>f.P); if(!placed) feet.forEach(f=>{ f.P=f.flat; }); let z=top; const none=Object.fromEntries(Object.keys(CH).map(k=>[k,0])); for(;z>-SINK.most;z-=.005){ const p=solve(body({...none,z}),40); if(feet.every(f=>f.far&&!f.moved||p[hq[f.name[0]+'knee'+f.name[1]]]>.02&&off(p,f)<.003)) break; } feet.forEach((f,i)=>{ f.P=was[i]; }); return Math.max(z,-SINK.most); }
  // Big poses. aim: how high each dog's hips should be. Looks for the body position and the curve of the back that get there with every paw able to stay put, starting from a good guess.
  const NONE=Object.fromEntries(Object.keys(CH).map(k=>[k,0]));
  const height=(p,k)=>legs.hips(p,k+'L').o[2];
  // w: who goes down. S: where the four paws are. first: a pose to start looking from. Done a few milliseconds at a time (yield), so the picture never stops while he thinks.
  function* pose(w,lowZ,highZ,S,first){ const lo='BT'[w], hi='BT'[1-w], k=w?1:-1; let J=[...q]; if(first) J=first.J; else for(const s of 'LR'){ LEGJ.forEach((m,i)=>{ J[hq[lo+m+s]]=[0,-.1,.2,-.9,0,0][i]; }); }
    const make=v=>({x:v[0],z:v[1],pitch:v[2],['bend'+lo]:v[3],['bend'+hi]:v[4],y:v[5]}), cost=(v,rounds=9)=>{ let c=0; const was=feet.map(f=>[f.P,f.free]), firm0=firm; firm=1; feet.forEach((f,i)=>{ f.free=f.i>>1===w?1:0; f.P=S[i]; }); const p=solve(body({...NONE,...make(v)}),rounds,null,false,J); for(const f of feet){ c+=Math.min(60,(off(p,f)/.004)**2)+(Math.max(0,Math.abs(p[hq[f.name[0]+'hipR'+f.name[1]]])-.55)/.08)**2; if(f.i>>1!==w) c+=Math.max(0,(-.2-p[hq[f.name[0]+'knee'+f.name[1]]])/.05)**2; }
      c+=((height(p,lo)-lowZ)/.018)**2+((height(p,hi)-highZ)/.05)**2+Math.max(0,(.135-p[2])/.01)**2+Math.max(0,(.115-height(p,lo))/.005)**2+.3*(v[3]**2+v[4]**2)/.04+(v[0]/.15)**2+(v[5]/.04)**2; feet.forEach((f,i)=>{ [f.P,f.free]=was[i]; }); firm=firm0; return [c,p]; };
    const drop=clamp((.5-lowZ)/.35,0,1); let v=first?[...first.v]:[k*.04*drop,low-.17*drop,-k*.8*drop,.06*drop,-.3*drop,0], [best,b]=cost(v,40), d=first?[.02,.02,.06,.05,.05,.01]:[.06,.05,.2,.12,.12,.02]; J=b; for(let it=0;it<(first?5:9);it++){ let any=false; for(let j=0;j<6;j++) for(const s of [1,-1]){ const u=[...v]; u[j]+=s*d[j]; const [c,p]=cost(u); yield; if(c<best){ best=c; v=u; J=p; any=true; break; } } if(!any) d=d.map(x=>x*.5); }
    const h=make(v); h.z-=low; return {h,v,J,cost:best}; }
  // Everything one bow needs. He works these out while he idles, so he never has to stop and think.
  function* prepare(w,kind){ const K=BOW[kind], S=feet.map(f=>f.i>>1===w?outTo(f.i,K.out):f.P), main=yield* pose(w,K.low,.55,S), deeper=yield* pose(w,K.deep,.57,S,main); known[kind+w]={S,main,deeper}; costs.push(main.cost,deeper.cost); }
  const think=(ms,first)=>{ const till=performance.now()+ms; while(performance.now()<till){ if(first&&study?.key!==first&&!known[first]) study=null; if(!study){ const key=first&&!known[first]?first:['bow0','bow1','flop0','flop1'].find(k=>!known[k]); if(!key) return; study=prepare(+key.at(-1),key.slice(0,-1)); study.key=key; } if(study.next().done) study=null; } };
  const restBody=()=>body({...Object.fromEntries(Object.keys(CH).map(k=>[k,0])),z:low});
  const vals=()=>Object.fromEntries(Object.entries(ch).map(([k,c])=>[k,c.x]));
  // How far to move him so that his weight is over the other three paws, with some room to spare.
  function lean(i,room){ const T=feet.filter(f=>f.i!==i).map(f=>mid(f.P)), g=[0,1].map(a=>(T[0][a]+T[1][a]+T[2][a])/3), c0=com(q); let c=c0; const inside=p=>{ let m=9; for(let k=0;k<3;k++){ const a=T[k], b=T[(k+1)%3], dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy), s=Math.sign(dx*(g[1]-a[1])-dy*(g[0]-a[0])); m=Math.min(m,s*(dx*(p[1]-a[1])-dy*(p[0]-a[0]))/l); } return m; };
    for(let k=0;k<=1;k+=.02){ c=[c0[0]+(g[0]-c0[0])*k,c0[1]+(g[1]-c0[1])*k]; if(inside(c)>=room) break; } const d=[c[0]-c0[0],c[1]-c0[1]]; return {x:ch.x.x+d[0]*e[0]+d[1]*e[1],y:ch.y.x+d[0]*n[0]+d[1]*n[1],margin:inside(c0),inside}; }
  // Can he really do that? Tries the whole-body move with every paw planted, and makes it smaller, or lets him sink a little lower, until each leg can follow without its paw being pulled.
  const can=h=>{ const o=Object.fromEntries(Object.keys(CH).map(k=>[k,(h[k]||0)+(k==='z'?sunk:0)])), p=solve(body(o),40); let m=0; for(const f of feet) m=Math.max(m,off(p,f)/.002,(-.24-p[hq[f.name[0]+'knee'+f.name[1]]])/.02+1,(Math.abs(p[hq[f.name[0]+'hipR'+f.name[1]]])-.62)/.02+1); return m; };
  function fit(h,least=.2){ let best=null; for(let k=1;k>=least-1e-9;k-=.1) for(const z of [0,-.02,-.04]){ const c={}; for(const j in h) c[j]=h[j]*k; c.z=(c.z||0)+z; const m=can(c); if(m<=1) return c; if(!best||m<best.m) best={m,c}; } return best.c; }

  // The small moves. Each fills the plan; the plan is played one line after another.
  let over=null, tug=[0,0,0], gentle=1, sunk=0, sinking={from:0,to:0,t:0}; const costs=[];      // what the body is asked to do right now, on top of the swaying
  function choose(m){ last=m; doing=2+Object.keys(MOVES).indexOf(m); const s=rand()<.5?-1:1, w=rand()<.5?0:1;
    if(m==='shift') plan.push({hold:{y:s*.035,roll:s*.045,x:(w?-1:1)*.02,z:-.008,yaw:s*.02},pause:2.6+1.6*rand()},{hold:{},pause:1.3});
    if(m==='foot') plan.push({leg:Math.floor(rand()*4),up:1.5+rand()});
    if(m==='leg') plan.push({leg:Math.floor(rand()*4),up:3.1,far:true});
    if(m==='low') plan.push({leg:Math.floor(rand()*4),up:2.6,far:true,angle:56+15*rand()});
    if(m==='bow'||m==='flop') bow(w,m==='flop');
    if(m==='cat'){ bow(w,false); bow(1-w,rand()<.5); plan.push({leg:Math.floor(rand()*4),up:2.6,far:true,angle:56+15*rand()}); }
    if(m==='stretch'){ const k=w?1:-1; plan.push({hold:{x:-k*.085,z:-.055,pitch:k*.2,[w?'bendB':'bendT']:-.05},pause:2.9},{hold:{x:k*.035,z:-.004,pitch:-k*.04},pause:1.1},{hold:{},pause:1.2}); }      // w: whose hips go down and back
    if(m==='wag') plan.push({wag:[w?1:.35,w?.35:1],pause:2.8},{wag:[0,0],pause:.8}); }

  // w: who goes down, 0 blue, 1 yellow. One go: his paws shoot out while he drops, he pushes deeper, and springs back up.
  function bow(w,flat){ const kind=flat?'flop':'bow', K=BOW[kind], a=2*w+(rand()<.5?1:0), b=a^1, tail=(lo,hi)=>w?[hi,lo]:[lo,hi]; plan.push({need:kind+w},{act:'main',key:kind+w,time:K.down,pause:K.down+.25,wag:tail(.1,.8),legs:[[a,0,K.down*.62],[b,.09,K.down*.62]]},{act:'deeper',key:kind+w,time:.7,pause:K.more,wag:tail(.2,1)},{act:'up',K,first:b,wag:[.3,.3]},{wag:[0,0],pause:.25}); }
  // where a paw lands on the way out: measured from under his own hip when he just stands. 0 is back where it was.
  function outTo(i,d){ const f=feet[i], home=f.P, s=legs.hips(restBody(),f.name).o, k=f.name[0]==='B'?1:-1, c=mid(home), now=((c[0]-s[0])*e[0]+(c[1]-s[1])*e[1])*k, m=Math.max(0,d-now); return home.map(p=>[p[0]+k*e[0]*m,p[1]+k*e[1]*m,p[2]]); }
  // How well he could stand on the other three if he leaned as far as he can: positive is balanced.
  const roomy=i=>{ const l=lean(i,.035), h=fit({x:l.x,y:l.y,roll:clamp(l.y*.9,-.05,.05),z:-.015}); const o=Object.fromEntries(Object.keys(CH).map(k=>[k,(h[k]||0)+(k==='z'?sunk:0)])); return {h,room:l.inside(com(solve(body(o),30)))}; };
  function next(){ if(plan[0]?.leg!==undefined&&!plan[0].own){ const L=plan.filter(p=>p.leg!==undefined), all=plan[0].fix?L.map(p=>[p,roomy(p.leg)]):[0,1,2,3].map(i=>[{...plan[0],leg:i},roomy(i)]); let best=all[0]; const from=plan[0].fix?0:Math.floor(rand()*4); if(!plan[0].fix) best=all[from]; if(best[1].room<.012) for(const a of all) if(a[1].room>best[1].room) best=a; if(plan[0].fix) plan.splice(plan.indexOf(best[0]),1); else plan.shift(); if(best[0].up&&!best[0].far&&best[1].room<0) best[0].up=0, best[0].quick=true; plan.unshift({...best[0],lean:best[1]}); }
    const p=plan.shift(); if(!p) return null; step={...p,t:0,ready:p.leg===undefined}; if(p.act){ const up=p.act==='up'; if(up){ const K=p.K, a=p.first, quick=api.S.quick, T=p.time=step.time=quick?K.up:K.calm; step.pause=T+(quick?.3:.2); p.legs=quick?[[a,.05,T*.7],[a^1,.14,T*.7]]:[[a,T*SLOW[0],T*SLOW[2]],[a^1,T*SLOW[1],T*SLOW[2]]]; } const k=known[p.key]; if(!deep) feet.forEach(f=>{ f.home=f.P; }); deep=up?0:1; hold=up?{}:k[p.act].h; tw={t:0,d:p.time,gentle:up&&!api.S.quick,from:vals()}; step.go=(p.legs||[]).map(([i,at,d])=>({i,at,d,P:up?feet[i].home:k.S[i],free:up?0:1,J:up?known.stand:k.main.J})); if(p.act==='main') known.stand=[...q]; } if(p.hold) hold=Object.keys(p.hold).length?fit(p.hold):{}; if(p.wag) wag=p.wag; return step; }
  function advance(){ t+=DT; wait-=DT;
    // tiny settling of the paws that are flat already
    if(t<.8) for(const f of feet) if(!f.bad&&!f.moved) f.P=f.from.map((p,i)=>p.map((v,a)=>v+(f.flat[i][a]-v)*ease(t/.7)));
    if(!step&&!next()){ if(doing===1){ low=soften(.03,true); known={}; study=null; } doing=0; if(wait<=0){ const m=Object.keys(MOVES).filter(k=>k!==last); { let x=rand()*m.reduce((a,k)=>a+OFTEN[k],0), i=0; while((x-=OFTEN[m[i]])>0&&i<m.length-1) i++; choose(m[i]); } wait=1e9; } }
    // swaying: slow and never quite the same
    const s=t+seed, calm=ease(t/2), sway={x:.006*Math.sin(.61*s)+.004*Math.sin(1.07*s+1),y:.007*Math.sin(.47*s+2)+.004*Math.sin(1.31*s),z:.003*api.breath(),roll:.008*Math.sin(.47*s+2.4),pitch:.006*Math.sin(.53*s+.7),yaw:.006*Math.sin(.29*s),bendB:.012*Math.sin(.41*s),bendT:.012*Math.sin(.37*s+2)};
    sink(); for(const k in want) want[k]=sway[k]*calm*(deep?.4:1)+(hold[k]||0)+(k==='z'?sunk:0);
if(step?.need){ think(9,step.need); if(known[step.need]) step=null; }
    else if(step){ step.t+=DT; if(step.go) for(const g of step.go) if(!g.on&&step.t>=g.at){ g.on=true; launch(g); } if(step.leg===undefined){ if(step.t>=step.pause) step=null; } else foot(); if(!step&&!plan.length&&doing){ if(doing===1){ low=soften(.03,true); known={}; study=null; } doing=0; hold={}; wait=2.2+3.2*rand(); } }
    if(!doing&&t>1) think(2.5);
    if(tw){ tw.t+=DT; const k=(tw.gentle?calmly:ease)(Math.min(1,tw.t/tw.d)**(tw.gentle?1:.9)); for(const c in ch){ const x=tw.from[c]+(want[c]-tw.from[c])*k; ch[c].v=(x-ch[c].x)/DT; ch[c].x=x; } firm+=clamp((deep?1:0)-firm,-DT*2,DT*5); if(tw.t>=tw.d) tw=null; } else pull();
    { const was=q, B=body(vals()), at=()=>{ const p=[...B]; for(let a=0;a<3;a++) p[a]+=tug[a]; return p; }; for(let a=0;a<3;a++) tug[a]*=.955; q=solve(at(),8,null,true);
      // a planted paw holds the body back: when a leg is stretched to its end, the body comes along instead of the paw sliding
      if(deep||feet.some(f=>f.free>.02)) for(let k=0;k<5;k++){ let bad=0; const m=[0,0,0]; let c=0; for(const f of feet){ if(f.fly||step?.leg===f.i&&step.ready||q[hq[f.name[0]+'knee'+f.name[1]]]>-.3) continue; const P=pads(q,f.name), d=f.free>.5?[0,1,2].map(a=>(f.P[2][a]+f.P[3][a]-P[2][a]-P[3][a])/2):mid(f.P).map((v,a)=>v-mid(P)[a]), D=Math.hypot(...d); if(D>.003){ c++; bad=Math.max(bad,D); d.forEach((v,a)=>{ m[a]+=v; }); } } if(bad<.004) break; for(let a=0;a<3;a++) tug[a]=clamp(tug[a]+clamp(.9*m[a]/c,-.02,.02),-.16,.16); { const w=1.0*Math.min(height(B,'B'),height(B,'T'))-.115; tug[2]=clamp(tug[2]-.2*bad,-Math.max(0,Math.min(w,B[2]-.14,.09)),.03); } q=solve(at(),8,null,true); } for(const h of hinges) if(!/tail/.test(h.name)) q[h.q]=was[h.q]+clamp(q[h.q]-was[h.q],-.24,.24); if(deep||feet.some(f=>f.free>.02)) keepUp(q); } miss=Math.max(...feet.map(f=>off(q,f)));
    tails.forEach((T,i)=>{ const k=ease(t/1.6), big=wag[i]; T.now+=(big-T.now)*.05; const g=swing(T); T.ph+=6.283*DT*g.hz; q[T.y]=g.amp*Math.sin(T.ph)+k*.05*Math.sin(.31*s+i); q[T.p]=T.p0+k*.05*Math.sin(.43*s+2*i); });
    const out=[...q]; for(const f of feet) if(f.fly) fly(f,out); if(over) over(out); shown=out; return out; }

  // Never through the floor: a paw that would dip under it bends its toes and ankle up until it doesn't.
  function keepUp(p){ for(const f of feet) if(!f.fly) for(let i=0;i<14;i++){ const P=pads(p,f.name), lo=Math.min(P[0][2],P[1][2]), tip=Math.min(P[2][2],P[3][2]); if(Math.min(lo,tip)>.028) break; const k=f.name[0], s=f.name[1]; let best=null; for(const j of ['hock','toe','knee','hipP']) for(const d of [.05,-.05]){ const h=hinges.find(h=>h.name===k+j+s), v=p[h.q], u=clamp(v+d,h.lo,h.hi); p[h.q]=u; const Q=pads(p,f.name), m=Math.min(...Q.map(x=>x[2])), a=mid(Q), b=mid(P), c=m-.6*Math.hypot(a[0]-b[0],a[1]-b[1]); p[h.q]=v; if(!best||c>best.c) best={c,h,u}; } p[best.h.q]=best.u; } }
  // A paw on its way out or back in: the leg goes from how it was to how it has to land, in one swing, and folds just enough to clear the floor.
  function launch(g){ const f=feet[g.i], js=LEGJ.map(m=>hq[f.name[0]+m+f.name[1]]); f.fly={t:0,d:g.d,js,from:js.map(j=>(shown||q)[j])}; f.P=g.P; f.free=g.free; js.forEach(j=>{ q[j]=g.J[j]; }); }
  const FOLD=[0,-.25,1,-.45,0,.1];
  function fly(f,out){ const F=f.fly; F.t+=DT; const x=Math.min(1,F.t/F.d), u=ease(x), up=Math.sin(Math.PI*x), base=F.js.map((j,i)=>F.from[i]+(q[j]-F.from[i])*u), put=k=>{ F.js.forEach((j,i)=>{ const h=byQ[j]; out[j]=clamp(base[i]+FOLD[i]*k,h.lo,h.hi); }); const P=pads(out,f.name); return Math.min(...P.map(p=>p[2]),P.hock-.02); }, clear=.034+.03*up; let a=.12*up, b=1.7*Math.min(1,2.2*up); if(x<1&&put(a)<clear){ for(let i=0;i<9;i++){ const m=(a+b)/2; if(put(m)<clear) a=m; else b=m; } a=b; } F.k=clamp(a,(F.k||0)-.1,(F.k||0)+.2); put(F.k); if(x>=1&&F.k<.01) f.fly=null; }      // the fold comes and goes smoothly, so nothing pops when the paw lands
  // One leg straight out behind him and up, toes pointed, with a little tremble. The angles are drawn; at both ends they melt into the leg that stands on the floor.
  // angle: where the leg points, from hip to toes. 0 is straight down, 90 is level with the floor. Without one it goes up past level.
  function aimLeg(f,long,angle){ const p=[...q], [k,sd]=f.name, out=k==='B'?1:-1, o=legs.hips(p,f.name).o; for(const m in long) p[hq[k+m+sd]]=long[m]; let a=-1.7, b=.6; for(let i=0;i<16;i++){ const m=p[hq[k+'hipP'+sd]]=(a+b)/2, T=mid([...pads(p,f.name)].slice(2).concat([...pads(p,f.name)].slice(2))), g=Math.atan2(((T[0]-o[0])*e[0]+(T[1]-o[1])*e[1])*out,o[2]-T[2])*57.296; if(g<angle) a=m; else b=m; } return (a+b)/2; }
  function reachOut(f){ const x=step.t, up=step.up, k=f.name[0]==='B'?'B':'T', sd=f.name[1], j=m=>hq[k+m+sd], T=.55+up+.75, w=ease(x/.5)*(1-ease((x-T+.6)/.6)), s=ease((x-.38)/1.05)*(1-ease((x-T+1.35)/.95)), shake=s*(.012*Math.sin(41*x)+.008*Math.sin(57*x))*ease((x-1.5)/.5), more=(step.angle?.1:.12)*ease((x-1.7)/.9);
    const tuck={hipR:0,hipP:-1.35,knee:1.25,hock:-.75,ankle:0,toe:.1}, long={hipR:0,hipP:0,knee:-.3,hock:.75,ankle:0,toe:.45}; if(step.angle&&(step.hp===undefined||x<1.4)) step.hp=aimLeg(f,long,step.angle); long.hipP=(step.angle?step.hp:.16)+more;
    over=o=>{ for(const m in tuck){ const i=j(m), t=tuck[m]+(long[m]-tuck[m])*s+(m==='hipP'||m==='toe'?shake:m==='knee'?.6*shake:0); o[i]+=(t-o[i])*w; } }; const side=k==='B'?1:-1; hold={...step.hold,x:(step.hold.x||0)-side*.03*s,pitch:(step.hold.pitch||0)-side*.05*s,yaw:0};
    if(x>=T){ over=null; hold={}; step=null; plan.unshift({hold:{},pause:.8}); } }

  // one paw: first the weight, then up, over and down
  function foot(){ const f=feet[step.leg];
    if(!step.ready){ const l=lean(f.i,.035); hold=step.lean.h; if(l.margin>Math.min(.02,step.lean.room-.012)&&step.t>=(step.fix?.45:.6)||step.t>1.6){ step.ready=true; step.t=0; step.A=f.P.map(p=>[...p]); step.B=step.fix?spot(f):step.A; step.hold={...hold}; f.moved=true; f.bad=false; f.steps=(f.steps||0)+1; } return; }
    if(step.far) return reachOut(f);
    const {A,B}=step, up=step.up||0, d=Math.hypot(...mid(A).map((v,a)=>v-mid(B)[a])), rise=up?.55:.26, down=up?.6:.3, T=rise+up+down, x=step.t, L=x<rise?ease(x/rise):x<rise+up?1:1-ease((x-rise-up)/down), go=ease((x-rise*.35)/(T-rise*.35-down*.25));
    const height=up?.12:.05+.25*Math.min(d,.12), droop=up?.55*L:.42*Math.sin(Math.PI*Math.min(1,x/(T*.8)))*(x<T*.8?1:0), dangle=up?.05*Math.sin(5*x)*L*Math.max(0,1-(x-rise)/(up+.01)*.7):0, F=api.flatShape(f.name), cA=mid(A), cB=mid(B), hA=headOf(A,f.name), hB=headOf(B,f.name); let h=[hA[0]+(hB[0]-hA[0])*go,hA[1]+(hB[1]-hA[1])*go]; const hl=Math.hypot(...h)||1; h=h.map(v=>v/hl);
    const back=1-ease(x/(rise*.9)), fA=print(f.name,cA,hA), tuck=up?.05*L:0, c=[0,1].map(a=>cA[a]+(cB[a]-cA[a])*go-h[a]*tuck);      // back: the tipped shape it had, fading out as it lifts
    const land=up?ease((x-rise-up)/(down*.8)):1;
    f.bend=(1-ease((x-T+SINK.off)/(SINK.off-.04)));      // a knee that was bent backwards swings forwards while the paw is in the air
    f.P=F.map(([u,v],i)=>{ const a=droop+dangle, uu=u*Math.cos(a), z=-u*Math.sin(a)+Math.abs(Math.sin(a))*.0885; return [c[0]+uu*h[0]-v*h[1],c[1]+uu*h[1]+v*h[0],.035+height*L+z].map((p,k)=>p+(A[i][k]-fA[i][k])*back); });
    if(x>=T){ f.bend=0; f.P=B; f.from=B; hold={}; step=null; if(plan[0]?.leg===undefined) plan.unshift({hold:{},pause:.7}); } }

  return {start,advance,tail(i){ const T=tails[i], g=swing(T); return {ph:T.ph,amp:g.amp,v:6.283*g.hz*g.amp*Math.cos(T.ph)}; },do(m){ if(step?.leg!==undefined||doing===1||deep||step?.act||feet.some(f=>f.fly)) return false; plan=[]; step=null; hold={}; wag=[0,0]; choose(m); wait=1e9; return true; }, get doing(){ return doing; }, get miss(){ return miss; }, get costs(){ return costs; }, get deep(){ return deep; }, get feet(){ return feet; }, get hold(){ return hold; }, get step(){ return step; }, com:()=>com(q), margin:i=>lean(i,0).margin};
}
