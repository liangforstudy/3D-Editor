// Painted areas of a maths recipe: a spot brushed onto the skin that swells out or sinks in.
// No three.js here: the full build, the quick skin and Maths mode all use it, so they agree.
// recipe.areas: [{parts, strokes:[{points, r, strength, erase}], amount, soft, flip, extrude}] (MATHS.md)
// Intended behaviour:
//  - the part's own shapes are never changed. The skin is pushed after it is made, so an area can be
//    changed or deleted any time, and paint, spots and weights stay on the skin they were on
//  - strokes add up like paint; one stroke never adds to itself. Both sides of the body count alike
//  - without extrude each spot goes the way its skin faces, with it all go one way
//  - inwards, skin eases off before it would come out on the other side
//  - an area can take in more parts. Thin ones (rings, bands) go along with the skin they lie on
//    instead of only getting thicker
//  - layers follow their part. Smaller parts that sit on it (eyes, rivets) and feathers ride whole
import {field,shapeList} from './maths.js';
import * as W from './warp.js';
export const MOST=.15, SOFT=.6;      // MOST: the most the app lets an area move, as a share of the model's height
const mir=p=>[-p[0],p[1],p[2]], clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const indexOf=(recipe,n)=>typeof n==='number'?n:recipe.parts.findIndex(p=>p.name===n);
export const partsOf=(recipe,a)=>a.parts.map(n=>indexOf(recipe,n)).filter(i=>recipe.parts[i]);
// How to write part i down: by its name, unless another part has the same one.
const nameOf=(recipe,i)=>{ const n=recipe.parts[i].name; return n&&indexOf(recipe,n)===i?n:i; };
// A new area for part i. Legs that are two parts share one.
export function newArea(recipe,i){ const S=W.solids(recipe), o=W.otherSide(S,W.twins(S),i); return {parts:[i,...(o<0?[]:[o])].map(k=>nameOf(recipe,k)),amount:0,soft:SOFT,strokes:[]}; }
// Takes part i in, or leaves it out if it was in. Its other side goes along. False if it is the only one.
export function togglePart(recipe,a,i){ const has=partsOf(recipe,a), both=newArea(recipe,i).parts.map(n=>indexOf(recipe,n)), next=has.includes(i)?has.filter(k=>!both.includes(k)):[...has,...both.filter(k=>!has.includes(k))]; if(!next.length) return false; a.parts=next.map(k=>nameOf(recipe,k)); return true; }
// 1 in the middle of a stroke, 0 at its edge.
export function fall(d,soft){ if(d>=1) return 0; const s=clamp(soft,.02,1), t=(1-d)/s; return t>=1?1:t*t*(3-2*t); }
/* What a brush can reach on an area's parts. Paint stays on the skin it was put on: not on skin facing away
   (the back of a thin body) and not across a gap (a hand beside the belly). */
export function gate(recipe,a){ const h=W.extent(W.solids(recipe)).h, e=h*.008, F=partsOf(recipe,a).filter(i=>recipe.parts[i].shapes).map(i=>field(shapeList(recipe.parts[i].shapes,'Part '+(i+1)),recipe.parts[i].blend??.03)), f=q=>{ let d=1e9; for(const g of F) d=Math.min(d,g(q)); return d; }, seen=new WeakMap();
  const normal=(x,y,z)=>{ const g=[f([x+e,y,z])-f([x-e,y,z]),f([x,y+e,z])-f([x,y-e,z]),f([x,y,z+e])-f([x,y,z-e])], l=Math.hypot(...g)||1; return [g[0]/l,g[1]/l,g[2]/l]; };
  return {f,h,normal,at(p){ let n=seen.get(p); if(!n) seen.set(p,n=normal(...p)); return n; }}; }
// How much of stroke s is at a spot, before its strength. n(): which way the skin faces there. from: only from that point of it on.
const step=(x,a,b)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
export function cover(s,soft,x0,y,z,n,G,from=0){ const P=s.points, r2=s.r*s.r; let best=0;
  for(const side of [1,-1]){ const x=x0*side; let near=r2, at=-1, T=0; for(let i=Math.min(from,P.length-1);i<P.length;i++){ const b=P[i], a=P[Math.max(from,i-1)]||b, ex=b[0]-a[0], ey=b[1]-a[1], ez=b[2]-a[2], l=ex*ex+ey*ey+ez*ez, t=l?clamp(((x-a[0])*ex+(y-a[1])*ey+(z-a[2])*ez)/l,0,1):1, u=x-a[0]-ex*t, v=y-a[1]-ey*t, w=z-a[2]-ez*t, d=u*u+v*v+w*w; if(d<near){ near=d; at=i; T=t; } }
    if(at<0) continue; let k=fall(Math.sqrt(near)/s.r,soft); if(k<=best) continue; const b=P[at], a=P[Math.max(from,at-1)]||b, m=n(), o=G.at(T<.5?a:b); k*=step(m[0]*side*o[0]+m[1]*o[1]+m[2]*o[2],-.1,.45); if(k<=best) continue;
    let air=0; for(const t of [.25,.5,.75]) air=Math.max(air,G.f([0,1,2].map(i=>{ const c=a[i]+(b[i]-a[i])*T; return c+([x,y,z][i]-c)*t; }))); k*=1-step(air,G.h*.004,G.h*.012); if(k>best) best=k; } return best; }
