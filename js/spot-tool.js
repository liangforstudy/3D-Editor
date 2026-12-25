// Rig > Add spot: puts growing spots (spots.js) on the posed model by hand.
// Intended behaviour:
//  - tap the skin: a spot that is round as seen now, however the pose stretches the skin there. Drag: a longer one
//  - tap a spot to pick it, drag it to move it. It keeps its look, not its size on the unposed skin
//  - it looks like the spots painted on the mesh (Edge: Painted), or has a smooth edge (Edge: Smooth)
//  - a new spot follows the bent joint nearest to it: full size as posed now, nothing when that joint is straight.
//    On the middle line of a body bent on both sides it follows both
//  - with Mirror on, whatever is done to a spot is done to its twin on the other side
//  - each finished touch, slider drag or choice is one undo step; a pinch takes back what it began
import * as THREE from 'three';
import {inside,sizes,MAX_SPOTS} from './spots.js';
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], len=a=>Math.hypot(...a), unit=a=>{ const l=len(a)||1; return a.map(x=>x/l); }, mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const mid=s=>mix(s.a,s.b,.5), BENT=.26, FULL=Math.PI/2;       // a joint counts as bent from 15 degrees; a spot is full by a quarter turn at most
// The long and short half sizes of the ellipse x'Qx=1, and the long direction. Q: [xx,xy,yy]
function axes([a,b,c]){ const m=(a+c)/2, d=Math.hypot((a-c)/2,b), lo=Math.max(1e-9,m-d), hi=Math.max(1e-9,m+d), t=Math.atan2(2*b,a-c)/2+Math.PI/2; return {long:1/Math.sqrt(lo),short:1/Math.sqrt(hi),dir:[Math.cos(t),Math.sin(t)]}; }
const form=(long,short,[x,y])=>{ const L=1/long**2, S=1/short**2; return [S+(L-S)*x*x,(L-S)*x*y,S+(L-S)*y*y]; };
// B'QB for a 2x2 matrix B given by columns p,q.
const pull=([a,b,c],p,q)=>{ const f=(u,v)=>a*u[0]*v[0]+b*(u[0]*v[1]+u[1]*v[0])+c*u[1]*v[1]; return [f(p,p),f(p,q),f(q,q)]; };

