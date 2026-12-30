// Sculpting the maths: how a brush changes a recipe's numbers. Pure maths, no three.js, so
// tests and the worker can use it. Everything here is in the recipe's own units.
// Intended behaviour:
//  - Grab moves the points that define the solid shapes (middles, ends, tube points) near the brush,
//    Inflate changes their thickness, Clay adds shapes (or cuts), Smooth softens their joins
//  - handles change one shape
//  - smaller parts (eyes, glasses, hands when the body is grabbed) ride along in one piece with the
//    spot they are attached to, also outwards as it gets thicker. Take hold of one to change it by itself
//  - everything else with a position (joints, paint, layers, feathers, fine regions, pose shapes)
//    goes along with the solid shapes it sits on, so spots and bones stay in place on the body
//  - both sides of the body always change together, as mirrored shapes are written down only once
//  - limbs written as two separate parts (the dolphin's legs) count as mirrored too: a shape there and
//    its twin on the other side change as one, and Clay lays or carves on both
//  - a long capsule or tube grabbed in its middle gets a new point there, so it bends
import {shapeList,tilter} from './maths.js';
const mir=p=>[-p[0],p[1],p[2]], dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), r4=x=>Math.round(x*1e4)/1e4;

// The points that place a shape. These are the recipe's own arrays.
export const points=s=>s.points||(s.from?[s.from,s.to]:[s.at]);
export const radii=s=>s.points?(Array.isArray(s.r)?s.r:s.points.map(()=>s.r)):[s.r,s.r2??s.r];
// Solid shapes: {s, part, k (its place in the part), a, b}, with a the shape to measure to and b its mirrored copy.
export function solids(recipe){ const out=[]; recipe.parts.forEach((p,part)=>{ if(p.layerOf!==undefined) return; (p.shapes||[]).forEach((s,k)=>{ const [a,b]=shapeList([s],`Part ${part+1}, shape ${k+1}`); out.push({s,part,k,a,b}); }); }); return out; }
export function extent(S){ let lo=1/0, hi=-1/0; for(const {a} of S) if(!a.cut){ lo=Math.min(lo,a.lo[1]); hi=Math.max(hi,a.hi[1]); } return {lo,hi,h:Math.max(hi-lo,1e-6)}; }

// Pairs of separate shapes that are each other's mirror image: for every shape the number of its twin, or -1.
// Worked out from where they are, so nothing extra is written in the recipe.
export function twins(S){ const e=extent(S).h*4e-4, T=S.map(()=>-1), near=(a,b)=>Math.abs(a-b)<=e, x=o=>points(o.s)[0][0];
  const same=(a,b)=>{ const P=points(a.s), Q=points(b.s), r=radii(a.s), q=radii(b.s), t=mirTurn(a.s.turn||[0,0,0]), u=b.s.turn||[0,0,0]; return a.s.type===b.s.type&&!a.s.cut===!b.s.cut&&P.length===Q.length&&P.every((p,k)=>near(p[0],-Q[k][0])&&near(p[1],Q[k][1])&&near(p[2],Q[k][2]))&&(a.s.size?a.s.size.every((v,k)=>near(v,b.s.size[k])):r.every((v,k)=>near(v,q[k])))&&t.every((v,k)=>Math.abs(v-u[k])<.3); };
  S.forEach((a,i)=>{ if(a.s.mirror||T[i]>=0||points(a.s).every(p=>Math.abs(p[0])<=e)) return; for(let j=i+1;j<S.length;j++) if(T[j]<0&&!S[j].s.mirror&&near(x(a),-x(S[j]))&&same(a,S[j])){ T[i]=j; T[j]=i; break; } }); return T; }
const mirTurn=t=>[t[0],-t[1]||0,-t[2]||0];
// Gives shape t the numbers of s, on the other side. Its own joint stays.
function mirrorTo(t,s){ for(const k of ['type','at','from','to','points','r','r2','size','round','turn','blend']) delete t[k]; const c=JSON.parse(JSON.stringify(s)); for(const k of ['type','at','from','to','points','r','r2','size','round','turn','blend']) if(c[k]!==undefined) t[k]=['at','from','to'].includes(k)?mir(c[k]):k==='points'?c[k].map(mir):k==='turn'?mirTurn(c[k]):c[k]; }
// The part that is the other side of `part`, if most of its solid shapes have their twin there: else -1.
export function otherSide(S,T,part){ const n={}; let all=0; S.forEach((o,i)=>{ if(o.part!==part||o.a.cut) return; all++; const q=T[i]>=0?S[T[i]].part:part; if(q!==part) n[q]=(n[q]||0)+1; }); for(const q in n) if(n[q]>all/2) return +q; return -1; }

