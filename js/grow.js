// The branching pop-in: which shape each one grows from, where it buds, and when. Pure maths on
// the recipe's pieces (maths.js), so the same recipe and start always give the same growth.
//  - growth starts at one shape (or one on each side, for two feet) and spreads to the shapes
//    touching it, then to the ones touching those. When it starts depends on the way travelled
//  - feathers grow from their root, on the nearest solid shape
//  - a shape touching nothing grows from its nearest neighbour
import {turner} from './maths.js';
export const STARTS=['belly','bottom','head','original'];
export const cleanStart=v=>STARTS.includes(v)?v:STARTS[0];
const STEP=.012, TOUCH=.005;          // as parts of the height: the least wait between two shapes, and how near counts as touching

// A shape as balls [x,y,z,r]: quick to measure between, and near enough to the real surface.
const DIRS=[[0,0,0]]; for(const x of [-1,0,1]) for(const y of [-1,0,1]) for(const z of [-1,0,1]){ const l=Math.hypot(x,y,z); if(l) DIRS.push([x/l,y/l,z/l]); }
const along=(pts,R)=>{ const o=[]; for(let i=1;i<pts.length;i++){ const a=pts[i-1],b=pts[i],len=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]), n=Math.min(12,Math.max(1,Math.ceil(len/Math.max(R[i-1],R[i],1e-6)*2)));
  for(let k=i>1?1:0;k<=n;k++){ const t=k/n; o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,R[i-1]+(R[i]-R[i-1])*t]); } } return o; };
function balls(p){ if(p.kind==='mesh') return [[...p.root,0]]; if(p.kind==='sphere') return [[...p.at,p.r]];
  if(p.kind==='capsule') return along([p.from,p.to],[p.r,p.r2??p.r]); if(p.kind==='tube') return along(p.points,Array.isArray(p.r)?p.r:p.points.map(()=>p.r));
  const m=Math.min(...p.size), T=p.turn&&turner(p.turn), put=v=>{ const o=T?T.out(v):v; return p.at.map((c,a)=>c+o[a]); }; return (p.size.every(s=>s-m<1e-9)?DIRS.slice(0,1):DIRS).map(d=>[...put(d.map((x,a)=>x*(p.size[a]-m)*(p.kind==='box'?1.5:1))),m]); }
function boundsOf(B){ const lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0]; for(const b of B) for(let a=0;a<3;a++){ lo[a]=Math.min(lo[a],b[a]-b[3]); hi[a]=Math.max(hi[a],b[a]+b[3]); }
  const c=lo.map((v,a)=>(v+hi[a])/2); return {lo,hi,c,r:Math.hypot(hi[0]-c[0],hi[1]-c[1],hi[2]-c[2]),vol:(hi[0]-lo[0])*(hi[1]-lo[1])*(hi[2]-lo[2])}; }
// The gap between two shapes (below 0 when they overlap) and the spot on the first where the second buds.
function meet(A,B){ let g=1/0,p,q; for(const a of A) for(const b of B){ const d=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])-a[3]-b[3]; if(d<g){ g=d; p=a; q=b; } }
  const d=Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]), t=d>1e-9?Math.min(1,p[3]/d):0; return {gap:g,at:[0,1,2].map(a=>p[a]+(q[a]-p[a])*t)}; }

// The shapes growth starts from.
function seeds(S,start){ const lo=Math.min(...S.map(s=>s.lo[1])), hi=Math.max(...S.map(s=>s.hi[1])), H=Math.max(hi-lo,1e-9), big=l=>l.reduce((a,b)=>b.vol>a.vol?b:a);
  if(start==='bottom'){ const low=S.filter(s=>s.lo[1]<lo+H*.04), L=low.filter(s=>s.c[0]>H*.02), R=low.filter(s=>s.c[0]<-H*.02); return L.length&&R.length?[big(L),big(R)]:[big(low)]; }
  const from=start==='head'?.72:.35, to=start==='head'?1:.66, at=s=>(s.c[1]-lo)/H, near=S.filter(s=>Math.abs(s.c[0])<H*.03&&at(s)>=from&&at(s)<=to), round=near.filter(s=>s.round);      // a tail behind the belly is a tube, so round shapes go first
  if(near.length) return [big(round.length?round:near)]; const want=lo+H*(start==='head'?.85:.4); return [S.reduce((a,b)=>Math.hypot(b.c[0],b.c[1]-want)<Math.hypot(a.c[0],a.c[1]-want)?b:a)]; }

// -> null for the recipe's own order, else {order, from, bud, at}: `order` lists the pieces as they
// appear, from[i] is the piece i grows from (-1: none), bud[i] the spot, at[i] its start, 0 to 1.
export function growth(pieces,start){ if(start==='original'||!pieces.length) return null;
  const all=pieces.map((p,i)=>{ const B=balls(p); return {i,B,feather:p.kind==='mesh',round:!!p.at,...boundsOf(B)}; }); let S=all.filter(s=>!s.feather); if(!S.length) S=all;
  const n=pieces.length, H=Math.max(1e-9,Math.max(...S.map(s=>s.hi[1]))-Math.min(...S.map(s=>s.lo[1]))), from=new Array(n).fill(-1), bud=new Array(n), at=new Array(n).fill(1/0), done=new Set(), step=H*STEP;
  const way=(a,m)=>at[a.i]+Math.max(step,Math.hypot(...m.at.map((v,k)=>v-bud[a.i][k]))), apart=(a,b)=>Math.hypot(a.c[0]-b.c[0],a.c[1]-b.c[1],a.c[2]-b.c[2])-a.r-b.r;
  for(const s of seeds(S,start)){ at[s.i]=0; bud[s.i]=s.c; }
  while(done.size<S.length){ let s=null; for(const q of S) if(!done.has(q)&&at[q.i]<1/0&&(!s||at[q.i]<at[s.i])) s=q;
    if(!s){ let best=1/0,by,m0; for(const a of done) for(const b of S) if(!done.has(b)&&apart(a,b)<best){ const m=meet(a.B,b.B); if(m.gap<best){ best=m.gap; s=b; by=a; m0=m; } } if(!s) break; from[s.i]=by.i; bud[s.i]=m0.at; at[s.i]=way(by,m0); }
    done.add(s); for(const q of S) if(!done.has(q)&&apart(s,q)<H*TOUCH){ const m=meet(s.B,q.B); if(m.gap<H*TOUCH){ const t=way(s,m); if(t<at[q.i]){ at[q.i]=t; from[q.i]=s.i; bud[q.i]=m.at; } } } }
  if(S!==all) for(const f of all) if(f.feather){ let best=1/0,m,a; for(const s of S) if(apart(s,f)<best){ const k=meet(s.B,f.B); if(k.gap<best){ best=k.gap; m=k; a=s; } } from[f.i]=a.i; at[f.i]=way(a,m); bud[f.i]=[...f.B[0].slice(0,3)]; }
  const last=Math.max(...at)||1, order=at.map((t,i)=>i).sort((a,b)=>at[a]-at[b]||a-b); 
  // Part of the wait is shared out evenly, or a busy spot such as the fingers would come all at once.
  const when=new Array(n); order.forEach((i,k)=>when[i]=.6*at[i]/last+.4*k/Math.max(1,n-1)); return {order,from,bud,at:when}; }
