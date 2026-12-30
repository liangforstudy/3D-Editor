// Build from maths: turns a recipe (JSON, see MATHS.md) into parts [{name,P,C,F}].
// Solid parts are signed distance fields blended together and meshed with surface nets;
// feathers are thin cards built directly. No three.js here, so tests can run it in Node.
// A recipe is data only: nothing in it is ever run as code.

import {swell} from './areas.js';
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],
  dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len:a=>Math.sqrt(a[0]*a[0]+a[1]*a[1]+a[2]*a[2])};
V.norm=a=>{ const l=V.len(a)||1; return V.mul(a,1/l); };
const lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const mirrorX=p=>[-p[0],p[1],p[2]];

// "#2b6cbf" or [r,g,b] 0-255 -> linear 0-1, as the editor stores colours.
export function colour(c){ let r;
  if(Array.isArray(c)) r=c.map(x=>x/255);
  else { const s=String(c||'#a3abb1').replace('#',''), h=s.length===3?s.replace(/./g,'$&$&'):s; if(!/^[0-9a-f]{6}$/i.test(h)) throw Error('Bad colour: '+c); r=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255); }
  return r.map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4); }

const num=(x,name,d)=>{ if(x===undefined&&d!==undefined) return d; if(!Number.isFinite(x)) throw Error(`${name} must be a number`); return x; };
const vec=(x,name)=>{ if(!Array.isArray(x)||x.length!==3||!x.every(Number.isFinite)) throw Error(`${name} must be [x, y, z]`); return x; };

/* ---------- shapes ----------
   Each becomes {d(p), lo, hi, blend, cut}. lo/hi bound the shape, so far-away grid points
   skip it and use the distance to its box instead (only the surface needs to be exact). */
// turn: [x, y, z] degrees tilts an ellipsoid or a box about its own middle. out: from the shape's own
// directions to the model's, into: back again, reach: half the size of the box around it.
export function tilter(t){ const [x,y,z,w]=quat(t), R=[[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]], C=[0,1,2].map(i=>R.map(r=>r[i]));
  return {out:v=>R.map(r=>V.dot(r,v)),into:v=>C.map(c=>V.dot(c,v)),reach:(h,round)=>R.map(r=>round?V.len(r.map((k,i)=>k*h[i])):r.reduce((s,k,i)=>s+Math.abs(k)*h[i],0))}; }
function makeShape(s,where){
  const t=s.type, pad=[0,0,0]; let d,lo,hi; const T=s.turn===undefined?null:tilter(vec(s.turn,where+' turn')); if(T&&t!=='ellipsoid'&&t!=='box') throw Error(where+': only an ellipsoid or a box can have a turn');
  if(t==='sphere'){ const c=vec(s.at,where+' at'), r=num(s.r,where+' r'); d=p=>V.len(V.sub(p,c))-r; lo=V.sub(c,[r,r,r]); hi=V.add(c,[r,r,r]); }
  else if(t==='ellipsoid'){ const c=vec(s.at,where+' at'), r=vec(s.size,where+' size');
    d=p=>{ const q=[(p[0]-c[0])/r[0],(p[1]-c[1])/r[1],(p[2]-c[2])/r[2]], k0=V.len(q), k1=V.len([q[0]/r[0],q[1]/r[1],q[2]/r[2]]); return k1<1e-9?-Math.min(...r):k0*(k0-1)/k1; };
    const h=T?T.reach(r,true):r; lo=V.sub(c,h); hi=V.add(c,h); if(T){ const u=d; d=p=>u(V.add(c,T.into(V.sub(p,c)))); } }
  else if(t==='capsule'){ const a=vec(s.from,where+' from'), b=vec(s.to,where+' to'), ra=num(s.r,where+' r'), rb=num(s.r2,where+' r2',ra); d=capsule(a,b,ra,rb);
    const m=Math.max(ra,rb); lo=a.map((x,i)=>Math.min(x,b[i])-m); hi=a.map((x,i)=>Math.max(x,b[i])+m); }
  else if(t==='box'){ const c=vec(s.at,where+' at'), h=vec(s.size,where+' size'), rr=num(s.round,where+' round',0);
    d=p=>{ const q=[0,1,2].map(i=>Math.abs(p[i]-c[i])-h[i]+rr); return Math.hypot(Math.max(q[0],0),Math.max(q[1],0),Math.max(q[2],0))+Math.min(Math.max(q[0],q[1],q[2]),0)-rr; };
    const e=T?T.reach(h):h; lo=V.sub(c,e); hi=V.add(c,e); if(T){ const u=d; d=p=>u(V.add(c,T.into(V.sub(p,c)))); } }
  else if(t==='tube'){ const P=s.points; if(!Array.isArray(P)||P.length<2) throw Error(where+' points needs 2 or more points'); P.forEach((p,i)=>vec(p,`${where} point ${i+1}`));
    const R=Array.isArray(s.r)?s.r:P.map(()=>s.r); if(R.length!==P.length||!R.every(Number.isFinite)) throw Error(where+' r must be a number or one number per point');
    const segs=P.slice(1).map((p,i)=>capsule(P[i],p,R[i],R[i+1])); d=p=>{ let m=1e9; for(const f of segs) m=Math.min(m,f(p)); return m; };
    const m=Math.max(...R); lo=[0,1,2].map(i=>Math.min(...P.map(p=>p[i]))-m); hi=[0,1,2].map(i=>Math.max(...P.map(p=>p[i]))+m); }
  else throw Error(`${where}: unknown type "${t}". Use sphere, ellipsoid, capsule, box or tube.`);
  return {d,lo,hi,blend:s.blend,cut:!!s.cut,joint:s.joint,reach:s.reach,side:s.side||'',except:s.except&&field(shapeList(s.except,where+' except'),0)};
}
function capsule(a,b,ra,rb){ const ba=V.sub(b,a), bb=V.dot(ba,ba)||1e-12;
  return p=>{ const pa=V.sub(p,a), h=clamp(V.dot(pa,ba)/bb,0,1); return V.len(V.sub(pa,V.mul(ba,h)))-lerp(ra,rb,h); }; }
// mirror: true adds a copy flipped across x = 0 (left and right sides).
function shapeList(list,where){ if(!Array.isArray(list)||!list.length) throw Error(where+' needs a list of shapes');
  const out=[]; list.forEach((s,i)=>{ const w=`${where}, shape ${i+1}`; out.push(makeShape(s,w)); if(s.mirror) out.push(makeShape(flipShape(s),w)); }); return out; }
function flipShape(s){ const o={...s,side:'R'}; for(const k of ['at','from','to']) if(o[k]) o[k]=mirrorX(o[k]); if(o.points) o.points=o.points.map(mirrorX); if(o.turn) o.turn=[o.turn[0],-o.turn[1],-o.turn[2]]; return o; }

function boxDist2(p,lo,hi){ const x=Math.max(lo[0]-p[0],0,p[0]-hi[0]), y=Math.max(lo[1]-p[1],0,p[1]-hi[1]), z=Math.max(lo[2]-p[2],0,p[2]-hi[2]); return x*x+y*y+z*z; }
function smin(a,b,k){ if(k<=0) return Math.min(a,b); const h=clamp(.5+.5*(b-a)/k,0,1); return lerp(b,a,h)-k*h*(1-h); }
function smax(a,b,k){ return -smin(-a,-b,k); }
// Field for a list of shapes: smooth union, with "cut" shapes carved out.
// A shape's distance carries on into the later joins, so `near` covers the widest blend from
// that shape onwards, not just its own: otherwise the switch to box distance leaves a crease.
// `exact` skips the far-away shortcut, for when distances off the surface matter too (see splitBody).
function field(shapes,blend,exact){ const n=shapes.length, near=new Float64Array(n), K=new Float64Array(n), B=new Float64Array(n*6); let widest=0;
  for(let i=n-1;i>=0;i--){ K[i]=shapes[i].blend??blend; widest=Math.max(widest,K[i]); near[i]=exact?Infinity:(widest+.022)**2; for(let a=0;a<3;a++){ B[i*6+a]=shapes[i].lo[a]; B[i*6+3+a]=shapes[i].hi[a]; } }
  return p=>{ const x=p[0],y=p[1],z=p[2]; let d=1e9; for(let i=0,b=0;i<n;i++,b+=6){ const k=K[i], cut=shapes[i].cut, u=x<B[b]?B[b]-x:x>B[b+3]?x-B[b+3]:0, v=y<B[b+1]?B[b+1]-y:y>B[b+4]?y-B[b+4]:0, w=z<B[b+2]?B[b+2]-z:z>B[b+5]?z-B[b+5]:0, b2=u*u+v*v+w*w;
    if(!cut&&b2>(d+k)*(d+k)&&d<1e8) continue;                   // can't reach the surface so far: skip it
    if(cut&&-Math.sqrt(b2)<=d-k&&b2>=near[i]) continue;         // too far away to carve anything here
    const q=b2<near[i]?shapes[i].d(p):Math.sqrt(b2);            // far: distance to its box is close enough
    d=cut?smax(d,-q,k):smin(d,q,k); } return d; }; }

/* ---------- one body, two characters ----------
   split: {with:"Dog body", side:"R", top:1.4, joint:["Hips","Spine","Chest"]} on "Cat body": this part is one half of a
   body and `with` names the other half. Towards x = 0 (within `ease`) both halves turn into the average of the two, so they
   meet exactly however different they are. Each runs on a little past the middle (`over`), dipping under the other, so the
   colours change on a straight line. Above `top` (fading over `fade`) nothing is cut: necks and heads may cross the middle.
   Where only one of them has anything (a tail, a jaw), it stays as it is.
   The skin at the middle follows only the `joint` chain, so the halves can't come apart in a pose.
   `free` names joints whose skin is left alone even there: a tail that hangs right beside the middle. */
export function splitBody(recipe,part,where){ const s=part.split, mate=recipe.parts.find(p=>p.name===s.with&&p!==part); if(!mate?.shapes) throw Error(`${where}: split "with" must name another part with shapes`); if(s.side!=='L'&&s.side!=='R') throw Error(where+': split "side" must be "L" (+x) or "R"');
  const side=s.side==='L'?1:-1, ease=num(s.ease,where+' split ease',.1), over=num(s.over,where+' split over',.012), top=num(s.top,where+' split top',1e3), fade=num(s.fade,where+' split fade',.1), S=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); };
  const fld=(p,exact)=>field(shapeList(p.shapes,p.name),num(p.blend,p.name+' blend',.03),exact), a=fld(part,true), quick=fld(part), b=fld(mate,true), near=p=>S(1-Math.abs(p[0])/ease)*S((top-p[1])/fade);
  return {near,joint:s.joint,at(p){ const x=p[0]*side, room=over+Math.max(0,p[1]-top)*1.5; if(x<-room-.05) return Math.max(quick(p),-x-room); const k=near(p); let d=k?a(p):quick(p); if(k){ const e=b(p); d=lerp(d,(d+e)/2,k*S((.24-Math.abs(d-e))/.1)); } if(x<0&&p[1]<top+fade) d+=(-x*.25+40*x*x)*S((top+fade-p[1])/fade); return Math.max(d,-x-room); }}; }

/* ---------- surface nets ---------- */
// Grid lines along one axis: `h` apart, closing up to `fine.h` between fine.lo and fine.hi, easing over a short stretch.
function gridLines(lo,hi,h,fine,i){ if(!fine){ const n=Math.max(2,Math.ceil((hi-lo)/h)+1); return Array.from({length:n},(_,k)=>lo+k*h); }
  const R=fine.all.map(r=>[clamp(r.lo[i],lo,hi),clamp(r.hi[i],lo,hi)]), mid=(Math.min(...R.map(r=>r[0]))+Math.max(...R.map(r=>r[1])))/2, step=x=>lerp(fine.h,h,clamp(Math.min(...R.map(([a,b])=>Math.max(a-x,x-b,0)))/(h*12),0,1)), up=[mid], down=[]; // outwards from the middle, so a mirrored part stays even
  while(up[up.length-1]<hi) up.push(up[up.length-1]+step(up[up.length-1])); for(let x=mid;x>lo;){ x-=step(x); down.push(x); } return [...down.reverse(),...up]; }
