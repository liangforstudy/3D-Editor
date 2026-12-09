// App shell: scene, camera gestures, pointer routing, toolbars, files, autosave.
import * as THREE from 'three';
import {createEngine} from './engine.js';
import {createModel} from './model.js';
import {createRig} from './rig.js';
import * as IO from './io.js';
const $=id=>document.getElementById(id);
let toastT; function toast(m){ if(!m) return; $('toast').textContent=m; $('toast').style.display='block'; clearTimeout(toastT); toastT=setTimeout(()=>$('toast').style.display='none',4000); }

const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); $('view').append(renderer.domElement);
const el=renderer.domElement, scene=new THREE.Scene(); scene.background=new THREE.Color(0x394249);
const camera=new THREE.PerspectiveCamera(45,1,.01,100); scene.add(camera);
scene.add(new THREE.HemisphereLight(0xffffff,0x3c444c,1.7)); const key=new THREE.DirectionalLight(0xffffff,2.1); key.position.set(1,1.5,1); camera.add(key);

// Floor grid from the DAE viewer (10 units wide, 20 squares). It sits at y = -1, the bottom
// of a fitted model, so it never cuts through one. View only: never picked or exported.
const grid=new THREE.GridHelper(10,20,0x84929c,0x586670); grid.position.y=-1; grid.material.depthWrite=false; scene.add(grid);
try{ grid.visible=localStorage.getItem('3d-editor-grid')!=='off'; }catch{}

