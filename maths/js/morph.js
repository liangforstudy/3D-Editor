// Shapes: named changes to a character's surface that blend in on top of its pose.
//   - a slider shape (smile, blink) has a `value` from 0 to 1
//   - an automatic shape has a `joint` and `q`, the turn it was made for. It fades in as that
//     joint turns that way, and corrects what bones alone get wrong (a shut mouth, an elbow)
//   - either may also move joints: `joints` [{id, d}], how far each one's rest position goes. That
//     is what lets a slider make a leg longer and still bend at the knee
//   - a slider can go in two steps: it has `mid`, and a hidden shape with `of` (its id) holds how
//     things look there. Up to `mid` the hidden one comes in; after it, one turns into the other
//   - `face`: a slider for the face. The panel lists these on their own, expressions set them, and they never move his feet
//   - `blink`: where this slider goes, 0 to 1, for a moment when he blinks (see lively.js)
//   - `after`: when all sliders play, this one waits until the others are done
// A pose is {name, q:{joint id: turn}, o: root offset, shapes:{shape id: value}}. With `face` it is an
// expression: it only sets the face, and body poses leave the face alone (see objects.js).
// A character stores the list: [{id,name,value,joint?,q?}]. Each object that a shape changes
// stores `morph`: {P: a cloud of its points at rest, keys:[{id, i: point numbers, d: their moves}]}.
// Moves are kept in the rest pose, before the bones act. Meshes look theirs up from the cloud
// (like hand-set weights), so sculpting the model later never has to touch them.
export const MAX_SHAPES=64;
const nums=(a,n)=>(Array.isArray(a)||ArrayBuffer.isView(a))&&a.length===n&&Array.prototype.every.call(a,Number.isFinite);

export function cleanShapes(a){ if(!Array.isArray(a)) return []; const ids=new Set(), out=[];
  for(const s of a.slice(0,MAX_SHAPES)){ if(!Number.isInteger(s?.id)||ids.has(s.id)) continue; ids.add(s.id); const r={id:s.id,name:String(s.name||'Shape '+s.id).slice(0,40),value:Number.isFinite(s.value)?Math.min(1,Math.max(0,s.value)):0};
    if(Number.isInteger(s.joint)&&nums(s.q,4)){ r.joint=s.joint; r.q=[...s.q]; if(s.from>0&&s.from<1) r.from=s.from; }
    if(Array.isArray(s.joints)){ const m=s.joints.filter(j=>Number.isInteger(j?.id)&&nums(j.d,3)).map(j=>({id:j.id,d:[...j.d]})); if(m.length) r.joints=m; } if(Number.isInteger(s.of)) r.of=s.of; if(s.mid>0&&s.mid<1) r.mid=s.mid; if(s.after===true) r.after=true; if(s.face===true) r.face=true; if(s.blink>=0&&s.blink<=1&&Number.isFinite(s.blink)) r.blink=s.blink; out.push(r); }
  return out.filter(s=>s.of===undefined||out.some(q=>q.id===s.of&&q.mid)); }
export const MAX_POSES=64;
const entries=(o,ok)=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).filter(([k,v])=>/^\d+$/.test(k)&&ok(v)));
export function cleanPoses(a){ return !Array.isArray(a)?[]:a.slice(0,MAX_POSES).filter(p=>p&&typeof p==='object').map((p,i)=>({name:String(p.name||'Pose '+(i+1)).slice(0,40),q:entries(p.q,v=>nums(v,4)&&Math.hypot(...v)>.01),...(nums(p.o,3)?{o:[...p.o]}:{}),shapes:entries(p.shapes,v=>Number.isFinite(v)&&v>=0&&v<=1),...(p.face===true?{face:true}:{})})); }
export function cleanMorph(m){ const n=m?.P?.length/3; if(!(n>0)||!Number.isInteger(n)||!nums(m.P,n*3)||!Array.isArray(m.keys)) return null;
  const keys=m.keys.filter(k=>Number.isInteger(k?.id)&&k.i?.length&&nums(k.i,k.i.length)&&nums(k.d,k.i.length*3)&&Array.prototype.every.call(k.i,i=>Number.isInteger(i)&&i>=0&&i<n)).map(k=>({id:k.id,i:Uint32Array.from(k.i),d:Float32Array.from(k.d)}));
  return keys.length?{P:Float32Array.from(m.P),keys}:null; }