function mesh(f,[X_,Y_,Z_],h){
  const n=[X_.length,Y_.length,Z_.length], [nx,ny,nz]=n, G_=[X_,Y_,Z_], line=(a,i)=>{ const L=G_[a], e=L.length-1; return i<=e?L[i]:L[e]+(i-e)*(L[e]-L[e-1]); }, N=nx*ny*nz, val=new Float32Array(N), p=[0,0,0];
  // Coarse pass first (every 4th point); only fine points near the surface are worked out
  // exactly, the rest are filled in from the coarse grid. Many times faster on big parts.
  const S=4, cn=n.map(v=>Math.ceil((v-1)/S)+1), cv=new Float32Array(cn[0]*cn[1]*cn[2]), ca=(x,y,z)=>x+cn[0]*(y+cn[1]*z), band=S*h*2+.002;
  for(let k=0,i=0;k<cn[2];k++) for(let j=0;j<cn[1];j++) for(let x=0;x<cn[0];x++,i++){ p[0]=line(0,x*S); p[1]=line(1,j*S); p[2]=line(2,k*S); cv[i]=f(p); }
  for(let k=0,i=0;k<nz;k++) for(let j=0;j<ny;j++) for(let x=0;x<nx;x++,i++){
    const X=Math.min((x/S)|0,cn[0]-2), Y=Math.min((j/S)|0,cn[1]-2), Z=Math.min((k/S)|0,cn[2]-2); let mn=1e9, mx=-1e9;
    for(let c=0;c<8;c++){ const v=cv[ca(X+(c&1),Y+(c>>1&1),Z+(c>>2))]; if(v<mn) mn=v; if(v>mx) mx=v; }
    if(mn>band||mx<-band){ const u=x/S-X, w=j/S-Y, t=k/S-Z, g=(a,b,c)=>cv[ca(X+a,Y+b,Z+c)];
      val[i]=lerp(lerp(lerp(g(0,0,0),g(1,0,0),u),lerp(g(0,1,0),g(1,1,0),u),w),lerp(lerp(g(0,0,1),g(1,0,1),u),lerp(g(0,1,1),g(1,1,1),u),w),t); continue; }
    p[0]=X_[x]; p[1]=Y_[j]; p[2]=Z_[k]; val[i]=f(p); }
  // A rounded ridge running diagonally across the grid can leave a square with inside and
  // outside corners alternating, which pinches four faces onto one edge. Fill one corner in.
  const D=[[1,nx],[1,nx*ny],[nx,nx*ny]];
  for(let pass=0,hit=true;hit&&pass<8;pass++){ hit=false; for(let z=0,i=0;z<nz;z++) for(let y=0;y<ny;y++) for(let x=0;x<nx;x++,i++) for(let k=0;k<3;k++){
    if((k<2&&x===nx-1)||(k!==1&&y===ny-1)||(k>0&&z===nz-1)) continue; const [u,w]=D[k], a=val[i]<0, b=val[i+u]<0, c=val[i+w]<0, d=val[i+u+w]<0;
    if(a!==d||b!==c||a===b) continue; const [g,j]=a?[i+u,i+w]:[i,i+u+w]; val[val[g]<val[j]?g:j]=-1e-5; hit=true; } }
  const at=(x,y,z)=>x+nx*(y+ny*z), cell=new Int32Array(N).fill(-1), P=[];
  const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]], C=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]];
  for(let z=0;z<nz-1;z++) for(let y=0;y<ny-1;y++) for(let x=0;x<nx-1;x++){
    const i0=at(x,y,z), v0=val[i0]<0; if(v0===(val[i0+1]<0)&&v0===(val[i0+nx]<0)&&v0===(val[i0+nx+1]<0)&&v0===(val[i0+nx*ny]<0)&&v0===(val[i0+nx*ny+1]<0)&&v0===(val[i0+nx*ny+nx]<0)&&v0===(val[i0+nx*ny+nx+1]<0)) continue; // nothing crosses here
    const g=C.map(c=>val[at(x+c[0],y+c[1],z+c[2])]); let ins=0; for(const v of g) if(v<0) ins++; if(!ins||ins===8) continue;
    let s=[0,0,0],m=0; for(const [a,b] of E){ if((g[a]<0)===(g[b]<0)) continue; const t=g[a]/(g[a]-g[b]); for(let i=0;i<3;i++) s[i]+=C[a][i]+(C[b][i]-C[a][i])*t; m++; }
    cell[at(x,y,z)]=P.length/3; P.push(...[x,y,z].map((q,a)=>lerp(G_[a][q],G_[a][q+1],s[a]/m))); }
  const F=[], quad=(a,b,c,d,flip)=>{ if(flip) [b,d]=[d,b]; const A=[a,b,c,d].map(v=>[P[v*3],P[v*3+1],P[v*3+2]]);
    if(V.len(V.sub(A[0],A[2]))<=V.len(V.sub(A[1],A[3]))) F.push(a,b,c,a,c,d); else F.push(a,b,d,b,c,d); };
  for(let z=1;z<nz-1;z++) for(let y=1;y<ny-1;y++) for(let x=1;x<nx-1;x++){ const v=val[at(x,y,z)], o=v<0;
    if(x<nx-1&&(val[at(x+1,y,z)]<0)!==o) quad(cell[at(x,y-1,z-1)],cell[at(x,y,z-1)],cell[at(x,y,z)],cell[at(x,y-1,z)],!o);
    if(y<ny-1&&(val[at(x,y+1,z)]<0)!==o) quad(cell[at(x-1,y,z-1)],cell[at(x-1,y,z)],cell[at(x,y,z)],cell[at(x,y,z-1)],!o);
    if(z<nz-1&&(val[at(x,y,z+1)]<0)!==o) quad(cell[at(x-1,y-1,z)],cell[at(x,y-1,z)],cell[at(x,y,z)],cell[at(x-1,y,z)],!o); }
  return {P,F};
}
// Taubin smoothing: rounds off the grid steps without shrinking the shape.
// `most` can give each point its own limit.
function smooth(P,F,passes,most){ if(!passes) return; const n=P.length/3, nb=Array.from({length:n},()=>new Set());
  for(let i=0;i<F.length;i+=3) for(let k=0;k<3;k++){ const a=F[i+k],b=F[i+(k+1)%3]; nb[a].add(b); nb[b].add(a); }
  const L=nb.map(s=>[...s]), step=(w,i)=>{ const Q=P.slice(); for(let v=0;v<n;v++){ const l=L[v]; if(!l.length||(most&&i>=most[v])) continue; for(let a=0;a<3;a++){ let s=0; for(const u of l) s+=Q[u*3+a]; P[v*3+a]=Q[v*3+a]+w*(s/l.length-Q[v*3+a]); } } };
  for(let i=0;i<passes;i++){ step(.5,i); step(-.53,i); } }

/* ---------- feathers ---------- */
// A feather card: a thin, pointed leaf from `from` along `dir`. twist (degrees) turns it
// about its own length; curl bends the tip towards its flat face. `rows` and `sides` (10 each)
// make it lighter: 5 and 4 is 32 triangles in place of 180, for coats of many small locks.
// `lock` makes it a lock of hair: widest at the root, narrowing to a sharp tip. `sway` curves it sideways.
function feather(o,P,F){ const L=o.length, W=o.width, T=Math.abs(o.thick??Math.max(.004,W*.2)), Y=V.norm(o.dir);
  const ref=Math.abs(Y[1])<.9?[0,1,0]:[0,0,1]; let X=V.norm(V.cross(ref,Y)), Z=V.cross(X,Y); const a=(o.twist||0)*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  [X,Z]=[V.add(V.mul(X,c),V.mul(Z,s)),V.sub(V.mul(Z,c),V.mul(X,s))];
  const rows=clamp(Math.round(o.rows??10),3,10), ring=clamp(Math.round(o.sides??10),3,10), base=P.length/3, curl=o.curl||0, sway=o.sway||0; const pt=(u,w,t)=>{ const q=V.add(V.add(V.add(o.from,V.mul(Y,u*L)),V.mul(X,w+sway*L*u*u)),V.mul(Z,t+curl*L*u*u)); P.push(...q); };
  if(o.lock){ pt(0,0,0); for(let r=1;r<rows;r++){ const u=(r-.9)/(rows-.9), k=(1-u)**.62; for(let j=0;j<ring;j++){ const g=j/ring*2*Math.PI; pt(u,Math.cos(g)*W*k,Math.sin(g)*T*k); } } pt(1,0,0); }
  else { pt(0,0,0); for(let r=1;r<rows;r++){ const u=r/rows, prof=Math.sqrt(Math.sin(Math.PI*u**.7)); for(let j=0;j<ring;j++){ const g=j/ring*2*Math.PI; pt(u,Math.cos(g)*W*(.35+.65*prof),Math.sin(g)*T*prof); } } pt(1,0,0); }
  const tip=base+1+(rows-1)*ring, v=(r,j)=>base+1+(r-1)*ring+(j%ring);
  for(let j=0;j<ring;j++){ F.push(base,v(1,j),v(1,j+1)); F.push(tip,v(rows-1,j+1),v(rows-1,j)); for(let r=1;r<rows-1;r++) F.push(v(r,j),v(r+1,j+1),v(r,j+1),v(r,j),v(r+1,j),v(r+1,j+1)); } }
// A row spreads `count` feathers along a path, easing each setting from its first to its
// last value: "length": [0.2, 0.5] grows them along the row.
function featherList(list,where){ const out=[], at=(x,t)=>Array.isArray(x)&&!Array.isArray(x[0])&&x.length===2?lerp(x[0],x[1],t):x;
  (list||[]).forEach((f,i)=>{ const w=`${where}, feather ${i+1}`; let items;
    if(f.row){ const r=f.row, path=r.path; if(!Array.isArray(path)||path.length<1) throw Error(w+' row needs a path'); path.forEach((p,k)=>vec(p,`${w} path point ${k+1}`)); const n=clamp(Math.round(num(r.count,w+' count')),1,200);
      const seg=path.slice(1).map((p,k)=>V.len(V.sub(p,path[k]))), tot=seg.reduce((a,b)=>a+b,0);
      items=Array.from({length:n},(_,k)=>{ const t=n===1?0:k/(n-1); let dd=t*tot, s=0; while(s<seg.length-1&&dd>seg[s]){ dd-=seg[s]; s++; } const p=path.length<2?path[0]:V.add(path[s],V.mul(V.sub(path[s+1],path[s]),seg[s]?dd/seg[s]:0));
        const dir=r.dirEnd?V.add(V.mul(vec(r.dir,w+' dir'),1-t),V.mul(vec(r.dirEnd,w+' dirEnd'),t)):r.dir;
        return {from:p,dir,length:at(r.length,t),width:at(r.width,t),thick:at(r.thick,t),twist:at(r.twist,t),curl:at(r.curl,t),mirror:r.mirror,joint:r.joint,rows:r.rows,sides:r.sides,lock:r.lock,sway:at(r.sway,t)}; }); }
    else items=[f];
    for(const it of items){ vec(it.from,w+' from'); vec(it.dir,w+' dir'); num(it.length,w+' length'); num(it.width,w+' width'); out.push(it);
      if(it.mirror) out.push({...it,side:'R',from:mirrorX(it.from),dir:mirrorX(it.dir),twist:-(it.twist||0),...(it.sway?{sway:-it.sway}:{})}); } });
  return out; }

/* ---------- sheets ----------
   Cloth, hat brims, collars, paper: {"rows": [[[x,y,z], ...], ...], "thick": 0.005}. The points are a net, every row with
   as many; a smooth curve goes through them, `steps` (2) pieces between each pair. It gets a front, a back and a round edge.
   "closed": true joins the end of each row to its start: a sleeve, a hat. */
