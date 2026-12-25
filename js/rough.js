// A quick, coarse skin for Maths mode, made after every stroke. Parts that didn't change are kept.
import {build} from './maths.js';
import * as W from './warp.js';
import {measure} from './areas.js';
const {solids,follower}=W;
const COARSE=4;
export function createRough(){ let kept=new Map(), memo=new Map(), serial=0;
  // One part with a wider grid. Thin parts can slip through it, so those try again with a closer one.
  function skin(recipe,part){ const under=part.layerOf===undefined?null:recipe.parts.find(p=>p.name===part.layerOf), plain=(p,k)=>{ const {fine,joint,attach,soften,softenNear,...q}=p; return {...q,detail:(p.detail??recipe.detail??.01)*k,smooth:Math.min(p.smooth??3,3)}; };
    // Thin things (glasses, whiskers) need a grid closer to how thin they are, or they come out as dashes.
    const r=(part.shapes||[]).map(s=>W.thin(s)).sort((a,b)=>a-b), k0=r.length&&part.layerOf===undefined?Math.min(COARSE,Math.max(2,r[r.length>>1]*1.5/(part.detail??recipe.detail??.01))):COARSE;
    for(const k of [k0,k0/2,k0/4]) try{ const l=build({format:recipe.format,parts:[...(under?[plain(under,k)]:[]),plain(part,k)]},{cards:true}); return l[l.length-1]; }catch(e){ if(!/no surface/.test(e.message)) throw e; }
    return null; }
  // -> [{part, P, C, F, who, t, w}], part being its place in the recipe: each point also lists the 4 shapes it goes along with (warp.js), who
  // being the shape's number + 1, negative for its mirrored copy, 0 for none.
  return recipe=>{ const next=new Map(), S=solids(recipe), out=[], list=[];
    for(const [pi,part] of recipe.parts.entries()){ const id=JSON.stringify([part,part.layerOf===undefined?0:recipe.parts.find(p=>p.name===part.layerOf),recipe.detail]), m=kept.has(id)?kept.get(id):skin(recipe,part); next.set(id,m); if(!m) continue; const start=new Set(m.cards.map(c=>c[0])); m.key||=++serial;
      const n=m.P.length/3, who=new Int16Array(n*4), t=new Float32Array(n*4), w=new Float32Array(n*4), cards=!part.shapes, go=follower(S,part.layerOf===undefined?pi:recipe.parts.findIndex(p=>p.name===part.layerOf)); let f;
      for(let v=0;v<n;v++){ if(!cards||start.has(v)) f=go([m.P[v*3],m.P[v*3+1],m.P[v*3+2]]); f.forEach(([i,side,a,share],k)=>{ who[v*4+k]=(i+1)*side; t[v*4+k]=a; w[v*4+k]=share; }); }   // a feather moves with its root
      out.push({part:pi,P:Float32Array.from(m.P),C:Float32Array.from(m.C),F:Uint32Array.from(m.F),who,t,w}); list.push({part:pi,P:m.P,cards:m.cards,key:m.key}); }
    // Painted areas: what each does to these points, to be shown and changed without a new skin.
    if(recipe.areas?.length){ const got=measure(recipe,list,{all:true,memo}); out.forEach((o,k)=>o.areas=got.map(r=>r[k])); } const live=new Set(list.map(l=>l.key)); for(const k of memo.keys()) if(!live.has(k)) memo.delete(k);
    kept=next; return out; }; }