// How far along a shape's points q is: 1.25 is a quarter of the way from the second to the third.
export function along(s,q){ const P=points(s); if(P.length<2) return 0; const R=radii(s); let best=1/0, at=0;
  for(let i=0;i+1<P.length;i++){ const a=P[i], b=P[i+1]; let n=0, l=0; for(let k=0;k<3;k++){ const e=b[k]-a[k]; n+=(q[k]-a[k])*e; l+=e*e; } const t=l?Math.min(1,Math.max(0,n/l)):0, d=dist(q,mix(a,b,t))-(R[i]+(R[i+1]-R[i])*t); if(d<best){ best=d; at=i+t; } }
  return at; }

// part: only shapes of that part count, if it has any. Skin and spots go with their own part, or glass
// would tear where it meets a ring that moves another way.
// Which shapes a point goes along with: up to 4 of [shape number, side (1 or -1), along, share].
export const boxAway=(f,q)=>{ let s=0; for(let k=0;k<3;k++){ const d=q[k]<f.lo[k]?f.lo[k]-q[k]:q[k]>f.hi[k]?q[k]-f.hi[k]:0; s+=d*d; } return Math.sqrt(s); };
export function follower(S,part){ const C=[], soft=extent(S).h*.012, far=soft*4, own=part!==undefined&&S.some(o=>o.part===part&&!o.a.cut); S.forEach((o,i)=>{ if(o.a.cut||own&&o.part!==part) return; C.push([i,1,o.a]); if(o.b) C.push([i,-1,o.b]); });
  return q=>{ let best=1/0; const near=[]; for(const c of C){ const b=boxAway(c[2],q); if(b>best+far) continue; const d=b>0?Math.max(b,c[2].d(q)):c[2].d(q); if(d>best+far) continue; if(d<best) best=d; near.push([c,d]); }
    const top=near.filter(n=>n[1]<=best+far).sort((a,b)=>a[1]-b[1]).slice(0,4).map(([c,d])=>[c[0],c[1],along(S[c[0]].s,c[1]<0?mir(q):q),Math.exp((best-d)/soft)]), sum=top.reduce((n,t)=>n+t[3],0)||1; for(const t of top) t[3]/=sum; return top; }; }
// The part something sits on: a layer's, or for clothes the one they are worn on, down to a part that has shapes.
export function wornOn(recipe,i,seen=[]){ const p=recipe.parts[i], n=p.layerOf??(p.sheets&&!p.shapes?.length?p.attach:undefined), k=n===undefined?-1:recipe.parts.findIndex(q=>q.name===n); return k<0||seen.includes(k)?i:wornOn(recipe,k,[...seen,i]); }
// Everything else in a recipe that has a position. fn gets each [x, y, z] and may change it, and the
// part it is on if that is known.
function others(recipe,fn){ const each=(l,part)=>{ for(const p of l||[]) fn(p,part); }, shapes=(l,part)=>{ for(const s of l||[]) for(const p of points(s)) fn(p,part); }, zone=z=>{ if(z) shapes(z.within); };
  for(const [i,p] of recipe.parts.entries()){ const on=wornOn(recipe,i); if(p.layerOf!==undefined) shapes(p.shapes,on); for(const s of p.shapes||[]) shapes(s.except,on); for(const s of p.sheets||[]) for(const r of s.rows) each(r,on); for(const s of p.spots||[]) shapes(s.shapes,on); for(const l of p.paint||[]) shapes(l.shapes,on); for(const f of p.feathers||[]){ if(f.row) each(f.row.path); else fn(f.from); } zone(p.softenNear); }
  // Painted areas (areas.js) stay on the skin they were painted on.
  for(const a of recipe.areas||[]){ const on=a.parts.length>1?undefined:typeof a.parts[0]==='number'?a.parts[0]:recipe.parts.findIndex(q=>q.name===a.parts[0]); for(const s of a.strokes) s.points.forEach(p=>fn(p,on)); }
  for(const j of recipe.joints||[]){ fn(j.at); if(j.swing?.tip) fn(j.swing.tip); each(j.round); }
  // `joints` on a pose shape are left alone: they say where the changed body's joints end up, not where they are.
  for(const s of recipe.shapes||[]){ zone(s.relax); if(s.grow){ each(s.grow.from); each(s.grow.hide); } if(s.into){ each(s.into.limbs); shapes(s.into.shapes); shapes(s.into.ends); zone(s.into); } for(const [n,h] of [...Object.entries(s.parts||{}),...Object.entries(s.halfway||{})]) for(const q of Array.isArray(h)?h:[h]){ if(q.rows){ const i=recipe.parts.findIndex(p=>p.name===n); for(const net of q.rows) for(const r of net||[]) each(r,i<0?undefined:wornOn(recipe,i)); } if(q.at) fn(q.at); each(q.path); if(q.path) each(q.to); for(const [p] of q.pins||[]) fn(p); shapes(q.within); shapes(q.match); shapes(q.even); } } }

