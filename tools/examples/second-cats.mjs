// The second Thin cat's and second Medium sized cat's own heads (the user, 2026-12-26). Each head is a whole one on both cats, so without this the two were copies.
// Small changes, only with marks and hair they already have. The first cat of each pair stays as drawn, and so do their own entries in Examples. Thin's body is in thin-cat-sides.mjs.
import {field,shapeList} from '../../js/maths.js';
const sub=(a,b)=>a.map((v,i)=>v-b[i]), len=a=>Math.hypot(...a), unit=a=>{ const l=len(a)||1; return a.map(v=>v/l); }, mid=s=>s.at||s.points?.[s.points.length>>1]||s.from;
const flip=s=>{ const o={...s}; delete o.mirror; for(const k of ['at','from','to']) if(o[k]) o[k]=[-o[k][0],o[k][1],o[k][2]]; if(o.points) o.points=o.points.map(p=>[-p[0],p[1],p[2]]); return o; }, one=s=>{ const o={...s}; delete o.mirror; return o; };
const part=(R,n)=>R.parts.find(p=>p.name===n);
// Puts a point back on the skin.
const seater=R=>{ const b=part(R,'Body'), f=field(shapeList(b.shapes,'second'),b.blend??.03,true); return p=>{ for(let i=0;i<16;i++){ const e=f(p); if(Math.abs(e)<3e-4) break; const g=[0,1,2].map(k=>{ const a=[...p],c=[...p]; a[k]+=.003; c[k]-=.003; return f(a)-f(c); }), l=len(g)||1; p=p.map((v,k)=>v-g[k]/l*Math.max(-.02,Math.min(.02,e))); } return p.map(v=>+v.toFixed(4)); }; };
const roll=seed=>()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const both=(R,f)=>{ for(const n of ['Body','Fur']) for(const l of part(R,n).paint) l.shapes=f(l,l.shapes); };

export function secondThin(R){ const seat=seater(R);
  const dots=L=>L.map(([x,y,z,r])=>({type:'sphere',at:seat([x,y,z]),r}));
  const cheek=dots([[.1,1.625,.44,.024],[.106,1.605,.43,.022],[.104,1.586,.43,.018],[.115,1.615,.41,.02],[.112,1.594,.41,.017],[.098,1.571,.435,.011],[.112,1.575,.415,.01]]);
  const nick=dots([[-.122,1.65,.4,.02],[-.114,1.664,.415,.017],[-.132,1.67,.385,.017],[-.108,1.678,.425,.011],[-.13,1.688,.39,.011],[-.105,1.645,.42,.014]]);
  both(R,(l,S)=>{
    if(l.color==='#2d443b') return [...S,...cheek];   // the mask runs further down his left cheek
    if(l.color==='#1b2823') return S.flatMap((s,i)=>!s.mirror?[s]:i%2?[one(s)]:[one(s),flip(s)]);   // the mark on his brow is fuller on one side
    if(/Brown/.test(l.layer||'')) return S.flatMap(s=>{ const [x,y,z]=mid(s); if(y<1.545||z>.25) return [s];   // the back and sides of his neck
      const move=(q,d)=>q.at?{...q,at:seat(q.at.map((v,k)=>v+d[k]))}:q; if(!s.mirror) return [move(s,[.045,-.018,-.01])]; return y>1.6?[move(one(s),[0,-.03,-.01])]:[move(flip(s),[-.012,.03,.02])]; });
    return S; });
  for(const n of ['Body','Fur']){ const P=part(R,n).paint, i=P.findIndex(l=>l.color==='#2d443b'); P.splice(i+1,0,{color:'#c59d3e',layer:'Green mask',soft:.007,shapes:nick.map(q=>({...q}))}); }   // on his right cheek the orange cuts into the mask
  // The tuft on top leans the other way and is a little longer.
  for(const f of part(R,'Crest').feathers){ f.dir=unit([f.dir[0]+.28,f.dir[1]+.12,f.dir[2]]); f.length*=1.2; }
  return R; }

export function secondMedium(R){ const seat=seater(R), rnd=roll(12), mane=part(R,'Mane').feathers;
  // Hair on top of his head: every lock at another angle and length. The forelock (rows 9) is short, two locks swept back up instead of three over his eye.
  part(R,'Mane').feathers=mane.flatMap(f=>{ const [x,y,z]=f.from; if(f.rows===9){ if(f.from[0]<-.01&&f.from[2]>.42) return []; const down=f.sway<-.6; return [{...f,length:f.length*(down?.62:1.25),sway:down?f.sway*.45:f.sway}]; }
    if(y<1.5||z<.1) return [f]; const j=()=>(rnd()-.5)*(f.rows===8?.7:.45); return [{...f,dir:unit([f.dir[0]+j(),f.dir[1]+j()*.6+.05,f.dir[2]+j()*.4]),length:f.length*(.78+.5*rnd())}]; });
  const line=(s,d,k=1)=>({...s,points:s.points.map((p,i)=>seat(p.map((v,a)=>v+d[a]*Math.min(1,i/2)))),r:[s.r].flat().map(v=>v*k)});
  both(R,(l,S)=>S.flatMap(s=>{ if(s.type!=='tube'||mid(s)[1]<1.4) return [s]; const p=s.points[0];
    if(l.color==='#41342a'&&s.mirror){ if(p[0]===.024) return [one(s),line(flip(s),[-.012,.006,0],1.5)];   // forehead: a wider stripe on his right,
      if(p[0]===.058) return [line(one(s),[.018,.01,-.004],1.5)];                                              // one fewer, further out, on his left
      if(p[0]===.089) return [one(s),line(one(s),[0,-.032,0],1.3),flip(s)];                                    // a second stripe on his left cheek
      if(p[0]===.122) return [one(s),line(flip(s),[0,.02,0],.8)]; }
    if(l.color==='#d3bb8c'&&p[0]===.047) return [one(s),line(flip(s),[-.004,-.004,0],.6)];
    return [s]; }));
  return R; }
