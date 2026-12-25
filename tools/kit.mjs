// Helpers for writing a recipe with a script (see tools/examples/dalmatian.mjs).
// Units are the recipe's own: y up, feet at 0, front faces +z, character's left is +x.
import fs from 'fs'; import {field,shapeList} from '../js/maths.js';
const r4=x=>Math.round(x*1e4)/1e4, R=a=>a.map(r4), extra=(o,d)=>({...o,...d});
export const ell=(at,size,o)=>extra({type:'ellipsoid',at:R(at),size:R(size)},o);
export const ball=(at,r,o)=>extra({type:'sphere',at:R(at),r:r4(r)},o);
export const cap=(from,to,r,r2=r,o)=>extra({type:'capsule',from:R(from),to:R(to),r:r4(r),r2:r4(r2)},o);
export const tube=(points,r,o)=>extra({type:'tube',points:points.map(R),r:Array.isArray(r)?R(r):r4(r)},o);
export const steps=(a,b,d)=>{ const o=[]; for(let v=a;v<=b+1e-6;v+=d) o.push(v); return o; };
// Table lookup: rows [key, a, b, ...] sorted by key; returns the eased [a, b, ...] at `at`.
export function lookup(T,at){ if(at<=T[0][0]) return T[0].slice(1); for(let i=1;i<T.length;i++) if(at<=T[i][0]){ const a=T[i-1],b=T[i],t=(at-a[0])/(b[0]-a[0]); return a.slice(1).map((v,k)=>v+(b[k+1]-v)*t); } return T.at(-1).slice(1); }
// Smooth curve through points, `k` steps between each pair (for mouths, brows, tails).
export function curve(P,k=4){ const o=[]; for(let i=0;i<P.length-1;i++) for(let j=0;j<k;j++){ const t=j/k,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)]; o.push(b.map((_,m)=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t))); } o.push(P.at(-1)); return o; }

// LOFT: a torso, neck, leg or arm whose outline matches measured widths. rows: {c:[x,y,z]
// centre, h:[a,b] half sizes}. axis 'y' (torso, legs): h is [half x, half z]. axis 'x' (arms
// in a T-pose): h is [half y, half z]. axis 'z' (an animal's body): h is [half x, half y]. Ellipsoids are resized until the BLENDED surface has
// those sizes. Space rows about 1/2 of `thick` apart, blend about 2/3 of it: less looks ribbed.
export function loft(rows,{axis='y',thick,blend,mirror=false,rounds=9}){ const up='xyz'.indexOf(axis), ax=[0,1,2].filter(a=>a!==up), cur=rows.map(q=>[...q.h]);
  const make=()=>rows.map((q,i)=>{ const z=[0,0,0]; z[up]=thick; z[ax[0]]=cur[i][0]; z[ax[1]]=cur[i][1]; return ell(q.c,z,{blend:r4(blend),...(mirror?{mirror:true}:{})}); });
  for(let k=0;k<rounds;k++){ const f=field(shapeList(make().map(q=>({...q,mirror:false})),'loft'),blend);
    rows.forEach((q,i)=>ax.forEach((a,n)=>{ let lo=0,hi=q.h[n]*3+thick; for(let b=0;b<22;b++){ const m=(lo+hi)/2,t=[...q.c]; t[a]+=m; f(t)<0?lo=m:hi=m; } cur[i][n]=Math.max(thick*.06,cur[i][n]+(q.h[n]-lo)*.7); })); }
  return make(); }