export function sheet(o,P,F,where='sheet'){ let G=o.rows; const cl=!!o.closed, thick=num(o.thick,where+' thick',.005)/2, st=clamp(Math.round(num(o.steps,where+' steps',2)),1,6);
  if(!Array.isArray(G)||G.length<2||!Array.isArray(G[0])||G[0].length<(cl?3:2)) throw Error(where+' needs 2 or more rows of points'); if(!(thick>0)) throw Error(where+': thick must be above 0');
  G.forEach((r,i)=>{ if(!Array.isArray(r)||r.length!==G[0].length) throw Error(`${where}: row ${i+1} needs as many points as the first`); r.forEach((p,k)=>vec(p,`${where} row ${i+1} point ${k+1}`)); });
  const fill=(L,round)=>{ if(st===1) return L; const n=L.length, at=i=>round?L[(i+n)%n]:i<0?V.sub(V.mul(L[0],2),L[1]):i>=n?V.sub(V.mul(L[n-1],2),L[n-2]):L[i], r=[]; for(let i=0;i<(round?n:n-1);i++){ const [a,b,c,d]=[-1,0,1,2].map(k=>at(i+k)); for(let j=0;j<st;j++){ const t=j/st; r.push([0,1,2].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t))); } } if(!round) r.push(L[n-1]); return r; };
  G=G.map(r=>fill(r,cl)); const cols=G[0].map((_,k)=>fill(G.map(r=>r[k]),false)), n=cols.length, m=cols[0].length, base=P.length/3, g=(i,k)=>cols[cl?(k+n)%n:clamp(k,0,n-1)][clamp(i,0,m-1)], T=(i,k)=>base+2*(i*n+(k+n)%n);
  for(let i=0;i<m;i++) for(let k=0;k<n;k++){ const p=g(i,k), q=V.mul(V.norm(V.cross(V.sub(g(i,k+1),g(i,k-1)),V.sub(g(i+1,k),g(i-1,k)))),thick); P.push(...V.add(p,q),...V.sub(p,q)); }
  const quad=(a,b,c,d)=>F.push(a,b,c,a,c,d);
  for(let i=0;i<m-1;i++) for(let k=0;k<(cl?n:n-1);k++){ const a=T(i,k),b=T(i,k+1),c=T(i+1,k+1),d=T(i+1,k); quad(a,b,c,d); quad(d+1,c+1,b+1,a+1); }
  // The edge: one more line of points, half the thickness further out, so it looks turned over and not cut.
  const rim=(L,round)=>{ const e=P.length/3, N=L.length; for(const [i,k,di,dk] of L){ const p=g(i,k); let o=[0,0,0]; if(di) o=V.add(o,V.norm(V.sub(p,g(i-di,k)))); if(dk) o=V.add(o,V.norm(V.sub(p,g(i,k-dk)))); P.push(...V.add(p,V.mul(V.norm(o),thick))); }
    for(let j=0;j<(round?N:N-1);j++){ const q=(j+1)%N, a=T(L[j][0],L[j][1]), b=T(L[q][0],L[q][1]); quad(b,a,e+j,e+q); quad(e+q,e+j,a+1,b+1); } };
  if(cl){ rim(Array.from({length:n},(_,k)=>[0,k,-1,0]),true); rim(Array.from({length:n},(_,k)=>[m-1,n-1-k,1,0]),true); }
  else { const L=[]; for(let k=0;k<n-1;k++) L.push([0,k,-1,k?0:-1]); for(let i=0;i<m-1;i++) L.push([i,n-1,i?0:-1,1]); for(let k=n-1;k>0;k--) L.push([m-1,k,1,k<n-1?0:1]); for(let i=m-1;i>0;i--) L.push([i,0,i<m-1?0:1,-1]); rim(L,true); } }
function sheetList(list,where){ if(list===undefined) return []; if(!Array.isArray(list)) throw Error(where+' sheets must be a list'); return list.flatMap(s=>s.mirror?[s,{...s,rows:s.rows.map(r=>r.map(mirrorX))}]:[s]); }
// Clothes move with the skin under them: each point takes the bones of the nearest few points of a finished part.
function wornBy(o,cell=.03){ const {P,j,w}=o.skin, by=new Map(), key=(x,y,z)=>x+','+y+','+z, at=p=>p.map(x=>Math.floor(x/cell)); for(let v=0;v<P.length/3;v++){ const k=key(...at([P[v*3],P[v*3+1],P[v*3+2]])); if(!by.has(k)) by.set(k,[]); by.get(k).push(v); }
  return (p,J)=>{ const c=at(p), best=[]; for(let r=1;r<9;r++){ best.length=0; for(let x=-r;x<=r;x++) for(let y=-r;y<=r;y++) for(let z=-r;z<=r;z++) for(const v of by.get(key(c[0]+x,c[1]+y,c[2]+z))||[]){ const d=(P[v*3]-p[0])**2+(P[v*3+1]-p[1])**2+(P[v*3+2]-p[2])**2; if(best.length<6||d<best[5][0]){ best.push([d,v]); best.sort((a,b)=>a[0]-b[0]); best.length=Math.min(6,best.length); } } if(best.length===6&&best[5][0]<=(r*cell)**2) break; }
    const W=new Float64Array(J); for(const [d,v] of best) for(let k=v*4;k<v*4+4;k++) W[j[k]-1]+=w[k]/(d+1e-5); return W; }; }

/* ---------- skeleton and hand-set weights ----------
   recipe.joints: [{name, at, parent, mirror, bend}]. A mirrored joint makes "Name L" (+x, the
   character's left) and "Name R". Shapes name the joints they follow: one name, or a chain in
   which each next joint takes over at its own position, easing over its `bend`. */
const MAX_JOINTS=64;
// Joints that swing by themselves, like hair (swing.js), and the balls [x, y, z, r] on a joint that hair stays out of.
function swingOf(s,flip,w){ const o={hz:num(s.hz,w+' swing hz',4),damp:num(s.damp,w+' swing damp',.3),hang:num(s.hang,w+' swing hang',.1),limit:num(s.limit,w+' swing limit',30)}; if(!(o.hz>0)) throw Error(w+': swing hz must be above 0'); if(s.tip) o.tip=flip(vec(s.tip,w+' swing tip')); return o; }
function roundOf(l,flip,w){ if(!Array.isArray(l)) throw Error(w+': round must be a list of [x, y, z, r]'); return l.map(q=>{ if(!Array.isArray(q)||q.length!==4) throw Error(w+': round needs [x, y, z, r]'); return [...flip(vec(q.slice(0,3),w+' round')),num(q[3],w+' round r')]; }); }
function skeleton(list){ if(!Array.isArray(list)) throw Error('joints must be a list'); const out=[], by=new Map();
  list.forEach((j,i)=>{ const w=`Joint ${i+1} (${j.name||'unnamed'})`, name=String(j.name||'').trim().slice(0,36); if(!name) throw Error(w+' needs a name'); const at=vec(j.at,w+' at'), bend=num(j.bend,w+' bend',.12);
    for(const side of j.mirror?['L','R']:['']){ const full=side?name+' '+side:name; if(by.has(full)) throw Error(w+': that name is used twice'); let parent=-1;
      if(j.parent!==undefined){ parent=by.get(side&&by.has(j.parent+' '+side)?j.parent+' '+side:j.parent); if(parent===undefined) throw Error(`${w}: parent "${j.parent}" must come before it`); } else if(out.length) throw Error(w+' needs a parent: only the first joint has none');
      by.set(full,out.length); const flip=side==='R'?mirrorX:q=>[...q]; out.push({id:out.length+1,name:full,p:flip(at),parent,q:[0,0,0,1],bend,...(j.swing?{swing:swingOf(j.swing,flip,w)}:{}),...(j.round?{round:roundOf(j.round,flip,w)}:{})}); }
    if(j.mirror){ const n=out.length; out[n-1].m=n-1; out[n-2].m=n; } });
  if(out.length>MAX_JOINTS) throw Error('Up to '+MAX_JOINTS+' joints.');
  // Joint numbers of a shape's chain, on its own side.
  const chain=(names,side,where)=>(Array.isArray(names)?names:[names]).map(n=>{ const i=by.get(n+' '+(side||'L'))??by.get(n); if(i===undefined) throw Error(`${where}: there is no joint called "${n}"`); return i; });
  const ease=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); };
  // Add a chain's share at point p to the weights W.
  function add(W,ids,p,k){ const w=[1]; for(let i=1;i<ids.length;i++){ const b=out[ids[i]], d=V.norm(V.sub(b.p,out[ids[i-1]].p)), s=ease(.5+V.dot(V.sub(p,b.p),d)/b.bend); for(let q=0;q<i;q++) w[q]*=1-s; w.push(s); } ids.forEach((id,i)=>{ W[id]+=w[i]*k; }); }
  return {joints:out,chain,add,single:n=>typeof n==='string'&&by.has(n)?out[by.get(n)].id:undefined}; }
// Weights at a point of a part made of shapes: the shapes right here share it, others don't.
function shapeWeights(sk,shapes,reach){ return p=>{ const W=new Float64Array(sk.joints.length), D=shapes.map(s=>s.except&&s.except(p)<0?1e6:boxDist2(p,s.lo,s.hi)<.01?s.d(p):Math.sqrt(boxDist2(p,s.lo,s.hi))), m=Math.min(...D);
  shapes.forEach((s,i)=>{ const k=clamp(1-(D[i]-m)/(s.reach??reach),0,1); if(k>0) sk.add(W,s.ids,p,k*k); }); return W; }; }
// Even weights out between neighbours, so skin that folds or stretches doesn't pleat.
// `near` (0-1 per point) keeps it to one region. Only points in it, and bones that reach it, are
// worked on: a long run (300 passes on the dog) over everything took most of a build.
function softer(ws,F,times,near){ if(!times) return ws; const J=ws[0].length, n=ws.length;
  let A=new Float64Array(n*J); ws.forEach((w,v)=>{ const s=w.reduce((a,b)=>a+b,0)||1; for(let j=0;j<J;j++) A[v*J+j]=w[j]/s; });
  // Neighbours in one flat list: point v's are nb[at[v]] up to nb[at[v+1]].
  const at=new Uint32Array(n+1), nb=new Uint32Array(F.length); for(const v of F) at[v+1]++; for(let v=0;v<n;v++) at[v+1]+=at[v];
  const fill=at.slice(); for(let i=0;i<F.length;i+=3) for(let k=0;k<3;k++) nb[fill[F[i+k]]++]=F[i+(k+1)%3];
  const pts=[]; for(let v=0;v<n;v++) if(!near||near[v]) pts.push(v);
  const used=new Uint8Array(J), see=v=>{ for(let j=0;j<J;j++) if(A[v*J+j]) used[j]=1; }; for(const v of pts){ see(v); for(let i=at[v];i<at[v+1];i++) see(nb[i]); }
  const bones=[...used.keys()].filter(j=>used[j]); let B=A.slice();
  for(let t=0;t<times;t++){ for(const v of pts){ const o=v*J, a=at[v], b=at[v+1], m=b-a+1, k=near?near[v]:1;
      for(const j of bones){ const w=A[o+j]; let r=w; for(let i=a;i<b;i++) r+=A[nb[i]*J+j]; r/=m; B[o+j]=near?lerp(w,r,k):r; } }
    [A,B]=[B,A]; }
  return ws.map((_,v)=>A.subarray(v*J,v*J+J)); }
// How far inside a region (a list of shapes) each point is, 0 to 1. Points fade in over `soft`.
function region(P,z,where){ const f=field(shapeList(z.within,where),0), soft=num(z.soft,where+' soft',.04), out=new Float32Array(P.length/3); for(let v=0;v<out.length;v++) out[v]=clamp(.5-f([P[v*3],P[v*3+1],P[v*3+2]])/soft,0,1); return out; }
// The four strongest bones at a point. Where more than four share the skin, the fifth is dropped, and the place where it swaps
// with the fourth shows as a line. `fade` takes the fifth's share off the other four first, so bones come and go at zero.
function top4(W,fade){ const all=[...W.keys()].sort((a,b)=>W[b]-W[a]), o=all.slice(0,4), low=fade?W[all[4]]||0:0; if(low>0&&W[o[0]]-low>1e-6) W=W.map(w=>Math.max(0,w-low)); const s=o.reduce((q,i)=>q+W[i],0)||1; while(o.length<4) o.push(0); return [o.map(i=>i+1),o.map((i,k)=>o.indexOf(i)===k?W[i]/s:0)]; }