// A turn as axis times angle, so "how far along" is one number.
function turnOf(q){ let [x,y,z,w]=q; if(w<0){ x=-x; y=-y; z=-z; w=-w; } const s=Math.hypot(x,y,z); if(s<1e-6) return [0,0,0]; const a=2*Math.atan2(s,w)/s; return [x*a,y*a,z*a]; }
export const turned=q=>Math.hypot(...turnOf(q))>.03;
// How much of a shape shows, 0 to 1.
// list: all the character's shapes, for sliders in two steps.
const soft=u=>u*u*(3-2*u);
export function amount(s,joints,list=[]){ if(s.of!==undefined){ const m=list.find(q=>q.id===s.of); return !m?0:m.value<=m.mid?soft(m.value/m.mid):1-soft((m.value-m.mid)/(1-m.mid)); } if(s.mid) return s.value<=s.mid?0:soft((s.value-s.mid)/(1-s.mid));
  if(s.joint===undefined) return s.value; const j=joints.find(j=>j.id===s.joint||j.was?.includes(s.joint)); if(!j) return 0;
  const a=turnOf(s.q), b=turnOf(j.q), l=a[0]**2+a[1]**2+a[2]**2; if(l<1e-9) return 0; const t=(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/l, f=s.from||0; return Math.min(1,Math.max(0,(t-f)/(1-f))); }   // from: nothing shows until the joint has turned that far

// Where each joint rests once the shapes have moved it. full: the id of a shape to count as all the
// way on. A joint a shape doesn't know (added later) goes along with the joint above it.
export function restOf(joints,shapes=[],full){ const R=joints.map(j=>[...j.p]); for(const s of shapes){ if(!s.joints) continue; const a=s.id===full?1:amount(s,joints,shapes); if(!a) continue; const by=new Map(s.joints.map(m=>[m.id,m.d]));
    joints.forEach((j,i)=>{ let k=i,d; while(k>=0&&!(d=by.get(joints[k].id))) k=joints[k].parent; if(d) for(let c=0;c<3;c++) R[i][c]+=d[c]*a; }); } return R; }

// Animations: {name, len: seconds, q:{joint id: [turns, evenly spaced]}, o:[root moves]?, shapes:{id: value}, go: how
// far she travels a second?}. They go round and round. at 0 to 1 gives {q:{id: turn}, o} at any moment.
export const MAX_ANIMS=24;
export function cleanAnims(a){ return !Array.isArray(a)?[]:a.slice(0,MAX_ANIMS).filter(p=>p&&typeof p==='object').map((p,i)=>({name:String(p.name||'Animation '+(i+1)).slice(0,40),len:p.len>=.2&&p.len<=60?p.len:2,q:entries(p.q,v=>Array.isArray(v)&&v.length>1&&v.length<=240&&v.every(q=>nums(q,4)&&Math.hypot(...q)>.01)),...(Array.isArray(p.o)&&p.o.length>1&&p.o.length<=240&&p.o.every(o=>nums(o,3))?{o:p.o.map(o=>[...o])}:{}),shapes:entries(p.shapes,v=>Number.isFinite(v)&&v>=0&&v<=1),...(Number.isFinite(p.go)?{go:p.go}:{})})); }
function smooth(K,at,turn){ const n=K.length, x=((at%1)+1)%1*n, i=Math.floor(x)%n, u=x-Math.floor(x), P=[-1,0,1,2].map(k=>K[(i+k+n)%n]); if(turn) for(let k=1;k<4;k++) if(P[k].reduce((s,v,c)=>s+v*P[k-1][c],0)<0) P[k]=P[k].map(v=>-v);
  const [a,b,c,d]=P, r=b.map((_,k)=>b[k]+.5*u*(c[k]-a[k]+u*(2*a[k]-5*b[k]+4*c[k]-d[k]+u*(3*(b[k]-c[k])+d[k]-a[k])))); if(!turn) return r; const l=Math.hypot(...r)||1; return r.map(v=>v/l); }
export function animAt(a,at){ return {q:Object.fromEntries(Object.entries(a.q).map(([k,K])=>[k,smooth(K,at,true)])),o:a.o?smooth(a.o,at):[0,0,0]}; }

// Points sorted into boxes. near(P,v) finds the cloud points around vertex v of P: the closest,
// and any up to twice as far. Returns how many; read them from .i and their squared distance .d.
export function pointCloud(S){ const N=S.length/3, lo=[1e9,1e9,1e9], hi=[-1e9,-1e9,-1e9]; for(let i=0;i<S.length;i++){ const c=i%3; if(S[i]<lo[c]) lo[c]=S[i]; if(S[i]>hi[c]) hi[c]=S[i]; }
  // first[box] is a point in it, next[point] the one after (-1 ends).
  const cell=Math.max(1e-6,Math.hypot(hi[0]-lo[0],hi[1]-lo[1],hi[2]-lo[2])/70), D=[0,1,2].map(a=>Math.floor((hi[a]-lo[a])/cell)+1), first=new Int32Array(D[0]*D[1]*D[2]).fill(-1), next=new Int32Array(N), box=(Q,i,a)=>Math.floor((Q[i*3+a]-lo[a])/cell);
  for(let i=0;i<N;i++){ const k=box(S,i,0)+D[0]*(box(S,i,1)+D[1]*box(S,i,2)); next[i]=first[k]; first[k]=i; }
  const I=[], Q=[]; let e, X, Y, Z; const test=i=>{ const x=S[i*3]-X,y=S[i*3+1]-Y,z=S[i*3+2]-Z,d=x*x+y*y+z*z; if(d>e*4+1e-10) return; I.push(i); Q.push(d); if(d<e) e=d; };
  const scan=(x,y,z)=>{ if(x<0||y<0||z<0||x>=D[0]||y>=D[1]||z>=D[2]) return; for(let i=first[x+D[0]*(y+D[1]*z)];i>=0;i=next[i]) test(i); };
  return {i:I,d:Q,near(P,v){ I.length=Q.length=0; e=Infinity; X=P[v*3]; Y=P[v*3+1]; Z=P[v*3+2]; const x=box(P,v,0),y=box(P,v,1),z=box(P,v,2); scan(x,y,z);
      if(e>1e-12) for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) for(let c=-1;c<2;c++) if(a||b||c) scan(x+a,y+b,z+c);   // not sitting right on a point: look next door too
      if(!I.length) for(let i=0;i<N;i++) test(i);                                      // pulled far away: the nearest point anywhere
      let n=0; for(let m=0;m<I.length;m++) if(Q[m]<=e*4+1e-10){ I[n]=I[m]; Q[n++]=Q[m]; } I.length=Q.length=n; return n; }}; }

