// Getting about on four legs, drawn by code like the gaits on two (idle-two.js). It wraps the idle on four legs (idle.js): while he stands, that one plays; told to go, this one takes over from exactly how he stands, and hands him back when he has stopped.
// Both halves of him are the same, with their legs pointing towards each other, so either end can go first. Sent the other way he doesn't turn round: he just sets off with his other end in front ("swap ends", as Mixmo's robot dog does).
import {makeIdle,makeLegs,mood,swing,tailState} from './idle.js';
export const ROAM4={walk4:'Walking',trot4:'Trotting',run4:'Running',turn4:'Turning round'}, GOING4=50, NAMES4B=Object.fromEntries(Object.values(ROAM4).map((n,i)=>[GOING4+i,n]));
const clamp=(x,a,b)=>x<a?a:x>b?b:x, ease=x=>{ x=clamp(x,0,1); return x*x*x*(x*(6*x-15)+10); }, lerp=(a,b,k)=>a+(b-a)*k, wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e], about=(ax,t)=>{ const s=Math.sin(t/2); return [Math.cos(t/2),ax[0]*s,ax[1]*s,ax[2]*s]; }, inv=([w,x,y,z])=>[w,-x,-y,-z];
const turnOf=q=>{ if(q[0]<0) q=q.map(v=>-v); const n=Math.hypot(q[1],q[2],q[3]), k=n<1e-9?2:2*Math.atan2(n,q[0])/n; return [q[1]*k,q[2]*k,q[3]*k]; }, turned=r=>{ const n=Math.hypot(...r); return n<1e-9?[1,0,0,0]:about(r.map(v=>v/n),n); };
const PAD=.035, LEGS=['BL','BR','TL','TR'], LEGJ=['hipR','hipP','knee','hock','ankle','toe'];
// at: when in the cycle each paw lands: back left, back right, front left, front right, seen the way he goes. Walk: one paw after another. Trot: opposite corners together. Run: a gallop like a dog's: both back paws, then both front ones, then none.
// v: metres a second. cycle: seconds. down: the part of it a paw is on the floor. high: how high it is lifted. z: how high his middle is. turn: radians a second. wag: livelier tails.
// bob: how far he goes up and down. rock: from end to end. flex: how far each joint of his back folds and stretches. swing: how far his hips turn with each step. out: how much further out than usual the paws stand, or closer in under his hips. sway: how far his weight goes over the paws that are down, and how far he tips with it.
export const GAITS=[{at:[0,.5,.25,.75],v:.62,cycle:1.02,down:.65,high:.085,z:.605,bob:.009,rock:.016,flex:.015,swing:.11,sway:[.020,.035],out:.03,pass:[-.02,.05],turn:1.1,wag:.25},{at:[0,.5,.5,0],v:1.3,cycle:.6,down:.42,high:.12,z:.595,bob:.026,rock:.012,flex:.03,swing:.10,sway:[.005,.012],out:-.05,pass:[-.05,.16],turn:1.5,wag:.6},{at:[0,.11,.56,.45],v:2.45,cycle:.5,down:.30,high:.15,z:.585,bob:.042,rock:.13,flex:.10,swing:.03,sway:[0,0],out:-.04,pass:[-.03,.17],turn:1.9,wag:1}];
// pass: faster than a walk his paws reach past each other under his belly. The pair at the end that leads tucks in, the other pair goes round the outside, like the pushmi-pullyu horse's. How far each pair stands from its usual line, in metres.
// AIR: no leg may touch another. How hard a leg in the air and one on the floor keep clear, and how much air they want, in metres. SPLAY: how the outside pair turns its knees out while it swings through.
export const AIR={fly:2.5,stand:.8,gap:.026}, NEAT=.1, SPLAY=.7;
const TOP4=2.6;      // the fastest he goes on four legs
export const OUT=.14, SIDE=.17, BACK=-.30;      // where a paw stands: outwards along him from the middle of his hips, and sideways from his middle line. His toes point inwards, towards the other half's. BACK: how his back joints are bent when he just stands