export const add=(w,s,c)=>s.erase?w*(1-s.strength*c):w+(1-w)*s.strength*c;
// How strongly a spot is painted, 0 to 1, before Flip.
export function painted(a,x,y,z,G,n){ let w=0, m; const face=()=>m||=n?n():G.normal(x,y,z); for(const s of a.strokes) if(!s.erase||w) w=add(w,s,cover(s,a.soft??SOFT,x,y,z,face,G)); return w; }
// How far skin goes: w painted, room how deep it can sink.
export function reach(a,w,room){ const k=a.amount*(a.flip?1-w:w); return k<0?(room>0?-room*(1-Math.exp(k/room)):0):k; }

/* Where the skin faces, from the solid itself rather than the triangles, so a rough and a fine skin
   agree. Measured a little apart, which also evens out creases. */
function surface(recipe,ids){ const F=ids.map(i=>field(shapeList(recipe.parts[i].shapes,'Part '+(i+1)),recipe.parts[i].blend??.03)), f=F.length===1?F[0]:q=>{ let d=1e9; for(const g of F) d=Math.min(d,g(q)); return d; };
  return h=>{ const e=h*.008, deep=h*MOST*1.4; return (x,y,z,extrude)=>{ const g=[f([x+e,y,z])-f([x-e,y,z]),f([x,y+e,z])-f([x,y-e,z]),f([x,y,z+e])-f([x,y,z-e])], l=Math.hypot(...g)||1, n=extrude?[extrude[0]*(clamp(x/(h*.01),-1,1)),extrude[1],extrude[2]]:g.map(v=>v/l);
      // Well short of half way to the other side, or thin bodies crumple.
      let t=deep; for(let k=0;k<14&&-f([x-n[0]*t,y-n[1]*t,z-n[2]*t])<t*.55;k++) t*=.75; return [...n,t*.65]; }; }; }
// The one way Extrude goes: how the painted skin faces on average, on the +x side. An area across the middle goes straight.
function heading(a,at){ const d=[0,0,0]; let side=1; for(const s of a.strokes) if(!s.erase) for(const p of s.points){ const q=p[0]<0?mir(p):p, n=at(...q); for(let x=0;x<3;x++) d[x]+=n[x]*s.strength; side=Math.min(side,q[0]/s.r); } d[0]*=clamp(side,0,1); const l=Math.hypot(...d); return l>1e-6?d.map(v=>v/l):[0,0,1]; }

/* What every area does to every skin. list: [{part, P, cards}], cards being [first point, end, root] of each
   feather. Gives for each area a list like it, of null or {on, w, N, room} by point: whether the area
   reaches it at all, how strongly it is painted, which way it goes, how deep it can.
   all: also work out N and room where nothing is painted (for painting on). memo: kept between calls. */