/* ---- camera ---- */
const target=new THREE.Vector3(), sph=new THREE.Spherical(3.4,Math.PI/2-.28,.35);
function placeCam(){ sph.phi=Math.min(Math.PI-.02,Math.max(.02,sph.phi)); sph.radius=Math.min(30,Math.max(.15,sph.radius)); camera.position.setFromSpherical(sph).add(target); camera.lookAt(target); camera.updateMatrixWorld(); }
const orbit=(dx,dy)=>{ sph.theta-=dx*.008; sph.phi-=dy*.008; placeCam(); };
function pan(dx,dy){ const k=2*sph.radius*Math.tan(camera.fov*Math.PI/360)/innerHeight, r=new THREE.Vector3(),u=new THREE.Vector3(),f=new THREE.Vector3(); camera.matrixWorld.extractBasis(r,u,f); target.addScaledVector(r,-dx*k).addScaledVector(u,dy*k); placeCam(); }
function home(){ target.set(0,0,0); sph.radius=Math.max(3.2,3.6/Math.min(1,camera.aspect*1.15)); target.y=-.12; placeCam(); }
function size(){ renderer.setSize(innerWidth,innerHeight); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize',size); size(); home();

/* ---- app state ---- */
let mode='sculpt', ready=false, dirty=false;
function changed(){ if(ready){ dirty=true; ui(); } }
const E=createEngine({scene,camera,onChange:changed});
const ctx={E,scene,camera,toast,onChange:changed}, M=createModel(ctx), R=createRig(ctx);
M.show(false); R.show(false); let picking=false, orbitLock=false, sculptTool='clay';
function undo(redo){ if(op||E.stroking) return; redo?E.redo():E.undo(); M.clear(); if(mode==='rig') R.refresh(); changed(); }
function setMode(m){ endOp(true); mode=m; picking=false; E.state.tool=m==='texture'?'paint':sculptTool; M.show(m==='model'); R.show(m==='rig'); if(m!=='model') M.clear(); E.ring.visible=false; ui(true); }

/* ---- wireframe ----
   Settings picks Solid, Edges (lines over the surface) or Wire (lines only, see
   through). It changes the view only: brushes, picking and export behave the same.
   Not material.wireframe: that rebuilds edges for the engine's whole 600k-face buffer on
   every topology change. This lists live edges once each and shares the position buffer. */
const LOOKS=['Solid','Edges','Wire']; let look=0, wireVer=-1, wireFrame=0;
const wire=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x10171b,transparent:true,opacity:.55}));
wire.frustumCulled=false; wire.geometry.setAttribute('position',E.mesh.geometry.attributes.position); scene.add(wire);
Object.assign(E.mesh.material,{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
function setLook(n){ look=n; E.mesh.material.visible=n!==2; wire.material.color.set(n===2?0xb9f2e9:0x10171b); wireVer=-1; }
function toggleGrid(){ grid.visible=!grid.visible; try{ localStorage.setItem('3d-editor-grid',grid.visible?'on':'off'); }catch{} }
function wireTick(){
  wire.visible=look>0&&E.mesh.visible;
  if(R.skin){ const k=R.skin;                                   // posed model: static mesh, so the stock wireframe is fine
    if(look&&!k.wire){ k.wire=new THREE.SkinnedMesh(k.mesh.geometry,new THREE.MeshBasicMaterial({wireframe:true,transparent:true,opacity:.55})); k.wire.bind(k.mesh.skeleton,k.mesh.bindMatrix); k.wire.frustumCulled=false; k.mesh.add(k.wire); }
    if(k.wire){ k.wire.visible=look>0; k.wire.material.color.copy(wire.material.color); }
    const m=k.mesh.material; m.visible=look!==2; m.polygonOffset=true; m.polygonOffsetFactor=m.polygonOffsetUnits=1; }
  if(!wire.visible) return;
  const v=E.mesh.geometry.index.version; if(v===wireVer||(E.stroking&&E.tris>60000&&++wireFrame%6)) return; wireVer=v;
  // One full-size index, made on first use. Never dispose this geometry to resize it: that
  // deletes the shared position buffer while the solid mesh still draws from the old copy,
  // which then freezes (holes and spikes that only a reload clears).
  const g=wire.geometry; if(!g.index) g.setIndex(new THREE.BufferAttribute(new Uint32Array(E.idx.length*2),1).setUsage(THREE.DynamicDrawUsage)); const a=g.index;
  let n=0; for(let f=0;f<E.nF;f++) if(E.alive[f]) for(let h=f*3,k=0;k<3;k++,h++){ const t=E.twin[h]; if(t<0||h<t){ a.array[n++]=E.idx[h]; a.array[n++]=E.idx[E.nxt(h)]; } }
  a.addUpdateRange(0,n); a.needsUpdate=true; g.setDrawRange(0,n);
}

/* ---- pointer routing: the only place that listens to the canvas ----
   1 finger on the model = tool, on empty space = orbit; 2 fingers = pan and zoom, and
   any tool drag in progress is reverted. Third and later touches are ignored so a stray
   palm cannot steal a pinch. Mouse: right = orbit, middle = pan, wheel = zoom. */
// Settings has no tool, so every one-finger drag orbits.
const VIEW_ONLY={down:()=>false,move(){},up(){},cancel(){}};
const pts=new Map(); let op=null, last=null, queued=null, pinched=false;
const brush=()=>mode==='sculpt'||mode==='texture', H=()=>({model:M,rig:R})[mode]||VIEW_ONLY;
function endOp(cancel){ if(op==='tool'){ if(queued&&!cancel) step(); if(brush()) cancel?E.strokeCancel():E.strokeEnd(); else cancel?H().cancel():H().up(); } op=null; queued=null; }
function step(){ const q=queued; queued=null; if(!q||op!=='tool') return; if(brush()){ E.state.pressure=q[2]; E.strokeMove(q[0],q[1]); } else H().move(q[0],q[1]); }
const press=e=>e.pointerType==='pen'&&e.pressure>0?.25+.75*e.pressure:1;
function pair(){ const [a,b]=[...pts.values()]; return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}; }
el.addEventListener('pointerdown',e=>{
  if(pts.size>=2) return; e.preventDefault(); document.activeElement?.blur?.(); try{ el.setPointerCapture(e.pointerId); }catch{}
  const p={x:e.clientX,y:e.clientY}; pts.set(e.pointerId,p);
  if(pts.size===2){ endOp(true); op='pinch'; pinched=true; last=pair(); E.ring.visible=false; return; }
  if(e.pointerType==='mouse'&&e.button){ op=e.button===1?'pan':'orbit'; return; }
  if(orbitLock){ op='orbit'; return; }
  if(picking){ picking=false; if(E.raycastMesh(p.x,p.y)){ const f=E.hit.face; let b=0,bd=1e9; for(let k=0;k<3;k++){ const v=E.idx[f*3+k], d=new THREE.Vector3().fromArray(E.pos,v*3).distanceTo(E.hit.point); if(d<bd){bd=d;b=v;} } E.state.paint.fromArray(E.col,b*3); } op='none'; ui(true); return; }
  E.state.pressure=press(e);
  op=(brush()?E.strokeBegin(p.x,p.y):H().down(p.x,p.y))?'tool':'orbit';
});
el.addEventListener('pointermove',e=>{
  const p=pts.get(e.pointerId); if(!p){ if(!pts.size&&e.pointerType==='mouse'&&brush()) E.hover(e.clientX,e.clientY); return; }
  const dx=e.clientX-p.x,dy=e.clientY-p.y; p.x=e.clientX;p.y=e.clientY;
  if(op==='pinch'&&pts.size===2){ const n=pair(); pan(n.x-last.x,n.y-last.y); if(n.d>10&&last.d>10){ sph.radius*=last.d/n.d; placeCam(); } last=n; }
  else if(op==='orbit') orbit(dx,dy); else if(op==='pan') pan(dx,dy); else if(op==='tool') queued=[p.x,p.y,press(e)];
});
for(const t of ['pointerup','pointercancel']) el.addEventListener(t,e=>{ if(!pts.delete(e.pointerId)) return; if(op==='pinch'){ op=pts.size?'none':null; } else endOp(t==='pointercancel'); if(!pts.size) op=null; if(e.pointerType!=='mouse') E.ring.visible=false; ui(); });
el.addEventListener('wheel',e=>{ e.preventDefault(); sph.radius*=Math.exp(e.deltaY*.0012); placeCam(); },{passive:false});
el.addEventListener('contextmenu',e=>e.preventDefault()); for(const t of ['gesturestart','dblclick']) document.addEventListener(t,e=>e.preventDefault());

/* ---- toolbars ---- */
const MODES={sculpt:'Sculpt',model:'Model',texture:'Texture',rig:'Rig',settings:'Settings'};
for(const [k,n] of Object.entries(MODES)){ const b=document.createElement('button'); b.textContent=n; b.dataset.mode=k; b.onclick=()=>setMode(k); $('modes').append(b); }
const S=E.state, sc=(t)=>()=>{ sculptTool=S.tool=t; };
// [label, action, isOn?]; null is a divider
const BARS={
  sculpt:()=>[...[['Clay','clay'],['Standard','standard'],['Smooth','smooth'],['Move','move'],['Move Topo','topo'],['SnakeHook','snake']].map(([n,t])=>[n,sc(t),()=>E.activeTool()===t]),null,
    ['Invert',()=>S.invert=!S.invert,()=>S.invert!==S.alt],['Mirror',()=>S.mirror=!S.mirror,()=>S.mirror,()=>['move','topo','snake'].includes(S.tool)],['Add detail',()=>S.dyntopo=!S.dyntopo,()=>S.dyntopo]],
  model:()=>[...['Select','Unselect','Extrude','Inset','Move','Rotate','Scale'].map(n=>[n,()=>M.st.tool=n.toLowerCase(),()=>M.st.tool===n.toLowerCase()]),null,
    ...['Free','X','Y','Z'].map(n=>[n,()=>M.st.axis=n.toLowerCase(),()=>M.st.axis===n.toLowerCase(),()=>['select','unselect','extrude','inset'].includes(M.st.tool)]),null,
    ['Whole side',()=>M.st.side=!M.st.side,()=>M.st.side],['Clear selection',M.clear,null,()=>!M.sel.size],['Grow',()=>M.ring(true),null,()=>!M.sel.size],['Shrink',()=>M.ring(false),null,()=>!M.sel.size],['Subdivide',M.sub],['Delete faces',M.del,null,()=>!M.sel.size],['Delete object',deleteObject,null,()=>!E.tris],['Mirror X',M.mirror],null,
    ...['Cube','Sphere','Cylinder','Cone','Torus'].map(n=>['+ '+n,()=>{ M.add(n.toLowerCase()); sph.radius=Math.max(sph.radius,5); placeCam(); }])],
  texture:()=>['color',...['#d8452e','#f0b429','#4d9f4b','#2f6fb7','#f4efe6','#2b2625'].map(c=>['swatch',c]),null,['Pick colour',()=>picking=!picking,()=>picking],['Fill all',fill],['Project photo',()=>$('fPhoto').click()],['Mirror',()=>S.mirror=!S.mirror,()=>S.mirror],['Add detail',()=>S.dyntopo=!S.dyntopo,()=>S.dyntopo]],
  rig:()=>[['Add joint',()=>R.setTool('add'),()=>R.st.tool==='add'],['Move joint',()=>R.setTool('move'),()=>R.st.tool==='move'],['Pose',()=>R.setTool('pose'),()=>R.st.tool==='pose'],null,['Delete joint',R.del,null,()=>R.sel<0],['Reset pose',R.resetPose,null,()=>!R.joints.length]],
  settings:()=>[...LOOKS.map((n,i)=>[n,()=>setLook(i),()=>look===i]),null,['Floor grid',toggleGrid,()=>grid.visible]]};
let items=[];
function bar(){ const t=$('tools'); t.replaceChildren(); t.scrollLeft=0; items=[];
  for(const d of BARS[mode]()){
    if(!d){ t.append(document.createElement('hr')); continue; }
    if(d==='color'){ const i=document.createElement('input'); i.type='color'; i.setAttribute('aria-label','Paint colour'); i.value='#'+S.paint.getHexString(); i.oninput=()=>S.paint.set(i.value); t.append(i); continue; }
    const b=document.createElement('button');
    if(d[0]==='swatch'){ b.style.background=d[1]; b.setAttribute('aria-label','Paint '+d[1]); b.onclick=()=>{ S.paint.set(d[1]); ui(true); }; t.append(b); continue; }
    b.textContent=d[0]; b.onclick=()=>{ d[1](); ui(); }; t.append(b); items.push([b,d]); } }
const SL=[{n:'Size',get:()=>Math.sqrt((S.radius-.02)/.98),set:v=>S.radius=.02+.98*v*v,txt:()=>S.radius.toFixed(2)},{n:'Strength',get:()=>S.intensity,set:v=>S.intensity=Math.max(.05,v),txt:()=>Math.round(S.intensity*100)+'%'},{n:'Detail',get:()=>(S.detail-1)/9,set:v=>S.detail=1+Math.round(v*9),txt:()=>S.detail}];
for(const s of SL){ const d=s.el=document.createElement('div'); d.className='sl'; d.tabIndex=0; d.setAttribute('role','slider'); d.setAttribute('aria-label',s.n); d.setAttribute('aria-valuemin',0); d.setAttribute('aria-valuemax',100); d.innerHTML=`<i></i><span>${s.n}</span><span></span>`;
  const put=v=>{ s.set(Math.min(1,Math.max(0,v))); ui(); }; let h=null;
  d.onpointerdown=e=>{ if(h) return; d.setPointerCapture(e.pointerId); h={id:e.pointerId,y:e.clientY,v:s.get()}; };   // relative drag: touching never jumps the value
  d.onpointermove=e=>{ if(h?.id===e.pointerId) put(h.v+(h.y-e.clientY)/d.clientHeight); }; d.onpointerup=d.onpointercancel=e=>{ if(h?.id===e.pointerId) h=null; };
  d.onkeydown=e=>{ const k={ArrowUp:.05,ArrowRight:.05,ArrowDown:-.05,ArrowLeft:-.05}[e.key]; if(k){ e.preventDefault(); const st=s.n==='Detail'?Math.sign(k)/9:k; put(s.get()+st); } }; $('sliders').append(d); }
let shown='';
function ui(force){ if(shown!==mode||force===true){ shown=mode; bar(); }
  for(const [b,d] of items){ if(d[2]) b.setAttribute('aria-pressed',!!d[2]()); b.disabled=!!d[3]?.(); }
  for(const b of $('modes').children) b.dataset.mode===mode?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  const picksFaces=mode==='model'&&M.selecting(); $('sliders').hidden=!brush()&&!picksFaces; for(const s of SL){ s.el.hidden=picksFaces&&s.n!=='Size'; const v=Math.round(s.get()*100); s.el.children[0].style.height=v+'%'; s.el.children[2].textContent=s.txt(); s.el.setAttribute('aria-valuenow',v); }
  const flat=mode==='model'||E.tris<400; if(E.mesh.material.flatShading!==flat){ E.mesh.material.flatShading=flat; E.mesh.material.needsUpdate=true; }   // smooth normals smear across hard low-poly edges
  $('undo').disabled=!E.undoStack.length; $('redo').disabled=!E.redoStack.length; $('orbit').setAttribute('aria-pressed',orbitLock);
  $('stats').textContent=E.tris.toLocaleString()+' tris'; }
$('undo').onclick=()=>undo(); $('redo').onclick=()=>undo(true); $('orbit').onclick=()=>{ orbitLock=!orbitLock; ui(); };
addEventListener('keydown',e=>{ if(e.target.tagName==='INPUT') return; const k=e.key.toLowerCase(), mod=e.ctrlKey||e.metaKey;
  if(k==='escape') sheet(false); if(!$('sheet').hidden) return;
  if(mod){ if(k==='z'){ e.preventDefault(); undo(e.shiftKey); } if(k==='y'){ e.preventDefault(); undo(true); } return; }
  if(k==='shift'&&mode==='sculpt') S.shift=true; if(k==='alt'){ S.alt=true; e.preventDefault(); } if(k===']') E.setRadius(S.radius*1.15); if(k==='[') E.setRadius(S.radius/1.15);
  if('12345'.includes(k)) setMode(Object.keys(MODES)[k-1]); if(k==='f') home(); if(k==='w') setLook((look+1)%3);
  const t={m:'move',t:'topo',h:'snake',d:'standard',c:'clay',s:'smooth'}[k]; if(t&&mode==='sculpt') sc(t)(); ui(); });
addEventListener('keyup',e=>{ if(e.key==='Shift') S.shift=false; if(e.key==='Alt') S.alt=false; ui(); }); addEventListener('blur',()=>{ S.shift=S.alt=false; ui(); });

/* ---- texture actions ---- */
function liveVerts(){ const s=new Set(); for(let f=0;f<E.nF;f++) if(E.alive[f]) for(let k=0;k<3;k++) s.add(E.idx[f*3+k]); return Int32Array.from(s); }
function recolour(fn){ const v=liveVerts(); E.recordBegin(); E.record(v,v.length); for(const i of v) fn(i); E.markDirty(v,v.length); E.flushGPU(); E.recordEnd(); }
function fill(){ recolour(i=>S.paint.toArray(E.col,i*3)); }
// Paint a photo onto what the camera sees, centred on screen and fitted to its width.
$('fPhoto').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return;
  const u=URL.createObjectURL(f); try{ const im=new Image(); im.src=u; await im.decode(); const k=Math.min(1,1024/Math.max(im.width,im.height)), w=Math.max(1,im.width*k|0),h=Math.max(1,im.height*k|0),c=document.createElement('canvas'); c.width=w;c.height=h; const g=c.getContext('2d'); g.drawImage(im,0,0,w,h); const px=g.getImageData(0,0,w,h).data;
    const fit=Math.min(innerWidth/w,innerHeight/h), p=new THREE.Vector3(), q=new THREE.Vector3(), cl=new THREE.Color(); let n=0;
    recolour(i=>{ p.fromArray(E.pos,i*3); const dist=p.distanceTo(camera.position); q.copy(p).project(camera); const sx=(q.x+1)/2*innerWidth, sy=(1-q.y)/2*innerHeight, ix=((sx-innerWidth/2)/fit+w/2)|0, iy=((sy-innerHeight/2)/fit+h/2)|0;
      if(q.z>1||ix<0||iy<0||ix>=w||iy>=h) return; if(E.raycastMesh(sx,sy)&&E.hit.t<dist-.01) return; q.copy(camera.position).sub(p); if(q.x*E.nrm[i*3]+q.y*E.nrm[i*3+1]+q.z*E.nrm[i*3+2]<=0) return;
      const o=(iy*w+ix)*4; if(px[o+3]<128) return; cl.setRGB(px[o]/255,px[o+1]/255,px[o+2]/255,THREE.SRGBColorSpace).toArray(E.col,i*3); n++; });
    toast(n?'Photo painted on. For a sharper copy, undo, subdivide in Model, then project again.':'The photo missed the model.'); }catch(err){ console.error(err); toast("Couldn't read that image."); } finally{ URL.revokeObjectURL(u); } };