// The first solid shape along a ray (dir has length 1): {i, side, p}, or null. cuts: carved-out shapes count too.
export function pick(S,o,dir,cuts){ const C=[]; S.forEach((q,i)=>{ if(q.skip||q.a.cut&&!cuts) return; C.push([i,1,q.a]); if(q.b) C.push([i,-1,q.b]); }); if(!C.length) return null; const h=extent(S).h, p=[...o]; let t=0;
  for(let n=0;n<300;n++){ for(let k=0;k<3;k++) p[k]=o[k]+dir[k]*t; let best=1/0, c0; for(const c of C){ if(boxAway(c[2],p)>=best) continue; const d=c[2].d(p); if(d<best){ best=d; c0=c; } }
    if(best<h*.0008) return {i:c0[0],side:c0[1],p}; t+=Math.max(best*.8,h*.0004); if(t>h*400||best>h*60&&n>40) return null; } return null; }

// Shapes of smaller parts than the grabbed one, in groups that touch each other: {ids, middle}.
// on: the shapes it may sit on, all of bigger parts: a rivet goes with its cup, the cup with the arm.
// Biggest first, so what a group sits on has moved before it.
// middle: the group spans both sides of the body, like glasses, so it can't move sideways.
export function riders(S,main,h){ const size=[]; for(const {part,a} of S) if(!a.cut) size[part]=(size[part]||0)+(a.hi[0]-a.lo[0])*(a.hi[1]-a.lo[1])*(a.hi[2]-a.lo[2]);
  const thick=s=>s.size?Math.min(...s.size):0, left=new Set(S.map((o,i)=>i).filter(i=>S[i].part!==main&&(size[S[i].part]||0)<size[main])), out=[], tip=(o,f)=>points(o.s).some((p,k)=>f.d(p)-(o.s.size?thick(o.s):radii(o.s)[k])<h*.004), touch=(a,b)=>tip(a,b.a)||tip(b,a.a), over=o=>!o.b||tip(o,o.b);
  const sizeOf=i=>size[S[i].part]||0;
  while(left.size){ const ids=[left.values().next().value]; left.delete(ids[0]); for(const i of ids) for(const j of [...left]) if(S[j].part===S[i].part&&touch(S[i],S[j])){ ids.push(j); left.delete(j); } out.push({ids,size:sizeOf(ids[0]),middle:ids.some(i=>over(S[i]))}); } return out.sort((a,b)=>b.size-a.size).map(g=>({...g,on:S.map((o,i)=>i).filter(i=>!S[i].a.cut&&(S[i].part===main||sizeOf(i)>g.size))})); }

// 1 near the middle of the brush, easing to 0 at its edge.
const CORE=.45, fall=d=>{ if(d<=CORE) return 1; if(d>=1) return 0; const t=(1-d)/(1-CORE); return t*t*(3-2*t); };
/* ---- a change in progress ---- every tool edits some solid shapes, then calls settle(), which works out
   from their old and new numbers where everything that sits on them goes. */
