// Random spots for the second dog's head, neck, ears and tail (the user, 2026-12-26). Each head and tail is a whole one, so without this both dogs had every spot in the same place.
// secondSpots(recipe, seed) takes the Dalmatian's recipe and gives one back. Same seed, same spots. The number and sizes are the first dog's own.
// New spots are marked `own`; the old neck spots stay, marked `old`, as one that lies across the middle has to be on both halves (see `after` in merge.mjs).
import {build} from '../../js/maths.js';
const sub=(a,b)=>a.map((v,i)=>v-b[i]), len=a=>Math.hypot(...a), clone=o=>JSON.parse(JSON.stringify(o)), r4=a=>a.map(v=>+v.toFixed(4)), unit=a=>{ const l=len(a)||1; return a.map(v=>v/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mid=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from.map((v,i)=>(v+s.to[i])/2)), INK='#1d1b1c';
export const NECK=1.39;   // from here up it is neck and head
export function secondSpots(R,seed){ const rnd=()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
  const part=n=>R.parts.find(p=>p.name===n), spots=n=>part(n).paint.filter(l=>l.layer==='Spots');
  // His skin without any spots, to pick places on.
  const bare=clone(R); bare.joints=undefined; bare.shapes=undefined; bare.poses=undefined; bare.parts=bare.parts.filter(p=>/^(Body|Ears|Tail|Eyes|Nose|Eyebrows|Upper teeth|Lower teeth|Tongue)$/.test(p.name)); bare.detail=(bare.detail||.0055)*1.3;
  for(const p of bare.parts){ delete p.fine; delete p.joint; delete p.spots; if(p.detail) p.detail*=1.3; for(const s of p.shapes||[]) delete s.joint; if(p.paint) p.paint=p.paint.filter(l=>l.layer!=='Spots'); }
  const B=Object.fromEntries(build(bare).map(o=>[o.name,o])), at=(o,i)=>[o.P[i*3],o.P[i*3+1],o.P[i*3+2]], white=(o,i)=>Math.min(o.C[i*3],o.C[i*3+1],o.C[i*3+2])>.55;
  // Triangles a spot may land on, picked by size so every bit of skin has the same chance.
  const area=(o,ok)=>{ const T=[],cum=[]; let sum=0; for(let t=0;t<o.F.length;t+=3){ const [a,b,c]=[0,1,2].map(k=>at(o,o.F[t+k])), m=a.map((v,k)=>(v+b[k]+c[k])/3); const n=cross(sub(b,a),sub(c,a)); if(!ok(m,o.F[t],unit(n))) continue; sum+=len(n); T.push({m,n:unit(n)}); cum.push(sum); } return ()=>{ const x=rnd()*sum; let a=0,b=cum.length-1; while(a<b){ const q=a+b>>1; cum[q]<x?a=q+1:b=q; } return T[a]; }; };
  // What a spot on the head keeps clear of: eyes, nose, brows, teeth, tongue, the ears' roots and the lips.
  const keep=[]; for(const n of ['Eyes','Nose','Eyebrows','Upper teeth','Lower teeth','Tongue']) if(B[n]) for(let i=0;i<B[n].P.length/3;i+=3) keep.push(at(B[n],i)); for(let i=0;i<B.Ears.P.length/3;i+=6) if(B.Ears.P[i*3+1]>1.69) keep.push(at(B.Ears,i)); for(let i=0;i<B.Body.P.length/3;i++) if(B.Body.P[i*3+1]>NECK&&!white(B.Body,i)) keep.push(at(B.Body,i));
  const clear=(p,r)=>keep.every(q=>Math.abs(q[0]-p[0])>r||Math.abs(q[1]-p[1])>r||Math.abs(q[2]-p[2])>r||len(sub(p,q))>r), rough=(p,n,r,h)=>{ const u=unit(cross(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)), v=cross(n,u), t=rnd()*Math.PI, d=u.map((x,k)=>(x*Math.cos(t)+v[k]*Math.sin(t))*h); return h>.001?{type:'capsule',from:r4(sub(p,d)),to:r4(p.map((x,k)=>x+d[k])),r}:{type:'sphere',at:r4(p),r}; };
  const half=s=>s.from?len(sub(s.to,s.from))/2:0, all=l=>l.flatMap(s=>s.mirror?[s,s]:[s]);
  // Head and neck: freckles stay on the muzzle, small ones on the face, the rest goes anywhere else.
  { const L=spots('Body')[0], up=s=>mid(s)[1]>NECK, zone=p=>p[2]>.2&&p[1]<1.66?0:p[2]>.1&&p[1]>1.5?1:2, old=all(L.shapes.filter(up)).sort((a,b)=>b.r+half(b)-a.r-half(a)), pick=[0,1,2].map(z=>area(B.Body,(m,i)=>m[1]>NECK+.01&&zone(m)===z&&white(B.Body,i))), taken=L.shapes.filter(s=>!up(s)).flatMap(s=>{ const m=mid(s), R=s.r+half(s); return s.mirror?[[m,R],[[-m[0],m[1],m[2]],R]]:[[m,R]]; }), own=[];
    for(const s of old){ let h=half(s), r=s.r; if(h>r*.6){ const a=(r+h)*r; r=Math.sqrt(a/1.6); h=r*.6; } h*=.4+.6*rnd(); r=+(r*(.88+.26*rnd())).toFixed(4); const R=r+h,   // the same size, but never a dash
      z=zone(mid(s)); for(let k=0;k<900;k++){ const {m,n}=pick[z](), ease=1-k/900; if(!clear(m,R+(z?.012:.007))||taken.some(([q,Q])=>len(sub(m,q))<R+Q+.008+.032*ease)) continue; taken.push([m,R]); own.push({...rough(m,n,r,h),own:true}); break; } }
    L.shapes=[...L.shapes.filter(s=>!up(s)),...L.shapes.filter(up).map(s=>({...s,old:true})),...own]; }
  // Ears: only the side that shows. The dark edge stays, the blots are new and different on each ear. A blot is a few balls in a heap, like the first dog's.
  { const L=spots('Ears')[0], edge=L.shapes.filter(s=>s.type==='tube'), out=[]; for(const g of [1,-1]){ const pick=area(B.Ears,(m,i,n)=>m[0]*g>0&&n[0]*g>.1), taken=[]; for(const r of [.034,.031,.029,.026,.024,.02,.016,.013]) for(let k=0;k<500;k++){ const {m,n}=pick(); if(taken.some(([q,Q])=>len(sub(m,q))<r+Q+.004+.02*(1-k/500))) continue; taken.push([m,r*1.25]); out.push({type:'sphere',at:r4(m),r}); for(let i=0;i<5;i++){ const b=rough(m,n,1,r*(.5+.45*rnd())); out.push({type:'sphere',at:rnd()<.5?b.from:b.to,r:+(r*(.4+.3*rnd())).toFixed(4)}); } break; } } L.shapes=[...edge,...out]; }
  // Tail: not underneath, where nobody sees them.
  { const L=spots('Tail')[0], pick=area(B.Tail,(m,i,n)=>m[2]<-.15&&n[1]>-.15), taken=[], out=[]; for(const s of all(L.shapes).sort((a,b)=>b.r-a.r)){ const h=Math.min(half(s),s.r*.6)*(.4+.6*rnd()), R=s.r+h; for(let k=0;k<500;k++){ const {m,n}=pick(); if(taken.some(([q,Q])=>len(sub(m,q))<R+Q+.01+.04*(1-k/500))) continue; taken.push([m,R]); out.push(rough(m,n,s.r,h)); break; } } L.shapes=out; }
  return R; }
