// Sculpting the maths: how a brush changes a recipe's numbers. Pure maths, no three.js, so
// tests and the worker can use it. Everything here is in the recipe's own units.
// Intended behaviour:
//  - Grab moves the points that define the solid shapes (middles, ends, tube points) near the brush
//  - smaller parts (eyes, glasses, hands when the body is grabbed) ride along in one piece with the
//    spot they are attached to. Grab one of them directly to move it by itself
//  - everything else with a position (joints, paint, layers, feathers, fine regions, pose shapes)
//    goes along with the solid shapes it sits on, so spots and bones stay in place on the body
//  - both sides of the body always change together, as mirrored shapes are written down only once
//  - a long capsule or tube grabbed in its middle gets a new point there, so it bends
import {shapeList} from './maths.js';
const mir=p=>[-p[0],p[1],p[2]], dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), r4=x=>Math.round(x*1e4)/1e4;

// The points that place a shape. These are the recipe's own arrays.
export const points=s=>s.points||(s.from?[s.from,s.to]:[s.at]);
export const radii=s=>s.points?(Array.isArray(s.r)?s.r:s.points.map(()=>s.r)):[s.r,s.r2??s.r];
// Solid shapes: {s, part, a, b}, with a the shape to measure to and b its mirrored copy.
export function solids(recipe){ const out=[]; recipe.parts.forEach((p,part)=>{ if(p.layerOf!==undefined) return; (p.shapes||[]).forEach((s,k)=>{ const [a,b]=shapeList([s],`Part ${part+1}, shape ${k+1}`); out.push({s,part,a,b}); }); }); return out; }
export function extent(S){ let lo=1/0, hi=-1/0; for(const {a} of S) if(!a.cut){ lo=Math.min(lo,a.lo[1]); hi=Math.max(hi,a.hi[1]); } return {lo,hi,h:Math.max(hi-lo,1e-6)}; }

// How far along a shape's points q is: 1.25 is a quarter of the way from the second to the third.
export function along(s,q){ const P=points(s); if(P.length<2) return 0; const R=radii(s); let best=1/0, at=0;
  for(let i=0;i+1<P.length;i++){ const a=P[i], b=P[i+1]; let n=0, l=0; for(let k=0;k<3;k++){ const e=b[k]-a[k]; n+=(q[k]-a[k])*e; l+=e*e; } const t=l?Math.min(1,Math.max(0,n/l)):0, d=dist(q,mix(a,b,t))-(R[i]+(R[i+1]-R[i])*t); if(d<best){ best=d; at=i+t; } }
  return at; }

// Which shapes a point goes along with: up to 4 of [shape number, side (1 or -1), along, share].
const boxAway=(f,q)=>{ let s=0; for(let k=0;k<3;k++){ const d=q[k]<f.lo[k]?f.lo[k]-q[k]:q[k]>f.hi[k]?q[k]-f.hi[k]:0; s+=d*d; } return Math.sqrt(s); };
export function follower(S){ const C=[], soft=extent(S).h*.012, far=soft*4; S.forEach((o,i)=>{ if(o.a.cut) return; C.push([i,1,o.a]); if(o.b) C.push([i,-1,o.b]); });
  return q=>{ let best=1/0; const near=[]; for(const c of C){ const b=boxAway(c[2],q); if(b>best+far) continue; const d=b>0?Math.max(b,c[2].d(q)):c[2].d(q); if(d>best+far) continue; if(d<best) best=d; near.push([c,d]); }
    const top=near.filter(n=>n[1]<=best+far).sort((a,b)=>a[1]-b[1]).slice(0,4).map(([c,d])=>[c[0],c[1],along(S[c[0]].s,c[1]<0?mir(q):q),Math.exp((best-d)/soft)]), sum=top.reduce((n,t)=>n+t[3],0)||1; for(const t of top) t[3]/=sum; return top; }; }
// How far such a point moves. D: for each shape null, or one move per point.
export function carried(f,D,o=[0,0,0]){ o[0]=o[1]=o[2]=0; for(const [i,side,t,w] of f){ const d=D[i]; if(!d) continue; const k=Math.min(Math.floor(t),d.length-1), a=d[k], b=d[Math.min(k+1,d.length-1)], u=t-k; for(let x=0;x<3;x++) o[x]+=(a[x]+(b[x]-a[x])*u)*w*(x?1:side); } return o; }