/* ---------- shapes (blend in on top of the pose, see morph.js) ----------
   recipe.shapes: [{name, joint, turn:[x,y,z] degrees, value, parts:{"Part": how}}]. With a joint
   it is automatic. `how` is a list of soft pushes, {at,r,by,scale,puff,turn,mirror} (or `within` shapes in place of r), {path,to,r} for a line that bends, or {match, blend, within,
   soft, limit, outside, tuck, round, even, smooth, relax, along}: in the turned pose, skin near `within` moves onto the solid made by `match`.
   With `along` (a direction) it only fills hollows: sunken skin slides that way to the surface.
   Two more kinds of push:
   - `turn` (degrees around x, y, z) rolls what is in reach about `at`, such as an eyeball. The slider goes there in a straight line, so for big turns give the shape `arc`, which adds a halfway step
   - {pins:[[point, move], ...], r, mirror}: every pinned point goes exactly as far as it says, and the skin between them flows smoothly along, fading out `r` away
     from the pins. A pin with move [0,0,0] holds its spot still. For lids, brows and lips, where neighbours must go different ways */
// Smooth moves through pins: one bump per pin (Wendland C2, nothing beyond r), sized so together they hit every pin.
function pinned(h,where){ const r=num(h.r,where+' r'), L=[]; if(!(r>0)) throw Error(where+': r must be above 0'); if(!Array.isArray(h.pins)||!h.pins.length||h.pins.length>200) throw Error(where+': pins needs 1 to 200 [point, move] pairs');
  h.pins.forEach((q,i)=>{ const w=`${where} pin ${i+1}`, p=vec(q?.[0],w), d=vec(q?.[1],w+' move'); L.push([p,d]); if(h.mirror&&Math.abs(p[0])>1e-5) L.push([mirrorX(p),mirrorX(d)]); });
  const n=L.length, phi=(a,b)=>{ const t=V.len(V.sub(a,b))/r; return t<1?(1-t)**4*(4*t+1):0; }, A=L.map(([p],i)=>[...L.map(([q],j)=>phi(p,q)+(i===j?1e-6:0)),...L[i][1]]);
  for(let i=0;i<n;i++){ let b=i; for(let j=i+1;j<n;j++) if(Math.abs(A[j][i])>Math.abs(A[b][i])) b=j; [A[i],A[b]]=[A[b],A[i]]; if(Math.abs(A[i][i])<1e-5) throw Error(where+': two pins are in the same place'); for(let j=i+1;j<n;j++){ const k=A[j][i]/A[i][i]; if(k) for(let c=i;c<n+3;c++) A[j][c]-=k*A[i][c]; } }
  for(let i=n-1;i>=0;i--) for(let a=n;a<n+3;a++){ let x=A[i][a]; for(let j=i+1;j<n;j++) x-=A[i][j]*A[j][a]; A[i][a]=x/A[i][i]; }
  return p=>{ const o=[0,0,0]; for(let i=0;i<n;i++){ const k=phi(p,L[i][0]); if(k) for(let a=0;a<3;a++) o[a]+=k*A[i][n+a]; } return o; }; }
// share: how far along the pushes are, for the halfway step of a shape with `arc`.
function shapeMoves(how,P,F,skin,rot,where,share=1,part=null){ const n=P.length/3, M=new Float64Array(n*3);
  // {rows:[net or null, ...]}: the part's sheets in another place, one net for each, just as many points
  if(how.rows){ const L=part?.sheets||[]; if(part?.shapes||part?.feathers||!Array.isArray(how.rows)||how.rows.length!==L.length) throw Error(where+`: rows needs one net (or null) for each of its ${L.length} sheets`); const Q=[]; L.forEach((s,i)=>{ const g=how.rows[i]; if(g&&(g.length!==s.rows.length||g[0].length!==s.rows[0].length)) throw Error(`${where}: rows ${i+1} must have as many points as its sheet`); sheetList([g?{...s,rows:g}:s],where).forEach(q=>sheet(q,Q,[],where)); }); for(let i=0;i<M.length;i++) M[i]=Q[i]-P[i]; return M; }
  if(Array.isArray(how)){ const N=new Float64Array(n*3); for(let i=0;i<F.length;i+=3){ const [a,b,c]=[0,1,2].map(k=>[0,1,2].map(x=>P[F[i+k]*3+x])), q=V.cross(V.sub(b,a),V.sub(c,a)); for(let k=0;k<3;k++) for(let x=0;x<3;x++) N[F[i+k]*3+x]+=q[x]; }
    // `rigid`: every loose piece (a button, a pocket) goes along whole, as far as its middle does
    let mid=null; if(how.some(h=>h.rigid)){ const up=Int32Array.from({length:n},(_,i)=>i), top=v=>{ while(up[v]!==v) v=up[v]=up[up[v]]; return v; }, C=new Float64Array(n*4); for(let i=0;i<F.length;i+=3) for(const q of [F[i+1],F[i+2]]) up[top(q)]=top(F[i]); for(let v=0;v<n;v++){ const t=top(v); for(let a=0;a<3;a++) C[t*4+a]+=P[v*3+a]; C[t*4+3]++; } mid=v=>{ const t=top(v)*4; return [C[t]/C[t+3],C[t+1]/C[t+3],C[t+2]/C[t+3]]; }; }
    const pins=how.filter(h=>h.pins).map(h=>pinned(h,where)), L=how.filter(h=>!h.pins).map(h=>{ if(h.path) return bend(h,where); if(h.turn&&!h.at) throw Error(where+': turn needs at'); if(h.at||!h.within) vec(h.at,where+' at'); if(h.by) vec(h.by,where+' by'); else if(!h.scale&&!h.puff&&!h.turn) throw Error(where+': a push needs by, scale, puff, turn, path or pins'); if(!h.within) num(h.r,where+' r'); if(h.scale&&!h.at) throw Error(where+': scale needs at'); return {...h,spin:h.turn&&rolled(h,share,where),scale:h.scale&&(Array.isArray(h.scale)?vec(h.scale,where+' scale'):[0,1,2].map(()=>num(h.scale,where+' scale'))),zone:h.within&&field(shapeList(h.within,where),0),soft:num(h.soft,where+' soft',.02),puff:num(h.puff,where+' puff',0)}; });
    for(let v=0;v<n;v++) for(const h of L) for(const m of h.mirror?[1,-1]:[1]){ const o=h.rigid?mid(v):[P[v*3],P[v*3+1],P[v*3+2]], p=[o[0]*m,o[1],o[2]]; let k; if(h.half&&p[0]<=0) continue; if(h.line){ const d=h.line(p); if(d) for(let a=0;a<3;a++) M[v*3+a]+=d[a]*share*(a?1:m); continue; } if(h.zone) k=clamp(.5-h.zone(p)/h.soft,0,1); else { const d=V.len(V.sub(p,h.at))/h.r; k=d<1?(1-d*d)**2:0; } if(!k) continue; if(h.zone) k=k*k*(3-2*k);
      const c=h.puff?V.norm([N[v*3]*m,N[v*3+1],N[v*3+2]]):null, s=h.spin?.(p); for(let a=0;a<3;a++) M[v*3+a]+=(((h.by?.[a]||0)+(h.scale?(p[a]-h.at[a])*(h.scale[a]-1):0)+(c?c[a]*h.puff:0))*share+(s?s[a]:0))*k*(a?1:m); }
    for(const f of pins) for(let v=0;v<n;v++){ const d=f([P[v*3],P[v*3+1],P[v*3+2]]); for(let a=0;a<3;a++) M[v*3+a]+=d[a]*share; }
    return M; }
  const f=field(shapeList(how.match,where),num(how.blend,where+' blend',.03)), zone=field(shapeList(how.within,where),0), soft=num(how.soft,where+' soft',.02), limit=num(how.limit,where+' limit',.03), far=num(how.outside,where+' outside',limit), tuck=num(how.tuck,where+' tuck',.004), round=num(how.round,where+' round',.007), along=how.along&&V.norm(vec(how.along,where+' along'));
  const at=new Float64Array(P.length); for(let v=0;v<n;v++) at.set(rot.go(v,[P[v*3],P[v*3+1],P[v*3+2]]),v*3);
  const facing=Q=>{ const N=new Float64Array(Q.length); for(let i=0;i<F.length;i+=3){ const [a,b,c]=[0,1,2].map(k=>Q.slice(F[i+k]*3,F[i+k]*3+3)), q=V.cross(V.sub(b,a),V.sub(c,a)); for(let k=0;k<3;k++) for(let x=0;x<3;x++) N[F[i+k]*3+x]+=q[x]; } return N; }, N=facing(P), G=facing(at);
  const grad=p=>{ const e=.0015; return V.norm([0,1,2].map(a=>{ const u=[...p],w=[...p]; u[a]+=e; w[a]-=e; return f(u)-f(w); })); };
  // Put skin on the surface. Skin may stay up to `span` outside it, to round an inside corner.
  const settle=span=>{ for(let v=0;v<n;v++) if(W[v]){ let x=[0,1,2].map(a=>at[v*3+a]+M[v*3+a]); for(let k=0;k<2;k++){ const e=f(x), off=span&&e>0?Math.max(0,e-span)*.5:e; if(!off) break; x=V.sub(x,V.mul(grad(x),off*W[v])); } for(let a=0;a<3;a++) M[v*3+a]=x[a]-at[v*3+a]; } };
  const nb=Array.from({length:n},()=>[]); for(let i=0;i<F.length;i+=3) for(let k=0;k<3;k++) nb[F[i+k]].push(F[i+(k+1)%3]); const W=new Float32Array(n), Out=new Uint8Array(n);
  for(let v=0;v<n;v++){ const p=[at[v*3],at[v*3+1],at[v*3+2]], g=clamp(.5-zone(p)/soft,0,1); if(!g) continue; const d=f(p); if(along){ if(d>-.0005) continue; let x=p; for(let k=0;k<60&&f(x)<-.0004;k++) x=V.add(x,V.mul(along,Math.max(.0004,-f(x)*.8))); for(let a=0;a<3;a++) M[v*3+a]=(x[a]-p[a])*g; if(d<-.002) W[v]=g; continue; } const L=d>0?far:limit; if(Math.abs(d)>L*1.5) continue; const r0=[P[v*3],P[v*3+1],P[v*3+2]], nr=V.mul(V.norm([N[v*3],N[v*3+1],N[v*3+2]]),.01), ng=V.norm([G[v*3],G[v*3+1],G[v*3+2]]), k0=clamp((d-.022)/.014,0,1);
    const g0=grad(p), face=lerp(V.dot(ng,g0),V.dot(V.norm(V.sub(rot.go(v,V.add(r0,nr)),p)),g0),k0);   // far off, the turned skin may be folded, so go by how it faced at rest
    // Skin that faces out lands on the surface; anything else that would poke through is tucked in.
    const out=clamp((face-.05)/.35,0,1), fade=clamp((L*1.5-Math.abs(d))/(L*.5),0,1); let x=p; for(let k=0;k<4;k++) x=V.sub(x,V.mul(grad(x),f(x))); const T=tuck*(1+5*clamp((d-.006)/.01,0,1)), inn=d>-T?V.sub(x,V.mul(grad(x),T)):p;
    const to=[0,1,2].map(a=>lerp(inn[a],x[a],out)); for(let a=0;a<3;a++) M[v*3+a]=(to[a]-p[a])*g*fade; W[v]=out*g*fade*k0; if(out>.9) Out[v]=1; }
  for(let t=0;!along&&t<(how.smooth??3);t++){ const Q=M.slice(); for(let v=0;v<n;v++) if(nb[v].length) for(let a=0;a<3;a++){ let s=0; for(const u of nb[v]) s+=Q[u*3+a]; M[v*3+a]=(Q[v*3+a]+s/nb[v].length)/2; } }
  // Skin that travelled far was bunched up or folded: let it pull itself even, like a stretched membrane.
  for(let t=0;t<(along?8:12);t++){ const Q=W.slice(); for(let v=0;v<n;v++) if(nb[v].length&&Q[v]<1&&(along||t<4||Out[v])){ let k=0; for(const u of nb[v]) k+=Q[u]; W[v]=Math.max(Q[v],(along?.85:.92)*k/nb[v].length); } }
  // `even` marks a fold (where it is at rest) whose skin should all spread out together.
  if(how.even){ const z=field(shapeList(how.even,where),0); for(let v=0;v<n;v++) if(Out[v]) W[v]=Math.max(W[v],clamp(.5-z([P[v*3],P[v*3+1],P[v*3+2]])/.03,0,1)); }
  const moving=[]; for(let v=0;v<n;v++){ if(W[v]>.02) moving.push(v); else W[v]=0; }
  for(let t=1;t<=(how.relax??300);t++){ const Q=M.slice(); for(const v of moving){ const c=[0,0,0]; for(const u of nb[v]) for(let a=0;a<3;a++) c[a]+=(at[u*3+a]+Q[u*3+a])/nb[v].length; for(let a=0;a<3;a++) M[v*3+a]+=(c[a]-at[v*3+a]-Q[v*3+a])*.7*W[v]; } if(t%5===0) settle(along?0:round); }
  settle(along?0:round);
  for(let v=0;v<n;v++) M.set(rot.back(v,[M[v*3],M[v*3+1],M[v*3+2]]),v*3); return M; }
