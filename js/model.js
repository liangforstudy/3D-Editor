// Model mode: tap faces to select, drag to extrude / inset / move / rotate / scale.
// Intended behaviour:
//  - a tap toggles the face under the finger; "Whole side" grows it over flat neighbours
//  - Select / Unselect: drag to paint faces in or out of the selection (Size slider). On
//    flat-sided models this takes whole sides; on curved ones, faces inside the brush
//  - the other tools act on the selection. With nothing selected: Extrude and Inset take
//    the side under the finger on flat-sided models, but ask for a selection on curved
//    ones; Move, Rotate and Scale take the whole mesh
//  - a second finger mid-drag reverts the drag
import * as THREE from 'three';

// C may hold any number of values per vertex (3 for colour, more for paint layer bundles).
const strideC=(P,C)=>P.length?Math.round(C.length/(P.length/3)):3;
export function weld(P,C,F,q=1e5){
  const cell=new Map(),p=[],c=[],m=[], cs=strideC(P,C);
  for(let i=0;i<P.length/3;i++){ const k=[0,1,2].map(a=>Math.round(P[i*3+a]*q)||0).join();
    let j=cell.get(k); if(j===undefined){ j=p.length/3; cell.set(k,j); for(let a=0;a<3;a++) p.push(P[i*3+a]); for(let a=0;a<cs;a++) c.push(C[i*cs+a]); } m.push(j); }
  const f=[]; for(let i=0;i<F.length;i+=3){ const t=[m[F[i]],m[F[i+1]],m[F[i+2]]]; if(new Set(t).size===3) f.push(...t); }
  return {P:p,C:c,F:f};
}
const SHAPES={
  sphere:()=>new THREE.IcosahedronGeometry(1,24), cube:()=>new THREE.BoxGeometry(1.4,1.4,1.4),
  cylinder:()=>new THREE.CylinderGeometry(.6,.6,1.5,24), cone:()=>new THREE.ConeGeometry(.7,1.5,24),
  torus:()=>new THREE.TorusGeometry(.7,.28,20,40), plane:()=>new THREE.PlaneGeometry(1.4,1.4,40,40)};
export function shape(kind,base){
  const g=SHAPES[kind](), P=[...g.attributes.position.array], n=P.length/3, C=[];
  for(let i=0;i<n;i++) C.push(base.r,base.g,base.b);
  return weld(P,C,g.index?[...g.index.array]:[...Array(n).keys()]);
}
// 1-to-4 split of faces passing `pick`; neighbours get matching 2/3-way splits so no
// T-junctions open up.
export function subdivide({P,C,F},pick=()=>true){
  const cs=strideC(P,C); P=[...P];C=[...C]; const W=P.length/3, mid=new Map(), key=(a,b)=>Math.min(a,b)*W+Math.max(a,b), G=[];
  const make=(a,b)=>{ const k=key(a,b); if(mid.has(k)) return; mid.set(k,P.length/3); for(let i=0;i<3;i++) P.push((P[a*3+i]+P[b*3+i])/2); for(let i=0;i<cs;i++) C.push((C[a*cs+i]+C[b*cs+i])/2); };
  for(let i=0;i<F.length;i+=3) if(pick(i/3)){ make(F[i],F[i+1]);make(F[i+1],F[i+2]);make(F[i+2],F[i]); }
  for(let i=0;i<F.length;i+=3){ let a=F[i],b=F[i+1],c=F[i+2], ab=mid.get(key(a,b)),bc=mid.get(key(b,c)),ca=mid.get(key(c,a));
    const n=[ab,bc,ca].filter(x=>x!==undefined).length;
    if(n===0) G.push(a,b,c);
    else if(n===3) G.push(a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca);
    else { // rotate so the odd edge out is ab (n=1: the only split; n=2: the only unsplit)
      while((ab!==undefined)!==(n===1)) [a,b,c,ab,bc,ca]=[b,c,a,bc,ca,ab];
      if(n===1) G.push(a,ab,c,ab,b,c); else G.push(a,b,bc,a,bc,ca,ca,bc,c); } }
  return {P,C,F:G};
}
// Keep the +x half, cut cleanly at x=0, and add its reflection.
export function mirrorX({P,C,F}){
  const cs=strideC(P,C); P=[...P];C=[...C]; for(let i=0;i<P.length;i+=3) if(Math.abs(P[i])<1e-5) P[i]=0;
  const W=P.length/3,cut=new Map(),H=[];
  const cross=(a,b)=>{ const k=Math.min(a,b)*W+Math.max(a,b); let m=cut.get(k);
    if(m===undefined){ m=P.length/3; cut.set(k,m); const t=P[a*3]/(P[a*3]-P[b*3]); for(let i=0;i<3;i++) P.push(i?P[a*3+i]+(P[b*3+i]-P[a*3+i])*t:0); for(let i=0;i<cs;i++) C.push(C[a*cs+i]+(C[b*cs+i]-C[a*cs+i])*t); } return m; };
  for(let i=0;i<F.length;i+=3){ const t=[F[i],F[i+1],F[i+2]]; if(!t.some(v=>P[v*3]>0)) continue;
    const poly=[]; for(let k=0;k<3;k++){ const a=t[k],b=t[(k+1)%3],x=P[a*3],y=P[b*3]; if(x>=0) poly.push(a); if(x*y<0) poly.push(cross(a,b)); }
    for(let k=1;k+1<poly.length;k++) H.push(poly[0],poly[k],poly[k+1]); }
  const n=P.length/3,m=[]; for(let v=0;v<n;v++){ if(P[v*3]===0) m.push(v); else { m.push(P.length/3); P.push(-P[v*3],P[v*3+1],P[v*3+2]); for(let i=0;i<cs;i++) C.push(C[v*cs+i]); } }
  const G=[...H]; for(let i=0;i<H.length;i+=3) G.push(m[H[i]],m[H[i+2]],m[H[i+1]]);
  return weld(P,C,G);
}