export function makeFour(api,{rand=Math.random,DT=.02}={}){
  const {M,hinges}=api, idle=makeIdle(api,{rand,DT}), legs=makeLegs(M,api), hq=Object.fromEntries(hinges.map(h=>[h.name,h.q])), by=Object.fromEntries(hinges.map(h=>[h.name,h])), SPINE=hinges.filter(h=>/belly|waist/.test(h.name));
  const mid=P=>[0,1,2].map(a=>P.reduce((s,p)=>s+p[a],0)/4), print=(name,c,h)=>api.flatShape(name).map(([f,a])=>[c[0]+f*h[0]-a*h[1],c[1]+f*h[1]+a*h[0],PAD]);
  let q,t,G=null,cmd=null,auto=null,moods=[{},{}],tails,left=9,seed=0,then=null,last;
  const start=(live,vel,m=[{},{}])=>{ q=Array.from(live); last=[...q]; moods=m; G=null; auto=null; t=0; left=5+8*rand(); idle.start(live,vel,m); };
  // lying along e, belly down: which way his middle is turned
  const base=y=>{ const c=Math.cos(y), s=Math.sin(y), R=[0,s,-c,0,-c,-s,-1,0,0]; const w=Math.sqrt(Math.max(0,1+R[0]+R[4]+R[8]))/2; if(w>.1) return [w,(R[7]-R[5])/(4*w),(R[2]-R[6])/(4*w),(R[3]-R[1])/(4*w)]; const x=Math.sqrt(Math.max(0,1+R[0]-R[4]-R[8]))/2; if(x>.1) return [(R[7]-R[5])/(4*x),x,(R[1]+R[3])/(4*x),(R[2]+R[6])/(4*x)]; const z=Math.sqrt(Math.max(0,1-R[0]-R[4]+R[8]))/2; return [(R[3]-R[1])/(4*z),(R[2]+R[6])/(4*z),(R[5]+R[7])/(4*z),z]; };
  const axes=()=>{ const c=Math.cos(G.yaw), s=Math.sin(G.yaw); G.e=[c,s,0]; G.n=[-s,c,0]; };
  let curl=null, homes=null;
  // where each hip is when he just stands, along him and sideways, and which way the back joints curl him to the left
  function measure(){ const p=Array(q.length).fill(0), b=base(0); p[2]=.6; for(let i=0;i<4;i++) p[3+i]=b[i]; for(const k of 'BT') for(const j of ['bellyP','waistP']) p[hq[k+j]]=BACK; homes=LEGS.map(l=>{ const h=legs.hips(p,l).o, out=Math.sign(h[0]), side=Math.sign(mid(legs.pads(p,l))[1]); return [h[0]+out*OUT,side*SIDE,out,side]; });      // a pair of legs shares one hip point, so left and right come from the paws
    curl={}; for(const k of 'BT'){ const r=[...p]; r[hq[k+'waistR']]+=.1; const a=legs.hips(p,k+'L').o, c=legs.hips(r,k+'L').o; curl[k]=Math.sign(c[1]-a[1]); } }
  function setOff(){ if(G) return; if(!homes) measure(); if(!last) last=[...q]; q=[...last]; const B=[0,1].map(a=>(legs.hips(q,'BL').o[a]+legs.hips(q,'BR').o[a])/2), T=[0,1].map(a=>(legs.hips(q,'TL').o[a]+legs.hips(q,'TR').o[a])/2), yaw=Math.atan2(B[1]-T[1],B[0]-T[0]);
    G={yaw,D:1,v:0,om:0,ph:0,g:0,m:0,age:0,b:q.slice(0,2),z:q[2],zv:0,pull:[0,0],spin:turnOf(mul(q.slice(3,7),inv(base(yaw)))),carry:SPINE.map(h=>q[h.q]-(/P$/.test(h.name)?BACK:0)),curl:0,at:null,bob:0,k:[0,0],zw:0};
    axes(); G.feet=LEGS.map((name,i)=>{ const P=legs.pads(q,name); return {name,i,P,go:null,cyc:0,pull:0,bend:0,free:0,out:homes[i][2],side:homes[i][3]}; });
    tails=['B','T'].map((k,i)=>({p:hq[k+'tailP'],y:hq[k+'tailY'],p0:idle.tail(i).p0,off:q[hq[k+'tailP']]-idle.tail(i).p0,now:0,...mood(idle.tail(i),q[hq[k+'tailY']],rand)}));
    const C=cmd||auto, to=C?wrap(C.dir-yaw):0; if(Math.abs(to)>1.75) G.D=-1; G.at=GAITS[0].at.slice(); G.ph=.93; seed=rand()*100; }
  const mix=k=>{ const a=GAITS[Math.floor(G.g)], b=GAITS[Math.min(2,Math.floor(G.g)+1)]; return lerp(a[k],b[k],G.g%1); };
  // which place in a gait's list a paw has, now that end D leads
  const place=f=>(f.out*G.D>0?2:0)+(f.side*G.D>0?0:1);
  function lift(f,d,o){ const A=legs.pads(q,f.name).map(p=>[...p]), cA=mid(A); f.go={A,cA,fA:print(f.name,cA,o.h),t:0,d,...o,bent:f.bend}; f.free=0; }
  function fly(f){ const g=f.go; g.t+=DT; const x=clamp(g.t/g.d,0,1); if(x<.85||!g.to){ g.to=g.track(g.d-g.t); } const k=lerp(ease(x),x,.25), L=Math.sin(Math.PI*x)**1.5*(1+.25*Math.cos(Math.PI*x)), back=1-ease(x/.8), y=g.yaw(Math.max(0,g.d-g.t)), h=[-Math.cos(y)*f.out,-Math.sin(y)*f.out], toe=g.toe*Math.sin(Math.PI*Math.min(1,x/.85));
    const C=[0,1].map(a=>lerp(g.cA[a],g.to[a],k)); f.P=api.flatShape(f.name).map(([u,s],i)=>{ const uu=u*Math.cos(toe), dz=-u*Math.sin(toe)+Math.abs(Math.sin(toe))*.0885; return [C[0]+uu*h[0]-s*h[1],C[1]+uu*h[1]+s*h[0],PAD+g.high*L+Math.max(0,dz)].map((p,j)=>p+(g.A[i][j]-(j<2?g.fA[i][j]:PAD))*back); }); if(f.raise) for(const p of f.P) p[2]+=f.raise;
    f.bend=Math.max(g.bent*(1-ease(g.t/.2)),ease(g.t/.16))*(1-.35*ease((g.t-g.d+.22)/.2)); if(x>=1&&!(f.late>.006&&g.t<g.d+.2)){ const is=mid(legs.pads(q,f.name)); f.P=print(f.name,f.late>.015?is:g.to,h); f.go=null; } }
  function stroll(m){ const y=G?G.yaw+(G.D<0?Math.PI:0):heading(); auto={m,t:0,T:m==='turn4'?9:m==='run4'?2.5+1.5*rand():2.5+2.5*rand(),dir:m==='turn4'?y+(rand()<.5?-1:1)*(1.3+.4*rand()):y+(rand()-.5)*1.4+(rand()<.4?Math.PI:0),go:m==='turn4'?0:1,gait:m==='trot4'?1:m==='run4'?2:0}; setOff(); }
  function heading(){ const p=last||q, B=legs.hips(p,'BL').o, T=legs.hips(p,'TL').o; return Math.atan2(B[1]-T[1],B[0]-T[0]); }

  function go(){ G.age+=DT; t+=DT; if(auto){ auto.t+=DT; if(auto.t>auto.T) auto=null; } const C=cmd||auto; // His speed picks the gait: trot from 0.92 m/s up, run from 1.85 up. Slowing down he keeps to the faster one a little longer, so he never flickers between two
    const V=C?Math.min(TOP4,C.v??GAITS[C.gait||0].v)*C.go:0; if(C){ let k=G.kind??0; if(k===0&&V>.92) k=1; if(k===1&&V>1.85) k=2; if(k===2&&V<1.65) k=1; if(k===1&&V<.8) k=0; G.kind=k; }
    let rem=C?wrap(C.dir-G.yaw-(G.D<0?Math.PI:0)):0;
    if(auto&&!cmd&&auto.go===0&&Math.abs(rem)<.06) auto=null;
    // the way he should go is more behind him than in front: he stops and lets his other end lead
    if(cmd?.cruise&&(G.next=(G.next??5+6*rand())-DT)<=0){ G.next=7+9*rand(); G.wag=2.6; } G.wag=Math.max(0,(G.wag||0)-DT);      // while he just keeps going he now and then has a good wag
    let swap=C&&C.go>0&&Math.abs(rem)>1.75; if(swap&&Math.abs(G.v)<.12){ G.D=-G.D; for(const f of G.feet) f.cyc=0; G.at=GAITS[Math.round(G.g)].at.slice(); swap=false; rem=wrap(C.dir-G.yaw-(G.D<0?Math.PI:0)); }
    const gait=C&&!swap&&Math.abs(rem)<1.1?G.kind:0; G.g+=clamp(gait-G.g,-DT*2.4,DT*1.9); G.m=clamp(G.m+DT*(C||Math.abs(G.v)>.1?2.2:-2.2),0,1);
    const low=G.z<.545&&G.age<1.2;      // out of a deep stretch he comes up before he lifts a paw
    const want=C&&!swap&&!low?Math.min(V,G.g<1?lerp(1,1.9,G.g):lerp(1.9,TOP4,G.g-1))*clamp((Math.cos(rem)-.3)/.5,0,1):0; G.v+=clamp(want-G.v,-DT*(1.2+1.5*G.g),DT*(1+1.1*G.g)); const om=swap||low?0:Math.sign(rem)*Math.min(mix('turn'),Math.abs(rem)*2.4)*ease((G.age-.05)/.35); G.om+=clamp(om-G.om,-6*DT,6*DT); G.yaw+=G.om*DT; axes(); const {e,n}=G, D=G.D;
    const cyc=mix('cycle')*(1-.18*(1-clamp(G.v/.4,0,1)))*(1-.14*clamp(Math.abs(G.om),0,1))*lerp(1,clamp(G.v/mix('v'),.6,1.3)**-.4,clamp(G.v/.4-.5,0,1)), down=mix('down'), stuck=Math.max(0,...G.feet.map(f=>f.go?0:f.pull-.003-.012*clamp(G.g,0,1))), held=1-clamp(stuck/.015,0,1); G.ph=(G.ph+DT/cyc)%1; for(const a of [0,1]) G.b[a]+=e[a]*D*G.v*DT*held;
    const goal=G.g<.5?0:G.g<1.5?1:2, moving=C||G.v>.08; for(let i=0;i<4;i++){ let d=GAITS[goal].at[i]-G.at[i]; d-=Math.round(d); G.at[i]+=clamp(d,-DT*.9,DT*.9); }
    if(stuck>0) for(const f of G.feet) if(f.go&&f.go.t<f.go.d*.8) f.go.t+=DT*.6;      // a paw at the end of its reach holds him back, and the ones in the air hurry
    const pass=[0,1].map(i=>{ const a=GAITS[Math.floor(G.g)].pass[i], b=GAITS[Math.min(2,Math.floor(G.g)+1)].pass[i]; return lerp(a,b,G.g%1)*lerp(clamp((G.v-.6)/.25,0,1),1,clamp(G.g,0,1)); });
    const home=(f,y,at)=>{ const c=Math.cos(y), s=Math.sin(y), [hx,hy]=homes[f.i], w=hy+Math.sign(hy)*pass[f.out*D>0?0:1]*G.m, l=hx+f.out*mix('out')*G.m; return [at[0]+c*l-s*w,at[1]+s*l+c*w]; };
    // Where his middle will be, and which way he will lie, T seconds from now, on the bend he is taking. Each paw lands where it will be right under him half-way through its time on the floor. In a bend too: without that, one leg landed wrong every stride and had to step again.
    const later=T=>{ let a=G.om*T; if(C&&Math.sign(rem)===Math.sign(a)) a=Math.sign(a)*Math.min(Math.abs(a),Math.abs(rem)+.02); const k=Math.abs(a)<1e-4?1:Math.sin(a/2)/(a/2), y=G.yaw+a/2, L=D*G.v*T*k; return [G.yaw+a,[G.b[0]+Math.cos(y)*L,G.b[1]+Math.sin(y)*L]]; };
    for(const f of G.feet){ const p=(G.ph-G.at[place(f)]+2)%1, most=G.g<1.5?2:4, h=[-e[0]*f.out,-e[1]*f.out], off=(()=>{ const a=home(f,G.yaw,G.b), m=mid(f.P); return Math.hypot(a[0]-m[0],a[1]-m[1]); })(), busy=G.feet.filter(o=>o.go).length;
      const due=p>=down&&p<down+.28&&f.cyc!==1&&(moving||off>.035), sore=f.pull>.004+.014*clamp(G.g,0,1)||off>.34+.05*clamp(G.g-1,0,1);      // at speed a leg may lag a little without that meaning it can't reach
      if(!f.go&&!low&&(due&&busy<most||sore&&busy<Math.max(3,most))){ f.cyc=1; const d=Math.max(.17,sore&&!due?.22:(1-p)*cyc); lift(f,d,{h,high:mix('high'),toe:f.out*D<0?lerp(.35,.8,G.g/2):.3,yaw:left=>later(left+down*cyc/2)[0],track:left=>{ const [ya,at]=later(left), [yb,bt]=later(left+down*cyc/2), a=home(f,ya,at), b=home(f,yb,bt), l=Math.hypot(b[0]-a[0],b[1]-a[1]), k=l>.25?.25/l:1; return [0,1].map(i=>a[i]+(b[i]-a[i])*k); }}); }
      if(p<down) f.cyc=0; const toes=f.out*D<0; f.free=f.go||!toes?0:ease((p-down+.2)/.2)*.8*clamp(G.v/.6,0,1); f.want=f.go?0:1.3*ease((p-down+.17)/.17)*clamp(G.v/.6,0,1); }
    // his body: up and down, rocking from end to end, folding and stretching his back, and curling into a turn, the leading end first
    // In a walk he is highest with a leg straight under him; in a trot and a run while no paw is down. In a run his back folds as his back legs swing in under him, and stretches as he reaches out in front, and the leading end comes up first.
    const w=6.283, m=G.m*clamp(G.v/.35,0,1), P=G.ph, run=clamp(G.g-1,0,1), jog=1-Math.abs(G.g-1), stroll1=clamp(1-G.g,0,1), wave=(at,n=1)=>Math.cos(w*n*(P-at)), up=m*mix('bob')*(stroll1*wave(.07,2)+Math.max(0,jog)*wave(-.04,2)+run*(.75*wave(.92)+.25*wave(.93,2))), rock=m*mix('rock')*((1-run)*wave(.40,2)+run*wave(.32)), flex=m*mix('flex')*((1-run)*wave(.30,2)+run*wave(.42));
    G.curl+=(clamp(G.om*.17+(C?clamp(rem,-1,1)*.10:0),-.32,.32)-G.curl)*.09; const go1=ease(G.age/.7), lead=k=>(k==='B'?1:-1)*D>0;
    SPINE.forEach((h,i)=>{ const k=h.name[0], P=/P$/.test(h.name), o=k==='B'?1:-1, leg=P?null:G.feet.find(f=>f.out===o&&f.side>0), g=P?BACK+flex:curl[k]*(lead(k)?1:.75)*G.curl-curl[k]*o*D*m*mix('swing')*Math.cos(w*(G.ph-G.at[place(leg)]+.04));      // the hip above a leg that reaches forward goes forward with it
      q[h.q]=clamp(g+G.carry[i]*(1-go1),h.lo,h.hi); });
    const tip=GAITS.map(g=>g.sway), gi=Math.min(1,Math.floor(G.g)), sw=[0,1].map(i=>m*lerp(tip[gi][i],tip[gi+1][i],G.g-gi)*wave(.465)); const r=mul(turned(G.spin.map(v=>v*(1-go1))),mul(about(n,-D*rock),mul(about(e,D*(-.05*G.om*clamp(G.v,0,1.5))+sw[1]),base(G.yaw)))), l=Math.hypot(...r); for(let i=0;i<4;i++) q[3+i]=r[i]/l;
    const W=lerp(6,13,clamp(G.g/2,0,1)), zt=mix('z')+.004*api.breath(); for(let i=0;i<2;i++){ const d=DT/2; G.zv+=d*(W*W*(zt-G.z)-2*W*G.zv); G.z+=d*G.zv; } q[0]=G.b[0]+n[0]*D*sw[0]; q[1]=G.b[1]+n[1]*D*sw[0]; q[2]=G.z+up;
    // the legs follow from where the paws are
    for(const f of G.feet) if(f.go) fly(f); else f.bend=Math.max(f.bend>.01?f.bend*.9:0,f.want||0);
    for(const f of [...G.feet].sort((a,b)=>!!a.go-!!b.go)){ const js=LEGJ.map(j=>hq[f.name[0]+j+f.name[1]]), was=js.map(j=>q[j]), clear={legs:LEGS.filter(l=>l!==f.name).map(l=>legs.bars(q,l)),k:!f.go?AIR.stand:f.go.t<f.go.d?AIR.fly:AIR.stand/2,air:AIR.gap}, neat=f.go?NEAT*clamp(G.g,0,1)*Math.sin(Math.PI*clamp(f.go.t/f.go.d,0,1)):0, lean=f.out*G.D>0?0:SPLAY*(f.name[1]==='L'?-1:1), tip=X=>!f.go&&f.free>.02?[0,1,2].map(k=>(X[2][k]+X[3][k])/2):mid(X), away=X=>{ const a=tip(X), c=tip(f.P); return Math.hypot(a[0]-c[0],a[1]-c[1],a[2]-c[2]); },
        bent=clear=>{ const P=legs.solve(q,f.name,f.P,14,true,f.go?0:f.free,0,f.bend,0,neat,lean,clear); return f.go?P:legs.solve(q,f.name,f.P,8,true,f.free,0,f.bend*.5,0,0,0,clear); }; let P=bent(clear);
      if(!f.go&&away(P)>.01){ const J=js.map(j=>q[j]), d=away(P); js.forEach((j,i)=>{ q[j]=was[i]; }); const X=bent(null); if(away(X)<d) P=X; else js.forEach((j,i)=>{ q[j]=J[i]; }); }      // a paw on the floor stays put, even if that costs some air
      f.pull=f.go?0:away(P); js.forEach((j,i)=>{ const lim=f.go?.42:.32; q[j]=was[i]+clamp(q[j]-was[i],-lim,lim); });
      const X=legs.pads(q,f.name); if(f.go){ const y=mid(X), z=mid(f.P); f.late=Math.hypot(y[0]-z[0],y[1]-z[1],y[2]-z[2]); f.raise=clamp((f.raise||0)*.8+Math.max(0,PAD+.002-Math.min(...X.map(p=>p[2]))),0,.05); } else { f.late=f.raise=0; if(!(f.free>.02)){ const x=X[2][0]+X[3][0]-X[0][0]-X[1][0], y=X[2][1]+X[3][1]-X[0][1]-X[1][1], l=Math.hypot(x,y); if(l>.05) f.P=print(f.name,mid(f.P),[x/l,y/l]); } } }
    const rise=(q[2]-(G.zl??q[2]))/DT, jolt=clamp((rise-G.zw)/DT,-14,14); G.zl=q[2]; G.zw=rise; G.k[0]+=DT*(-90*G.k[1]-9*G.k[0]-3.2*jolt); G.k[1]+=DT*G.k[0];
    tails.forEach((T,i)=>{ const big=Math.max(m*mix('wag')*clamp(G.v/.5+.3,0,1),G.wag>0?1:0); T.now+=(big-T.now)*.05; const g=swing(T,t); T.ph+=6.283*DT*g.hz; q[T.y]=g.amp*Math.sin(T.ph); T.off*=.94; q[T.p]=T.p0+T.off+clamp(G.k[1],-.4,.4); });
    last=[...q]; if(!C&&G.v<.03&&Math.abs(G.om)<.04&&G.feet.every(f=>!f.go)&&G.m<=0&&G.feet.every(f=>{ const a=home(f,G.yaw,G.b), c=mid(f.P); return Math.hypot(a[0]-c[0],a[1]-c[1])<.06; })||!C&&G.v<.03&&G.feet.every(f=>!f.go)&&(G.idle=(G.idle||0)+DT)>1.6){ const m2=tails.map(T=>tailState(T,t)); start(q,Array(M.nv).fill(0),m2); if(then){ next=then; then=null; } }
    return [...q]; }
  let next=null;
  function advance(){ if(cmd&&!G) setOff(); if(G) return go(); const out=idle.advance(); q=out; last=[...out]; if(idle.doing===0){ if(next){ if(idle.do(next)) next=null; } else if(api.S.wander&&(left-=DT)<=0){ left=7+9*rand(); const x=rand(); stroll(x<.55?'walk4':x<.75?'trot4':x<.87?'turn4':'run4'); } } return out; }
  return {start,advance,tail(i){ if(!G) return idle.tail(i); return tailState(tails[i],t); },
    do(m){ if(m in ROAM4){ if(idle.doing===1&&!G) return false; stroll(m); return true; } if(G&&m==='wag'){ G.wag=2.6; return true; } if(G){ auto=null; then=m; return true; } return idle.do(m); },
    resume({v,gait,dir}){ last=[...q]; cmd=null; auto={m:'walk4',t:0,T:gait>1?1.2:.8,dir,go:1,gait,v}; setOff(); G.v=Math.min(v,TOP4); G.kind=gait; G.g=gait; G.at=GAITS[gait].at.slice(); G.m=.6; G.age=.3; },
    halt(){ auto=then=next=null; },plays:m=>m==='wag',steer(c){ if(c){ if(!c.cruise) auto=then=next=null; cmd={dir:c.dir,go:1,gait:c.run?2:c.go>.75?1:0,v:c.v,cruise:c.cruise}; } else cmd=null; },
    get busy(){ return !G&&idle.doing===1; },get going(){ return G?{on:true,v:G.v,g:G.g,yaw:G.yaw,D:G.D,ph:G.ph}:{on:false,v:0,g:0,yaw:q?heading():0,D:1}; },get doing(){ if(!G) return idle.doing; const C=cmd||auto; return GOING4+(Math.abs(G.v)<.15&&Math.abs(G.om)>.2?3:G.g>1.5?2:G.g>.5?1:0); },get sigh(){ return G?0:idle.sigh; },get miss(){ return G?Math.max(...G.feet.map(f=>f.pull)):idle.miss; },get feet(){ return G?G.feet:idle.feet; },get inner(){ return idle; } };
}