// A push with `turn` (degrees) rolls skin around `at`, like an eyelid over an eye. `turned`: how far it has rolled
// already, by another slider: the push is worked out from there.
function rolled(h,share,where){ const q=turner(quat(vec(h.turn,where+' turn').map(x=>x*share))), was=h.turned&&turner(quat(vec(h.turned,where+' turned'))); return p=>{ let d=V.sub(p,h.at); if(was) d=was(d); return V.sub(q(d),d); }; }
// A push along a line: {path:[points], to:[points], r}. The line bends from `path` to `to`, and skin within `r` of it
// (one number, or one for each point) goes along with the nearest place on it. For lips and eyebrows.
function bend(h,where){ if(!Array.isArray(h.path)||h.path.length<2||h.to?.length!==h.path.length) throw Error(where+': path needs two or more points, and `to` as many'); const A=h.path.map(p=>vec(p,where+' path')), D=h.to.map((p,i)=>V.sub(vec(p,where+' to'),A[i])), R=A.map((_,i)=>num(Array.isArray(h.r)?h.r[i]:h.r,where+' r'));
  return {mirror:h.mirror,line(p){ let best=1e9,b=0,t=0; for(let i=0;i<A.length-1;i++){ const u=V.sub(A[i+1],A[i]), k=clamp(V.dot(V.sub(p,A[i]),u)/(V.dot(u,u)||1e-12),0,1), d=V.len(V.sub(p,V.add(A[i],V.mul(u,k)))); if(d<best){ best=d; b=i; t=k; } }
    const d=best/lerp(R[b],R[b+1],t); if(d>=1) return null; const k=(1-d*d)**2; return [0,1,2].map(a=>lerp(D[b][a],D[b+1][a],t)*k); }}; }
// The pose a shape is made in: one joint turned, seen through a part's weights.
function turnPose(sk,ji,q,skin,follow){ const J=sk.joints, below=new Set([ji]); J.forEach((j,i)=>{ if(below.has(j.parent)) below.add(i); }); const c=J[ji]?.p||[0,0,0], [x,y,z,w]=q, spin=d=>{ const t=V.mul(V.cross([x,y,z],d),2); return V.add(V.add(d,V.mul(t,w)),V.cross([x,y,z],t)); };
  const X=[spin([1,0,0]),spin([0,1,0]),spin([0,0,1])], share=v=>{ if(ji<0) return 0; if(!skin) return below.has(J.findIndex(j=>j.id===follow))?1:0; let k=0; for(let i=v*4;i<v*4+4;i++) if(below.has(skin.j[i]-1)) k+=skin.w[i]; return k; };
  return {go(v,p){ const k=share(v); return k?V.add(p,V.mul(V.sub(V.add(c,spin(V.sub(p,c))),p),k)):p; },
    back(v,d){ const k=share(v); if(!k||!d.some(Boolean)) return d; const A=[0,1,2].map(r=>[0,1,2].map(q=>(r===q?1-k:0)+k*X[q][r])), D=V.dot(A[0],V.cross(A[1],A[2])); if(Math.abs(D)<1e-6) return [0,0,0]; const a=V.cross(A[1],A[2]),b=V.cross(A[2],A[0]),e=V.cross(A[0],A[1]); return [0,1,2].map(i=>(a[i]*d[0]+b[i]*d[1]+e[i]*d[2])/D); }}; }
const turner=([x,y,z,w])=>p=>{ const t=V.mul(V.cross([x,y,z],p),2); return V.add(p,V.add(V.mul(t,w),V.cross([x,y,z],t))); };
const quat=t=>{ const [a,b,c]=t.map(x=>x*Math.PI/360), [s1,s2,s3]=[a,b,c].map(Math.sin), [c1,c2,c3]=[a,b,c].map(Math.cos); return [s1*c2*c3+c1*s2*s3,c1*s2*c3-s1*c2*s3,c1*c2*s3+s1*s2*c3,c1*c2*c3-s1*s2*s3]; };
// Joints on the move: where each goes, and where it takes the skin around it.
function reform(list,sk,where){ const J=sk.joints, set=new Map(); for(const [name,h] of Object.entries(list)){ const l=J.map((j,i)=>i).filter(i=>J[i].name===name||J[i].name===name+' L'||J[i].name===name+' R'); if(!l.length) throw Error(`${where}: there is no joint called "${name}"`);
    for(const i of l){ const R=J[i].name===name+' R'; set.set(i,{at:h.at&&(R?mirrorX(vec(h.at,where+' at')):vec(h.at,where+' at')),scale:h.scale?vec(h.scale,where+' scale'):[1,1,1]}); } }
  const to=[]; J.forEach((j,i)=>to.push(set.get(i)?.at||(j.parent<0?[...j.p]:V.add(j.p,V.sub(to[j.parent],J[j.parent].p)))));   // not named: goes along with the joint above
  return {moves:J.map((j,i)=>({id:j.id,d:V.sub(to[i],j.p)})),go(i,p){ const S=set.get(i)?.scale||[1,1,1], c=J.findIndex(j=>j.parent===i), v=V.sub(p,J[i].p); if(c<0) return V.add(to[i],v.map((x,a)=>x*S[a])); const b=V.sub(J[c].p,J[i].p), t=V.dot(v,b)/V.dot(b,b), side=V.sub(v,V.mul(b,t)); return V.add(to[i],V.add(V.mul(V.sub(to[c],to[i]),t),side.map((x,a)=>x*S[a]))); }}; }
// recipe.poses: [{name, joints:{"Hips": [x,y,z] degrees or [x,y,z,w]}, move:[x,y,z], shapes:{"Dog body":1}}]
function addPoses(recipe,out,sk){ if(!sk) throw Error('poses need joints.'); if(!Array.isArray(recipe.poses)) throw Error('poses must be a list'); out.poses=recipe.poses.map((p,k)=>{ const w=`Pose ${k+1} (${p.name||'unnamed'})`, q={}, shapes={};
    for(const [n,t] of Object.entries(p.joints||{})){ const j=sk.joints.find(j=>j.name===n); if(!j) throw Error(`${w}: there is no joint called "${n}"`); if(!Array.isArray(t)||![3,4].includes(t.length)||!t.every(Number.isFinite)) throw Error(`${w}: ${n} needs 3 angles or 4 turn numbers`); q[j.id]=t.length===4?[...t]:quat(t); }
    for(const [n,x] of Object.entries(p.shapes||{})){ const s=out.shapes?.find(s=>s.name===n); if(!s) throw Error(`${w}: there is no shape called "${n}"`); shapes[s.id]=clamp(num(x,w),0,1); }
    return {name:String(p.name||'Pose '+(k+1)).slice(0,40),q,...(p.move?{o:[...vec(p.move,w+' move')]}:{}),shapes}; }); }
// recipe.expressions: [{name, joints, shapes}], like poses, but for the face only.
function addFaces(recipe,out,sk){ const own=out.poses||[], r={shapes:out.shapes}; addPoses({poses:recipe.expressions},r,sk); out.poses=[...own,...r.poses.map(p=>({...p,face:true}))]; }
// recipe.animations: [{name, length: seconds, joints:{"Hips": [turns, evenly spaced, round and round]}, move:[[x,y,z],...], shapes:{"Legs away":1}, travel: units a second}]
function addAnims(recipe,out,sk){ if(!sk) throw Error('animations need joints.'); if(!Array.isArray(recipe.animations)) throw Error('animations must be a list'); out.anims=recipe.animations.map((p,k)=>{ const w=`Animation ${k+1} (${p.name||'unnamed'})`, q={}, shapes={}, turn=t=>{ if(!Array.isArray(t)||![3,4].includes(t.length)||!t.every(Number.isFinite)) throw Error(w+': a turn is 3 angles or 4 turn numbers'); return t.length===4?[...t]:quat(t); };
    for(const [n,l] of Object.entries(p.joints||{})){ const j=sk.joints.find(j=>j.name===n); if(!j) throw Error(`${w}: there is no joint called "${n}"`); if(!Array.isArray(l)||l.length<2) throw Error(`${w}: ${n} needs a list of turns`); q[j.id]=l.map(turn); }
    for(const [n,x] of Object.entries(p.shapes||{})){ const s=out.shapes?.find(s=>s.name===n); if(!s) throw Error(`${w}: there is no shape called "${n}"`); shapes[s.id]=clamp(num(x,w),0,1); }
    return {name:String(p.name||'Animation '+(k+1)).slice(0,40),len:num(p.length,w+' length',2),q,...(p.move?{o:p.move.map(m=>[...vec(m,w+' move')])}:{}),shapes,...(p.travel?{go:num(p.travel,w+' travel')}:{})}; }); }