const snap=s=>({P:points(s).map(p=>[...p]),R:[...radii(s)],size:s.size?[...s.size]:s.type==='sphere'?[s.r,s.r,s.r]:null,turn:s.turn||null});
const sizeNow=s=>s.size||[s.r,s.r,s.r], STILL={out:v=>v,into:v=>v}, turning=t=>t?tilter(t):STILL;
// [x, y, z] degrees from a function that turns directions (see tilter in maths.js).
export function degrees(out){ const [a,b,c]=[[1,0,0],[0,1,0],[0,0,1]].map(out), d=180/Math.PI; return [Math.atan2(-c[1],c[2])*d,Math.asin(Math.max(-1,Math.min(1,c[0])))*d,Math.atan2(-b[0],a[0])*d]; }
function change(recipe,main){ const S=solids(recipe), old=S.map(o=>snap(o.s)), h=extent(S).h, on=S.map(()=>false), G=riders(S,main,h), rider=new Set(G.flatMap(g=>g.ids)), base=S.map(o=>JSON.parse(JSON.stringify(o.s))), goes=new Map(), along=part=>{ if(!goes.has(part)) goes.set(part,follower(S,part)); return goes.get(part); };
  // A group goes with the part under it, at its point nearest to that.
  for(const g of G){ let best=1/0, q, part; for(const i of g.ids) for(const p of points(S[i].s)) for(const j of g.on){ const o=S[j], b=Math.min(boxAway(o.a,p),o.b?boxAway(o.b,p):1/0); if(b>best) continue; const d=Math.min(o.a.d(p),o.b?o.b.d(p):1/0); if(d<best){ best=d; q=p; part=o.part; } } g.q=q&&[...q]; g.f=q?along(part)(q):[]; }
  const go=along(undefined), rest=[], fine=[], tmp=[0,0,0], ran=f=>f.some(n=>on[n[0]]); others(recipe,(p,part)=>rest.push([p,[...p],along(part)(p)]));
  for(const p of recipe.parts) if(p.fine){ const A=[...p.fine.from], B=[...p.fine.to]; fine.push([p.fine,Array.from({length:8},(_,k)=>{ const v=[k&1?B[0]:A[0],k&2?B[1]:A[1],k&4?B[2]:A[2]]; return [v,go(v)]; })]); }
  // How far a point goes that sits on shapes f: along with their middle line, and out as they get thicker.
  // from: the numbers q belongs to, if not the ones from before the change (see shot).
  function carry(f,q,o=[0,0,0],from=old){ o[0]=o[1]=o[2]=0; for(const [i,side,t,w] of f){ if(!on[i]) continue; const was=from[i], s=S[i].s, P=points(s), k=Math.min(Math.floor(t),P.length-1), n=Math.min(k+1,P.length-1), u=t-k, a=mix(was.P[k],was.P[n],u), b=mix(P[k],P[n],u), v=[q[0]*side-a[0],q[1]-a[1],q[2]-a[2]]; let e;
      if(was.size){ const z=sizeNow(s); e=v; if(s.turn||was.turn||z.some((x,j)=>x!==was.size[j])) e=turning(s.turn).out(turning(was.turn).into(v).map((x,j)=>x/was.size[j]*z[j])); }
      else { const R=radii(s), g=(R[k]+(R[n]-R[k])*u)/((was.R[k]+(was.R[n]-was.R[k])*u)||1); e=[v[0]*g,v[1]*g,v[2]*g]; }
      for(let x=0;x<3;x++) o[x]+=(b[x]-a[x]+e[x]-v[x])*w*(x?1:side); } return o; }
  // How a group turns with the shape it is on, or null. One that spans the middle can only nod.
  function spin(g){ const [i,side]=[...g.f].sort((a,b)=>b[3]-a[3])[0], t=S[i].s.turn, w=old[i].turn; if(!on[i]||JSON.stringify(t||0)===JSON.stringify(w||0)) return null; const A=turning(t), B=turning(w), out=v=>{ const r=A.out(B.into(side<0?mir(v):v)); return side<0?mir(r):r; }; if(g.middle&&Math.abs(out([1,0,0])[0]-1)>1e-6) return null; return out; }
  function settle(){ for(const g of G) if(ran(g.f)){ carry(g.f,g.q,tmp); if(g.middle) tmp[0]=0; const d=[...tmp], r=spin(g); for(const i of g.ids){ on[i]=true; const s=S[i].s; points(s).forEach((p,k)=>{ const o=old[i].P[k], v=r?r(o.map((x,a)=>x-g.q[a])):null; for(let x=0;x<3;x++) p[x]=(v?g.q[x]+v[x]:o[x])+d[x]; }); if(s.size){ const w=turning(old[i].turn); if(r) s.turn=degrees(v=>r(w.out(v))); else if(old[i].turn) s.turn=[...old[i].turn]; else delete s.turn; } } }
    for(const [p,was,f] of rest) if(ran(f)){ carry(f,was,tmp); for(let x=0;x<3;x++) p[x]=was[x]+tmp[x]; }
    for(const [f,c] of fine) if(c.some(x=>ran(x[1]))){ const l=[1/0,1/0,1/0], h=[-1/0,-1/0,-1/0]; for(const [v,g] of c){ carry(g,v,tmp); for(let x=0;x<3;x++){ l[x]=Math.min(l[x],v[x]+tmp[x]); h[x]=Math.max(h[x],v[x]+tmp[x]); } } for(let x=0;x<3;x++){ f.from[x]=l[x]; f.to[x]=h[x]; } } }
  // Shape i back to its old numbers, so a drag is always worked out from where it began.
  function reset(i){ const s=S[i].s; for(const k of Object.keys(s)) delete s[k]; Object.assign(s,JSON.parse(JSON.stringify(base[i]))); }
  const tidy=p=>{ for(let x=0;x<3;x++) p[x]=r4(p[x]); };
  function end(){ S.forEach((o,i)=>{ if(on[i]) tidyShape(o.s); }); for(const [p,,f] of rest) if(ran(f)) tidy(p); for(const [f,c] of fine) if(c.some(x=>ran(x[1]))){ tidy(f.from); tidy(f.to); } }
  return {S,old,on,rider,h,carry,settle,reset,end,shot:()=>S.map(o=>snap(o.s))}; }