// Everything else in a recipe that has a position. fn gets each [x, y, z] and may change it.
function others(recipe,fn){ const shapes=l=>{ for(const s of l||[]) for(const p of points(s)) fn(p); }, zone=z=>{ if(z) shapes(z.within); };
  for(const p of recipe.parts){ if(p.layerOf!==undefined) shapes(p.shapes); for(const l of p.paint||[]) shapes(l.shapes); for(const f of p.feathers||[]){ if(f.row) f.row.path.forEach(fn); else fn(f.from); } zone(p.softenNear); }
  for(const j of recipe.joints||[]) fn(j.at);
  // `joints` on a pose shape are left alone: they say where the changed body's joints end up, not where they are.
  for(const s of recipe.shapes||[]){ zone(s.relax); for(const h of Object.values(s.parts||{})) for(const q of Array.isArray(h)?h:[h]){ if(q.at) fn(q.at); shapes(q.within); shapes(q.match); shapes(q.even); } } }

// The first solid shape along a ray (dir has length 1): {i, side, p}, or null.
export function pick(S,o,dir){ const C=[]; S.forEach((q,i)=>{ if(q.a.cut) return; C.push([i,1,q.a]); if(q.b) C.push([i,-1,q.b]); }); if(!C.length) return null; const h=extent(S).h, p=[...o]; let t=0;
  for(let n=0;n<300;n++){ for(let k=0;k<3;k++) p[k]=o[k]+dir[k]*t; let best=1/0, c0; for(const c of C){ if(boxAway(c[2],p)>=best) continue; const d=c[2].d(p); if(d<best){ best=d; c0=c; } }
    if(best<h*.0008) return {i:c0[0],side:c0[1],p}; t+=Math.max(best*.8,h*.0004); if(t>h*400||best>h*60&&n>40) return null; } return null; }

// Shapes of smaller parts than the grabbed one, in groups that touch each other: {ids, middle}.
// middle: the group spans both sides of the body, like glasses, so it can't move sideways.
function riders(S,main,h){ const size=[]; for(const {part,a} of S) if(!a.cut) size[part]=(size[part]||0)+(a.hi[0]-a.lo[0])*(a.hi[1]-a.lo[1])*(a.hi[2]-a.lo[2]);
  const thick=s=>s.size?Math.min(...s.size):0, left=new Set(S.map((o,i)=>i).filter(i=>S[i].part!==main&&(size[S[i].part]||0)<size[main])), out=[], tip=(o,f)=>points(o.s).some((p,k)=>f.d(p)-(o.s.size?thick(o.s):radii(o.s)[k])<h*.004), touch=(a,b)=>tip(a,b.a)||tip(b,a.a), over=o=>!o.b||tip(o,o.b);
  while(left.size){ const ids=[left.values().next().value]; left.delete(ids[0]); for(const i of ids) for(const j of [...left]) if(S[j].part===S[i].part&&touch(S[i],S[j])){ ids.push(j); left.delete(j); } out.push({ids,middle:ids.some(i=>over(S[i]))}); } return out; }