// `into`: limbs draw into the body until its surface is the solid made by `shapes`. A limb is the skin sticking out
// further than `over` (and inside `limbsWithin`, if given), joined to the point named in `limbs`. Its ring stays put and every point inside takes the
// average of its neighbours (a Tutte map), which cannot fold over however long the limb is; then it goes onto the
// solid. The rest of the skin in `within` settles onto the solid too. Parts in `hide` (hands, claws) go inside.
function drawIn(z,out,sk,where){ const o=out.find(p=>p.name===z.part); if(!o) throw Error(`${where}: there is no part called "${z.part}"`); if(!Array.isArray(z.limbs)||!z.limbs.length) throw Error(where+' needs limbs');
  const P=o.P, F=o.F, n=P.length/3, f=field(shapeList(z.shapes,where),num(z.blend,where+' blend',.03)), over=num(z.over,where+' over',.012), at=v=>[P[v*3],P[v*3+1],P[v*3+2]], M=new Float64Array(n*3);
  const grad=p=>{ const e=.0015; return V.norm([0,1,2].map(a=>{ const u=[...p],w=[...p]; u[a]+=e; w[a]-=e; return f(u)-f(w); })); }, settle=(p,most)=>{ let x=p; for(let k=0;k<8;k++){ const d=f(x); if(Math.abs(d)<2e-5) break; x=V.sub(x,V.mul(grad(x),clamp(d,-.02,.02))); } const m=V.sub(x,p), l=V.len(m); return l>most?p:x; };
  const first=new Uint32Array(n+1), nb=new Uint32Array(F.length); for(const v of F) first[v+1]++; for(let v=0;v<n;v++) first[v+1]+=first[v]; const fill=first.slice(); for(let i=0;i<F.length;i+=3) for(let k=0;k<3;k++) nb[fill[F[i+k]]++]=F[i+(k+1)%3];
  const W=region(P,z,where), D=new Float32Array(n), Q=new Float64Array(P), own=new Int16Array(n).fill(-1); for(let v=0;v<n;v++) D[v]=f(at(v));
  const edge=z.limbsWithin&&field(shapeList(z.limbsWithin,where),0), out_=v=>D[v]>over&&(!edge||edge(at(v))<0);
  const seeds=z.limbs.flatMap(p=>{ vec(p,where+' limb'); return z.mirror===false?[p]:[p,mirrorX(p)]; }), limbs=seeds.map((s,k)=>{ let b=-1,m=1e9; for(let v=0;v<n;v++){ const d=V.len(V.sub(at(v),s)); if(d<m&&out_(v)){ m=d; b=v; } } if(b<0||m>.15||own[b]>=0) throw Error(`${where}: no limb near [${s}]`);
    const L=[b]; own[b]=k; for(let i=0;i<L.length;i++) for(let j=first[L[i]];j<first[L[i]+1];j++){ const u=nb[j]; if(own[u]<0&&out_(u)){ own[u]=k; L.push(u); } } return {L}; });
  for(let v=0;v<n;v++) if(own[v]<0&&W[v]&&D[v]<=over){ const p=at(v), x=settle(p,.09); for(let a=0;a<3;a++) Q[v*3+a]=p[a]+(x[a]-p[a])*W[v]; }
  limbs.forEach((l,k)=>{ const L=l.L, N=L.length, id=new Map(L.map((v,i)=>[v,i])), ring=new Set(); for(const v of L) for(let j=first[v];j<first[v+1];j++) if(own[nb[j]]!==k) ring.add(nb[j]); if(!ring.size) throw Error(where+': that limb is not joined to anything');
    const mid=[0,0,0]; for(const v of ring) for(let a=0;a<3;a++) mid[a]+=Q[v*3+a]/ring.size;
    // Conjugate gradients, one axis at a time, measured from the middle of the ring.
    const X=[0,1,2].map(a=>{ const b=new Float64Array(N), x=new Float64Array(N); L.forEach((v,i)=>{ for(let j=first[v];j<first[v+1];j++) if(!id.has(nb[j])) b[i]+=Q[nb[j]*3+a]-mid[a]; });
      const J=l.J||=L.map(v=>{ const r=[]; for(let j=first[v];j<first[v+1];j++) if(id.has(nb[j])) r.push(id.get(nb[j])); return r; }), G=L.map(v=>first[v+1]-first[v]), mul=(p,y)=>{ for(let i=0;i<N;i++){ let s=G[i]*p[i]; for(const j of J[i]) s-=p[j]; y[i]=s; } };
      const r=b.slice(), y=new Float64Array(N), p=r.map((q,i)=>q/G[i]); let rz=0; for(let i=0;i<N;i++) rz+=r[i]*p[i]; const stop=rz*1e-18; for(let t=0;t<3000&&rz>stop;t++){ mul(p,y); let d=0; for(let i=0;i<N;i++) d+=p[i]*y[i]; const g=rz/d; let q=0; for(let i=0;i<N;i++){ x[i]+=g*p[i]; r[i]-=g*y[i]; q+=r[i]*r[i]/G[i]; } const h=q/rz; rz=q; for(let i=0;i<N;i++) p[i]=r[i]/G[i]+h*p[i]; } return x; });
    // The film across the ring then swells onto the solid like a dome, along lines from one point inside the body.
    const far=[0,0,0]; for(const v of L) for(let a=0;a<3;a++) far[a]+=(P[v*3+a]-mid[a])/N; let wide=0; for(const v of ring) wide+=Math.hypot(Q[v*3]-mid[0],Q[v*3+1]-mid[1],Q[v*3+2]-mid[2])/ring.size;
    let dir=V.norm(far); const n0=[0,0,0]; for(const v of ring) for(let a=0;a<3;a++) n0[a]+=grad([Q[v*3],Q[v*3+1],Q[v*3+2]])[a]; dir=V.norm(V.add(V.norm(n0),V.mul(dir,.5)));
    const from=V.sub(mid,V.mul(dir,wide*num(z.dome,where+' dome',1.2))), lift=p=>{ const d=V.norm(V.sub(p,from)); let x=p; for(let t=0;t<60;t++){ const e=f(x); if(Math.abs(e)<2e-5) break; x=V.add(x,V.mul(d,clamp(-e/Math.max(.35,V.dot(grad(x),d)),-.01,.01))); } return x; };
    L.forEach((v,i)=>{ const x=lift([0,1,2].map(a=>mid[a]+X[a][i])); for(let a=0;a<3;a++) Q[v*3+a]=x[a]; }); l.end=[0,1,2].map(a=>Q[l.L.reduce((b,v)=>V.len(V.sub(at(v),mid))>V.len(V.sub(at(b),mid))?v:b)*3+a]); l.dir=dir; let m=-1; for(const v of L){ const d=V.len(V.sub(at(v),l.end)); if(d>m){ m=d; l.tip=at(v); } } delete l.J; });
  // Even out the skin either side of each ring, still on the solid, so no line shows where the limb began.
  const span=new Uint8Array(n); let edgeV=[]; for(let v=0;v<n;v++) if(own[v]<0&&D[v]<=over) for(let j=first[v];j<first[v+1];j++) if(own[nb[j]]>=0){ span[v]=1; edgeV.push(v); break; }
  const soft=[...edgeV]; for(let t=0;t<9;t++){ const more=[]; for(const v of edgeV) for(let j=first[v];j<first[v+1];j++){ const u=nb[j]; if(!span[u]&&(own[u]>=0||D[u]<=over)){ span[u]=1; more.push(u); } } soft.push(...more); edgeV=more; }
  for(let t=0;t<60;t++){ const N=soft.map(v=>{ const c=[0,0,0], m=first[v+1]-first[v]; for(let j=first[v];j<first[v+1];j++) for(let a=0;a<3;a++) c[a]+=Q[nb[j]*3+a]/m; return [0,1,2].map(a=>(Q[v*3+a]+c[a])/2); }); soft.forEach((v,i)=>{ const x=t%3===2?settle(N[i],.02):N[i]; for(let a=0;a<3;a++) Q[v*3+a]=x[a]; }); }
  for(let i=0;i<M.length;i++) M[i]=Q[i]-P[i]; const moves=new Map([[o,M]]), under=(l,deep)=>V.sub(l.end,V.mul(l.dir,deep)), near=p=>limbs.reduce((a,b)=>V.len(V.sub(p,b.tip))<V.len(V.sub(p,a.tip))?b:a);
  for(const name of z.hide||[]){ const h=out.find(p=>p.name===name); if(!h) throw Error(`${where}: there is no part called "${name}"`); const m=new Float64Array(h.P.length); for(let v=0;v<m.length;v+=3){ const p=[h.P[v],h.P[v+1],h.P[v+2]], l=near(p), t=V.add(under(l,.012),V.mul(V.sub(p,l.tip),.01)); for(let a=0;a<3;a++) m[v+a]=t[a]-p[a]; } moves.set(h,m); }
  // `ends`: solids around what the limb ends in (a wrist, a paw). First the limb shortens until its end, full size, is
  // at the body; only then does the end go in too. This is the step in between: the skin of the limb is
  // pulled taut from the body to the end, like a soap film, which can't roll up on itself; then it is lifted onto the solid.
  let half=null; if(z.ends){ const e=field(shapeList(z.ends,where+' ends'),0), A=new Float64Array(M); half=new Map([[o,A]]);
    limbs.forEach(l=>{ const L=l.L, id=new Map(L.map((v,i)=>[v,i])), end=L.map(v=>e(at(v))<0), c=[0,0,0]; let k=0; L.forEach((v,i)=>{ if(end[i]){ k++; const p=at(v); for(let a=0;a<3;a++) c[a]+=p[a]; } }); if(!k) throw Error(where+': no limb skin inside ends'); for(let a=0;a<3;a++) c[a]/=k; l.c=c;
      l.go=V.sub(V.add(l.end,V.mul(l.dir,num(z.gap,where+' gap',.03))),c);
      const G=L.map(v=>first[v+1]-first[v]); for(let a=0;a<3;a++){ const N=L.length, x=new Float64Array(N), b=new Float64Array(N), y=new Float64Array(N), to=u=>P[u*3+a]+l.go[a]-l.end[a], nbr=(i,f)=>{ const v=L[i]; for(let j=first[v];j<first[v+1];j++) f(nb[j]); };
        L.forEach((v,i)=>{ if(end[i]) x[i]=to(v); else nbr(i,u=>{ const q=id.get(u); if(q===undefined) b[i]+=Q[u*3+a]-l.end[a]; else if(end[q]) b[i]+=to(u); }); });
        const J=L.map((v,i)=>{ const r=[]; if(!end[i]) nbr(i,u=>{ const q=id.get(u); if(q!==undefined&&!end[q]) r.push(q); }); return r; }), r=b.slice(), p=r.map((q,i)=>end[i]?0:q/G[i]); let rz=0; for(let i=0;i<N;i++) rz+=end[i]?0:r[i]*p[i]; const stop=rz*1e-14;
        for(let t=0;t<4000&&rz>stop;t++){ let d=0; for(let i=0;i<N;i++){ if(end[i]) continue; let s=G[i]*p[i]; for(const j of J[i]) s-=p[j]; y[i]=s; d+=p[i]*s; } const g=rz/d; let q=0; for(let i=0;i<N;i++){ if(end[i]) continue; x[i]+=g*p[i]; r[i]-=g*y[i]; q+=r[i]*r[i]/G[i]; } const h=q/rz; rz=q; for(let i=0;i<N;i++) if(!end[i]) p[i]=r[i]/G[i]+h*p[i]; }
        L.forEach((v,i)=>{ A[v*3+a]=x[i]+l.end[a]; }); }
      const get=v=>id.has(v)?[A[v*3],A[v*3+1],A[v*3+2]]:[Q[v*3],Q[v*3+1],Q[v*3+2]]; const held=L.map((v,i)=>end[i]&&e(at(v))<-.012); for(let t=0;t<31;t++){ const X=L.map((v,i)=>{ let p=get(v); if(held[i]) return p; if(t){ const c=[0,0,0]; for(let j=first[v];j<first[v+1];j++){ const u=get(nb[j]); for(let a=0;a<3;a++) c[a]+=u[a]/G[i]; } p=[0,1,2].map(a=>(p[a]+c[a])/2); } return t%3===0&&!end[i]&&f(p)<0?settle(p,.05):p; }); L.forEach((v,i)=>A.set(X[i],v*3)); }
      L.forEach((v,i)=>{ for(let a=0;a<3;a++) A[v*3+a]-=P[v*3+a]; }); });
    // What a hidden part has up inside the limb (the stump a hand sits on) is tucked down to the wrist, or it would show.
    limbs.forEach(l=>{ const s=[0,0,0]; let k=0; for(const [h] of moves) if(h!==o) for(let v=0;v<h.P.length;v+=3){ const p=[h.P[v],h.P[v+1],h.P[v+2]]; if(near(p)===l){ k++; for(let a=0;a<3;a++) s[a]+=p[a]; } } if(k){ l.mid=l.c; l.down=V.norm(V.sub(V.mul(s,1/k),l.c)); } });
    for(const [h,m] of moves) if(h!==o){ const q=new Float64Array(m.length); for(let v=0;v<q.length;v+=3){ const p=[h.P[v],h.P[v+1],h.P[v+2]], l=near(p); let x=p; if(l.mid){ const d=V.sub(p,l.mid), up=-V.dot(d,l.down); if(up>0){ const side=V.add(d,V.mul(l.down,up)); x=V.add(l.mid,V.add(V.mul(l.down,-up*.12),V.mul(side,.9/(1+up/.12)))); } } for(let a=0;a<3;a++) q[v+a]=x[a]-p[a]+l.go[a]; } half.set(h,q); } }
  // Joints out in a limb go in with it, so posing it later can't pull the closed skin about.
  const J=sk.joints, went=J.map(j=>f(j.p)>0?limbs.find(l=>l.L.some(v=>V.len(V.sub(at(v),j.p))<.075)):undefined); J.forEach((j,i)=>{ if(!went[i]&&j.parent>=0&&f(j.p)>0) went[i]=went[j.parent]; });
  const joints=J.map((j,i)=>({id:j.id,d:went[i]?V.sub(under(went[i],.02),j.p):[0,0,0]}));
  const jHalf=half&&J.map((j,i)=>{ if(!went[i]) return {id:j.id,d:[0,0,0]}; const l=went[i], v=l.L.reduce((b,v)=>V.len(V.sub(at(v),j.p))<V.len(V.sub(at(b),j.p))?v:b), A=half.get(o); return {id:j.id,d:[A[v*3],A[v*3+1],A[v*3+2]]}; });
  return {moves,joints,half,jHalf}; }