function tidyShape(s){ for(const p of points(s)) for(let x=0;x<3;x++) p[x]=r4(p[x]); if(Array.isArray(s.r)) s.r=s.r.map(r4); else if(s.r!==undefined) s.r=r4(s.r); for(const k of ['r2','blend','round']) if(s[k]!==undefined) s[k]=r4(s[k]); if(s.size) s.size=s.size.map(r4); if(s.turn){ s.turn=s.turn.map(x=>Math.round(x*10)/10||0); if(s.turn.every(x=>!x)) delete s.turn; } }

/* ---- shape numbers ---- */
const least=h=>h*.0015;
function setRadius(s,k,v){ if(s.points){ if(!Array.isArray(s.r)) s.r=s.points.map(()=>s.r); s.r[k]=v; } else if(s.from){ if(s.r2===undefined) s.r2=s.r; if(k) s.r2=v; else s.r=v; } else s.r=v; }
function setSize(s,z,h){ if(s.type==='sphere'){ if(Math.max(...z)-Math.min(...z)<1e-9){ s.r=Math.max(least(h),z[0]); return; } s.type='ellipsoid'; delete s.r; } s.size=z.map(x=>Math.max(least(h),x)); if(s.round) s.round=Math.min(s.round,Math.min(...s.size)*.98); }
export const thin=s=>s.points||s.from?Math.min(...radii(s)):Math.min(...sizeNow(s));
// A new point at `t` along a capsule or tube, which looks the same after it. Returns its number.
function split(s,t){ const P=points(s), r=radii(s), k=Math.min(Math.floor(t),P.length-2), u=t-k, pts=P.map(p=>[...p]), rs=[...r]; pts.splice(k+1,0,mix(P[k],P[k+1],u).map(r4)); rs.splice(k+1,0,r4(r[k]+(r[k+1]-r[k])*u)); s.type='tube'; s.points=pts; s.r=rs; delete s.from; delete s.to; delete s.r2; return k+1; }
// Where a brush of radius R takes hold of shape s, near q: {mid, added}. Too far from any of its points: it gets a new one there.
function hold(s,q,R,i){ const P=points(s); if(P.length<2) return {mid:[...P[0]],added:null}; const t=along(s,q), k=Math.min(Math.floor(t),P.length-2), u=t-k, r=radii(s), on=mix(P[k],P[k+1],u), end=u<.5?k:k+1, gap=dist(on,P[end]), thick=r[k]+(r[k+1]-r[k])*u;
  if(gap<=R*CORE) return {mid:on,added:null}; if(gap<=thick*.8) return {mid:[...P[end]],added:null}; const n=split(s,t); return {mid:[...points(s)[n]],added:{i,at:t}}; }

/* ---- brushes ---- each returns {S, on, W, carry, added, end, ...}. W: how strongly each point is held, for the glow.
   added: {i, at} if shape i got a new point `at` along its old ones. end(): tidy the numbers. */
// Grab: to([x,y,z]) is how far the finger has gone.
export function grab(recipe,hit,R){ const side=hit.side, S0=solids(recipe), {mid,added}=hold(S0[hit.i].s,side<0?mir(hit.p):hit.p,R,hit.i), c=change(recipe,S0[hit.i].part), {S,on,old,rider}=c, two=mir(mid);
  const W=S.map((o,i)=>points(o.s).map(p=>rider.has(i)?[0,0]:[fall(dist(p,mid)/R),fall(dist(p,two)/R)])); S.forEach((o,i)=>{ on[i]=W[i].some(w=>w[0]||w[1]); });
  // Near the middle of the body both hands of the brush reach the same point: share it, don't add it up.
  function to(d){ const a=side<0?mir(d):d, b=mir(a); S.forEach((o,i)=>{ if(!on[i]||rider.has(i)) return; points(o.s).forEach((p,k)=>{ const [u,v]=W[i][k], n=u+v; for(let x=0;x<3;x++) p[x]=old[i].P[k][x]+(n?(u*u*a[x]+v*v*b[x])/n:0); }); }); c.settle(); }
  return {...c,W,added,side,to}; }
