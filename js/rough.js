// A quick, coarse skin for Maths mode, made after every stroke. Parts that didn't change are kept.
import {build} from './maths.js';
import {solids,follower} from './warp.js';
const COARSE=4, FEATHER=92;      // FEATHER: points in one feather card (maths.js)
export function createRough(){ let kept=new Map();
  // One part with a wider grid. Thin parts can slip through it, so those try again with a closer one.
  function skin(recipe,part){ const under=part.layerOf===undefined?null:recipe.parts.find(p=>p.name===part.layerOf), plain=(p,k)=>{ const {fine,joint,attach,soften,softenNear,...q}=p; return {...q,detail:(p.detail??recipe.detail??.01)*k,smooth:Math.min(p.smooth??3,3)}; };
    for(const k of [COARSE,COARSE/2,COARSE/4]) try{ const l=build({format:recipe.format,parts:[...(under?[plain(under,k)]:[]),plain(part,k)]}); return l[l.length-1]; }catch(e){ if(!/no surface/.test(e.message)) throw e; }
    return null; }
  // -> [{P, C, F, who, t, w}]: each point also lists the 4 shapes it goes along with (warp.js), who
  // being the shape's number + 1, negative for its mirrored copy, 0 for none.
  return recipe=>{ const next=new Map(), go=follower(solids(recipe)), out=[];
    for(const part of recipe.parts){ const id=JSON.stringify([part,part.layerOf===undefined?0:recipe.parts.find(p=>p.name===part.layerOf),recipe.detail]), m=kept.has(id)?kept.get(id):skin(recipe,part); next.set(id,m); if(!m) continue;
      const n=m.P.length/3, who=new Int16Array(n*4), t=new Float32Array(n*4), w=new Float32Array(n*4), cards=!part.shapes; let f;
      for(let v=0;v<n;v++){ if(!cards||v%FEATHER===0) f=go([m.P[v*3],m.P[v*3+1],m.P[v*3+2]]); f.forEach(([i,side,a,share],k)=>{ who[v*4+k]=(i+1)*side; t[v*4+k]=a; w[v*4+k]=share; }); }   // a feather moves with its root
      out.push({P:Float32Array.from(m.P),C:Float32Array.from(m.C),F:Uint32Array.from(m.F),who,t,w}); }
    kept=next; return out; }; }