// SOLID: the surface of the parts so far, to put things ON it. parts: {Body:{shapes,blend}, ...}
export function solid(parts){ const F=Object.fromEntries(Object.entries(parts).map(([n,p])=>[n,field(shapeList(p.shapes,n),p.blend??.03)])), all=q=>{ let d=1e9; for(const n in F) d=Math.min(d,F[n](q)); return d; };
  // across/y are read straight off a view: front, back -> x; side, side2 (character's right) -> z; top, bottom -> x, z
  const VIEW={front:(u,y)=>[[u,y,9],[0,0,-1]],back:(u,y)=>[[u,y,-9],[0,0,1]],side:(u,y)=>[[9,y,u],[-1,0,0]],side2:(u,y)=>[[-9,y,u],[1,0,0]],top:(u,y)=>[[u,9,y],[0,-1,0]],bottom:(u,y)=>[[u,-9,y],[0,1,0]]};
  function hit(view,u,y,only){ const f=only?F[only]:all, [o,d]=VIEW[view](u,y); let t=0; for(let i=0;i<900&&t<18;i++){ const q=o.map((v,k)=>v+d[k]*t), v=f(q); if(v<3e-4){ const part=Object.keys(F).reduce((a,b)=>F[a](q)<=F[b](q)?a:b), e=.002, g=[0,1,2].map(k=>{ const a=[...q],b=[...q]; a[k]+=e; b[k]-=e; return F[part](a)-F[part](b); }), l=Math.hypot(...g)||1, n=g.map(v=>v/l); return {p:q,part,n,facing:-(n[0]*d[0]+n[1]*d[1]+n[2]*d[2])}; } t+=Math.max(v*.6,3e-4); } return null; }
  // Points drawn on a view -> points on the surface. lift raises them off it (brows .001, glasses more).
  const on=(view,pts,{part,lift=0}={})=>pts.map(([u,y])=>{ const h=hit(view,u,y,part); if(!h) throw Error(`Nothing at ${view} ${u}, ${y}${part?' on '+part:''}`); return h.p.map((v,k)=>v+h.n[k]*lift); });
  // Marks from measure.json (or by hand: {at:[u,y],a,b,dir}) -> paint shapes per part. Each mark is
  // used from the view that sees it best; the same spot seen twice is kept once. mirrorSide copies
  // side marks to the far side. keep:true forces one in. near: {Head:'Body'} also paints a mark on a
  // neighbouring part it touches, so spots cross seams.
  function place(marks,{mirrorSide=true,noMirror=[],minFacing=.42,grow=.001,skip=()=>false}={}){ const c=[], out=Object.fromEntries(Object.keys(F).map(n=>[n,[]])), taken=[]; let dropped=0;
    for(const view of ['front','side','back']) for(const m of marks[view]||[]){ const h=hit(view,...m.at); if(!h||skip(view,m,h.part)){ dropped++; continue; } c.push({view,m,h}); }
    c.sort((a,b)=>(b.m.keep?1:0)-(a.m.keep?1:0)||b.h.facing-a.h.facing);
    for(const {view,m,h} of c){ const big=Math.max(m.a,m.b), mir=view==='side'&&mirrorSide&&!noMirror.includes(h.part)?{mirror:true}:{};
      if(!m.keep&&(h.facing<minFacing||taken.some(t=>Math.hypot(...t.p.map((v,k)=>v-h.p[k]))<(t.r+big)*1.15))){ dropped++; continue; }
      taken.push({p:h.p,r:big}); if(mir.mirror) taken.push({p:[-h.p[0],h.p[1],h.p[2]],r:big}); let sh;
      if(m.circles) sh=m.circles.map(([u,y,r])=>{ const q=hit(view,u,y); return q&&ball(q.p,r+grow*3,mir); }).filter(Boolean);
      else { const e=m.a-m.b, A=e>m.b*.2&&hit(view,m.at[0]-m.dir[0]*e,m.at[1]-m.dir[1]*e), B=A&&hit(view,m.at[0]+m.dir[0]*e,m.at[1]+m.dir[1]*e);
        sh=[A&&B&&Math.hypot(...A.p.map((v,k)=>v-B.p[k]))<e*5.2?cap(A.p,B.p,m.b+grow,m.b+grow,mir):ball(h.p,(m.a+m.b)/2+grow,mir)]; }
      // a mark that also touches another part is painted there too, so spots cross seams
      for(const n in F) if(n===h.part||sh.some(s=>Math.abs(F[n](s.at||s.from))<(s.r||0)*.5)) out[n].push(...sh); }
    return {paint:out,used:taken.length,dropped}; }
  return {hit,on,place,distance:all,parts:F}; }

export const loadMeasure=dir=>JSON.parse(fs.readFileSync(dir+'/measure.json'));
export function save(file,recipe){ fs.writeFileSync(file,JSON.stringify({format:'3d-editor-maths',version:1,...recipe},null,1).replace(/\[\s+(-?[\d.e-]+),\s+(-?[\d.e-]+),\s+(-?[\d.e-]+)\s+\]/g,'[$1, $2, $3]')); console.log('Saved',file); }