// How strongly a brush at q holds each point of each shape, measured from their surface. Both sides alike.
function reach(c,q,R,hit){ const two=mir(q); return c.S.map((o,i)=>{ if(o.a.cut||c.rider.has(i)) return points(o.s).map(()=>[0]); const P=points(o.s), r=radii(o.s); if(P.length<2){ const d=Math.min(o.a.d(q),o.a.d(two)); return [[fall(Math.max(0,d)/R)]]; }
    const w=P.map((p,k)=>[fall(Math.max(0,Math.min(dist(p,q),dist(p,two))-r[k])/R)]);
    if(i===hit?.i){ const t=along(o.s,hit.side<0?mir(q):q), k=Math.min(Math.floor(t),P.length-2), u=t-k; w[k][0]=Math.max(w[k][0],1-u); w[k+1][0]=Math.max(w[k+1][0],u); } return w; }); }
// Inflate: step(hit, amount) makes what is under the brush thicker, or thinner if amount is below 0.
export function inflate(recipe,hit,R){ const S0=solids(recipe), {added}=hold(S0[hit.i].s,hit.side<0?mir(hit.p):hit.p,R,hit.i), c=change(recipe,S0[hit.i].part), g={...c,W:c.S.map(o=>points(o.s).map(()=>[0])),added};
  g.step=(at,n)=>{ g.W=reach(c,at.p,R,at); c.S.forEach((o,i)=>{ const w=g.W[i]; if(!w.some(x=>x[0]>0)) return; c.on[i]=true; const s=o.s; if(s.type==='box'||s.size||s.type==='sphere') setSize(s,sizeNow(s).map(x=>x*Math.exp(n*w[0][0])),c.h); else { const r=radii(s).map((x,k)=>Math.max(least(c.h),x*Math.exp(n*w[k][0]))); r.forEach((x,k)=>setRadius(s,k,x)); } }); c.settle(); };
  return g; }
// Smooth: softens the joins under the brush and evens out bumpy tubes. Below 0 it makes the joins sharper.
export function smooth(recipe,hit,R){ const S0=solids(recipe), c=change(recipe,S0[hit.i].part), g={...c,W:c.S.map(o=>points(o.s).map(()=>[0])),added:null};
  g.step=(at,n)=>{ g.W=reach(c,at.p,R,at); const k0=Math.min(1,Math.abs(n)*2.5); c.S.forEach((o,i)=>{ const w=g.W[i], top=Math.max(...w.map(x=>x[0])); if(!top) return; c.on[i]=true; const s=o.s, b=s.blend??recipe.parts[o.part].blend??.03, soft=Math.max(b,Math.min(R,thin(s)*.8)); s.blend=b+((n>0?soft:0)-b)*k0*top;
      if(n>0&&s.points&&s.points.length>2){ const P=s.points.map(p=>[...p]), r=[...radii(s)], e=P.length-1; for(let k=0;k<=e;k++){ const f=w[k][0]*k0*.5, m=k===0?r[1]:k===e?r[e-1]:(r[k-1]+r[k+1])/2; setRadius(s,k,r[k]+(m-r[k])*f*(k&&k<e?1:.5)); if(k&&k<e) for(let x=0;x<3;x++) s.points[k][x]=P[k][x]+((P[k-1][x]+P[k+1][x])/2-P[k][x])*f; } } }); c.settle(); };
  return g; }