// 1 near the middle of the brush, easing to 0 at its edge.
const CORE=.45, fall=d=>{ if(d<=CORE) return 1; if(d>=1) return 0; const t=(1-d)/(1-CORE); return t*t*(3-2*t); };
// Starts a Grab at a pick, with a brush of radius R. Changes the recipe as it is moved.
//   to([x,y,z]): how far the finger has gone, end(): tidy the numbers.
//   added: {i, at} if shape i got a new point `at` along its old ones.
export function grab(recipe,hit,R){ let S=solids(recipe); const side=hit.side, q=side<0?mir(hit.p):hit.p, s=S[hit.i].s; let P=points(s), added=null, mid;
  if(P.length<2) mid=[...P[0]]; else { const t=along(s,q), k=Math.min(Math.floor(t),P.length-2), u=t-k, r=radii(s), on=mix(P[k],P[k+1],u), end=u<.5?k:k+1, gap=dist(on,P[end]), thick=r[k]+(r[k+1]-r[k])*u; mid=on;
    if(gap>R*CORE){ if(gap>thick*.8){ const pts=P.map(p=>[...p]), rs=[...r]; pts.splice(k+1,0,on.map(r4)); rs.splice(k+1,0,r4(thick)); s.type='tube'; s.points=pts; s.r=rs; delete s.from; delete s.to; delete s.r2; added={i:hit.i,at:t}; S=solids(recipe); mid=[...pts[k+1]]; } else mid=[...P[end]]; } }
  const two=mir(mid), G=riders(S,S[hit.i].part,extent(S).h), rider=new Set(G.flatMap(g=>g.ids)), W=S.map((o,i)=>points(o.s).map(p=>rider.has(i)?[0,0]:[fall(dist(p,mid)/R),fall(dist(p,two)/R)])), on=S.map((o,i)=>W[i].some(w=>w[0]||w[1]));
  // A group goes with the big shapes at its point nearest to them.
  const main=S.map((o,i)=>i).filter(i=>!rider.has(i)), M=main.map(i=>S[i]), stick=follower(M);
  for(const g of G){ let best=1/0, q; for(const i of g.ids) for(const p of points(S[i].s)) for(const o of M) if(!o.a.cut){ const d=Math.min(o.a.d(p),o.b?o.b.d(p):1/0); if(d<best){ best=d; q=p; } } g.f=stick(q).map(([i,...x])=>[main[i],...x]); g.on=g.f.some(n=>on[n[0]]); }
  for(const g of G) if(g.on) for(const i of g.ids) on[i]=true;
  const base=S.map((o,i)=>on[i]?points(o.s).map(p=>[...p]):null);
  // What sits on the shapes: only the ones that will move are kept.
  const go=follower(S), rides=f=>f.some(n=>on[n[0]]), rest=[], fine=[]; others(recipe,p=>{ const f=go(p); if(rides(f)) rest.push([p,[...p],f]); });
  for(const p of recipe.parts) if(p.fine){ const A=[...p.fine.from], B=[...p.fine.to], c=[]; for(let k=0;k<8;k++){ const v=[k&1?B[0]:A[0],k&2?B[1]:A[1],k&4?B[2]:A[2]]; c.push([v,go(v)]); } if(c.some(x=>rides(x[1]))) fine.push([p.fine,c]); }
  const D=S.map((o,i)=>on[i]?W[i].map(()=>[0,0,0]):null), tmp=[0,0,0];
  // Near the middle of the body both hands of the brush reach the same point: share it, don't add it up.
  function to(d){ const a=side<0?mir(d):d, b=mir(a); S.forEach((o,i)=>{ if(!on[i]||rider.has(i)) return; points(o.s).forEach((p,k)=>{ const [u,v]=W[i][k], n=u+v; for(let x=0;x<3;x++) p[x]=base[i][k][x]+(D[i][k][x]=n?(u*u*a[x]+v*v*b[x])/n:0); }); });
    for(const g of G) if(g.on){ carried(g.f,D,tmp); if(g.middle) tmp[0]=0; for(const i of g.ids) points(S[i].s).forEach((p,k)=>{ for(let x=0;x<3;x++) p[x]=base[i][k][x]+(D[i][k][x]=tmp[x]); }); }
    for(const [p,was,f] of rest){ carried(f,D,tmp); for(let x=0;x<3;x++) p[x]=was[x]+tmp[x]; }
    for(const [f,c] of fine){ const l=[1/0,1/0,1/0], h=[-1/0,-1/0,-1/0]; for(const [v,g] of c){ carried(g,D,tmp); for(let x=0;x<3;x++){ l[x]=Math.min(l[x],v[x]+tmp[x]); h[x]=Math.max(h[x],v[x]+tmp[x]); } } for(let x=0;x<3;x++){ f.from[x]=l[x]; f.to[x]=h[x]; } } }
  const tidy=p=>{ for(let x=0;x<3;x++) p[x]=r4(p[x]); };
  return {S,W,on,D,added,side,to,end(){ S.forEach((o,i)=>{ if(on[i]) points(o.s).forEach(tidy); }); for(const [p] of rest) tidy(p); for(const [f] of fine){ tidy(f.from); tidy(f.to); } }}; }

// Where a changed recipe goes in the scene: same place and size as before, with its feet where they were.
export function refit(c,was,now){ return [c[0],c[1]+extent(solids(now)).lo-extent(solids(was)).lo,c[2]]; }