// `grow`: parts that aren't there until the slider brings them in, such as ghost hands. At 0 each lies tiny inside the
// body, at the nearest of `hide`; it slips out to its place while still tiny, then grows. `from`: the middle of each one.
function growIn(z,out,where){ const K=.01, moves=new Map(), half=new Map(), twin=l=>l.flatMap(p=>z.mirror===false?[p]:[p,mirrorX(p)]), from=twin(z.from), hide=twin(z.hide); if(from.length!==hide.length) throw Error(where+' needs as many hide as from');
  for(const name of z.parts){ const o=out.find(p=>p.name===name); if(!o) throw Error(`${where}: there is no part called "${name}"`); const n=o.P.length, M=new Float64Array(n), H=new Float64Array(n), S=new Float64Array(n);
    for(let v=0;v<n;v+=3){ const p=[o.P[v],o.P[v+1],o.P[v+2]], k=from.reduce((b,q,i)=>V.len(V.sub(q,p))<V.len(V.sub(from[b],p))?i:b,0); for(let a=0;a<3;a++){ const d=(p[a]-from[k][a])*K; S[v+a]=hide[k][a]+d; M[v+a]=p[a]-S[v+a]; H[v+a]=from[k][a]-hide[k][a]; } }
    if(o.skin) o.skin={...o.skin,P:Array.from(S)}; if(o.morph) o.morph.P=S.slice(); o.P=S; moves.set(o,M); half.set(o,H); } return {moves,half}; }
function addShapes(recipe,out,sk){ if(!sk) throw Error('shapes need joints.'); out.shapes=[]; const between=[], store=(moved,id)=>{ let any=0; for(const [o,M] of moved){ const i=[], d=[]; for(let v=0;v<o.P.length/3;v++) if(V.len([M[v*3],M[v*3+1],M[v*3+2]])>1e-5){ i.push(v); d.push(M[v*3],M[v*3+1],M[v*3+2]); } if(i.length){ any++; (o.morph||={P:o.P.slice(),keys:[]}).keys.push({id,i,d}); } } return any; };
  recipe.shapes.forEach((s,k)=>{ const id=k+1, w=`Shape ${id} (${s.name||'unnamed'})`, ji=s.joint===undefined?-1:sk.joints.findIndex(j=>j.name===s.joint), q=s.turn?quat(vec(s.turn,w+' turn')):[0,0,0,1]; if(s.joint!==undefined&&(ji<0||!s.turn)) throw Error(w+(ji<0?`: there is no joint called "${s.joint}"`:' needs a turn')); out.shapes.push({id,name:String(s.name||'Shape '+id).slice(0,40),value:num(s.value,w+' value',0),...(ji>=0?{joint:sk.joints[ji].id,q}:{})});
    // `joints`: {"Elbow": {at, scale}} moves joints, and all skin goes along by its weights. Each bone
    // stretches to reach the next joint; `scale` sizes what is around the bone.
    const arc=new Map(), moved=new Map(), form=s.joints&&reform(s.joints,sk,w); if(form){ out.shapes[k].joints=form.moves; for(const o of out){ const M=new Float64Array(o.P.length), only=sk.joints.findIndex(j=>j.id===o.follow); if(!o.skin&&only<0) continue;
        for(let v=0;v<o.P.length/3;v++){ const p=[o.P[v*3],o.P[v*3+1],o.P[v*3+2]]; if(o.skin) for(let c=v*4;c<v*4+4;c++){ if(o.skin.w[c]){ const t=form.go(o.skin.j[c]-1,p); for(let a=0;a<3;a++) M[v*3+a]+=o.skin.w[c]*(t[a]-p[a]); } } else { const t=form.go(only,p); for(let a=0;a<3;a++) M[v*3+a]=t[a]-p[a]; } }
        moved.set(o,M); } }
    if(s.into){ const r=drawIn(s.into,out,sk,w+' into'); out.shapes[k].joints=r.joints; for(const [o,m] of r.moves) moved.set(o,m); if(r.half){ out.shapes[k].mid=num(s.mid,w+' mid',.6); between.push({of:id,joints:r.jHalf,moved:r.half}); } }
    if(s.grow){ const r=growIn(s.grow,out,w+' grow'); for(const [o,m] of r.moves) moved.set(o,m); out.shapes[k].mid=num(s.mid,w+' mid',.04); between.push({of:id,moved:r.half}); } if(s.after) out.shapes[k].after=true; if(s.face) out.shapes[k].face=true; if(s.blink!==undefined){ const b=num(s.blink,w+' blink'); if(!(b>=0&&b<=1)) throw Error(w+': blink must be between 0 and 1'); out.shapes[k].blink=b; }
    for(const [name,how] of Object.entries(s.parts||{})){ const o=out.find(p=>p.name===name); if(!o) throw Error(`${w}: there is no part called "${name}"`); const pose=turnPose(sk,ji,q,o.skin,o.follow), src=recipe.parts.find(q=>q.name===name), M=shapeMoves(how,o.P,o.F,o.skin,pose,w,1,src), was=moved.get(o), half=recipe.parts.find(q=>q.split&&q.name===name); if(half){ const {near}=splitBody(recipe,half,w); for(let v=0;v<M.length;v++) M[v]*=1-near([o.P[v-v%3]*2,o.P[v-v%3+1],0]); }   // the line between two halves stays put
      if(was) for(let v=0;v<M.length;v++) M[v]+=was[v]; moved.set(o,M);
      if(s.arc) arc.set(o,shapeMoves(how,o.P,o.F,o.skin,pose,w,.5)); }
    // `arc`: turns are stored as straight moves, which cut the corner. A halfway step keeps an eyelid outside its eye.
    if(s.arc){ out.shapes[k].mid=.5; between.push({of:id,moved:arc}); }
    // `halfway`: {part: moves}, like parts: where things are when the slider is half-way
    if(s.halfway){ const m=new Map(); for(const [name,how] of Object.entries(s.halfway)){ const o=out.find(p=>p.name===name); if(!o||!s.parts?.[name]) throw Error(`${w}: halfway "${name}" must be one of its parts`); m.set(o,shapeMoves(how,o.P,o.F,o.skin,turnPose(sk,ji,q,o.skin,o.follow),w+' halfway',1,recipe.parts.find(q=>q.name===name))); } if(s.arc) throw Error(w+': use arc or halfway, not both'); out.shapes[k].mid=.5; between.push({of:id,moved:m}); }
    if(s.from!==undefined){ const a=num(s.from,w+' from'); if(ji<0||!(a>=0&&a<1)) throw Error(w+': from (0 to 1) goes with a joint'); out.shapes[k].from=a; }
    // `relax`: {times, within} evens out how far neighbouring skin moves, so a big change of shape doesn't crease.
    // Neighbours count by the shape of the triangles between them (cotangents), or uneven triangles would show as ripples.
    if(s.relax) for(const [o,M] of moved){ const near=region(o.P,s.relax,w+' relax'); if(!near.some(Boolean)) continue; const n=near.length, sum=new Float64Array(n*3), c=new Float64Array(n), E=[], P=v=>[o.P[v*3],o.P[v*3+1],o.P[v*3+2]];
      for(let i=0;i<o.F.length;i+=3) for(let k=0;k<3;k++){ const a=o.F[i+k], b=o.F[i+(k+1)%3], q=P(o.F[i+(k+2)%3]); if(!near[a]&&!near[b]) continue; const u=V.sub(P(a),q), d=V.sub(P(b),q); E.push([a,b,clamp(V.dot(u,d)/(V.len(V.cross(u,d))||1e-12),.02,8)]); }
      for(const [a,b,k] of E){ c[a]+=k; c[b]+=k; }
      for(let t=0;t<num(s.relax.times,w+' relax times',30);t++){ sum.fill(0); for(const [a,b,k] of E) for(let x=0;x<3;x++){ sum[a*3+x]+=M[b*3+x]*k; sum[b*3+x]+=M[a*3+x]*k; } for(let v=0;v<n;v++) if(near[v]&&c[v]) for(let x=0;x<3;x++) M[v*3+x]+=(sum[v*3+x]/c[v]-M[v*3+x])*.7*near[v]; } }
    for(const [o,M] of moved){ const name=o.name, i=[], d=[]; for(let v=0;v<o.P.length/3;v++) if(V.len([M[v*3],M[v*3+1],M[v*3+2]])>1e-5){ i.push(v); d.push(M[v*3],M[v*3+1],M[v*3+2]); }
      if(!i.length){ if(form) continue; throw Error(`${w}: nothing in "${name}" moves.`); } (o.morph||={P:o.P.slice(),keys:[]}).keys.push({id,i,d}); } });
  for(const b of between){ const id=out.shapes.length+1; store(b.moved,id); out.shapes.push({id,name:(out.shapes[b.of-1].name+' (halfway)').slice(0,40),value:0,of:b.of,...(b.joints?{joints:b.joints}:{})}); } }

/* ---------- recipe ---------- */
// For tools/kit.mjs: the same solid the mesher uses, so tools can find its surface.
export {field,shapeList};
// A part's opacity, shine and metal (0-1). Missing ones keep the plain look.
function finishFor(part,where){ const f={}; for(const k of ['opacity','shine','metal']) if(part[k]!==undefined){ const v=num(part[k],where+' '+k); if(v<0||v>1) throw Error(`${where}: ${k} must be between 0 and 1.`); f[k]=v; } return Object.keys(f).length?f:null; }
// `spots` on a part grow as a joint turns (see spots.js). A joint with two sides is picked by where the spot
// is; one in the middle takes the average of both.
function spotsFor(list,sk,where){ if(!sk) throw Error(where+': spots need joints.'); if(!Array.isArray(list)) throw Error(where+' spots must be a list'); const out=[];
  list.forEach((e,i)=>{ const w=`${where}, spots ${i+1}`, c=colour(e.color), q=quat(vec(e.turn,w+' turn')), soft=num(e.soft,w+' soft',.006), from=num(e.from,w+' from',0), to=num(e.to,w+' to',1), id=n=>sk.joints.find(j=>j.name===n)?.id, both=[id(e.joint+' L'),id(e.joint+' R')], one=id(e.joint); if(one===undefined&&both[0]===undefined) throw Error(`${w}: there is no joint called "${e.joint}"`); if(!(from>=0&&to<=1&&from<to)) throw Error(w+' needs from below to, both 0 to 1');
    if(!Array.isArray(e.shapes)) throw Error(w+' needs a list of shapes'); for(const s0 of e.shapes) for(const s of s0.mirror?[s0,flipShape(s0)]:[s0]){ if(!['sphere','capsule'].includes(s.type)) throw Error(w+': use sphere or capsule'); const a=vec(s.type==='sphere'?s.at:s.from,w), b=vec(s.type==='sphere'?s.at:s.to,w), x=(a[0]+b[0])/2;
      out.push({a:[...a],b:[...b],r:num(s.r,w+' r'),soft,...(e.paint?{paint:true}:{}),c,j:one!==undefined?[one]:Math.abs(x)<num(e.middle,w+' middle',.03)?both:[both[x>0?0:1]],q,from,to}); } });
  if(out.length>64) throw Error(where+': up to 64 growing spots.'); return out; }