// Which way the surface faces at p.
export function facing(S,p){ const h=extent(S).h*.001, C=S.flatMap(o=>o.a.cut?[]:o.b?[o.a,o.b]:[o.a]), d=q=>{ let m=1/0; for(const f of C) if(boxAway(f,q)<m) m=Math.min(m,f.d(q)); return m; }, n=[0,1,2].map(a=>{ const u=[...p], v=[...p]; u[a]+=h; v[a]-=h; return d(u)-d(v); }), l=Math.hypot(...n)||1; return n.map(x=>x/l); }
// How thick Clay's roll is, as a share of the brush.
export const CLAY=.55;
// Clay: rolls a new shape onto the surface along the stroke, or carves one out of it (cut). add(hit): the next spot;
// true if it changed something. It joins the part it was started on and follows the same joint.
export function clay(recipe,hit,R,strength,cut){ const S=solids(recipe), h=extent(S).h, under=S[hit.i], part=recipe.parts[under.part], r=Math.max(least(h)*2,R*CLAY), rise=.15+.75*strength, path=[], s={type:'sphere'}; part.shapes.push(s); let last=null;
  // On a limb that is a part of its own, the other side gets its own copy, with that side's joints.
  const T=twins(S), far=otherSide(S,T,under.part), two=far<0?null:{type:'sphere'}, mate=two&&(T[hit.i]>=0?S[T[hit.i]]:S.find((o,i)=>o.part===far&&!o.a.cut)).s.joint; if(two) recipe.parts[far].shapes.push(two);
  function lay(){ const mid=!two&&path.every(p=>Math.abs(p[0])<r*.35), L=path.map(p=>mid?[0,p[1],p[2]]:[...p]); for(const k of Object.keys(s)) delete s[k]; Object.assign(s,L.length>1?{type:'tube',points:L,r}:{type:'sphere',at:L[0],r},{blend:r4(Math.max(part.blend??.03,r*.6))},mid||two?{}:{mirror:true},cut?{cut:true}:{},under.s.joint!==undefined?{joint:under.s.joint}:{}); if(two){ mirrorTo(two,s); if(cut) two.cut=true; if(mate!==undefined) two.joint=mate; } }
  function add(at){ if(last&&dist(at.p,last)<r*.5) return false; last=[...at.p]; const n=facing(S,at.p), k=cut?r*(1-rise*.8):-r*(1-rise), q=at.p.map((x,a)=>x+n[a]*k); path.push(hit.side<0?mir(q):q); if(path.length>40) for(let i=path.length-2;i>0;i-=2) path.splice(i,1); lay(); return true; }
  add(hit); return {S,s,add,thin(n){ thinOut(s,n,r*.12); if(two) mirrorTo(two,s); },end(){ tidyShape(s); if(two) tidyShape(two); }}; }

/* ---- one shape ---- for the handles. Every call starts from the shape as it was when edit() was. */
export function edit(recipe,i){ const c=change(recipe,solids(recipe)[i].part), t=twins(c.S)[i], s=c.S[i].s, was=c.old[i], blend=s.blend??recipe.parts[c.S[i].part].blend??.03, go=fn=>(...a)=>{ c.reset(i); fn(...a); c.on[i]=true; if(t>=0){ mirrorTo(c.S[t].s,s); c.on[t]=true; } c.settle(); };
  return {...c,s,was,W:c.S.map((o,j)=>points(o.s).map(()=>[j===i?.6:0])), twin:t,
    // d: how far. share: how much each point takes of it, or nothing for the whole shape.
    move:go((d,share)=>points(s).forEach((p,k)=>{ for(let x=0;x<3;x++) p[x]+=d[x]*(share?share[k]:1); })),
    size:go(z=>setSize(s,z,c.h)), thick:go(f=>was.R.forEach((r,k)=>setRadius(s,k,Math.max(least(c.h),f(r,k))))),
    turn:go(t=>{ if(s.type==='sphere'){ s.type='ellipsoid'; s.size=[...was.size]; delete s.r; } s.turn=t; }), soft:go(b=>{ s.blend=Math.max(0,b); }), blend}; }
const hard=p=>(p.shapes||[]).filter(s=>!s.cut);
// These three return what stops them, or '' when done. A twin on the other side goes along.
const both=fn=>(recipe,i)=>{ const S=solids(recipe), t=twins(S)[i], two=t>=0&&S[t].s, why=fn(recipe,i); if(why||!two) return why; return fn(recipe,solids(recipe).findIndex(o=>o.s===two)); };
export const copyShape=both((recipe,i)=>{ const o=solids(recipe)[i], l=recipe.parts[o.part].shapes, s=JSON.parse(JSON.stringify(o.s)), w=(o.a.hi[0]-o.a.lo[0])*.6*(!o.s.mirror&&points(o.s)[0][0]<0?-1:1), up=!o.s.mirror&&points(s).every(p=>Math.abs(p[0])<1e-6); for(const p of points(s)) p[up?1:0]=r4(p[up?1:0]+(up?(o.a.hi[1]-o.a.lo[1])*.6:w)); l.splice(l.indexOf(o.s)+1,0,s); return ''; });
export const dropShape=both((recipe,i)=>{ const o=solids(recipe)[i], p=recipe.parts[o.part]; if(o.s.cut||hard(p).length>1){ p.shapes.splice(p.shapes.indexOf(o.s),1); return ''; }
  if(solids(recipe).filter(q=>!q.a.cut&&q.part!==o.part).length===0) return 'This is the last shape of the model, so it stays.';
  if(p.feathers){ delete p.shapes; return ''; } const n=p.name; if(recipe.parts.some(q=>q!==p&&(q.layerOf===n||q.attach===n))||(recipe.shapes||[]).some(q=>q.parts&&n in q.parts)) return `This is the only shape of ${n||'this part'}, and other things are built on it, so it stays.`; recipe.parts.splice(o.part,1); return ''; });