export function createSpotTool({R,O,E,camera,toast,onChange}){
  let sel=null, drag=null; const st={size:.022,paint:true,color:[.0123,.0110,.0116]};      // sel: {o: object id, i}
  /* ---- the posed skin, worked out once for each pose ---- */
  let posed=null;
  function skinNow(){ const s=R.skin; if(!s) return null; s.root.updateMatrixWorld(true); s.skeleton.update(); const key=JSON.stringify([R.joints.map(j=>[j.q,j.o]),s.parts.map(p=>p.mesh.morphTargetInfluences)]); if(posed?.skin===s&&posed.key===key) return posed;
    const B=s.skeleton.boneMatrices; posed={skin:s,key,parts:s.parts.map(({id,mesh})=>{ const g=mesh.geometry, P=g.attributes.position.array, n=P.length/3, X=Float32Array.from(P), Q=new Float32Array(n*3), si=g.attributes.skinIndex.array, sw=g.attributes.skinWeight.array;
      (mesh.morphTargetInfluences||[]).forEach((k,m)=>{ if(!k) return; const d=g.morphAttributes.position[m].array; for(let i=0;i<X.length;i++) X[i]+=d[i]*k; });
      for(let v=0;v<n;v++){ const x=X[v*3],y=X[v*3+1],z=X[v*3+2]; let a=0,b=0,c=0; for(let k=v*4;k<v*4+4;k++){ const w=sw[k]; if(!w) continue; const e=si[k]*16; a+=w*(B[e]*x+B[e+4]*y+B[e+8]*z+B[e+12]); b+=w*(B[e+1]*x+B[e+5]*y+B[e+9]*z+B[e+13]); c+=w*(B[e+2]*x+B[e+6]*y+B[e+10]*z+B[e+14]); } Q[v*3]=a; Q[v*3+1]=b; Q[v*3+2]=c; }
      return {id,P,Q,F:g.index.array}; })}; return posed; }
  // What is under a screen point: {id, rest, at, part} with the place on the unposed and on the posed skin. only: one object
  function hit(x,y,only){ const S=skinNow(); if(!S) return null; const o=camera.position.toArray(), d=new THREE.Vector3(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(camera).sub(camera.position).normalize().toArray(); let t0=1e9, best=null;
    for(const p of S.parts){ if(only!==undefined&&p.id!==only) continue; const {Q,F}=p; for(let i=0;i<F.length;i+=3){ const a=F[i]*3,b=F[i+1]*3,c=F[i+2]*3, e1x=Q[b]-Q[a],e1y=Q[b+1]-Q[a+1],e1z=Q[b+2]-Q[a+2], e2x=Q[c]-Q[a],e2y=Q[c+1]-Q[a+1],e2z=Q[c+2]-Q[a+2], px=d[1]*e2z-d[2]*e2y,py=d[2]*e2x-d[0]*e2z,pz=d[0]*e2y-d[1]*e2x, D=e1x*px+e1y*py+e1z*pz; if(D<1e-14&&D>-1e-14) continue;
        const sx=o[0]-Q[a],sy=o[1]-Q[a+1],sz=o[2]-Q[a+2], u=(sx*px+sy*py+sz*pz)/D; if(u<0||u>1) continue; const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x, v=(d[0]*qx+d[1]*qy+d[2]*qz)/D; if(v<0||u+v>1) continue; const t=(e2x*qx+e2y*qy+e2z*qz)/D; if(t>1e-4&&t<t0){ t0=t; best={part:p,a,b,c,u,v}; } } }
    if(!best) return null; const {part,a,b,c,u,v}=best, on=A=>[0,1,2].map(k=>A[a+k]*(1-u-v)+A[b+k]*u+A[c+k]*v); return {id:part.id,part,rest:on(part.P),at:on(part.Q)}; }
  // The skin around a place: a flat frame u,v at rest, where the pose takes it (ju,jv), and the same as a
  // 2x2 matrix (columns c1,c2) in a flat frame e1,e2 of the posed skin.
  function patch(part,rest,r){ const {P,Q,F}=part, near=[]; let c=-1,cd=1e9; const R2=Math.max(r,.012)**2, g=(A,i)=>[A[i*3],A[i*3+1],A[i*3+2]];
    for(let i=0;i<F.length;i+=3){ const a=F[i]*3,b=F[i+1]*3,q=F[i+2]*3, x=(P[a]+P[b]+P[q])/3-rest[0],y=(P[a+1]+P[b+1]+P[q+1])/3-rest[1],z=(P[a+2]+P[b+2]+P[q+2])/3-rest[2], d=x*x+y*y+z*z; if(d<R2) near.push(i); if(d<cd){ cd=d; c=i; } }
    const nrm=i=>{ const a=g(P,F[i]); return cross(sub(g(P,F[i+1]),a),sub(g(P,F[i+2]),a)); }, n0=unit(nrm(c)), use=near.filter(i=>dot(unit(nrm(i)),n0)>.3); if(!use.length) use.push(c); let n=[0,0,0]; for(const i of use) n=n.map((x,k)=>x+nrm(i)[k]); n=unit(n); const u=unit(cross(Math.abs(n[1])<.9?[0,1,0]:[1,0,0],n)), v=cross(n,u), ju=[0,0,0], jv=[0,0,0]; let W=0;
    for(const i of use){ const a=g(P,F[i]),e=sub(g(P,F[i+1]),a),f=sub(g(P,F[i+2]),a),a2=g(Q,F[i]),E1=sub(g(Q,F[i+1]),a2),F1=sub(g(Q,F[i+2]),a2), ex=dot(e,u),ey=dot(e,v),fx=dot(f,u),fy=dot(f,v),D=ex*fy-fx*ey; if(Math.abs(D)<1e-14) continue; const w=Math.abs(D); W+=w; for(let k=0;k<3;k++){ ju[k]+=(E1[k]*fy-F1[k]*ey)/D*w; jv[k]+=(F1[k]*ex-E1[k]*fx)/D*w; } }
    for(let k=0;k<3;k++){ ju[k]/=W||1; jv[k]/=W||1; } const e1=unit(ju), e2=unit(jv.map((x,k)=>x-e1[k]*dot(jv,e1))), c1=[dot(ju,e1),0], c2=[dot(jv,e1),Math.max(1e-3,dot(jv,e2))]; if(!(c1[0]>1e-3)) c1[0]=1e-3; const a=g(P,F[c]); return {soft:.87*Math.sqrt(W/use.length/.866),u,v,e1,e2,c1,c2,on:mix(mix(a,g(P,F[c+1]),.5),g(P,F[c+2]),1/3)}; }
  // The rest shape of a spot that looks `long` by `short` along `way` where the pose puts it; and back.
  function shape(p,at,{long,short,way}){ let w=[dot(way,p.e1),dot(way,p.e2)]; const l=Math.hypot(...w); w=l>1e-6?w.map(x=>x/l):[1,0]; const s=axes(pull(form(long,short,w),p.c1,p.c2)), h=Math.max(0,s.long-s.short), d=p.u.map((x,k)=>x*s.dir[0]+p.v[k]*s.dir[1]); return {a:at.map((x,k)=>x-d[k]*h),b:at.map((x,k)=>x+d[k]*h),r:s.short}; }
  function looks(p,s){ const h=sub(s.b,s.a), H=len(h)/2; let d=[dot(h,p.u),dot(h,p.v)]; const l=Math.hypot(...d); d=l>1e-9?d.map(x=>x/l):[1,0]; const [a]=p.c1, [b,c]=p.c2, q=axes(pull(form(s.r+H,s.r,d),[1/a,0],[-b/(a*c),1/c])); return {long:q.long,short:q.short,way:p.e1.map((x,k)=>x*q.dir[0]+p.e2[k]*q.dir[1])}; }

  /* ---- which joint ---- */
  const angle=q=>2*Math.acos(Math.min(1,Math.abs(q[3]))), short=q=>{ let [x,y,z,w]=q; if(w<0) [x,y,z,w]=[-x,-y,-z,-w]; const a=2*Math.acos(Math.min(1,w)), s=Math.hypot(x,y,z)||1, k=Math.min(a,FULL)/2; return [x/s*Math.sin(k),y/s*Math.sin(k),z/s*Math.sin(k),Math.cos(k)]; }, flip=q=>[q[0],-q[1],-q[2],q[3]];
  const byId=id=>R.joints.find(j=>j.id===id||j.was?.includes(id)), other=j=>R.joints.find(k=>k.id===j?.m);
  // Joints a spot can follow now: bent ones, and pairs bent alike on both sides. The first joint turns the whole body, so it bends nothing.
  function choices(){ const out=[]; for(const j of R.joints){ if(j.parent<0||angle(j.q)<BENT) continue; out.push({j:[j.id],q:short(j.q),name:j.name}); const k=other(j); if(k&&k.id>j.id&&angle(k.q)>=BENT&&Math.abs(j.q[0])>.8*Math.hypot(j.q[0],j.q[1],j.q[2])&&j.q[0]*j.q[3]*k.q[0]*k.q[3]>0) out.push({j:[j.id,k.id],q:short([j.q[0],0,0,j.q[3]]),name:j.name.replace(/ [LR]$/,'')+', both sides'}); } return out; }
  function nearest(h){ const all=choices(), M=O.middle(), at=id=>R.skin.bones[R.joints.indexOf(byId(id))].getWorldPosition(new THREE.Vector3()).toArray(); let best=null,bd=1e9; for(const c of all){ if(c.j.length>1) continue; const d=len(sub(at(c.j[0]),h.at))/Math.min(FULL,angle(byId(c.j[0]).q)); if(d<bd){ bd=d; best=c; } }
    if(best&&Math.abs(h.rest[0]-M.x)<M.w*.015) best=all.find(c=>c.j.length>1&&c.j.includes(best.j[0]))||best; return best; }

  /* ---- the list of an object's spots ---- never changed in place: undo steps keep the old ones */
  const objOf=id=>O.list.find(o=>o.id===id), listOf=id=>objOf(id)?.spots||[], now=()=>sel&&listOf(sel.o)[sel.i]||null;
  function show(){ if(sel&&!now()) sel=null; for(const o of O.list) if(o.ch===O.character?.id) R.wear(o.id,o.spots||[],sel?.o===o.id?sel.i:-1); }
  const put=(id,l)=>{ const o=objOf(id); if(o) o.spots=l.length?l:null; };
  function push(id,before){ const after=listOf(id); if(before===after) return; E.pushUndo({bytes:after.length*200,apply(u){ const n=listOf(id).length; put(id,u?before:after); if(sel?.o===id&&listOf(id).length!==n) sel=null; show(); }}); onChange(); }
  const flipped=(s,x)=>{ const f=p=>[2*x-p[0],p[1],p[2]], js=s.j.map(id=>other(byId(id))?.id??id); return {...s,a:f(s.a),b:f(s.b),j:js,q:s.j.length>1?s.q:flip(s.q)}; };
  // The spot opposite l[i], or -1. A spot on the middle line has none.
  function twin(l,i){ const M=O.middle(), c=mid(l[i]); c[0]=2*M.x-c[0]; if(Math.abs(c[0]-mid(l[i])[0])<l[i].r) return -1; let b=-1,bd=l[i].r*.5; l.forEach((s,k)=>{ if(k===i) return; const d=len(sub(mid(s),c)); if(d<bd){ bd=d; b=k; } }); return b; }
  // Give spot i its new form, and its twin the same when Mirror is on (tw: its place in the list).
  const change=(l,i,s,tw)=>l.map((x,k)=>k===i?s:k===tw?flipped(s,O.middle().x):x), twinOf=(l,i)=>R.st.mirror?twin(l,i):-1;

  /* ---- touches ---- */
  function down(x,y){ const h=hit(x,y); if(!h) return false; const l=listOf(h.id), k=sizes(l,R.joints); let i=-1,bd=0; l.forEach((s,n)=>{ if(k[n]<.3) return; const d=inside(s,k[n],...h.rest)-s.r*.15; if(d<bd){ bd=d; i=n; } });
    if(i>=0){ const was=sel; sel={o:h.id,i}; const p=patch(h.part,mid(l[i]),l[i].r); drag={x,y,id:h.id,before:l,i,tw:twinOf(l,i),look:looks(p,l[i]),was,moved:false}; show(); onChange(); return true; }
    const to=nearest(h); if(!to){ toast('Bend a joint near here first, with Pose or Model poses. The spot grows as that joint bends.'); return true; }
    const pair=R.st.mirror&&Math.abs(h.rest[0]-O.middle().x)>st.size&&to.j.length===1; if(l.length+(pair?2:1)>MAX_SPOTS){ toast(MAX_SPOTS+' growing spots is the limit for one object.'); return true; }
    drag={x,y,id:h.id,before:l,was:sel,i:l.length,fresh:true,from:h,to,pair,moved:false}; sel={o:h.id,i:l.length}; lay(h); onChange(); return true; }
  function lay(h){ const {from,to,pair,before}=drag, w=st.size; let way=sub(h.at,from.at), far=Math.min(len(way)/2,w*3); if(!drag.moved||far<w*.15) far=0; const c=far?mix(from.rest,h.rest,.5*Math.min(1,w*6/len(way))):from.rest, p=patch(from.part,c,w), s={...shape(p,far?p.on:c,{long:w+far,short:w,way:far?way:[1,0,0]}),soft:0,c:[...st.color],j:to.j,q:to.q,from:.3,to:.75}; if(st.paint){ s.paint=true; s.soft=p.soft; } else s.soft=s.r*.25; put(drag.id,[...before,s,...(pair?[flipped(s,O.middle().x)]:[])]); show(); }
  function move(x,y){ const d=drag; if(!d) return; if(!d.moved&&Math.hypot(x-d.x,y-d.y)<8) return; d.moved=true; const h=hit(x,y,d.id); if(!h) return; if(d.fresh) return lay(h);
    const s=d.before[d.i], c={...s,...shape(patch(h.part,h.rest,s.r),h.rest,d.look)}; put(d.id,change(d.before,d.i,c,d.tw)); show(); }
  function up(){ const d=drag; drag=null; if(d&&(d.fresh||d.moved)) push(d.id,d.before); }
  function cancel(){ const d=drag; drag=null; if(!d) return; put(d.id,d.before); sel=d.was; show(); onChange(); }

  /* ---- the picked spot ---- edit(fn) gives it a new form, live; done() makes that one undo step */
  let from=null;
  function edit(fn){ const s=now(); if(!s) return; from||={id:sel.o,l:listOf(sel.o),tw:twinOf(listOf(sel.o),sel.i)}; put(sel.o,change(listOf(sel.o),sel.i,fn(s),from.tw)); show(); }
  function done(){ const f=from; from=null; if(f) push(f.id,f.l); }
  const likePaint=s=>{ const p=skinNow()?.parts.find(p=>p.id===sel.o); return p?patch(p,mid(s),s.r).soft:s.r*.5; };
  const sizeOf=s=>Math.sqrt(s.r*(s.r+len(sub(s.b,s.a))/2));
  return {st,down,move,up,cancel,show,done,choices,
    get spot(){return now()}, get key(){return sel&&sel.o+':'+sel.i}, get size(){ const s=now(); return s?sizeOf(s):st.size; },
    leave(){ if(drag) cancel(); done(); sel=null; show(); },
    setSize(v){ st.size=v; edit(s=>{ const k=v/sizeOf(s), c=mid(s); return {...s,a:mix(c,s.a,k),b:mix(c,s.b,k),r:s.r*k,soft:s.paint?s.soft:s.soft*k}; }); },
    // Painted: coloured like paint on the mesh. Otherwise a smooth edge.
    get painted(){ const s=now(); return s?!!s.paint:st.paint; },
    setPainted(v){ st.paint=v; edit(s=>{ const {paint,...q}=s; return v?{...q,paint:true,soft:likePaint(s)}:{...q,soft:s.r*.25}; }); done(); },
    setColor(c){ st.color=[...c]; edit(s=>({...s,c:[...c]})); },
    setJoint(c){ edit(s=>({...s,j:c.j,q:c.q,from:.3,to:.75})); done(); },
    // The picked spot as the pose shows it: {long, short} half sizes.
    shown(){ const s=now(), p=s&&skinNow()?.parts.find(p=>p.id===sel.o); return p?looks(patch(p,mid(s),s.r),s):null; },
    // What the picked spot follows, in words.
    follows(){ const s=now(); if(!s) return ''; const n=s.j.map(id=>byId(id)?.name); return n.some(x=>!x)?'a deleted joint':n.length>1?n[0].replace(/ [LR]$/,'')+', both sides':n[0]; },
    remove(){ const s=now(); if(!s) return; const id=sel.o, l=listOf(id), t=twinOf(l,sel.i), i=sel.i; sel=null; put(id,l.filter((_,k)=>k!==i&&k!==t)); show(); push(id,l); return t>=0?2:1; }};
}