export function createModel({E,scene,camera,toast,onChange}){
  const sel=new Set(), st={tool:'select',axis:'free',side:true};
  const over=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({color:0x35c9b4,transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide}));
  over.frustumCulled=false; scene.add(over);
  function draw(){ const a=new Float32Array(sel.size*9); let o=0; for(const f of sel) for(let k=0;k<3;k++){ const v=E.idx[f*3+k]*3; a[o++]=E.pos[v];a[o++]=E.pos[v+1];a[o++]=E.pos[v+2]; }
    over.geometry.dispose(); over.geometry=new THREE.BufferGeometry(); over.geometry.setAttribute('position',new THREE.BufferAttribute(a,3)); }
  /* Selection undo. `known` is the selection as of the last step. Every step, of any kind, is
     stamped with the selection before and after it, so undoing an edit also brings back the faces
     it was made on. Scene steps don't need it: each object keeps its own selection (objects.js). */
  let known=new Int32Array(0);
  function clear(){ sel.clear(); draw(); onChange(); }
  function put(a){ known=a||new Int32Array(0); sel.clear(); for(const f of known) if(f<E.nF&&E.alive[f]) sel.add(f); draw(); }
  function stamp(e){ if(e.obj==='scene') return; if(e.topo&&sel.size) sel.clear();                    // a brush that added detail changed the faces themselves
    e.sel0=known; if(!same()) known=Int32Array.from(sel); e.sel1=known; }
  const same=()=>sel.size===known.length&&known.every(f=>sel.has(f));
  // The selection was changed by hand: one undo step.
  function picked(){ if(!same()) E.pushUndo({pick:true,bytes:sel.size*4+100,apply(){}}); onChange(); }
  function after(e,undoing){ if(e.obj!=='scene') put(undoing?e.sel0:e.sel1); }
  const N=f=>new THREE.Vector3().fromArray(E.faceN,f*3).normalize();
  function sideOf(f){ if(!st.side) return [f]; const n=N(f),seen=new Set([f]),q=[f];
    while(q.length){ const g=q.pop(); for(let k=0;k<3;k++){ const t=E.twin[g*3+k]; if(t<0) continue; const h=t/3|0; if(!seen.has(h)&&N(h).dot(n)>.999){ seen.add(h); q.push(h); } } } return [...seen]; }
  // Curved: a dense mesh where the side under the finger runs smoothly into its neighbours
  // (most of its border bends less than 18 degrees) instead of stopping at hard edges.
  function curved(f){ if(!st.side||E.tris<=200) return false; const s=new Set(sideOf(f)); let soft=0,all=0;
    for(const g of s) for(let k=0;k<3;k++){ const t=E.twin[g*3+k], h=t/3|0; if(t>=0&&s.has(h)) continue; all++; if(t>=0&&N(g).dot(N(h))>.95) soft++; } return soft>all/2; }
  // Connected faces whose centre is inside the brush, so it never reaches through to the back.
  function patch(){ const f0=E.hit.face,c=E.hit.point,r2=E.state.radius**2,seen=new Set([f0]),q=[f0];
    while(q.length){ const g=q.pop(); for(let k=0;k<3;k++){ const t=E.twin[g*3+k]; if(t<0) continue; const h=t/3|0; if(seen.has(h)) continue;
      let d=0; for(let a=0;a<3;a++) d+=((E.pos[E.idx[h*3]*3+a]+E.pos[E.idx[h*3+1]*3+a]+E.pos[E.idx[h*3+2]*3+a])/3-c.getComponent(a))**2;
      if(d<r2){ seen.add(h); q.push(h); } } } return [...seen]; }
  const under=f=>curved(f)?patch():sideOf(f);
  const selecting=()=>st.tool==='select'||st.tool==='unselect';
  function paintSel(x,y){ if(!E.raycastMesh(x,y)) return; for(const f of under(E.hit.face)) st.tool==='select'?sel.add(f):sel.delete(f); }
  // Grow or shrink the selection by one ring of faces.
  function ring(grow){ const ch=[]; for(const f of sel) for(let k=0;k<3;k++){ const t=E.twin[f*3+k]; if(t>=0&&!sel.has(t/3|0)) ch.push(grow?t/3|0:f); } for(const f of ch) grow?sel.add(f):sel.delete(f); draw(); picked(); }
  function tap(x,y){ if(!E.raycastMesh(x,y)) return; if(selecting()){ const on=st.tool==='select'&&!sel.has(E.hit.face); for(const f of under(E.hit.face)) on?sel.add(f):sel.delete(f); draw(); picked(); return; }
    const s=under(E.hit.face), off=sel.has(E.hit.face); for(const f of s) off?sel.delete(f):sel.add(f); draw(); picked(); }
  const vertsOf=()=>{ const s=new Set(); if(sel.size) for(const f of sel) for(let k=0;k<3;k++) s.add(E.idx[f*3+k]); else for(let f=0;f<E.nF;f++) if(E.alive[f]) for(let k=0;k<3;k++) s.add(E.idx[f*3+k]); return [...s]; };
  // Give the selected region its own vertices and wall the gap. Returns an error or null.
  function detach(){
    const border=[]; for(const f of sel) for(let k=0;k<3;k++){ const h=f*3+k,t=E.twin[h]; if(t<0||!sel.has(t/3|0)) border.push(h); }
    if(!border.length) return 'Select part of the surface, not all of it.';
    const s=E.snapshot(), P=[...s.pos],C=[...s.col],D=[...s.pd],pk=s.pk,I=[...s.idx],A=[...s.alive], corner=new Map();
    // One new vertex per fan of selected faces around a vertex, not per vertex. Faces that meet
    // only at a corner must come apart there: sharing it would use one wall edge twice, which
    // the half-edge structure cannot hold (it hangs the ring walks).
    for(const f of sel) for(let k=0;k<3;k++){ const c0=f*3+k; if(corner.has(c0)) continue;
      const v=s.idx[c0], m=P.length/3; for(let a=0;a<3;a++){ P.push(P[v*3+a]); C.push(C[v*3+a]); } for(let a=0;a<pk;a++) D.push(D[v*pk+a]);
      const q=[c0]; corner.set(c0,m);
      while(q.length){ const c=q.pop(); I[c]=m; const t1=E.twin[c], prev=c-c%3+(c+2)%3, t2=E.twin[prev];   // faces across the two edges at this corner
        for(const n of [t1>=0?E.nxt(t1):-1,t2]) if(n>=0&&sel.has(n/3|0)&&!corner.has(n)){ corner.set(n,m); q.push(n); } } }
    for(const h of border){ const a=s.idx[h],b=s.idx[E.nxt(h)],a2=corner.get(h),b2=corner.get(E.nxt(h)); I.push(a,b,b2,a,b2,a2); A.push(1,1); }
    if(P.length/3>240000||A.length>480000) return 'The mesh is too big for that.';
    E.restore({nV:P.length/3,nF:A.length,pos:P,col:C,idx:I,alive:A,pd:D,pk,layers:s.layers,activeL:s.activeL}); return null;
  }
  let d=null;
  function down(x,y){ if(!E.raycastMesh(x,y)) return false; d={x,y,face:E.hit.face,at:E.hit.point.clone(),on:false}; return true; }
  function start(){
    if(selecting()){ d.on=d.paint=true; d.lx=d.x; d.ly=d.y; paintSel(d.x,d.y); return; }
    const topo=st.tool==='extrude'||st.tool==='inset';
    if(topo){ if(!sel.size&&curved(d.face)){ toast('Select some faces first: tap Select, then drag over them.'); d=null; return; } if(!sel.size) sideOf(d.face).forEach(f=>sel.add(f)); d.n=new THREE.Vector3(); for(const f of sel) d.n.add(new THREE.Vector3().fromArray(E.faceN,f*3)); d.n.normalize();
      d.before=E.snapshot(); const e=detach(); if(e){ toast(e); put(known); d=null; return; } }
    else E.recordBegin();
    d.v=vertsOf(); if(!topo) E.record(d.v,d.v.length);
    d.base=d.v.map(v=>new THREE.Vector3().fromArray(E.pos,v*3)); d.c=new THREE.Box3().setFromPoints(d.base).getCenter(new THREE.Vector3());
    d.on=true; d.topo=topo;
  }
  const tmp=new THREE.Vector3(), right=new THREE.Vector3(), up=new THREE.Vector3(), fwd=new THREE.Vector3();
  const axisV=()=>({x:new THREE.Vector3(1,0,0),y:new THREE.Vector3(0,1,0),z:new THREE.Vector3(0,0,1)})[st.axis];
  // Distance along a 3D direction that a screen drag stands for. Facing straight at the
  // camera there is no on-screen direction, so up means out.
  function along(dir,dx,dy,px){ const sx=dir.dot(right),sy=dir.dot(up),l=Math.hypot(sx,sy); return l<.25?-dy*px:(dx*sx-dy*sy)/l*px; }
  function move(x,y){
    if(!d) return; if(!d.on){ if(Math.hypot(x-d.x,y-d.y)<8) return; start(); if(!d) return; }
    if(d.paint){ const n=Math.min(24,Math.ceil(Math.hypot(x-d.lx,y-d.ly)/10)); for(let i=1;i<=n;i++) paintSel(d.lx+(x-d.lx)*i/n,d.ly+(y-d.ly)*i/n); d.lx=x; d.ly=y; draw(); E.hover(x,y); return; }
    const dx=x-d.x,dy=y-d.y; camera.matrixWorld.extractBasis(right,up,fwd);
    const px=2*camera.position.distanceTo(d.at)*Math.tan(camera.fov*Math.PI/360)/innerHeight, ax=axisV(); let fn;
    if(st.tool==='extrude'){ const o=d.n.clone().multiplyScalar(along(d.n,dx,dy,px)); fn=p=>p.add(o); }
    else if(st.tool==='inset'){ const s=Math.max(.03,1-Math.abs(Math.hypot(dx,dy))/180); fn=p=>p.sub(d.c).multiplyScalar(s).add(d.c); }
    else if(st.tool==='move'){ const o=ax?ax.clone().multiplyScalar(along(ax,dx,dy,px)):right.clone().multiplyScalar(dx*px).addScaledVector(up,-dy*px); fn=p=>p.add(o); }
    else if(st.tool==='rotate'){ const q=ax?new THREE.Quaternion().setFromAxisAngle(ax,(dx-dy)*.01):new THREE.Quaternion().setFromAxisAngle(up,dx*.01).premultiply(new THREE.Quaternion().setFromAxisAngle(right,dy*.01)); fn=p=>p.sub(d.c).applyQuaternion(q).add(d.c); }
    else { const s=Math.exp((dx-dy)*.006); fn=p=>{ p.sub(d.c); if(ax) p[st.axis]*=s; else p.multiplyScalar(s); return p.add(d.c); }; }
    for(let i=0;i<d.v.length;i++) fn(tmp.copy(d.base[i])).toArray(E.pos,d.v[i]*3);
    E.updateLocal(d.v,d.v.length); E.flushGPU(); draw();
  }
  function up_(){ if(!d) return; const q=d; d=null; if(!q.on){ tap(q.x,q.y); return; }
    if(q.paint){ E.ring.visible=false; picked(); return; }
    if(q.topo){ E.fullRebuild(); E.commit(q.before); } else E.recordEnd(); onChange(); }
  function cancel(){ if(!d) return; const q=d; d=null; if(!q.on) return; if(q.paint){ put(known); return; } if(q.topo){ E.restore(q.before); put(known); } else { E.cancelRecording(); E.flushGPU(); draw(); } }
  // Whole-mesh edit as one undo step.
  // The model functions see paint bundles as C, so every paint layer is carried through.
  function edit(fn){ const b=E.snapshot(), m=E.getMesh(), r=fn({P:m.P,C:m.D,F:m.F,pk:m.D.length/(m.P.length/3||1)}), e=E.setMesh({P:r.P,F:r.F,C:r.C,D:r.C,layers:m.layers,activeLayer:m.activeLayer}); if(e){ E.restore(b); toast(e); return false; } clear(); E.commit(b); return true; }
  function del(){ if(!sel.size) return toast('Select some faces first.'); if(sel.size>=E.tris) return toast('That would leave an empty mesh.');
    const b=E.snapshot(), s={...b,alive:b.alive.slice(),idx:b.idx.slice()}; for(const f of sel){ s.alive[f]=0; s.idx.fill(0,f*3,f*3+3); } E.restore(s); clear(); E.commit(b); }
  // Slots of the separate piece(s) touched by the selection; every face if none selected.
  function pieces(){ const seen=new Set(sel), q=[...sel];
    if(!q.length){ for(let f=0;f<E.nF;f++) if(E.alive[f]) seen.add(f); return seen; }
    while(q.length){ const f=q.pop(); for(let k=0;k<3;k++){ const t=E.twin[f*3+k], g=t/3|0; if(t>=0&&!seen.has(g)){ seen.add(g); q.push(g); } } } return seen; }
  // Remove the given face slots as one undo step. May leave the scene empty, on purpose.
  function remove(set){ const b=E.snapshot(), s={...b,alive:b.alive.slice(),idx:b.idx.slice()}; for(const f of set){ s.alive[f]=0; s.idx.fill(0,f*3,f*3+3); }
    E.restore(s); clear(); E.commit(b); }
  function sub(){ if(E.tris*4>480000&&!sel.size) return toast('Already too dense to subdivide.');
    // getMesh drops dead faces, so translate slot numbers to compact ones
    const keep=new Set(); let n=0; for(let f=0;f<E.nF;f++) if(E.alive[f]){ if(sel.has(f)) keep.add(n); n++; }
    edit(m=>subdivide(m,keep.size?f=>keep.has(f):undefined)); }
  function add(kind,replace){ edit(m=>{ const s=shape(kind,E.BASE), pk=Math.round(m.pk)||3; if(pk>3){ const C=[]; for(let i=0;i<s.C.length;i+=3){ C.push(s.C[i],s.C[i+1],s.C[i+2]); for(let k=3;k<pk;k++) C.push(0); } s.C=C; } if(replace||!m.F.length) return s;
      let mx=-1e9; for(let i=0;i<m.P.length;i+=3) mx=Math.max(mx,m.P[i]); let mn=1e9; for(let i=0;i<s.P.length;i+=3) mn=Math.min(mn,s.P[i]*.5);
      const o=m.P.length/3; return {P:m.P.concat(s.P.map((v,i)=>v*.5+(i%3?0:mx-mn+.1))),C:m.C.concat(s.C),F:m.F.concat(s.F.map(i=>i+o))}; }); }
  return {selecting,ring,pieces,remove,st,sel,put,stamp,after,get known(){return known},clear(){ sel.clear(); draw(); picked(); },draw,down,move,up:up_,cancel,del,sub,add,edit,mirror:()=>{ if(edit(mirrorX)) toast('Mirrored the right half onto the left.'); },show(v){ over.visible=v; if(v) draw(); }};
}