export const cutShape=both((recipe,i)=>{ const o=solids(recipe)[i], p=recipe.parts[o.part], s=o.s; if(s.cut){ delete s.cut; const j=hard(p).find(q=>q!==s&&q.joint!==undefined); if(j&&s.joint===undefined) s.joint=j.joint; return ''; } if(hard(p).length<2) return `${p.name||'This part'} needs at least one solid shape, so this one can't be a cut.`; s.cut=true; return ''; });

/* ---- the points of one tube ---- each returns the number of the point to choose next, or what stops it.
   A twin on the other side gets the same. */
const onTube=fn=>(recipe,i,k)=>{ const S=solids(recipe), t=twins(S)[i], s=S[i].s; if(points(s).length<2) return 'Only tubes have dots to add or delete.'; const n=fn(s,k); if(typeof n==='number'){ tidyShape(s); if(t>=0) mirrorTo(S[t].s,s); } return n; };
// Between point k and the next one, or the one before if k is the last.
export const addPoint=onTube((s,k)=>split(s,Math.min(k,points(s).length-2)+.5));
// One more point past an end, straight on.
export const extendTube=onTube((s,k)=>{ const e=points(s).length-1; if(k>0&&k<e) return 'Tap the dot at one of the ends first.'; split(s,k?e-.5:.5); const P=s.points, r=s.r, end=k?P.length-1:0; P.splice(k?end-1:1,1); r.splice(k?end-1:1,1);
  const a=P[k?P.length-2:1], b=P[k?P.length-1:0], R=r[k?P.length-1:0], l=dist(a,b)||1, far=Math.min(Math.max(l,R*1.2),R*3), q=b.map((x,j)=>x+(x-a[j])/l*far); if(k){ P.push(q); r.push(R); return P.length-1; } P.unshift(q); r.unshift(R); return 0; });
export const dropPoint=onTube((s,k)=>{ const P=points(s); if(P.length<3) return 'A tube needs two dots. Use Delete shape to remove all of it.'; s.points.splice(k,1); if(Array.isArray(s.r)) s.r.splice(k,1); return Math.min(k,P.length-1); });
// Fewer points for a drawn tube, about `n`, or as many more as it takes to keep its bends (within tol).
export function thinOut(s,n,tol){ const P=s.points; if(!P||P.length<=n) return; const L=[0]; for(let i=1;i<P.length;i++) L.push(L[i-1]+dist(P[i-1],P[i])); const e=P.length-1;
  for(let m=Math.max(2,n);m<=P.length;m++){ const keep=[...new Set(Array.from({length:m},(_,j)=>{ const w=L[e]*j/(m-1); let b=0; for(let i=1;i<=e;i++) if(Math.abs(L[i]-w)<Math.abs(L[b]-w)) b=i; return b; }))]; if(keep.at(-1)!==e) keep.push(e);
    let off=0; for(let j=0;j+1<keep.length;j++) for(let i=keep[j]+1;i<keep[j+1];i++){ const a=P[keep[j]], b=P[keep[j+1]], d=b.map((x,c)=>x-a[c]), l=d.reduce((q,x)=>q+x*x,0)||1, u=Math.max(0,Math.min(1,d.reduce((q,x,c)=>q+x*(P[i][c]-a[c]),0)/l)); off=Math.max(off,dist(P[i],mix(a,b,u))); }
    if(off<=tol){ s.points=keep.map(i=>P[i]); if(Array.isArray(s.r)) s.r=keep.map(i=>s.r[i]); return; } } }

// Where a changed recipe goes in the scene: same place and size as before, with its feet where they were.
export function refit(c,was,now){ return [c[0],c[1]+extent(solids(now)).lo-extent(solids(was)).lo,c[2]]; }