export function measure(recipe,list,{all=false,memo}={}){ const S=W.solids(recipe), h=W.extent(S).h, onto=recipe.parts.map((p,i)=>p.layerOf===undefined?i:indexOf(recipe,p.layerOf)), go=new Map(), follow=k=>{ if(!go.has(k)) go.set(k,W.follower(S,k<0?undefined:k)); return go.get(k); }, solid=new Set(S.filter(o=>!o.a.cut).map(o=>o.part)), faces=new Map(), facing=i=>{ if(!faces.has(i)) faces.set(i,surface(recipe,i.split(',').map(Number))(h)); return faces.get(i); };
  return (recipe.areas||[]).map(a=>{ const mains=partsOf(recipe,a).filter(i=>solid.has(i)), res=list.map(()=>null); if(!mains.length) return res;
    const G=gate(recipe,a), way=a.extrude?heading(a,G.normal):null, slim=i=>S.every(o=>o.part!==i||o.a.cut||W.thin(o.s)<h*.015), thick=mains.filter(i=>!slim(i)), body=i=>thick.length&&!thick.includes(i)?thick.join():String(i);
    const spot=(i,x,y,z)=>{ const w=painted(a,x,y,z,G), e=a.flip?1-w:w; return e>0||all?[w,...facing(body(i))(x,y,z,way)]:[w,0,0,0,0]; };
    // Smaller parts that sit on this one, straight or on top of each other: where each shape's group goes.
    const ride=new Map(); for(const main of mains) for(const g of W.riders(S,main,h)){ if(g.ids.some(i=>ride.has(i)||mains.includes(S[i].part))) continue; let best=1/0, q, j; for(const i of g.ids) for(const p of W.points(S[i].s)) for(const k of g.on){ const o=S[k], b=Math.min(W.boxAway(o.a,p),o.b?W.boxAway(o.b,p):1/0); if(b>best) continue; const d=Math.min(o.a.d(p),o.b?o.b.d(p):1/0); if(d<best){ best=d; q=p; j=k; } }
      if(!q) continue; let r; if(mains.includes(S[j].part)) r=spot(S[j].part,...q); else r=ride.get(j); if(!r) continue; if(g.middle){ r=[...r]; r[1]=0; } for(const i of g.ids) ride.set(i,r); }
    list.forEach((o,li)=>{ const n=o.P.length/3, under=onto[o.part], own=mains.includes(under), cards=new Uint8Array(n); if(!own&&!o.cards?.length&&!S.some((s,i)=>s.part===under&&ride.has(i))) return;
      const R={on:new Uint8Array(n),w:new Float32Array(n),N:new Float32Array(n*3),room:new Float32Array(n)}; let any=false; const set=(v,r,side=1)=>{ R.on[v]=1; R.w[v]=r[0]; R.N[v*3]=r[1]*side; R.N[v*3+1]=r[2]; R.N[v*3+2]=r[3]; R.room[v]=r[4]; any=true; };
      const passenger=(x,y,z,k)=>{ const f=follow(k)([x,y,z])[0], r=f&&ride.get(f[0]); return r?[r,f[1]]:null; };
      for(const [from,to,root] of o.cards||[]){ cards.fill(1,from,to); let i=recipe.parts[o.part].attach!==undefined?indexOf(recipe,recipe.parts[o.part].attach):solid.has(o.part)?o.part:-1; if(!solid.has(i)){ const f=follow(-1)(root)[0]; i=f?S[f[0]].part:-1; } const r=mains.includes(i)?[spot(i,...root),1]:i<0?null:passenger(...root,i); if(r) for(let v=from;v<to;v++) set(v,...r); }
      const key=memo&&own&&!a.extrude&&all&&body(under)===String(under)?o.key:null; let kept=key&&memo.get(key);
      if(solid.has(under)) for(let v=0;v<n;v++){ if(cards[v]) continue; const x=o.P[v*3], y=o.P[v*3+1], z=o.P[v*3+2]; if(!own){ const r=passenger(x,y,z,under); if(r) set(v,...r); continue; }
        if(kept){ set(v,[painted(a,x,y,z,G,()=>[kept.N[v*3],kept.N[v*3+1],kept.N[v*3+2]]),kept.N[v*3],kept.N[v*3+1],kept.N[v*3+2],kept.room[v]]); continue; } set(v,spot(under,x,y,z)); }
      if(key&&!kept) memo.set(key,{N:R.N.slice(),room:R.room.slice()}); if(any) res[li]=R; }); return res; }); }
// Moves P by what area a does to it.
export function push(a,R,P){ for(let v=0;v<R.w.length;v++){ if(!R.on[v]) continue; const k=reach(a,R.w[v],R.room[v]); if(k) for(let x=0;x<3;x++) P[v*3+x]+=R.N[v*3+x]*k; } }

const LIMIT={areas:40,strokes:400};
export function check(recipe){ const L=recipe.areas; if(L===undefined) return; if(!Array.isArray(L)||L.length>LIMIT.areas) throw Error(`areas must be a list of up to ${LIMIT.areas}`); const num=(x,w)=>{ if(!Number.isFinite(x)) throw Error(w+' must be a number'); };
  L.forEach((a,i)=>{ const w='Area '+(i+1); if(!a||!Array.isArray(a.parts)||!a.parts.length) throw Error(w+' needs parts, a list of part names'); for(const n of a.parts) if(!recipe.parts[indexOf(recipe,n)]?.shapes||recipe.parts[indexOf(recipe,n)].layerOf!==undefined) throw Error(`${w}: "${n}" must be a part with solid shapes`); num(a.amount,w+' amount'); if(a.soft!==undefined) num(a.soft,w+' soft');
    if(!Array.isArray(a.strokes)||a.strokes.length>LIMIT.strokes) throw Error(`${w} strokes must be a list of up to ${LIMIT.strokes}`); for(const s of a.strokes){ if(!Array.isArray(s?.points)||!s.points.length||!s.points.every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))) throw Error(w+': a stroke needs points, each [x, y, z]'); num(s.r,w+' stroke r'); num(s.strength,w+' stroke strength'); if(!(s.r>0)||s.strength<0||s.strength>1) throw Error(w+': a stroke needs r above 0 and strength from 0 to 1'); } }); }
// The full build: moves the finished skins. out: the parts build() made, in the recipe's order.
export function swell(recipe,out,cards){ check(recipe); const L=(recipe.areas||[]).filter(a=>a.amount&&(a.flip||a.strokes.length)); if(!L.length) return; const res=measure({...recipe,areas:L},out.map((o,part)=>({part,P:o.P,cards:cards[part]})));
  out.forEach((o,k)=>{ const D=new Float64Array(o.P.length); let any=false; res.forEach((r,i)=>{ if(r[k]){ push(L[i],r[k],D); any=true; } }); if(any) for(const P of new Set([o.P,o.skin?.P,o.morph?.P])) if(P) for(let i=0;i<D.length;i++) P[i]+=D[i]; }); }