/* ---- files ---- */
function sheet(v){ $('sheet').hidden=!v; } $('menuBtn').onclick=()=>sheet(true); $('sheet').onclick=e=>{ if(e.target===$('sheet')) sheet(false); };
// New mesh and rig as one undo step.
function replaceAll(m,joints=[]){ const b=E.snapshot(), old=R.get(), err=E.setMesh(m); if(err) throw Error(err); M.clear(); R.set(joints); E.commit(b,u=>{ M.clear(); R.set(JSON.parse(JSON.stringify(u?old:joints))); }); home(); changed(); }
// Delete the piece with selected faces, or everything if nothing is selected. Emptying the
// scene removes the joints too. No confirmation: one Undo brings it all back.
function deleteObject(){ if(!E.tris) return toast('Nothing to delete.'); const s=M.pieces(), all=s.size===E.tris, old=R.get();
  if(all) R.set([]); M.remove(s,all?u=>R.set(u?JSON.parse(JSON.stringify(old)):[]):null);
  toast(all?'Deleted. Tap Undo to bring it back, or pick a new shape in File.':'Deleted that object.'); changed(); }
const needMesh=fn=>()=>{ if(!E.tris) throw Error('There is nothing to export yet.'); return fn(); };
const tryDo=async fn=>{ try{ await fn(); }catch(e){ console.error(e); toast(e.message||'Something went wrong.'); } };
for(const n of ['Sphere','Cube','Cylinder','Cone','Torus','Plane']){ const b=document.createElement('button'); b.textContent=n; b.onclick=()=>tryDo(async()=>{ const {shape}=await import('./model.js'); replaceAll(shape(n.toLowerCase(),E.BASE)); sheet(false); }); $('shapes').append(b); }
const ACT={close(){}, import(){ $('fImport').click(); }, open(){ $('fOpen').click(); }, 'delete':()=>{ M.clear(); deleteObject(); }, project:needMesh(()=>IO.deliver(IO.projectBlob(E.getMesh(),R.get()),'model.3dproj.json')), obj:needMesh(()=>IO.deliver(IO.toOBJ(E.getMesh()),'model.obj')), glb:needMesh(async()=>IO.deliver(await IO.toGLB(E.getMesh(),R.get()),'model.glb'))};
for(const b of document.querySelectorAll('[data-a]')) b.onclick=()=>{ sheet(false); tryDo(ACT[b.dataset.a]); };
$('fImport').onchange=e=>{ const f=e.target.files[0]; e.target.value=''; if(f) tryDo(async()=>{ toast('Importing...'); replaceAll(await IO.importFile(f,E.BASE)); toast(`Imported ${E.tris.toLocaleString()} triangles.`); }); };
$('fOpen').onchange=e=>{ const f=e.target.files[0]; e.target.value=''; if(f) tryDo(async()=>{ const p=IO.readProject(await f.text()); replaceAll(p,p.joints); toast('Project opened.'); }); };

/* ---- autosave (this browser only) ---- */
let saving=false;
async function autosave(){ if(!dirty||saving||op) return; dirty=false; saving=true; try{ await IO.saveLocal({...E.getMesh(),joints:R.get()}); }catch(e){ console.warn('autosave',e); } saving=false; }
try{ const s=await IO.loadLocal(); if(s?.F){ if(s.F.length) E.setMesh(s); else E.restore({nV:0,nF:0,pos:[],col:[],idx:[],alive:[]}); R.set(s.joints||[]); } }catch(e){ console.warn('restore',e); }
ready=true; setInterval(autosave,4000); document.addEventListener('visibilitychange',()=>{ if(document.hidden){ endOp(true); pts.clear(); autosave(); } });
setMode('sculpt');
renderer.setAnimationLoop(()=>{ step(); R.tick(); wireTick(); renderer.render(scene,camera); });
window.__app={wire,grid,E,M,R,IO,setMode,camera,sph,target,placeCam,autosave,get mode(){return mode},get op(){return op}};