// Paint marked "grow": true comes in spot by spot at the end of the pop-in: [{layer, shapes}].
export function growing(recipe){ const by=new Map(); for(const p of recipe.parts) for(const e of p.paint||[]) if(e.grow&&e.layer!==undefined){ const n=String(e.layer).trim().slice(0,40)||'Layer'; if(!by.has(n)) by.set(n,[]); for(const s of e.shapes) by.get(n).push(s,...(s.mirror?[flipShape(s)]:[])); } return [...by].map(([layer,shapes])=>({layer,shapes})); }
export const isRecipe=o=>o&&o.format==='3d-editor-maths';
// onPart(at, of) is called as each part starts.
// cards: also list where each feather's points are, as cards on every part: [first, end, root].
export function build(recipe,{maxCells=6e6,onPart,cards}={}){ const leaves=[];
  if(!isRecipe(recipe)) throw Error('That JSON is not a maths recipe (it needs "format": "3d-editor-maths").');
  if(!Array.isArray(recipe.parts)||!recipe.parts.length) throw Error('The recipe has no parts.');
  const detail=num(recipe.detail,'detail',.01), out=[], solids=new Map(), sk=recipe.joints?skeleton(recipe.joints):null, skins=new Map(); if(sk) out.joints=sk.joints.map(({bend,...j})=>j);
  recipe.parts.forEach((part,pi)=>{ onPart?.(pi+1,recipe.parts.length); const where=`Part ${pi+1} (${part.name||'unnamed'})`, base=colour(part.color); let P=[],F=[], own=null; const leaf=leaves[pi]=[]; const rigid=sk&&!(part.shapes||[]).some(s=>s.joint!==undefined)&&!(part.feathers||[]).some(f=>(f.row||f).joint!==undefined)?sk.single(part.joint):undefined; const J=[], WT=[], put=W=>{ const [j,w]=top4(W,part.fadeBones); J.push(...j); WT.push(...w); };
    if(part.shapes){ const sh=shapeList(part.shapes,where), blend=num(part.blend,where+' blend',.03); let f=field(sh,blend); const split=part.split&&splitBody(recipe,part,where);
      const add=sh.filter(s=>!s.cut), pad=blend+detail*3, lo=[0,1,2].map(i=>Math.min(...add.map(s=>s.lo[i]))-pad), hi=[0,1,2].map(i=>Math.max(...add.map(s=>s.hi[i]))+pad);
      // A layer is a thin skin over an earlier part, kept only where its shapes are
      // (stripes, spots, markings, clothes). Its shapes mark the area; they are not solid.
      if(part.layerOf!==undefined){ const under=solids.get(part.layerOf); if(!under) throw Error(`${where}: layerOf "${part.layerOf}" must name an earlier part with shapes.`);
        const thick=num(part.thick,where+' thick',.004), lift=num(part.lift,where+' lift',thick*.5), area=f, k=Math.min(blend,thick);
        f=p=>smax(Math.abs(under(p)-lift)-thick,area(p),k); }
      else { if(split) f=split.at; if(part.name) solids.set(part.name,f); }
      let h=num(part.detail,where+' detail',detail), passes=part.smooth??3, most=null;
      // `fine` gives one region (a face, say) a closer grid, so it needn't be a separate part with a seam.
      const fw=where+' fine', fine=part.fine&&{h:num(part.fine.detail,fw+' detail'),lo:vec(part.fine.from,fw+' from'),hi:vec(part.fine.to,fw+' to')}; if(fine&&!(fine.h>0&&fine.lo.every((v,i)=>v<fine.hi[i]))) throw Error(fw+' needs a detail above 0, and `from` below `to`');
      // `also` lists more regions with the same grid, for a second face.
      if(fine){ const also=part.fine.also??[]; if(!Array.isArray(also)) throw Error(fw+' also must be a list'); fine.all=[fine,...also.map(r=>({lo:vec(r.from,fw+' also from'),hi:vec(r.to,fw+' also to')}))]; if(!fine.all.every(r=>r.lo.every((v,i)=>v<r.hi[i]))) throw Error(fw+' also needs `from` below `to`'); }
      const lines=()=>[0,1,2].map(i=>gridLines(lo[i],hi[i],h,fine,i)), count=()=>[0,1,2].reduce((n,i)=>n*((hi[i]-lo[i])/h+1),1);
      if(fine){ if(fine.h>h) fine.h=h; const rough=()=>[0,1,2].reduce((n,i)=>{ const S=fine.all.map(r=>[clamp(r.lo[i],lo[i],hi[i]),clamp(r.hi[i],lo[i],hi[i])]).sort((a,b)=>a[0]-b[0]); let w=0, e=-Infinity; for(const [a,b] of S){ w+=Math.max(0,b-Math.max(a,e)); e=Math.max(e,b); } return n*(w/fine.h+(hi[i]-lo[i]-w)/h+16); },1); while(rough()>maxCells*2){ h*=1.1; fine.h*=1.1; } } else while(count()>maxCells) h*=1.15;
      const m=mesh(f,lines(),h);
      if(fine&&part.fine.smooth!==undefined){ const a=passes, b=num(part.fine.smooth,fw+' smooth'); passes=Math.max(a,b); most=[]; for(let v=0;v<m.P.length;v+=3){ const far=Math.min(...fine.all.map(r=>Math.max(...[0,1,2].map(i=>Math.max(r.lo[i]-m.P[v+i],m.P[v+i]-r.hi[i],0))))); most.push(lerp(b,a,clamp(far/(h*8),0,1))); } }
      smooth(m.P,m.F,passes,most); P=m.P; F=m.F;
      if(sk&&add.some(s=>s.joint??part.joint)){ for(const s of add){ if((s.joint??part.joint)===undefined) throw Error(where+': name a joint for every shape, or one for the whole part'); s.ids=sk.chain(s.joint??part.joint,s.side,where); }
        own=shapeWeights(sk,add,num(part.reach,where+' reach',.05));
        const mid=split?.joint&&sk.chain(split.joint,'',where), free=mid&&part.split.free&&sk.chain(part.split.free,'',where+' split free'), shared=(p,W)=>{ let k=mid?split.near(p):0; if(k&&free){ let f=0,t=0; for(const w of W) t+=w; for(const i of free) f+=W[i]; f=clamp(f/(t||1)*1.6-.3,0,1); k*=1-f*f*(3-2*f); } if(!k) return W; const o=new Float64Array(W.length), t=W.reduce((a,b)=>a+b,0)||1; sk.add(o,mid,p,k); return o.map((x,i)=>x+W[i]/t*(1-k)); }; if(mid){ const w=own; own=p=>shared(p,w(p)); }
        if(part.name) skins.set(part.name,own); let ws=[]; for(let v=0;v<P.length;v+=3) ws.push(own([P[v],P[v+1],P[v+2]])); ws=softer(ws,F,num(part.soften,where+' soften',0)); if(part.softenNear) ws=softer(ws,F,num(part.softenNear.times,where+' softenNear times',30),region(P,part.softenNear,where+' softenNear')); ws.forEach((w,v)=>put(shared([P[v*3],P[v*3+1],P[v*3+2]],w))); } }
    if(part.feathers) for(const fe of featherList(part.feathers,where)){ const from=P.length/3; feather(fe,P,F); leaf.push([from,P.length/3,fe.from]); if(!sk) continue;
      // Stiff: the whole feather moves with its joint, or with the skin of `attach` at its root.
      let W=null; const jn=fe.joint??part.joint; if(jn!==undefined){ W=new Float64Array(sk.joints.length); sk.add(W,sk.chain(jn,fe.side,where),fe.from,1); } else if(part.attach!==undefined){ const f=skins.get(part.attach); if(!f) throw Error(`${where}: attach "${part.attach}" must name an earlier part whose shapes have joints`); W=f(fe.from); }
      if(W) for(let v=from;v<P.length/3;v++) put(W); }
    sheetList(part.sheets,where).forEach((s,i)=>sheet(s,P,F,`${where}, sheet ${i+1}`));
    // Worn on an earlier part: clothes, and what is sewn on them.
    if(sk&&part.attach!==undefined&&!part.feathers&&!J.length&&rigid===undefined){ const under=out.find(p=>p.name===part.attach); if(!under?.skin) throw Error(`${where}: attach "${part.attach}" must name an earlier part whose shapes have joints`); const near=wornBy(under); let ws=[]; for(let v=0;v<P.length;v+=3) ws.push(near([P[v],P[v+1],P[v+2]],sk.joints.length)); softer(ws,F,num(part.soften,where+' soften',0)).forEach(put); }
    if(!F.length) throw Error(where+' made no surface. Check its sizes, or give it shapes, feathers or sheets.');
    // Colour: the part's colour, then each paint entry on top where its shapes are. An entry
    // with "layer": "Name" goes on that paint layer instead (made on first use, in order),
    // so it can be hidden or repainted in Texture mode without touching the colour below.
    const n=P.length/3, C=[]; for(let i=0;i<n;i++) C.push(...base); const named=new Map();
    (part.paint||[]).forEach((layer,li)=>{ const w=`${where}, paint ${li+1}`, c=colour(layer.color), f=field(shapeList(layer.shapes,w),0), soft=num(layer.soft,w+' soft',0);
      let L=null; if(layer.layer!==undefined){ const nm=String(layer.layer).trim().slice(0,40)||'Layer'; if(nm==='Base') throw Error(w+': "Base" is the part colour; leave out "layer" to paint on it.');
        L=named.get(nm); if(!L){ if(named.size>=7) throw Error(where+': up to 7 paint layers.'); L=new Float32Array(n*4); named.set(nm,L); } }
      for(let v=0;v<n;v++){ const i=v*3, d=f([P[i],P[i+1],P[i+2]]), t=soft>0?clamp(.5-d/soft,0,1):d<=0?1:0; if(t<=0) continue;
        if(!L){ for(let a=0;a<3;a++) C[i+a]=lerp(C[i+a],c[a],t); continue; }
        const q=v*4, a0=L[q+3]; for(let a=0;a<3;a++) L[q+a]=a0<1e-3?c[a]:lerp(L[q+a],c[a],t); L[q+3]=a0+(1-a0)*t; } });
    const name=String(part.name||'Part '+(pi+1)).slice(0,40);
    const skin=rigid!==undefined?{follow:rigid}:J.length===n*4?{skin:{P:P.slice(),j:J,w:WT}}:{};
    const finish=finishFor(part,where), spots=part.spots&&spotsFor(part.spots,sk,where), wear={...(finish?{finish}:{}),...(spots?{spots}:{})};
    if(!named.size){ out.push({name,P,C,F,...skin,...wear}); return; }
    const ls=[{name:'Base',visible:true,opacity:1},...[...named.keys()].map(nm=>({name:nm,visible:true,opacity:1}))], lays=[...named.values()], pk=3+4*lays.length, D=new Array(n*pk), K=[];
    for(let v=0;v<n;v++){ let r=C[v*3],g=C[v*3+1],b=C[v*3+2]; D[v*pk]=r; D[v*pk+1]=g; D[v*pk+2]=b;
      lays.forEach((L,j)=>{ const o=v*pk+3+4*j, q=v*4, a=L[q+3]; D[o]=L[q]; D[o+1]=L[q+1]; D[o+2]=L[q+2]; D[o+3]=a; r+=(L[q]-r)*a; g+=(L[q+1]-g)*a; b+=(L[q+2]-b)*a; }); K.push(r,g,b); }
    out.push({name,P,C:K,F,D,layers:ls,...skin,...wear}); });
  if(recipe.shapes) addShapes(recipe,out,sk); if(recipe.poses) addPoses(recipe,out,sk); if(recipe.expressions) addFaces(recipe,out,sk); if(recipe.animations) addAnims(recipe,out,sk);
  if(recipe.areas) swell(recipe,out,leaves); if(cards) out.forEach((o,i)=>o.cards=leaves[i]);
  if(recipe.ground){ if(!sk) throw Error('ground needs joints.'); const ids=n=>{ if(n===undefined) return []; const l=sk.joints.filter(j=>j.name===n||j.name===n+' L'||j.name===n+' R').map(j=>j.id); if(!l.length) throw Error(`ground: there is no joint called "${n}"`); return l; }; out.ground={front:ids(recipe.ground.front),back:ids(recipe.ground.back)}; } return out;
}

// The recipe's building blocks in order, for the pop-in animation: solid shapes as
// {kind:'sphere'|'ellipsoid'|'capsule'|'box'|'tube', ...the shape} and feathers as
// {kind:'mesh', P, F}. Cut shapes are left out. Each carries its part's colour.
export function pieces(recipe){ const out=[], later=new Set((recipe.shapes||[]).flatMap(s=>s.grow?.parts||[]));   // not there until a slider brings them in
  for(const part of recipe.parts){ if(later.has(part.name)) continue; const c=colour(part.color), finish=finishFor(part,part.name||'part');
    for(const s of part.layerOf!==undefined?[]:part.shapes||[]){ if(s.cut) continue; out.push({...s,kind:s.type,color:c,finish}); if(s.mirror) out.push({...flipShape(s),kind:s.type,color:c,finish}); }
    for(const f of featherList(part.feathers,part.name||'part')){ const P=[],F=[]; feather(f,P,F); out.push({kind:'mesh',P,F,root:[...f.from],color:c,finish}); }
    for(const s of sheetList(part.sheets,part.name||'part')){ const P=[],F=[]; sheet(s,P,F); const r=s.rows[0]; out.push({kind:'mesh',P,F,root:[0,1,2].map(a=>r.reduce((q,p)=>q+p[a],0)/r.length),color:c,finish}); } }
  return out; }