// The moves of every shape on this object, for the vertices P: Map(shape id -> Float32Array).
export function movesFor(P,morph){ const out=new Map(); if(!morph) return out; const n=P.length/3, N=morph.P.length/3;
  const full=morph.keys.map(k=>{ const f=new Float32Array(N*3); k.i.forEach((i,m)=>{ for(let a=0;a<3;a++) f[i*3+a]=k.d[m*3+a]; }); const r=new Float32Array(n*3); out.set(k.id,r); return [f,r]; });
  const c=pointCloud(morph.P); for(let v=0;v<n;v++){ const m=c.near(P,v); let s=0; for(let k=0;k<m;k++) s+=1/(c.d[k]+1e-9); for(let k=0;k<m;k++){ const w=1/(c.d[k]+1e-9)/s, i=c.i[k]*3; for(const [f,r] of full) for(let a=0;a<3;a++) r[v*3+a]+=f[i+a]*w; } }
  return out; }
// A new morph for points P (rest) from moves per shape. Shapes with no moves left are dropped.
export function packMorph(P,moves){ const keys=[]; for(const [id,m] of moves){ const i=[],d=[]; for(let v=0;v<P.length/3;v++) if(m[v*3]**2+m[v*3+1]**2+m[v*3+2]**2>1e-12){ i.push(v); d.push(m[v*3],m[v*3+1],m[v*3+2]); } if(i.length) keys.push({id,i:Uint32Array.from(i),d:Float32Array.from(d)}); }
  return keys.length?{P:Float32Array.from(P),keys}:null; }

// Move points by their bones. T: a 12-number matrix (rows) per joint. inverse: undo it, for directions.
export function poser(si,sw,T){ const M=new Float64Array(12); const load=v=>{ M.fill(0); for(let k=v*4;k<v*4+4;k++) if(sw[k]) for(let a=0;a<12;a++) M[a]+=sw[k]*T[si[k]][a]; };
  return {point(P,v,o){ load(v); const x=P[v*3],y=P[v*3+1],z=P[v*3+2]; for(let r=0;r<3;r++) o[r]=M[r*4]*x+M[r*4+1]*y+M[r*4+2]*z+M[r*4+3]; return o; },
    turn(v,d){ load(v); return [0,1,2].map(r=>M[r*4]*d[0]+M[r*4+1]*d[1]+M[r*4+2]*d[2]); },
    back(v,d){ load(v); const [a,b,c,,e,f,g,,h,i,j]=M, A=f*j-g*i, B=g*h-e*j, C=e*i-f*h, D=a*A+b*B+c*C; if(Math.abs(D)<1e-6) return [0,0,0];
      return [(A*d[0]+(c*i-b*j)*d[1]+(b*g-c*f)*d[2])/D,(B*d[0]+(a*j-c*h)*d[1]+(c*e-a*g)*d[2])/D,(C*d[0]+(b*h-a*i)*d[1]+(a*f-b*e)*d[2])/D]; }}; }
