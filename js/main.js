// App shell: scene, camera gestures, pointer routing, toolbars, files, autosave.
import * as THREE from 'three';
import {createEngine} from './engine.js';
import {createModel,shape} from './model.js';
import {createRig} from './rig.js';
import {createObjects} from './objects.js';
import * as IO from './io.js';
import * as Maths from './maths.js';
import {buildAside,claim,letGo,note,unfinished} from './building.js';
import {createPlayer} from './player.js';
import {createChange} from './change.js'; import {createAnimate} from './animate.js'; import {createLively} from './lively.js'; import {createSwing} from './swing.js';
import {createMathsMode} from './mathsmode.js';
import {refit} from './warp.js';

import {COPY,TEST,key as named,asset} from './site.js';
import {createRefs} from './refs.js';
import {createChibi} from './chibi.js';
import {createProjects,fileName} from './projects.js';
import {createOverlay} from './overlay.js';
import {createSpotTool} from './spot-tool.js';
import {turned,amount} from './morph.js';
import {setRenderer,cleanFinish,seeThrough,PLAIN,PRESETS,MIN_OPACITY} from './finish.js';
const $=id=>document.getElementById(id);
let toastT; function toast(m){ if(!m) return; $('toast').textContent=m; $('toast').style.display='block'; clearTimeout(toastT); toastT=setTimeout(()=>$('toast').style.display='none',4000); }

const renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); $('view').append(renderer.domElement); setRenderer(renderer);
const el=renderer.domElement, scene=new THREE.Scene(); scene.background=new THREE.Color(0x394249);
const camera=new THREE.PerspectiveCamera(45,1,.01,100); scene.add(camera);
scene.add(new THREE.HemisphereLight(0xffffff,0x3c444c,1.7)); const key=new THREE.DirectionalLight(0xffffff,2.1); key.position.set(1,1.5,1); camera.add(key);

// Floor grid from the DAE viewer (10 units wide, 20 squares). It sits at y = -1, the bottom
// of a fitted model, so it never cuts through one. View only: never picked or exported.
const grid=new THREE.GridHelper(10,20,0x84929c,0x586670); grid.position.y=-1; grid.material.depthWrite=false; scene.add(grid);
try{ grid.visible=localStorage.getItem(named('3d-editor-grid'))!=='off'; }catch{}

/* ---- camera ---- */
const target=new THREE.Vector3(), sph=new THREE.Spherical(3.4,Math.PI/2-.28,.35);
function placeCam(){ sph.phi=Math.min(Math.PI-.02,Math.max(.02,sph.phi)); sph.radius=Math.min(30,Math.max(.15,sph.radius)); camera.position.setFromSpherical(sph).add(target); camera.lookAt(target); camera.updateMatrixWorld(); }
const orbit=(dx,dy)=>{ sph.theta-=dx*.008; sph.phi-=dy*.008; placeCam(); };
function pan(dx,dy){ const k=2*sph.radius*Math.tan(camera.fov*Math.PI/360)/innerHeight, r=new THREE.Vector3(),u=new THREE.Vector3(),f=new THREE.Vector3(); camera.matrixWorld.extractBasis(r,u,f); target.addScaledVector(r,-dx*k).addScaledVector(u,dy*k); placeCam(); }
function home(){ target.set(0,0,0); sph.radius=Math.max(3.2,3.6/Math.min(1,camera.aspect*1.15)); target.y=-.12; placeCam(); }
function size(){ renderer.setSize(innerWidth,innerHeight); camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize',size); size(); home();

/* ---- app state ---- */
let mode='sculpt', ready=false;
// Tool changes land here too. A real edit moves the undo or redo stack, or is a layer's opacity
// mid-drag. Selections aren't saved, so their steps don't count.
let lastU, lastR, lastL='', lastO;
function changed(){ if(!ready) return; const edit=a=>{ let i=a.length; while(i--&&a[i].pick); return a[i]; }, u=edit(E.undoStack), r=edit(E.redoStack), l=JSON.stringify(E.layers.list); if(u!==lastU||r!==lastR||l!==lastL&&O.active===lastO) Proj.changed(); lastU=u; lastR=r; lastL=l; lastO=O.active; ui(); }
const E=createEngine({scene,camera,onChange:changed,tag:()=>O.active,beforeUndo:e=>O.beforeUndo(e),afterUndo:(e,u)=>M.after(e,u),onPush:e=>M.stamp(e)});
const ctx={E,scene,camera,toast,onChange:changed}, M=createModel(ctx), R=createRig({...ctx,host:()=>O});
const O=createObjects({...ctx,R,picked:()=>M.known,onSwitch:()=>{ M.put(O.current?.picked); E.ring.visible=false; }});
const Refs=createRefs({scene,camera,target,bounds:()=>O.bounds(),onChange:()=>{ Proj.refsChanged(); autosave(); }});
// Adding or removing references is an undo step: it keeps the list from before and after.
function refPush(before){ const after=Refs.get().slice(); E.pushUndo({obj:'scene',bytes:0,apply(undoing){ Refs.unpick(); Refs.set(undoing?before:after); }}); changed(); }
function refStep(fn){ const before=Refs.get().slice(); fn(); refPush(before); }
async function refStepAsync(fn){ const before=Refs.get().slice(); await fn(); refPush(before); }
const Over=createOverlay({scene}), Mth=createMathsMode({scene,camera,S:E.state,O,toast,pushUndo:e=>{ E.pushUndo(e); changed(); },onChange:()=>ui()});
const Spot=createSpotTool({R,O,E,camera,toast,onChange:()=>changed()}), spotting=()=>mode==='rig'&&R.st.tool==='spot';
M.show(false); R.show(false); let picking=false, orbitLock=false, sculptTool='clay';
// Outside Model a selection can't be seen, so its steps go along with the next real one.
const canUndo=redo=>{ const s=redo?E.redoStack:E.undoStack;
  if(mode==='maths'&&!redo&&s.filter(e=>!e.pick).at(-1)?.adds===Mth.ch) return false;      // one tap too many must not take away the model being sculpted
  return mode==='model'?s.length>0:s.some(e=>!e.pick); };
// One history for every tab. A Maths stroke only shows in Maths, and any other edit only shows outside
// it, so undo goes to the tab where its step can be seen. Done (built) shows nothing new in Maths, as
// the shapes stay the same, so there it goes along with the stroke before it, both ways.
function undo(redo){ if(op||E.stroking||!canUndo(redo)) return; const next=()=>(redo?E.redoStack:E.undoStack).at(-1), go=()=>redo?E.redo():E.undo();
  while(next().pick&&mode!=='model') go(); let e=next();
  if(mode==='maths'&&e.built){ if(!redo){ go(); e=next(); } if(redo||!e?.maths){ if(redo) go(); return afterMaths(e?.ch??Mth.ch); } }
  if(e.maths){ if(job?.maths) return toast(stillBuilding()); go(); if(mode==='maths'&&redo&&next()?.built===e.ch) go(); return afterMaths(e.ch); }
  if(mode==='maths') setMode(mathsFrom,null,true);
  go(); layerSig=''; if(mode==='rig'||mode==='animate'){ R.refresh(); Spot.show(); } changed(); }
let mathsFrom='sculpt';      // the tab Maths was opened from
const hideReal=()=>O.veil(new Set(O.list.map(o=>o.id)));
function afterMaths(ch){ if(mode==='maths'){ Mth.sync(ch); hideReal(); } else setMode('maths',ch); layerSig=''; Proj.changed(); changed(); }
// ch: the character for Maths. quiet: don't mention unbuilt changes.
function setMode(m,ch,quiet){ if(O.shaping&&m!=='shape') return toast('Tap Done or Cancel to finish this shape first.'); endOp(true); if(m==='maths'){ if(mode==='maths') return; if(job?.maths) return toast(stillBuilding()); if(!Mth.open(ch)) return; mathsFrom=mode; shut(''); } else if(mode==='maths'){ if(Mth.edited&&!job?.maths&&!quiet) toast('Your maths changes are kept, but not built yet. Go back to Maths and tap Done to build them.'); Mth.close(); openShape(false); openMore(false); if(surfOpen) openSurf(false); O.veil(null); } if(m!=='texture'&&layersOpen) openLayers(false); if(m==='shape'&&surfOpen) openSurf(false); const was=mode; if(was==='animate'&&m!==was) Anim.leave(); mode=m; picking=false; E.state.tool=m==='texture'?'paint':sculptTool; M.show(m==='model'); R.show(m==='rig'||m==='animate'); if(m==='animate'){ shut(''); Anim.enter(); } if(m==='maths') hideReal(); if(m!=='rig'&&shapesOpen) openShapes(false); if(m!=='rig') Spot.leave(); E.ring.visible=false; ui(true); }

/* ---- wireframe ----
   Settings picks Solid, Edges (lines over the surface) or Wire (lines only, see
   through). It changes the view only: brushes, picking and export behave the same.
   Not material.wireframe: that rebuilds edges for the engine's whole 600k-face buffer on
   every topology change. This lists live edges once each and shares the position buffer. */
const LOOKS=['Solid','Edges','Wire']; let look=0, wireVer=-1, wireFrame=0;
const wire=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x10171b,transparent:true,opacity:.55}));
wire.frustumCulled=false; wire.geometry.setAttribute('position',E.mesh.geometry.attributes.position); scene.add(wire);
Object.assign(E.mesh.material,{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
function setLook(n){ look=n; E.mesh.material.visible=n!==2; O.setLook(n); wire.material.color.set(n===2?0xb9f2e9:0x10171b); wireVer=-1; }
const Chibi=createChibi({E,R,O,scene,camera,renderer,wire,onChange:()=>Proj.changed()});
function toggleChibi(){ if(!Chibi.st.on&&!E.tris&&!O.total()) return toast('Add or open a model first.'); Chibi.toggle(); fitAll(); if(Chibi.st.on) toast('The chibi copies everything you do to the model. Set its shape with the sliders on the left.'); }
function toggleGrid(){ grid.visible=!grid.visible; try{ localStorage.setItem(named('3d-editor-grid'),grid.visible?'on':'off'); }catch{} }
function wireTick(){
  wire.visible=look>0&&E.mesh.visible;
  for(const k of R.skin?.parts||[]){                                   // posed model: static mesh, so the stock wireframe is fine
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
// Double-tap an object that isn't active to edit it. Its taps land as orbits, so the first
// tap never leaves a mark.
let tap0={t:0,x:0,y:0}, downAt=null;
function tapped(x,y,t){ if(mode==='shape'||mode==='maths'||mode==='animate'||Play.on||Change.on) return; if(t-tap0.t<400&&Math.hypot(x-tap0.x,y-tap0.y)<30){ tap0.t=0; const id=O.covering(x,y,mode==='rig'); if(id) O.activate(id); } else tap0={t,x,y}; }
const pts=new Map(); let op=null, last=null, queued=null, pinched=false;
const brush=()=>mode==='sculpt'||mode==='texture'||mode==='shape', H=()=>spotting()?Spot:({model:M,rig:R,maths:Mth})[mode]||VIEW_ONLY;
function endOp(cancel){ if(op==='tool'){ if(queued&&!cancel) step(); if(brush()) cancel?E.strokeCancel():E.strokeEnd(); else cancel?H().cancel():H().up(); } op=null; queued=null; }
function step(){ const q=queued; queued=null; if(!q||op!=='tool') return; if(brush()){ E.state.pressure=q[2]; E.strokeMove(q[0],q[1]); } else H().move(q[0],q[1]); }
const press=e=>e.pointerType==='pen'&&e.pressure>0?.25+.75*e.pressure:1;
function pair(){ const [a,b]=[...pts.values()]; return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}; }
el.addEventListener('pointerdown',e=>{
  if(pts.size>=2) return; e.preventDefault(); document.activeElement?.blur?.(); try{ el.setPointerCapture(e.pointerId); }catch{}
  const p={x:e.clientX,y:e.clientY}; pts.set(e.pointerId,p); downAt=pts.size===1?{...p}:null;
  if(pts.size===2){ endOp(true); op='pinch'; pinched=true; last=pair(); E.ring.visible=false; return; }
  if(e.pointerType==='mouse'&&e.button){ op=e.button===1?'pan':'orbit'; return; }
  if(orbitLock||mode==='animate'){ op='orbit'; return; }
  if(picking){ picking=false; if(E.raycastMesh(p.x,p.y)){ const f=E.hit.face; let b=0,bd=1e9; for(let k=0;k<3;k++){ const v=E.idx[f*3+k], d=new THREE.Vector3().fromArray(E.pos,v*3).distanceTo(E.hit.point); if(d<bd){bd=d;b=v;} } E.state.paint.fromArray(E.col,b*3); } op='none'; ui(true); return; }
  if(mode!=='shape'&&mode!=='maths'&&!(mode==='rig'&&R.hits(p.x,p.y))&&O.covering(p.x,p.y,mode==='rig')){ op='orbit'; return; }   // a protected object is in the way
  E.state.pressure=press(e);
  op=(brush()?E.strokeBegin(p.x,p.y):H().down(p.x,p.y,e.pointerType==='touch'))?'tool':'orbit';
});
el.addEventListener('pointermove',e=>{
  const p=pts.get(e.pointerId); if(!p){ if(!pts.size&&e.pointerType==='mouse'&&brush()) E.hover(e.clientX,e.clientY); return; }
  const dx=e.clientX-p.x,dy=e.clientY-p.y; p.x=e.clientX;p.y=e.clientY;
  if(op==='pinch'&&pts.size===2){ const n=pair(); pan(n.x-last.x,n.y-last.y); if(n.d>10&&last.d>10){ sph.radius*=last.d/n.d; placeCam(); } last=n; }
  else if(op==='orbit') orbit(dx,dy); else if(op==='pan') pan(dx,dy); else if(op==='tool') queued=[p.x,p.y,press(e)];
});
for(const t of ['pointerup','pointercancel']) el.addEventListener(t,e=>{ if(!pts.delete(e.pointerId)) return; if(op==='orbit'&&downAt&&t==='pointerup'&&Math.hypot(e.clientX-downAt.x,e.clientY-downAt.y)<10) tapped(e.clientX,e.clientY,e.timeStamp);
  if(op==='pinch'){ op=pts.size?'none':null; } else endOp(t==='pointercancel'); if(!pts.size) op=null; if(e.pointerType!=='mouse') E.ring.visible=false; ui(); });
el.addEventListener('wheel',e=>{ e.preventDefault(); sph.radius*=Math.exp(e.deltaY*.0012); placeCam(); },{passive:false});
el.addEventListener('contextmenu',e=>e.preventDefault()); for(const t of ['gesturestart','dblclick']) document.addEventListener(t,e=>e.preventDefault());

/* ---- toolbars ---- */
const MODES={maths:'Maths',sculpt:'Sculpt',model:'Model',texture:'Texture',rig:'Rig',animate:'Animate',settings:'Settings'};
for(const [k,n] of Object.entries(MODES)){ const b=document.createElement('button'); b.textContent=n; b.dataset.mode=k; b.onclick=()=>setMode(k); $('modes').append(b); }
const S=E.state, sc=(t)=>()=>{ sculptTool=S.tool=t; };
// [label, action, isOn?]; null is a divider
// Glass is hard to judge while sculpting, so it can be shown solid for a while. View only.
const SOLID=['Solid glass',()=>O.solid=!O.solid,()=>O.solid,()=>!O.glassy];
const BARS={
  maths:()=>{ const opts=Mth.tool==='Handles'?[['Add dot',Mth.addDot,null,()=>!Mth.line.n],['Extend',Mth.extend,null,()=>!Mth.line.end],['Delete dot',Mth.dropDot,null,()=>Mth.line.n<3],null,['Numbers',()=>openShape(!shapeOpen),()=>shapeOpen,()=>!Mth.chosen],['Copy',Mth.copy,null,()=>!Mth.chosen],['Cut out',Mth.cut,()=>!!Mth.info()?.cut,()=>!Mth.chosen],['Delete shape',Mth.drop,null,()=>!Mth.chosen]]
      :Mth.tool==='Grab'?[]:Mth.tool!=='Area'?[['Invert',()=>Mth.invert=!Mth.invert,()=>Mth.invert]]:[['Eraser',Mth.area.erase,()=>Mth.area.erasing,()=>!Mth.area.info],['Add parts',()=>{ Mth.area.join(); if(Mth.area.joining) toast('Tap a body part to add it, or tap it again to leave it out. Then turn Add parts off to paint.'); },()=>Mth.area.joining,()=>!Mth.area.info],['Flip area',Mth.area.flip,()=>!!Mth.area.info?.flip,()=>!Mth.area.info],['Extrude',Mth.area.extrude,()=>!!Mth.area.info?.extrude,()=>!Mth.area.info],['Amount',()=>openShape(!shapeOpen),()=>shapeOpen]];
    const tool=n=>[n,()=>{ Mth.setTool(n); openShape(n==='Area'); ui(true); },()=>Mth.tool===n];
    return [['Done',mathsDone,null,()=>!Mth.edited],null,...Mth.TOOLS.filter(n=>n!=='Handles').map(tool),null,tool('Handles'),null,...opts,...(opts.length?[null]:[]),['Surface',()=>openSurf(!surfOpen),()=>surfOpen],['Solid glass',()=>{ O.solid=!O.solid; Mth.redress(); },()=>O.solid,()=>!Mth.glassy||Mth.tool==='Area'],['More',()=>openMore(!moreOpen),()=>moreOpen]]; },
  sculpt:()=>[...[['Clay','clay'],['Standard','standard'],['Smooth','smooth'],['Move','move'],['Move Topo','topo'],['SnakeHook','snake']].map(([n,t])=>[n,sc(t),()=>E.activeTool()===t]),null,
    ['Invert',()=>S.invert=!S.invert,()=>S.invert!==S.alt],['Mirror',()=>S.mirror=!S.mirror,()=>S.mirror,()=>['move','topo','snake'].includes(S.tool)],['Add detail',()=>S.dyntopo=!S.dyntopo,()=>S.dyntopo],SOLID],
  model:()=>[...['Select','Unselect','Extrude','Inset','Move','Rotate','Scale'].map(n=>[n,()=>M.st.tool=n.toLowerCase(),()=>M.st.tool===n.toLowerCase()]),null,
    ...['Free','X','Y','Z'].map(n=>[n,()=>M.st.axis=n.toLowerCase(),()=>M.st.axis===n.toLowerCase(),()=>['select','unselect','extrude','inset'].includes(M.st.tool)]),null,
    ['Whole side',()=>M.st.side=!M.st.side,()=>M.st.side],['Clear selection',M.clear,null,()=>!M.sel.size],['Grow',()=>M.ring(true),null,()=>!M.sel.size],['Shrink',()=>M.ring(false),null,()=>!M.sel.size],['Subdivide',M.sub],['Delete faces',M.del,null,()=>!M.sel.size],['Delete object',deleteObject,null,()=>!E.tris],['Mirror X',M.mirror],null,
    ...['Cube','Sphere','Cylinder','Cone','Torus'].map(n=>['+ '+n,()=>addShape(n)])],
  texture:()=>['color',...['#d8452e','#f0b429','#4d9f4b','#2f6fb7','#f4efe6','#2b2625'].map(c=>['swatch',c]),null,['Layers',()=>openLayers(!layersOpen),()=>layersOpen],['Surface',()=>openSurf(!surfOpen),()=>surfOpen],SOLID,['Eraser',()=>S.erase=!S.erase,()=>S.erase],['Pick colour',()=>picking=!picking,()=>picking],['Fill layer',fill],['Project photo',()=>$('fPhoto').click()],['Mirror',()=>S.mirror=!S.mirror,()=>S.mirror],['Add detail',()=>S.dyntopo=!S.dyntopo,()=>S.dyntopo]],
  rig:()=>[['Add joint',()=>R.setTool('add'),()=>R.st.tool==='add'],['Move joint',()=>R.setTool('move'),()=>R.st.tool==='move'],['Pose',()=>R.setTool('pose'),()=>R.st.tool==='pose'],['Twist',()=>R.setTool('twist'),()=>R.st.tool==='twist'],['Add spot',addSpot,()=>R.st.tool==='spot'],null,['Mirror',()=>R.st.mirror=!R.st.mirror,()=>R.st.mirror],['Name joint',nameJoint,null,()=>R.sel<0],['Copy to other side',R.copyAcross,null,()=>R.sel<0],null,['Delete joint',R.del,null,()=>R.sel<0],['Reset pose',restPose,null,()=>!R.joints.length],null,['Hide joints',()=>R.st.hide=!R.st.hide,()=>R.st.hide,()=>!R.joints.length],['Model poses',()=>openShapes(!shapesOpen),()=>shapesOpen],['Overlay',()=>openOver(!overOpen),()=>overOpen]],
  animate:()=>[...O.anims().map(a=>[a.name,()=>Anim.start(a.name),()=>Anim.name===a.name]),...(O.anims().length?[null]:[]),['Move along',()=>Anim.along=!Anim.along,()=>Anim.along,()=>!O.anims().some(a=>a.go)],...(Swing.able?[['Hair swings',()=>Swing.on=!Swing.on,()=>Swing.on]]:[]),['Floor grid',toggleGrid,()=>grid.visible],['Front view',()=>face(0)],['Side view',()=>face(1)]],
  shape:()=>[['Done',()=>endShape(true)],['Cancel',()=>endShape(false)],null,...[['Move','move'],['Smooth','smooth'],['Clay','clay'],['Standard','standard'],['Move Topo','topo']].map(([n,t])=>[n,sc(t),()=>E.activeTool()===t]),null,['Invert',()=>S.invert=!S.invert,()=>S.invert!==S.alt],['Mirror',()=>S.mirror=!S.mirror,()=>S.mirror,()=>['move','topo'].includes(S.tool)],null,['Overlay',()=>openOver(!overOpen),()=>overOpen],['Front view',()=>face(0)],['Side view',()=>face(1)]],
  settings:()=>[...LOOKS.map((n,i)=>[n,()=>setLook(i),()=>look===i]),null,['Floor grid',toggleGrid,()=>grid.visible],['Pop-in',()=>replay()],SOLID,['Chibi twin',toggleChibi,()=>Chibi.st.on],null,['Overlay',()=>openOver(!overOpen),()=>overOpen],['Front view',()=>face(0)],['Side view',()=>face(1)],null,
    ['Add reference',()=>$('fRef').click()],['References',()=>Refs.toggle(),()=>Refs.visible&&Refs.count>0,()=>!Refs.count],['Fade '+Refs.fade,()=>{ Refs.cycleFade(); ui(true); },null,()=>!Refs.count],['Pick reference',()=>{ Refs.pick(); ui(true); toast(Refs.picked<0?'No reference picked.':'Reference '+(Refs.picked+1)+' of '+Refs.count+' picked (shown solid). Tap again for the next one.'); },()=>Refs.picked>=0,()=>!Refs.count],['Delete reference',()=>{ refStep(()=>Refs.removeOne()); ui(true); toast('Reference deleted. Undo brings it back.'); },null,()=>Refs.picked<0],['Remove all references',()=>{ refStep(()=>Refs.clear()); ui(true); toast('References removed. Undo brings them back.'); },null,()=>!Refs.count]]};
// Rebuilding the bar must not move it: each mode keeps its own scroll position.
let items=[], barMode=''; const barAt={};
// For haptics.js: these switch on and off, every other lit button is a pick-one choice. Pickers give their own feedback.
const TOGGLES=['More','Add parts','Flip area','Amount','Move along','Hair swings','Numbers','Cut out','Solid glass','Surface','Hide joints','Model poses','Overlay','Layers','Eraser','Invert','Mirror','Add detail','Whole side','Pick colour','Floor grid','Chibi twin','References'], PICKERS=['Add reference','Project photo'];
function bar(){ const t=$('tools'); if(barMode) barAt[barMode]=t.scrollLeft; barMode=mode; t.replaceChildren(); items=[];
  for(const d of BARS[mode]()){
    if(!d){ t.append(document.createElement('hr')); continue; }
    if(d==='color'){ const i=document.createElement('input'); i.type='color'; i.setAttribute('aria-label','Paint colour'); i.value='#'+S.paint.getHexString(); i.oninput=()=>S.paint.set(i.value); t.append(i); continue; }
    const b=document.createElement('button');
    if(d[0]==='swatch'){ b.style.background=d[1]; b.setAttribute('aria-label','Paint '+d[1]); b.onclick=()=>{ S.paint.set(d[1]); ui(true); }; t.append(b); continue; }
    b.textContent=d[0]; if(d[2]&&!TOGGLES.includes(d[0])&&!(mode==='maths'&&d[0]==='Extrude')) b.dataset.choice=''; if(PICKERS.includes(d[0])) b.dataset.nohaptic=''; b.onclick=()=>{ d[1](); ui(); }; t.append(b); items.push([b,d]); } }
const SL=[{n:'Size',get:()=>Math.sqrt((S.radius-.02)/.98),set:v=>S.radius=.02+.98*v*v,txt:()=>S.radius.toFixed(2)},{n:'Strength',get:()=>S.intensity,set:v=>S.intensity=Math.max(.05,v),txt:()=>Math.round(S.intensity*100)+'%'},{n:'Detail',get:()=>(S.detail-1)/9,set:v=>S.detail=1+Math.round(v*9),txt:()=>S.detail},
  ...[['Head','head',1,3],['Body','body',.3,1],['Neck','neck',.2,.95]].map(([n,k,a,b])=>({n,chibi:true,get:()=>((Chibi.st[k]??a)-a)/(b-a),set:v=>Chibi.set(k,a+(b-a)*v),txt:()=>Math.round((Chibi.st[k]??a)*100)+'%'}))];
/* ---- size circle ---- how big the brush is, around the middle of the view (where a crosshair would
   be), at the distance of what is there. Quick in while Size changes, slow out after. */
let ringOff=0; const ringEl=$('sizeRing');
function sizeRing(on){ clearTimeout(ringOff); if(!on){ ringEl.classList.remove('on'); return; } const maths=mode==='maths', far=maths?Mth.depth():E.mesh.visible&&E.raycastMesh(innerWidth/2,innerHeight/2)?E.hit.t:0;
  const px=S.radius*(maths?Mth.wide:1)/((far||camera.position.distanceTo(target))*Math.tan(camera.fov*Math.PI/360))*innerHeight; ringEl.style.width=ringEl.style.height=px.toFixed(1)+'px'; ringEl.classList.add('on'); }
const ringBlink=()=>{ sizeRing(true); ringOff=setTimeout(()=>sizeRing(false),500); };   // for keys, which have no release to wait for
for(const s of SL){ const d=s.el=document.createElement('div'); d.className='sl'; d.tabIndex=0; d.setAttribute('role','slider'); d.setAttribute('aria-label',s.n); d.setAttribute('aria-valuemin',0); d.setAttribute('aria-valuemax',100); d.innerHTML=`<i></i><span>${s.n}</span><span></span>`;
  const put=v=>{ s.set(Math.min(1,Math.max(0,v))); ui(); }; let h=null;
  d.onpointerdown=e=>{ if(h) return; d.setPointerCapture(e.pointerId); h={id:e.pointerId,y:e.clientY,v:s.get()}; if(s.n==='Size') sizeRing(true); };   // relative drag: touching never jumps the value
  d.onpointermove=e=>{ if(h?.id===e.pointerId) { put(h.v+(h.y-e.clientY)/d.clientHeight); if(s.n==='Size') sizeRing(true); } }; d.onpointerup=d.onpointercancel=e=>{ if(h?.id===e.pointerId){ h=null; if(s.n==='Size') sizeRing(false); } };
  d.onkeydown=e=>{ const k={ArrowUp:.05,ArrowRight:.05,ArrowDown:-.05,ArrowLeft:-.05}[e.key]; if(k){ e.preventDefault(); const st=s.n==='Detail'?Math.sign(k)/9:k; put(s.get()+st); if(s.n==='Size') ringBlink(); } }; $('sliders').append(d); }
/* ---- what shows, in Maths ---- the right edge: how strongly the shapes and the skin show, and two views.
   Drag a slider, or tap it to hide that one (the other then shows in full) and tap again for both. */
const SHOW=[['Shapes','shapes'],['Skin','skin']].map(([n,k])=>{ const d=document.createElement('div'); d.className='sl'; d.tabIndex=0; d.setAttribute('role','slider'); d.setAttribute('aria-label','How much the '+n.toLowerCase()+' show'+(k==='skin'?'s':'')); d.setAttribute('aria-valuemin',0); d.setAttribute('aria-valuemax',100); d.innerHTML=`<i></i><span>${n}</span><span></span>`; let h=null;
  const off=()=>{ if(Mth.tool!=='Area') return false; toast('Area paints on the skin, so it shows only that.'); return true; };
  d.onpointerdown=e=>{ if(h) return; d.setPointerCapture(e.pointerId); h={id:e.pointerId,y:e.clientY,v:Mth.seen()[k],moved:false}; };
  d.onpointermove=e=>{ if(h?.id!==e.pointerId||Mth.tool==='Area') return; const y=h.y-e.clientY; if(!h.moved&&Math.abs(y)<6) return; if(!h.moved){ h.moved=true; h.y=e.clientY; return; } Mth.setShow(k,Math.max(0,h.v+y/d.clientHeight)); ui(); };
  d.onpointerup=()=>{ const t=h; h=null; if(t&&!t.moved&&!off()){ Mth.tapShow(k); ui(); } }; d.onpointercancel=()=>{ h=null; };
  d.onkeydown=e=>{ const s={ArrowUp:.05,ArrowRight:.05,ArrowDown:-.05,ArrowLeft:-.05}[e.key]; if(!s&&e.key!=='Enter'&&e.key!==' ') return; e.preventDefault(); if(off()) return; if(s) Mth.setShow(k,Math.max(0,Mth.seen()[k]+s+(s>0?1e-6:-1e-6))); else Mth.tapShow(k); ui(); }; $('show').append(d); return [d,k]; });
$('show').append(...[['Front',0],['Side',1]].map(([n,k])=>{ const b=document.createElement('button'); b.textContent=n; b.setAttribute('aria-label',n+' view'); b.onclick=()=>face(k); return b; }));
function showPanel(){ $('show').hidden=mode!=='maths'; if(mode!=='maths') return; $('show').classList.toggle('tight',shapeOpen||surfOpen||moreOpen); const v=Mth.seen(); for(const [d,k] of SHOW){ const p=Math.round(v[k]*100); d.children[0].style.height=p+'%'; d.children[2].textContent=p?p+'%':'Off'; d.setAttribute('aria-valuenow',p); d.setAttribute('aria-disabled',Mth.tool==='Area'); } }
let shown='';
function ui(force){ const built=shown!==mode||force===true; if(built){ shown=mode; bar(); }
  for(const [b,d] of items){ if(d[2]) b.setAttribute('aria-pressed',!!d[2]()); b.disabled=!!d[3]?.(); }
  if(built) $('tools').scrollLeft=barAt[mode]||0;   // after the pressed styles: bold labels change the bar's width
  for(const b of $('modes').children) b.dataset.mode===mode?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');
  const picksFaces=mode==='model'&&M.selecting(); const shapes=mode==='settings'&&Chibi.st.on; const maths=mode==='maths'; $('sliders').hidden=!brush()&&!picksFaces&&!shapes&&(!maths||Mth.tool==='Handles'); for(const s of SL){ s.el.hidden=!!s.chibi!==shapes||picksFaces&&s.n!=='Size'||maths&&!(s.n==='Size'||s.n==='Strength'&&Mth.tool!=='Grab')||mode==='shape'&&s.n==='Detail'; const v=Math.round(s.get()*100); s.el.children[0].style.height=v+'%'; s.el.children[2].textContent=s.txt(); s.el.setAttribute('aria-valuenow',v); }
  const flat=mode==='model'||E.tris<400; if(E.mesh.material.flatShading!==flat){ E.mesh.material.flatShading=flat; E.mesh.material.needsUpdate=true; }   // smooth normals smear across hard low-poly edges
  $('undo').disabled=!canUndo(); $('redo').disabled=!canUndo(true); $('orbit').setAttribute('aria-pressed',orbitLock);
  $('stats').textContent=(mode==='rig'&&R.selected?R.selected.name+' \u00b7 ':'')+(mode==='maths'?Mth.count+' shapes':O.total().toLocaleString()+' tris'); panel(); layersPanel(); shapesPanel(); overPanel(); surfPanel(); spotPanel(); if(mode==='animate'){ Anim.label(); $('anim').style.bottom=$('dock').offsetHeight+'px'; } shapePanel(); morePanel(); showPanel(); for(const b of ['galBtn','menuBtn','objBtn']) $(b).hidden=mode==='shape'||mode==='maths'&&b!=='galBtn'; $('modes').hidden=mode==='shape'; }
$('undo').onclick=()=>undo(); $('redo').onclick=()=>undo(true); $('orbit').onclick=()=>{ orbitLock=!orbitLock; ui(); };
addEventListener('keydown',e=>{ if(Change.on){ if(e.key==='Escape') Change.close(); else if(e.key===' '&&!['BUTTON','INPUT'].includes(e.target.tagName)){ e.preventDefault(); Change.play(); } return; } if(Play.on){ if(e.key==='Escape') Play.stop(); else if(e.key===' '&&!Play.auto&&e.target.tagName!=='BUTTON'){ e.preventDefault(); Play.play(); } return; } if(Proj.open){ if(e.key==='Escape') Proj.escape(); return; } if(!$('ask').hidden){ if(e.key==='Escape') askDone(); return; } if(['INPUT','SELECT'].includes(e.target.tagName)) return; if(mode==='animate'&&Anim.on&&(e.key==='Escape'||e.key===' '&&e.target.tagName!=='BUTTON')){ e.preventDefault(); e.key===' '?Anim.play():Anim.stop(); return; } const k=e.key.toLowerCase(), mod=e.ctrlKey||e.metaKey;
  if(k==='escape'){ sheet(false); if(panelOpen) openPanel(false); } if(!$('sheet').hidden) return;
  if(mod){ if(k==='z'){ e.preventDefault(); undo(e.shiftKey); } if(k==='y'){ e.preventDefault(); undo(true); } return; }
  if(k==='shift'&&(mode==='sculpt'||mode==='shape')) S.shift=true; if(k==='alt'){ S.alt=true; e.preventDefault(); } if(k===']'||k==='['){ E.setRadius(k===']'?S.radius*1.15:S.radius/1.15); if(!$('sliders').hidden) ringBlink(); }
  if('123456'.includes(k)&&mode!=='shape') setMode(Object.keys(MODES).filter(m=>m!=='maths')[k-1]); if(k==='f') home(); if(k==='w') setLook((look+1)%3);
  const t={m:'move',t:'topo',h:'snake',d:'standard',c:'clay',s:'smooth'}[k]; if(t&&(mode==='sculpt'||mode==='shape'&&t!=='snake')) sc(t)(); ui(); });
addEventListener('keyup',e=>{ if(e.key==='Shift') S.shift=false; if(e.key==='Alt') S.alt=false; ui(); }); addEventListener('blur',()=>{ S.shift=S.alt=false; ui(); });

/* ---- texture actions ---- */
function liveVerts(){ const s=new Set(); for(let f=0;f<E.nF;f++) if(E.alive[f]) for(let k=0;k<3;k++) s.add(E.idx[f*3+k]); return Int32Array.from(s); }
function recolour(fn){ const v=liveVerts(); E.recordBegin(); E.record(v,v.length); for(const i of v) fn(i); E.markDirty(v,v.length); E.flushGPU(); E.recordEnd(); }
function fill(){ recolour(i=>E.paintVert(i,S.paint,1,S.erase)); }   // the whole active layer
// Paint a photo onto what the camera sees, centred on screen and fitted to its width.
$('fPhoto').onchange=async e=>{ const f=e.target.files[0]; e.target.value=''; if(!f) return;
  const u=URL.createObjectURL(f); try{ const im=new Image(); im.src=u; await im.decode(); const k=Math.min(1,1024/Math.max(im.width,im.height)), w=Math.max(1,im.width*k|0),h=Math.max(1,im.height*k|0),c=document.createElement('canvas'); c.width=w;c.height=h; const g=c.getContext('2d'); g.drawImage(im,0,0,w,h); const px=g.getImageData(0,0,w,h).data;
    const fit=Math.min(innerWidth/w,innerHeight/h), p=new THREE.Vector3(), q=new THREE.Vector3(), cl=new THREE.Color(); let n=0;
    recolour(i=>{ p.fromArray(E.pos,i*3); const dist=p.distanceTo(camera.position); q.copy(p).project(camera); const sx=(q.x+1)/2*innerWidth, sy=(1-q.y)/2*innerHeight, ix=((sx-innerWidth/2)/fit+w/2)|0, iy=((sy-innerHeight/2)/fit+h/2)|0;
      if(q.z>1||ix<0||iy<0||ix>=w||iy>=h) return; if(E.raycastMesh(sx,sy)&&E.hit.t<dist-.01) return; q.copy(camera.position).sub(p); if(q.x*E.nrm[i*3]+q.y*E.nrm[i*3+1]+q.z*E.nrm[i*3+2]<=0) return;
      const o=(iy*w+ix)*4; if(px[o+3]<128) return; E.paintVert(i,cl.setRGB(px[o]/255,px[o+1]/255,px[o+2]/255,THREE.SRGBColorSpace),1,false); n++; });
    toast(n?'Photo painted on. For a sharper copy, undo, subdivide in Model, then project again.':'The photo missed the model.'); }catch(err){ console.error(err); toast("Couldn't read that image."); } finally{ URL.revokeObjectURL(u); } };

/* ---- files ---- */
function sheet(v){ $('sheet').hidden=!v; } $('menuBtn').onclick=()=>{ sheet(true); showExamples(); }; $('sheet').onclick=e=>{ if(e.target===$('sheet')) sheet(false); };
// Model > Delete object: the separate piece with selected faces, or the whole active object.
// No confirmation: one Undo brings it back.
function deleteObject(){ if(!O.current) return toast('Nothing to delete.'); const s=M.pieces(); if(s.size<E.tris){ M.remove(s); toast('Deleted that piece.'); } else { const n=O.current.name; O.remove(); toast('Deleted '+n+'. Tap Undo to bring it back.'); } changed(); }
const needMesh=fn=>()=>{ const s=O.saveList(), v=s.objects.filter(o=>o.visible); if(!v.length) throw Error('There is nothing to export yet.'); return fn(v,s); };
function addShape(n){ tryDo(async()=>{ O.addShape(shape(n.toLowerCase(),E.BASE),n); fitAll(); }); }
// After adding something: pan and zoom so every object is on screen. Keeps the angle.
function fitAll(){ const b=O.bounds().union(Chibi.box()); if(b.isEmpty()) return; const s=b.getBoundingSphere(new THREE.Sphere()); target.copy(s.center); sph.radius=s.radius/Math.sin(camera.fov*Math.PI/360)/Math.min(1,camera.aspect)*1.12; target.y-=panelOpen?s.radius*.5:0; placeCam(); }
const SHAPE_NAMES=['Sphere','Cube','Cylinder','Cone','Torus','Plane'];

// One-line question in a small dialog near the top, clear of the phone keyboard.
let asked=null;
function ask(title,value,fn){ asked=fn; $('askTitle').textContent=title; $('ask').hidden=false; const i=$('askText'); i.value=value; i.focus(); i.select(); }
function askDone(){ asked=null; $('ask').hidden=true; ui(); }
$('askForm').onsubmit=e=>{ e.preventDefault(); const f=asked; f?.($('askText').value); askDone(); }; $('askCancel').onclick=askDone; $('ask').onclick=e=>{ if(e.target===$('ask')) askDone(); };
function nameJoint(){ ask(R.selected.m&&R.joints.some(j=>j.id===R.selected.m)?'Name this joint and its other side':'Name this joint',R.selected.name,R.rename); }

/* ---- objects panel ---- sits above the dock so the model stays in view. Tap a row to edit
   that object; the active row shows Rename, Duplicate and Delete. */
let panelOpen=false, renaming=false, panelSig='';
function openPanel(v){ if(v) shut('objects'); panelOpen=v; renaming=false; panelSig=''; $('objects').hidden=!v; $('objBtn').setAttribute('aria-pressed',v); ui(); }
$('objBtn').onclick=()=>openPanel(!panelOpen); $('objClose').onclick=()=>openPanel(false); $('objImport').onclick=()=>$('fImport').click();
for(const n of SHAPE_NAMES){ const b=document.createElement('button'); b.textContent='+ '+n; b.onclick=()=>addShape(n); $('objAdd').append(b); }
function panel(){ if(!panelOpen) return; $('objects').style.bottom=$('dock').offsetHeight+'px';
  const sig=JSON.stringify([renaming,O.active,O.characters.map(c=>[c.id,c.name]),R.joints.map(j=>[j.id,j.name]),O.list.map(o=>[o.id,o.name,O.trisOf(o),o.ch,o.follow])]); if(sig===panelSig) return; panelSig=sig;
  const box=$('objList'), at=box.scrollTop; let field=null; box.replaceChildren(); if(!O.list.length) box.textContent='No objects yet. Add one above.';
  const btn=(t,fn,label)=>{ const b=document.createElement('button'); b.textContent=t; b.onclick=fn; if(label) b.setAttribute('aria-label',label); return b; };
  // A labelled native picker: options are [value, text].
  const picker=(label,opts,val,fn)=>{ const l=document.createElement('label'), s=document.createElement('select'); l.className='pickr'; l.append(label,s); for(const [v,t] of opts) s.add(new Option(t,v,false,String(v)===String(val))); s.onchange=()=>{ fn(s.value); ui(); }; return l; };
  for(const c of O.characters){ const h=document.createElement('div'); h.className='chr'; const t=document.createElement('h3'); t.textContent=c.name; h.append(t,btn('Rename',()=>ask('Name this character',c.name,v=>O.renameCharacter(c.id,v)),'Rename character '+c.name),...(O.popOf(c)?[btn('Pop-in',()=>replay(c),'Play the pop-in of '+c.name)]:[])); box.append(h);
  for(const o of O.list){ if(o.ch!==c.id) continue; const on=o.id===O.active, r=document.createElement('div'); r.className='obj'+(on?' on':'');
    if(on&&renaming){ const f=document.createElement('form'), i=document.createElement('input'); i.value=o.name; i.maxLength=40; i.enterKeyHint='done'; i.setAttribute('aria-label','Object name'); let done=false;
      const end=save=>{ if(done) return; done=true; renaming=false; if(save) O.rename(i.value); ui(); }; f.onsubmit=e=>{ e.preventDefault(); end(true); }; i.onblur=()=>end(true); i.onkeydown=e=>{ if(e.key==='Escape') end(false); }; f.append(i); r.append(f); box.append(r); field=i; continue; }
    const b=btn('',()=>{ O.activate(o.id); ui(); }); b.className='name'; b.dataset.choice=''; b.setAttribute('aria-pressed',on); const s=document.createElement('span'), t=document.createElement('small'); s.textContent=o.name; t.textContent=O.trisOf(o).toLocaleString(); b.append(s,t); r.append(b);
    if(on){ const a=document.createElement('div'); a.className='acts'; a.append(btn('Rename',()=>{ renaming=true; ui(); }),btn('Surface',()=>openSurf(true),'Surface of '+o.name),btn('Duplicate',()=>tryDo(async()=>{ O.duplicate(); fitAll(); })),btn('Delete',()=>{ const n=o.name; O.remove(); toast('Deleted '+n+'. Tap Undo to bring it back.'); })); r.append(a);
      const alone=O.list.filter(q=>q.ch===o.ch).length===1; r.append(picker('Character',[...O.characters.map(q=>[q.id,q.name]),...(alone?[]:[[0,'New character']])],o.ch,v=>O.setCharacter(+v)));
      if(R.joints.length) r.append(picker('Follows',[...(o.skin?[['auto','Weights set by hand'],['near','Nearest bones']]:[['auto','Nearest bones']]),...R.joints.map(j=>[j.id,'Only '+j.name]),['none','Nothing']],R.joints.some(j=>j.id===o.follow)||o.follow==='none'||o.skin&&o.follow==='near'?o.follow:'auto',v=>O.setFollow(['auto','near','none'].includes(v)?v:+v))); }
    box.append(r); } }
  box.scrollTop=at; if(field){ field.focus(); field.select(); }
}
/* ---- paint layers panel (Texture mode) ---- top layer first, like Procreate. Tap a row to
   paint on it; Show/Hide on every row; the active row has opacity and its actions. Hidden
   layers are left out of exports. */
let layersOpen=false, lRenaming=false, layerSig='';
function openLayers(v){ if(v) shut('layers'); layersOpen=v; lRenaming=false; layerSig=''; $('layers').hidden=!v; ui(); }
$('layClose').onclick=()=>openLayers(false);
const layerDo=fn=>{ const e=fn(); if(e) toast(e); layerSig=''; ui(); };
$('layAdd').onclick=()=>{ if(!E.tris) return toast('Add or pick an object to paint first.'); layerDo(()=>E.layers.add()); };
function layersPanel(){ if(!layersOpen) return; $('layers').style.bottom=$('dock').offsetHeight+'px';
  const Ls=E.layers, list=Ls.list, act=Ls.active, sig=JSON.stringify([lRenaming,act,O.active,E.tris>0,list.map(l=>[l.name,l.visible])]); if(sig===layerSig) return; layerSig=sig;   // not opacity: the slider must survive its own updates
  const box=$('layList'), at=box.scrollTop; let field=null; box.replaceChildren(); $('layAdd').disabled=!E.tris||list.length>=Ls.MAX;
  if(!E.tris){ box.textContent='Add or pick an object to paint.'; return; }
  const btn=(t,fn,label,off)=>{ const b=document.createElement('button'); b.textContent=t; b.onclick=fn; if(label) b.setAttribute('aria-label',label); b.disabled=!!off; return b; };
  for(let i=list.length-1;i>=0;i--){ const L=list[i], on=i===act, r=document.createElement('div'); r.className='obj lay'+(on?' on':'')+(L.visible?'':' off');
    if(on&&lRenaming){ const f=document.createElement('form'), inp=document.createElement('input'); inp.value=L.name; inp.maxLength=40; inp.enterKeyHint='done'; inp.setAttribute('aria-label','Layer name'); let done=false;
      const end=save=>{ if(done) return; done=true; lRenaming=false; if(save) E.layers.rename(i,inp.value); layerSig=''; ui(); }; f.onsubmit=e=>{ e.preventDefault(); end(true); }; inp.onblur=()=>end(true); inp.onkeydown=e=>{ if(e.key==='Escape') end(false); };
      f.append(inp); r.append(f); box.append(r); field=inp; continue; }
    const row=document.createElement('div'); row.className='lrow';
    const nb=btn('',()=>{ E.layers.setActive(i); ui(); }); nb.className='name'; nb.dataset.choice=''; nb.setAttribute('aria-pressed',on); const s=document.createElement('span'), t=document.createElement('small'); s.textContent=L.name; t.textContent=i===0?'bottom':''; nb.append(s,t);
    const eye=btn(L.visible?'Hide':'Show',()=>{ E.layers.setVisible(i,!L.visible); ui(); },(L.visible?'Hide ':'Show ')+L.name); eye.className='eye'; row.append(nb,eye); r.append(row);
    if(on){ const op=document.createElement('label'); op.className='op'; const rg=document.createElement('input'), v=document.createElement('span'); rg.type='range'; rg.min=0; rg.max=100; rg.value=Math.round(L.opacity*100); v.textContent=rg.value+'%';
      let from=null; rg.onchange=()=>{ if(from) E.layers.pushSettings(from); from=null; }; rg.oninput=()=>{ from||=E.layers.list; v.textContent=rg.value+'%'; E.layers.setOpacity(i,rg.value/100); }; op.append('Opacity',rg,v); r.append(op);
      const a=document.createElement('div'); a.className='acts'; const n=list.length;
      a.append(btn('Rename',()=>{ lRenaming=true; layerSig=''; ui(); }),btn('Move up',()=>layerDo(()=>E.layers.move(i,1)),null,i<1||i>=n-1),btn('Move down',()=>layerDo(()=>E.layers.move(i,-1)),null,i<=1),
        btn('Merge down',()=>layerDo(()=>E.layers.mergeDown(i)),null,i<1),btn('Clear',()=>layerDo(()=>E.layers.clear(i))),btn('Delete',()=>layerDo(()=>E.layers.remove(i)),null,i<1));
      r.append(a); }
    box.append(r); }
  box.scrollTop=at; if(field){ field.focus(); field.select(); }
}
// Only one panel is open at a time.
function shut(but){ if(but!=='objects'&&panelOpen) openPanel(false); if(but!=='layers'&&layersOpen) openLayers(false); if(but!=='shapes'&&shapesOpen) openShapes(false); if(but!=='over'&&overOpen) openOver(false); if(but!=='surface'&&surfOpen) openSurf(false); if(but!=='spot'&&Spot.key) Spot.leave(); if(but!=='shape'&&shapeOpen) openShape(false); if(but!=='more'&&moreOpen) openMore(false); }
/* ---- more ---- what Maths needs only now and then */
let moreOpen=false; function openMore(v){ if(v) shut('more'); moreOpen=v; $('more').hidden=!v; ui(); }
const morePanel=()=>{ if(!moreOpen) return; $('more').style.bottom=$('dock').offsetHeight+'px'; $('moOver').disabled=!Mth.edited; };
$('mrClose').onclick=()=>openMore(false); $('moExport').onclick=()=>exportMaths();
$('moOver').onclick=()=>{ Mth.startOver(); toast('Back to the shapes it was built from. Undo brings your changes back.'); ui(); };
const mk=(t,fn,label,off)=>{ const b=document.createElement('button'); b.textContent=t; b.onclick=fn; if(label) b.setAttribute('aria-label',label); b.disabled=!!off; return b; };
const say=(t,cls)=>{ const p=document.createElement('p'); p.textContent=t; if(cls) p.className=cls; return p; };
function slide(label,v,fn,done){ const l=document.createElement('label'), r=document.createElement('input'), o=document.createElement('span'); l.className='op'; r.type='range'; r.min=0; r.max=100; r.value=Math.round(v*100); r.setAttribute('aria-label',label); o.textContent=r.value+'%'; r.oninput=()=>{ o.textContent=r.value+'%'; fn(r.value/100); }; if(done) r.onchange=done; l.append(r,o); return l; }

/* ---- surface panel ---- how see-through, shiny and metallic the active object is */
let surfOpen=false, surfSig='', surfFrom=null;
function openSurf(v){ if(v){ if(!surfAt()) return toast('Pick an object first.'); shut('surface'); } surfOpen=v; surfSig=''; surfFrom=null; $('surf').hidden=!v; ui(); lift(v); }
// On a phone the panel covers the lower half, so the model moves up while it is open.
let lifted=null; function lift(v,id='surf'){ if(lifted){ target.sub(lifted); lifted=null; } if(v&&innerWidth<760){ const at=target.clone(); pan(0,-$(id).offsetHeight/2); lifted=target.clone().sub(at); } placeCam(); }
$('suClose').onclick=()=>openSurf(false);
// One slider row: label, value and a reset arrow on top, the slider alone below.
// max, unit, scale: percent unless told otherwise. id keeps rows of different panels apart.
function row(label,v,min,def,fn,done,{max=1,unit='%',scale=100,id='su'}={}){ const d=document.createElement('div'), l=document.createElement('label'), o=document.createElement('span'), r=document.createElement('input'), b=document.createElement('button'), pc=x=>Math.round(x*scale); d.className='srow'; l.textContent=label; l.htmlFor=r.id=id+label; o.className='val';
  r.type='range'; r.min=pc(min); r.max=pc(max); b.className='rs'; b.textContent='\u21ba'; b.title='Reset to default ('+pc(def)+unit+')'; b.setAttribute('aria-label','Reset '+label+' to default');
  const mark=()=>{ o.textContent=r.value+unit; const c=+r.value!==pc(def); d.classList.toggle('changed',c); b.setAttribute('aria-disabled',!c); if(c) delete b.dataset.nohaptic; else b.dataset.nohaptic=''; };
  r.oninput=()=>{ mark(); fn(r.value/scale); }; r.onchange=done; b.onclick=()=>{ if(!d.classList.contains('changed')) return; r.value=pc(def); r.oninput(); done(); }; d.put=x=>{ r.value=pc(x); mark(); }; d.put(v); d.append(l,o,b,r); return d; }
const sameFinish=(a,b)=>JSON.stringify(cleanFinish(a))===JSON.stringify(cleanFinish(b));
let surfRows=null;
// What the Surface panel changes: the object being edited, or in Maths the part last touched.
const surfAt=()=>mode==='maths'?Mth.surface:O.current&&{id:O.current.id,name:O.current.name,finish:O.current.finish,set:O.setFinish,push:O.pushFinish};
function surfPanel(){ if(!surfOpen) return; if(!surfAt()) return openSurf(false); $('surf').style.bottom=$('dock').offsetHeight+'px'; const o=surfAt(), f=o.finish||PLAIN, sig=JSON.stringify([o.id,o.name,f]); if(sig===surfSig) return; const same=surfRows?.id===o.id; surfSig=sig;
  $('suTitle').textContent='Surface: '+o.name; const sets=$('suSets'); if(!sets.children.length) for(const [n,p] of Object.entries(PRESETS)){ const b=mk(n,()=>{ const o=surfAt(), from=o.finish; o.set(p); o.push(from); ui(); }); b.dataset.choice=''; b.preset=p; sets.append(b); }
  for(const b of sets.children) b.setAttribute('aria-pressed',sameFinish(b.preset,o.finish));
  if(!same){ const set=k=>v=>{ const o=surfAt(); if(!surfFrom) surfFrom={f:o.finish}; o.set({...PLAIN,...o.finish,[k]:v}); ui(); }, done=()=>{ if(surfFrom) surfAt().push(surfFrom.f); surfFrom=null; ui(); };
    surfRows={id:o.id,opacity:row('Opacity',f.opacity,MIN_OPACITY,PLAIN.opacity,set('opacity'),done),shine:row('Shine',f.shine,0,PLAIN.shine,set('shine'),done),metal:row('Metal',f.metal,0,PLAIN.metal,set('metal'),done)}; $('suRows').replaceChildren(surfRows.opacity,surfRows.shine,surfRows.metal); }
  else for(const k of ['opacity','shine','metal']) surfRows[k].put(f[k]);
  $('suNote').textContent=mode==='maths'?'Applies to the part you touched last. Tap another part to change that one.':seeThrough(o.finish)?'See-through: double-tap picks what is behind it. Pick this one from Objects. OBJ files can\'t keep surfaces; GLB and saved projects do.':'Applies to the whole object. Lower Opacity to see through it.'; }

/* ---- shape panel (Maths mode, Handles) ---- the chosen shape by numbers. Sizes are compared with
   how the shape was when it was picked. */
let shapeOpen=false, shpId='', shpRows=null;
function openShape(v){ if(v===shapeOpen) return; if(v) shut('shape'); shapeOpen=v; $('shape').hidden=!v; shpId=''; ui(); lift(v,'shape'); }
$('shClose').onclick=()=>openShape(false);
// With Area the same panel holds the chosen area's sliders. Always the same height, so the view, moved
// clear of it when it opens, doesn't have to move again in the middle of a stroke.
function areaRows(){ const q=Mth.area.info; $('shape').style.bottom=$('dock').offsetHeight+'px'; $('shTitle').textContent=q?(q.of>1?`Area ${q.n} of ${q.of} on ${q.part}`:'Area on '+q.part):'Paint a spot to change'; const id='area'+(q?q.id:'')+'/'+Mth.area.count;
  if(id!==shpId){ shpId=id; const done=()=>{ Mth.done(); ui(); }, two=document.createElement('div'), acts=document.createElement('div'), go=fn=>()=>{ fn(); ui(); }; two.className='two'; acts.className='acts';
    two.append(row('Amount',q?q.amount:0,-1,0,v=>Mth.area.tune('amount',v),done,{id:'ar'}),row('Soft edge',q?q.soft:.6,0,.6,v=>Mth.area.tune('soft',v),done,{id:'ar'})); if(!q) for(const e of two.querySelectorAll('input,button')) e.disabled=true;
    acts.append(mk('New area',go(()=>{ Mth.area.fresh(); toast('Paint the new area.'); }),'',!q),mk('Next area',go(Mth.area.next),'',Mth.area.count<(q?2:1)),mk('Delete area',go(Mth.area.drop),'',!q)); $('shRows').replaceChildren(two,acts); return; }
  if(q&&!Mth.state.stroke){ const [a,b]=$('shRows').firstChild.children; a.put(q.amount); b.put(q.soft); } }
$('shErase').onclick=()=>{ Mth.area.erase(); ui(); };
function shapePanel(){ if(!shapeOpen) return; { const a=mode==='maths'&&Mth.tool==='Area', b=$('shErase'); b.hidden=!a; b.disabled=!Mth.area.info; b.setAttribute('aria-pressed',Mth.area.erasing); } if(mode==='maths'&&Mth.tool==='Area') return areaRows(); const q=Mth.info(); if(!q) return openShape(false); $('shape').style.bottom=$('dock').offsetHeight+'px'; const kind={sphere:'Ball',ellipsoid:'Ball',box:'Box',capsule:'Limb',tube:'Tube'}[q.type]; $('shTitle').textContent=kind+' in '+q.part+(q.cut?' (cut out)':'');
  if(q.id+q.ball!==shpId){ shpId=q.id+q.ball; const z=q.size, R=q.R, base=Math.max(q.thin,1e-6), done=()=>{ Mth.done(); ui(); }, o={id:'sh',max:3}, deg={id:'sh',max:180,unit:'\u00b0',scale:1}, size=k=>v=>Mth.tune('size',Mth.info().size.map((x,i)=>i===k?z[k]*v:x)), turn=k=>v=>Mth.tune('turn',Mth.info().turn.map((x,i)=>i===k?v:x));
    const soft=row('Softness',Math.min(2,q.blend/base),0,Math.min(2,q.blend/base),v=>Mth.tune('soft',v*base),done,{id:'sh',max:2}); shpRows=z?{Width:q=>q.size[0]/z[0],Height:q=>q.size[1]/z[1],Depth:q=>q.size[2]/z[2],Tilt:q=>q.turn[0],Turn:q=>q.turn[1],Lean:q=>q.turn[2]}:{Thickness:q=>q.R[0]/R[0]}; shpRows.Softness=q=>q.blend/base;
    const l=z?[...['Width','Height','Depth'].map((n,k)=>row(n,1,.2,1,size(k),done,o)),...['Tilt','Turn','Lean'].map((n,k)=>row(n,q.turn[k],-180,0,turn(k),done,deg)),soft]:[row('Thickness',1,.2,1,v=>Mth.tune('thick',(r,k)=>R[k]*v),done,o),soft]; $('shRows').replaceChildren(...l); return; }
  if(!Mth.state.stroke) for(const d of $('shRows').children){ const f=shpRows[d.querySelector('label').textContent]; if(f) d.put(f(q)); } }

/* ---- growing spots (Rig mode) ---- see spot-tool.js. The panel is there while a spot is picked. */
function addSpot(){ if(R.st.tool==='spot') return; if(R.joints.length<2) return toast('Spots grow as a joint bends. Add at least two joints first.'); shut('spot'); R.setTool('spot'); toast(Spot.choices().length?'Tap the skin to add a spot, or drag for a longer one. Tap a spot to change it.':'Bend a joint first, with Pose or Model poses. Then come back and tap the skin.'); }
$('spClose').onclick=()=>{ Spot.leave(); ui(); }; $('spDelete').onclick=()=>{ const n=Spot.remove(); if(n) toast((n>1?'Deleted the spot and its twin.':'Deleted the spot.')+' Tap Undo to bring it back.'); ui(); };
const SP0=.006, SPX=15, spIn=v=>Math.min(1,Math.max(0,Math.log(v/SP0)/Math.log(SPX))), spOut=k=>SP0*SPX**k; let spotSig='', spotUI=null;
function spotPanel(){ if(!spotting()&&Spot.key) Spot.leave(); const s=spotting()&&Spot.spot; if(!s){ $('spot').hidden=true; spotUI=null; spotSig=''; return; } if($('spot').hidden){ shut('spot'); $('spot').hidden=false; } $('spot').style.bottom=$('dock').offsetHeight+'px';
  const opts=Spot.choices(), is=Spot.follows(), sig=JSON.stringify([s,opts.map(o=>o.name),is]); if(sig===spotSig) return; spotSig=sig; const c=new THREE.Color().setRGB(...s.c);
  if(spotUI?.key!==Spot.key){ const col=document.createElement('label'), i=document.createElement('input'), fl=document.createElement('label'), sl=document.createElement('select'), note=say('','note'); i.type='color'; col.className='pickr'; col.append('Colour',i); i.oninput=()=>{ const q=new THREE.Color(i.value); Spot.setColor([q.r,q.g,q.b]); ui(); }; i.onchange=()=>{ Spot.done(); ui(); };
    fl.className='pickr'; fl.append('Grows with',sl); sl.onchange=()=>{ const o=Spot.choices().find(o=>o.name===sl.value); if(o) Spot.setJoint(o); ui(); };
    const z=row('Size',spIn(Spot.size),0,spIn(.022),v=>{ Spot.setSize(spOut(v)); ui(); },()=>{ Spot.done(); ui(); }); const ed=document.createElement('label'), e=document.createElement('select'); ed.className='pickr'; ed.append('Edge',e); e.append(new Option('Painted'),new Option('Smooth')); e.onchange=()=>{ Spot.setPainted(e.value==='Painted'); ui(); }; spotUI={key:Spot.key,i,sl,note,z,e}; $('spBody').replaceChildren(z,col,ed,fl,note); }
  const u=spotUI; u.i.value='#'+c.getHexString(); if(document.activeElement!==u.z.querySelector('input')) u.z.put(spIn(Spot.size)); u.e.value=Spot.painted?'Painted':'Smooth'; const names=opts.map(o=>o.name); u.sl.replaceChildren(...[...(names.includes(is)?[]:[is]),...names].map(n=>new Option(n,n,false,n===is))); u.sl.value=is;
  u.note.textContent=`Gone when ${is.replace(', both sides',' (both sides)')} is straight. Only bent joints are listed.`+(R.st.mirror?' Mirror is on, so its twin changes too.':''); }

/* ---- shapes panel (Rig mode) ---- sliders for expressions, and automatic fixes that come in
   as a joint turns. Sculpt opens the picked object in its pose; Done keeps the difference. */
let shapesOpen=false, shapeSel=0, shapeSig='', poseSel='';
const savePose=face=>{ if(O.current) ask(face?'Name this expression':'Name this pose',face?'Cheeky':'Sitting',v=>tryDo(()=>{ poseSel=O.addPose(v,face); toast('Saved '+poseSel+'. Tap its button to come back to it.'); ui(); })); };
// Reset pose on the toolbar and T-pose in the panel are both this.
const restPose=()=>{ poseSel=''; O.restPose(); ui(); };
function openShapes(v){ if(v){ if(R.joints.length<2) return toast('Poses go with a skeleton. Add at least two joints first.'); shut('shapes'); if(!['pose','twist'].includes(R.st.tool)) R.setTool('pose'); } shapesOpen=v; shapeSig=''; $('morphs').hidden=!v; ui(); }
$('moClose').onclick=()=>openShapes(false);
$('moAdd').onclick=()=>{ if(!O.current) return toast('Pick an object first.'); ask('Name this slider','Smile',v=>tryDo(()=>beginShape(O.addShapeKey(v)))); };
const autoOf=()=>{ const j=R.turnedJoint(turned); return j&&{joint:j.id,q:[...j.q]}; }, NOPOSE='Pose a joint first, and leave it selected. The fix will come in whenever that joint turns that way.';
$('moFix').onclick=()=>{ if(!O.current) return toast('Pick an object first.'); const a=autoOf(); if(!a) return toast(NOPOSE); ask('Name this fix',R.joints.find(j=>j.id===a.joint).name+' fix',v=>tryDo(()=>beginShape(O.addShapeKey(v,a)))); };
function shapesPanel(){ if(!shapesOpen) return; $('morphs').style.bottom=$('dock').offsetHeight+'px'; const every=O.shapes(), list=every.filter(s=>s.of===undefined), J=R.joints, sig=JSON.stringify([shapeSel,poseSel,O.poses().map(p=>p.name),O.active,list,list.map(s=>amount(s,J,every))]); if(sig===shapeSig) return; shapeSig=sig;
  const box=$('moList'), at=box.scrollTop; box.replaceChildren(); const faces=O.poses().some(p=>p.face), title=t=>{ const h=document.createElement('h3'); h.textContent=t; box.append(h); };
  // Body poses, then expressions. Each only changes its own half (see objects.js).
  for(const face of faces?[false,true]:[false]){ const P=O.poses().filter(p=>!!p.face===face), kind=face?'expression':'pose'; if(face) title('Expressions'); const g=document.createElement('div'); g.className='poses'; if(!face) g.append(mk('T-pose',restPose,'T-pose, the same as Reset pose')); for(const p of P){ const b=mk(p.name,()=>{ poseSel=p.name; if(face) Lively.go(()=>O.usePose(p.name)); else O.usePose(p.name); if(!['pose','twist'].includes(R.st.tool)) R.setTool('pose'); ui(); },(face?'Expression: ':'Pose: ')+p.name); g.append(b); } g.append(mk('+ Save '+kind,()=>savePose(face))); if(!face&&Swing.able) g.append(mk('Hair swings: '+(Swing.on?'on':'off'),()=>{ Swing.on=!Swing.on; shapeSig=''; ui(); })); if(face&&Lively.able) g.append(mk('Blinking: '+(Lively.on?'on':'off'),()=>{ Lively.on=!Lively.on; shapeSig=''; ui(); }));
    if(P.some(p=>p.name===poseSel)){ const c=document.createElement('div'); c.className='edit'; c.append(mk('Rename '+poseSel,()=>ask('Name this '+kind,poseSel,v=>{ v=v.trim().slice(0,40); if(!v||v===poseSel) return; if(O.poses().some(p=>p.name===v)) return toast('Another pose or expression has that name.'); O.changePose(poseSel,v); poseSel=v; ui(); })),mk('Delete '+poseSel,()=>{ const n=poseSel; O.changePose(n,null); poseSel=''; toast('Deleted the '+kind+' '+n+'. Tap Undo to bring it back.'); ui(); })); g.append(c); } box.append(g); } if(!list.length) box.append(say('A slider is an expression, like a smile or a blink. A pose fix comes in by itself when a joint turns, for spots where bending alone looks wrong.'));
  { const n=list.filter(s=>s.joint===undefined&&!s.face).length; if(n){ const b=mk(n>1?'Play all sliders':'Play slider',()=>Change.open()); b.className='playall'; box.append(b); } }
  let part=false; for(const s of [...list.filter(s=>!s.face),...list.filter(s=>s.face)]){ if(s.face&&!part){ part=true; title('Face sliders'); } const on=s.id===shapeSel, r=document.createElement('div'), b=mk('',()=>{ shapeSel=on?0:s.id; ui(); }); r.className='obj shp'+(on?' on':''); b.className='name'; b.dataset.choice=''; b.setAttribute('aria-pressed',on);
    const n=document.createElement('span'), t=document.createElement('small'), a=amount(s,J,every), auto=s.joint!==undefined; n.textContent=s.name; t.textContent=auto?'auto '+Math.round(a*100)+'%':''; b.append(n,t); r.append(b);
    if(auto){ if(on) r.append(say('Comes in as '+(J.find(j=>j.id===s.joint||j.was?.includes(s.joint))?.name||'a deleted joint')+' turns.','note')); } else { let from=s.value; r.append(slide(s.name,s.value,v=>O.setShape(s.id,v),()=>{ const f=from; from=O.shapes().find(q=>q.id===s.id)?.value; O.pushShape(s.id,f); })); }
    if(on){ const c=document.createElement('div'); c.className='acts'; if(!auto) c.append(mk('Play',()=>Change.open([s.id]),'Play '+s.name)); c.append(mk('Sculpt',()=>tryDo(()=>beginShape(s.id)),'Sculpt '+s.name+' on '+(O.current?.name||''),!O.current),mk('Rename',()=>ask(s.joint===undefined?'Name this slider':'Name this fix',s.name,v=>{ if(v.trim()) O.changeShape(s.id,q=>{ q.name=v.trim().slice(0,40); }); })),mk('Delete',()=>{ O.removeShape(s.id); toast('Deleted '+s.name+'. Tap Undo to bring it back.'); ui(); }),
        auto?mk('Make a slider',()=>{ O.changeShape(s.id,q=>{ delete q.joint; delete q.q; q.value=1; }); ui(); }):mk('Make automatic',()=>{ const a=autoOf(); if(!a) return toast(NOPOSE); O.changeShape(s.id,q=>{ Object.assign(q,a,{value:0}); }); ui(); })); r.append(c); if(O.current) r.append(say('Sculpt works on the picked object: '+O.current.name+'.','note')); }
    box.append(r); }
  box.scrollTop=at; }
// Brushes only push points here: adding or removing detail would break the link to the model.
let detailWas=true, toolWas='clay';
function beginShape(id){ const s=O.shapes().find(s=>s.id===id); if(!s) return; endOp(true); openShapes(false); detailWas=S.dyntopo; S.dyntopo=false; shapeSel=id; try{ O.startShape(id); }catch(e){ S.dyntopo=detailWas; throw e; } toolWas=sculptTool; sculptTool='move'; setMode('shape'); toast('Sculpt how '+s.name+' should look on '+O.current.name+', then tap Done.'); }
function endShape(keep){ endOp(true); if(overOpen) openOver(false); const n=O.shaping?.name; O.endShape(keep); S.dyntopo=detailWas; sculptTool=toolWas; setMode('rig'); R.setTool('pose'); openShapes(true); toast(keep?'Kept '+n+'.':'Nothing changed.'); }

/* ---- overlay panel ---- another character, a gallery project or an example, see-through on top */
let overOpen=false, overSig='', overPick=false, ovFolder=null;   // overPick: choosing another one; ovFolder: the example character opened in the list
const face=k=>{ sph.theta=k?Math.PI/2:0; sph.phi=Math.PI/2; placeCam(); };
function openOver(v){ if(v) shut('over'); overOpen=v; ovFolder=null; overSig=''; $('over').hidden=!v; if(v){ overPick=!Over.st.has; if(overPick) overChoices(); } ui(); }
$('ovClose').onclick=()=>openOver(false);
function overPanel(){ if(!overOpen) return; $('over').style.bottom=$('dock').offsetHeight+'px'; const o=Over.st, sig=JSON.stringify([o.name,o.on,overPick]); if(sig===overSig) return; overSig=sig; const box=$('ovNow'); box.replaceChildren(); $('ovList').hidden=!overPick; if(!o.has) return;
  const a=document.createElement('div'); a.className='acts'; a.append(mk('Front view',()=>face(0)),mk('Side view',()=>face(1)),mk(o.on?'Hide':'Show',()=>{ Over.toggle(); ui(); },(o.on?'Hide ':'Show ')+o.name),mk('Remove',()=>{ Over.clear(); openOver(true); },'Remove the overlay'),mk('Change',()=>{ overPick=true; overChoices(); ui(); },'Choose another overlay')); const c=slide('Overlay opacity',o.opacity,v=>Over.setOpacity(Math.max(.05,v))); c.prepend(o.name); box.append(c,a); }
// Lined up with the character being worked on.
const onto=()=>{ const b=new THREE.Box3(), v=new THREE.Vector3(), s=O.saveList(), ch=s.objects[s.active]?.character; for(const o of s.objects) if(o.visible&&(ch===undefined||o.character===ch)) for(let i=0;i<o.P.length;i+=3) b.expandByPoint(v.fromArray(o.P,i)); return b; };
let overBusy=false;
async function setOver(name,get){ if(overBusy) return; overBusy=true; try{ toast('Getting '+name+'...'); await new Promise(ok=>setTimeout(ok,60)); Over.show(await get(),name,onto()); overPick=false; overSig=''; toast(name+' is laid over your model.'); ui(); } finally{ overBusy=false; } }
async function overChoices(from){ const box=$('ovList'); const pick=(name,pic,get,note,go)=>{ const b=document.createElement('button'), s=document.createElement('span'); b.className='ex'; if(pic){ const i=document.createElement('img'); i.src=pic; i.alt=''; i.onerror=()=>i.remove(); b.append(i); } s.textContent=name; if(note){ const n=document.createElement('small'); n.textContent=note; s.append(n); } b.append(s); b.onclick=go||(()=>tryDo(()=>setOver(name,get))); return b; }, head=t=>{ const h=document.createElement('h3'); h.textContent=t; return h; }, out=[];
  const s=O.saveList(), here=s.characters.map((c,k)=>[c.name,k]).filter(([,k])=>k!==s.objects[s.active]?.character&&s.objects.some(o=>o.character===k)); if(here.length) out.push(head('In this project'),...here.map(([n,k])=>pick(n,null,()=>O.saveList().objects.filter(o=>o.character===k))));
  const cards=(await Proj.cards().catch(()=>[])).filter(m=>m.id!==Proj.current.id); if(cards.length) out.push(head('Your gallery'),...cards.map(m=>pick(m.name,m.thumb,()=>Proj.peek(m.id))));
  try{ exList||=JSON.parse(await getText(asset('examples/index.json'))); }catch{} let back=null; if(exList){ const f=exGroups(), get=x=>async()=>solid3D(x)?IO.importFile(new File([await (await getFile(asset('examples/'+x.file))).blob()],x.file),E.BASE):IO.normalise(await buildAside(JSON.parse(await getText(asset('examples/'+x.file)))).done), one=x=>pick(x.name,asset('examples/'+x.picture),get(x)); out.push(head('Examples (take a few seconds)'));
    if(f.has(ovFolder)){ const v=f.get(ovFolder), t=document.createElement('b'); back=document.createElement('button'); back.textContent='‹ Examples'; back.onclick=()=>{ const c=ovFolder; ovFolder=null; overChoices(c); }; t.textContent=ovFolder; const h=document.createElement('div'); h.className='exHead'; h.append(back,t); out.push(h,...v.map((x,i)=>pick(x.name,asset('examples/'+x.picture),get(x),i?'':'Latest'))); }
    else out.push(...[...f].map(([c,v])=>v.length===1?one(v[0]):pick(c,asset('examples/'+v[0].picture),null,v.length+' versions',()=>{ ovFolder=c; overChoices(); }))); }
  if(!out.length) out.push(say('Nothing to lay over yet. Make another project first.')); if(!overOpen) return; box.replaceChildren(...out);
  if(back){ back.scrollIntoView({block:'start'}); back.focus({preventScroll:true}); } else if(from){ const b=[...box.querySelectorAll('.ex span')].find(x=>x.firstChild.data===from)?.parentNode; if(b){ b.scrollIntoView({block:'nearest'}); b.focus({preventScroll:true}); } } }
const tryDo=async fn=>{ try{ await fn(); }catch(e){ console.error(e); toast(e.message||'Something went wrong.'); } };
for(const n of SHAPE_NAMES){ const b=document.createElement('button'); b.textContent=n; b.onclick=()=>{ sheet(false); tryDo(()=>Proj.create(starter(n))); }; $('shapes').append(b); }
const ACT={close(){}, maths(){ $('fMaths').click(); }, import(){ $('fImport').click(); }, open(){ $('fOpen').click(); }, 'delete':()=>{ if(!O.list.length) return toast('Nothing to delete.'); O.clear(); toast('Deleted everything. Tap Undo to bring it back.'); },
  project:needMesh((v,s)=>IO.deliver(IO.projectBlob({...s,name:Proj.current.name,refs:Refs.get(),chibi:{...Chibi.st},view:view()}),fileName(Proj.current.name)+'.3dproj.json')), obj:needMesh(v=>IO.deliver(IO.toOBJ(v),'model.obj')), glb:needMesh(async(v,s)=>IO.deliver(await IO.toGLB(v,s.characters),'model.glb')), chibi:needMesh(async()=>IO.deliver(await IO.toGLB(Chibi.parts().filter(o=>o.visible),Chibi.characters()),'chibi.glb'))};
for(const b of document.querySelectorAll('[data-a]')) b.onclick=()=>{ sheet(false); tryDo(ACT[b.dataset.a]); };
// Maths recipe: build the mesh in the background (building.js), then add the parts as objects and
// play the pop-in. Everything keeps working meanwhile, other projects included: the model waits
// for its own project to be open and for a moment when nobody is touching the screen.
// skipFrom: taps made before the pop-in was on screen (while the page was busy) must not skip it.
let popping=false, job=null, skipFrom=0;
const stillBuilding=()=>`Still building ${job.name}. Wait for it, or tap Cancel at the top.`;
async function buildMaths(f){ if(popping) return; if(job) throw Error(stillBuilding()); let r; try{ r=JSON.parse(await f.text()); }catch{ throw Error("That file isn't JSON, so it can't be a maths recipe."); }
  if(!Maths.isRecipe(r)) throw Error('That JSON is not a maths recipe (it needs "format": "3d-editor-maths").'); if(job) throw Error(stillBuilding());
  await runBuild(r,String(r.name||f.name.replace(/\.[^.]+$/,'')).slice(0,40)); }
function buildBar(t){ $('build').hidden=!t; document.body.classList.toggle('building',!!t); if(t&&$('buildText').textContent!==t) $('buildText').textContent=t; }
// maths: from Maths mode, so it takes the place of the model it changes.
async function runBuild(r,name,again,maths=again?.maths){ const j=job={name,maths:!!maths}; let noted=false;
  try{ buildBar(`Building ${name}...`);
    if(!again&&!Proj.current.id){ Proj.changed(); await Proj.save().catch(()=>{}); }              // it needs a card to come back to
    j.of=again?again.of:Proj.current.id; noted=!!again||!!j.of&&await claim(); if(noted&&!again) note({of:j.of,name,recipe:r,tries:1,...(maths?{maths:true}:{})});
    if(j.off) return; const b=buildAside(r,(at,of)=>buildBar(`Building ${name}: part ${at} of ${of}`)); j.stop=b.stop;
    let raw; try{ raw=await b.done; }catch(e){ if(j.off) return; throw e; }
    if(!await rightMoment(j)) return;
    const showing=maths?addMaths(r,raw,name):addBuilt(r,raw,name); if(noted){ note(null); letGo(); noted=false; } buildBar(''); job=null; await showing;
  } finally{ if(noted){ if(job===j) note(null); letGo(); } if(job===j){ job=null; buildBar(''); } } }
// Resolves true when the model can go in, false if the build was cancelled or its project deleted.
function rightMoment(j){ return new Promise(ok=>{ let n=0; const look=async()=>{ if(j.off) return ok(false);
    if(Proj.current.id!==j.of){ buildBar(j.name+' is ready. Open its project to see it.'); if(n++%20===19){ const l=await Proj.cards().catch(()=>null); if(l&&Proj.current.id!==j.of&&!l.some(m=>m.id===j.of)) return ok(false); } }
    else if(!Proj.open&&!document.hidden&&!op&&!pts.size&&!O.shaping&&mode!=='maths'&&!Play.on&&!Change.on&&!renaming&&$('ask').hidden&&$('sheet').hidden&&performance.now()-touched>600) return ok(true); else buildBar(j.name+' is ready');
    setTimeout(look,150); }; look(); }); }
$('buildStop').onclick=()=>{ if(!job) return; const j=job; j.off=true; j.stop?.(); toast('Stopped building '+j.name+'.'); };
// Maths mode's Done: the full build runs in the background, like any other. If the model is as it was
// built it is swapped for the new one. If it has been worked on, it is left alone and the new one
// gets its own card in the gallery.
function mathsDone(){ if(!Mth.edited) return; if(job) return toast(stillBuilding()); const r=Mth.recipe, name=Mth.name; job={name,maths:true}; setMode('sculpt'); tryDo(()=>runBuild(r,name,null,true)); }
function exportMaths(){ const name=Mth.name; tryDo(()=>IO.deliver(new Blob([JSON.stringify(Mth.recipe,null,1).replace(/\[[^\[\]{}"]*\]/g,a=>a.replace(/\s+/g,' '))],{type:'application/json'}),fileName(name)+'.json')); }
async function addMaths(r,raw,name){ const json=JSON.stringify(r), c=O.characters.find(c=>O.popOf(c)?.draft===json); if(!c) return addBuilt(r,raw,name);      // its model is gone: add it as a new one
  const old=O.popOf(c), at=refit(old.c,JSON.parse(old.json),r), pop={json,c:at,k:old.k,start:old.start}, parts=IO.normalise(raw,{c:new THREE.Vector3(...at),k:old.k});
  if(O.untouched(c.id)){ endOp(true); O.swap(c.id,parts,pop); ui(true); return toast(name+' has its new shape. Undo brings the old one back.'); }
  const from=Proj.current.name, v=view(), refs=Refs.get().slice(), steps=E.undoStack.filter(e=>e.maths&&e.ch===c.id); delete old.draft; Proj.changed();
  if(!await Proj.create({scene:{active:0,objects:[]},refs,view:v},(from||name).slice(0,34)+' maths')){ old.draft=json; return; }
  // The new project starts with this model, and takes its Maths strokes along so they can still be undone.
  O.insert(parts,name,pop); E.undoStack.length=0; for(const s of steps) E.pushUndo(Mth.step(O.character.id,s.was,s.now)); Proj.changed(); ui(true); toast(`You had worked on ${name} by hand, so that one is untouched in "${from}". This new shape is its own project.`); }
async function addBuilt(r,raw,name){ const fit=IO.fitOf(raw), parts=IO.normalise(raw);
  if(O.total()+parts.reduce((n,p)=>n+p.F.length/3,0)>480000) throw Error('Too big for the scene: lower the recipe detail, or delete some objects first.');
  openPanel(false); endOp(true); popping=true;
  // Frame where the model will land, so the pop-in plays in view.
  const s=new THREE.Box3(); for(const p of parts) for(let i=0;i<p.P.length;i+=3) s.expandByPoint(new THREE.Vector3().fromArray(p.P,i)); const sp=s.getBoundingSphere(new THREE.Sphere()); target.copy(sp.center); sph.radius=sp.radius/Math.sin(camera.fov*Math.PI/360)/Math.min(1,camera.aspect)*1.12; placeCam();
  // The objects go in first, so the pop-in can blend into them. Rig mode draws its own copy of a model, so it waits.
  const back=mode; let n; try{ if(back==='rig'||back==='animate') setMode('settings'); n=O.insert(parts,name,{json:JSON.stringify(r),c:fit.c.toArray(),k:fit.k,start:'belly'}); toast(name+': tap to skip'); skipFrom=Infinity; const end=Play.start({pieces:Maths.pieces(r),marks:Maths.growing(r),fit,ch:O.current.ch,name,auto:true,from:'belly',keep:[grid]}); requestAnimationFrame(()=>requestAnimationFrame(()=>{ skipFrom=performance.now(); })); await end; }
  finally{ popping=false; if(mode!==back) setMode(back); } fitAll(); toast(`Built ${name}: ${n} object${n===1?'':'s'}. To see it pop in again: Settings, Pop-in.`); }
// A build the last page had to leave when iOS closed it: start it again.
async function resumeBuild(){ if(!await claim()) return; const n=unfinished(); if(!n) return letGo(); if(n.gaveUp){ letGo(); return toast(`Building ${n.name} closed the app more than once, so it was stopped. Try it again from File.`); } await runBuild(n.recipe,n.name,n); }
// Play a character's pop-in again: the one asked for, else the one being edited, else the first that has one.
let before=null;
function replay(c){ c||=O.popOf(O.character)?O.character:O.characters.find(c=>O.popOf(c)); const p=O.popOf(c); if(!p) return toast(O.characters.length?'No pop-in saved here. It is kept when a model is built from maths or opened from Examples, so build this one again once.':'Build a model from maths first (File).');
  let pieces, marks; try{ const r=JSON.parse(p.json); if(!Maths.isRecipe(r)) throw 0; pieces=Maths.pieces(r); marks=Maths.growing(r); if(!pieces.length) throw 0; }catch(e){ console.warn('pop-in',e); return toast("This model's saved pop-in can't be read."); }
  endOp(true); shut(''); sheet(false); $('toast').style.display='none'; before={mode,t:target.clone(),s:sph.clone(),orbit:orbitLock}; setMode('settings'); Play.start({pieces,marks,fit:{c:new THREE.Vector3(...p.c),k:p.k},ch:c.id,name:c.name,keep:[grid],from:p.start||'belly',onFrom(v){ O.setPopStart(c,v); Proj.changed(); }}); }
// As big as fits above controls h pixels high, seen from the angle he is seen from now.
function fitSkin(h,room=1.03,low=0){ const b=new THREE.Box3(), v=new THREE.Vector3(); for(const {mesh:m} of R.skin.parts){ const a=m.geometry.attributes.position; for(let i=0;i<a.count;i+=7) b.expandByPoint(v.fromBufferAttribute(a,i)); }
  if(low) b.min.z-=low*(b.max.z-b.min.z); const free=(innerHeight-h)/innerHeight, half=Math.tan(camera.fov*Math.PI/360), seen=new THREE.Vector3(); b.getCenter(target); let need=0; placeCam(); camera.updateMatrixWorld();
  for(let i=0;i<8;i++){ v.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z); seen.copy(v).applyMatrix4(camera.matrixWorldInverse); need=Math.max(need,seen.z+sph.radius+Math.max(Math.abs(seen.x)/(half*camera.aspect),Math.abs(seen.y)/(half*free))); }
  sph.radius=need*room; placeCam(); if(h) pan(0,-h/2); }
// Animate tab (animate.js). The camera goes back when it stops.
let heldA=null;
const Anim=createAnimate({O,R,grid,onChange:()=>ui(),onStart(){ heldA={t:target.clone(),s:sph.clone()}; Anim.label(); fitSkin((innerWidth<760?$('anim').offsetHeight:0)+$('dock').offsetHeight,1.03,.15); },onStop(){ const b=heldA; heldA=null; if(!b) return; target.copy(b.t); sph.copy(b.s); placeCam(); }});
// Rig > Model poses > Play: the sliders move by themselves (change.js).
let held0=null;
const Swing=createSwing({O,R,busy:()=>!!O.shaping||!['rig','animate'].includes(mode)});
const Lively=createLively({O,R,busy:()=>Change.on||Anim.on||!!O.shaping||!['rig','animate'].includes(mode)});
const Change=createChange({O,onOpen(){ endOp(true); held0={t:target.clone(),s:sph.clone(),orbit:orbitLock,hide:R.st.hide}; openShapes(false); $('toast').style.display='none'; orbitLock=true; R.st.hide=true;
    fitSkin(innerWidth<760?$('change').offsetHeight:0); },
  onClose(){ const b=held0; held0=null; pts.clear(); op=null; target.copy(b.t); sph.copy(b.s); placeCam(); orbitLock=b.orbit; R.st.hide=b.hide; if(mode==='rig') openShapes(true); ui(); }});
const Play=createPlayer({scene,camera,renderer,O,E,
  // Centre the model in the space the controls leave free.
  frame(box){ const q=box.getBoundingSphere(new THREE.Sphere()), h=innerWidth<760?$('player').offsetHeight:0; target.copy(q.center); sph.radius=q.radius/Math.sin(camera.fov*Math.PI/360)/Math.min(1,camera.aspect,(innerHeight-h)/innerHeight)*1.08; placeCam(); if(h) pan(0,-h/2); },
  onClose(){ const b=before; before=null; if(!b) return; pts.clear(); op=null; target.copy(b.t); sph.copy(b.s); placeCam(); setMode(b.mode); }});
el.addEventListener('pointerdown',e=>{ if(Play.auto){ e.stopImmediatePropagation(); if(e.timeStamp>=skipFrom) Play.stop(); } },true);
$('fRef').onchange=e=>{ const f=e.target.files[0]; e.target.value=''; if(f) tryDo(async()=>{ let n; await refStepAsync(async()=>{ n=await Refs.add(f); }); ui(true); toast(n===1?'Reference added behind the model, square to this view. Orbit to another side to add the next one.':'Reference '+n+' added.'); }); };
// Examples: the list is examples/index.json, so adding one needs no code. Each opens in its own project.
let exList=null;
async function getFile(u){ let r; try{ r=await fetch(u); }catch{} if(!r?.ok) throw Error("That example can't be downloaded. Check your connection, then try again."); return r; }
const getText=async u=>(await getFile(u)).text(), solid3D=x=>/\.glb$/i.test(x.file);   // an example is a maths recipe, or a finished 3D file that opens as it is
async function showExamples(){ if(exList&&$('examples').children.length) return exFolders(); try{ exList=JSON.parse(await getText(asset('examples/index.json'))); }catch{ exList=null; $('examples').textContent="Can't load the examples. Check your connection, then open this again."; return; }
exFolders(); }
// One folder per character. index.json lists the newest version first, so the folder shows that one's picture.
const exCard=(pic,name,note,go)=>{ const b=document.createElement('button'), i=document.createElement('img'), s=document.createElement('span'); b.className='ex'; i.src=asset('examples/'+pic); i.alt=''; i.onerror=()=>i.remove(); s.textContent=name; if(note){ const n=document.createElement('small'); n.textContent=note; s.append(n); } b.append(i,s); b.onclick=go; return b; };
const exGroups=()=>{ const f=new Map(); for(const x of exList){ const c=x.character||x.name; f.has(c)?f.get(c).push(x):f.set(c,[x]); } return f; };   // also used by the Overlay list
function exFolders(from){ const box=$('examples'), f=exGroups();
  box.className=''; box.replaceChildren(...[...f].map(([c,v])=>exCard(v[0].picture,c,v.length===1?'1 version':v.length+' versions',()=>exVersions(c,v)))); const k=[...f.keys()].indexOf(from); if(k>=0){ box.children[k].scrollIntoView({block:'nearest',inline:'center'}); box.children[k].focus({preventScroll:true}); } }
function exVersions(c,v){ const box=$('examples'), h=document.createElement('div'), back=document.createElement('button'), t=document.createElement('b'); h.className='exHead'; back.textContent='‹ Examples'; back.onclick=()=>exFolders(c); t.textContent=c; h.append(back,t);
  box.className='open'; box.replaceChildren(h,...v.map((x,i)=>exCard(x.picture,x.name,i||v.length===1?'':'Latest',()=>{ sheet(false); tryDo(()=>openExample(x)); }))); box.scrollLeft=0; back.focus({preventScroll:true}); }
let fetching=false;
async function openExample(x){ if(popping||fetching) return; if(job) throw Error(stillBuilding()); fetching=true; try{ toast(`Getting ${x.name}...`);
    if(solid3D(x)){ const f=new File([await (await getFile(asset('examples/'+x.file))).blob()],x.file), parts=await IO.importFile(f,E.BASE); if(await Proj.create({scene:{active:0,objects:[]}},x.name)){ const n=O.insert(parts,x.name); fitAll(); toast(`Opened ${x.name}: ${n} objects.`); } return; }
    const f=new File([await getText(asset('examples/'+x.file))],x.file);
    if(await Proj.create({scene:{active:0,objects:[]}},x.name)){ fetching=false; await buildMaths(f); } } finally{ fetching=false; } }
$('fMaths').onchange=e=>{ const f=e.target.files[0]; e.target.value=''; if(f) tryDo(()=>buildMaths(f)); };
$('fImport').onchange=e=>{ const f=e.target.files[0]; e.target.value=''; if(f&&/\.json$/i.test(f.name)) return tryDo(()=>buildMaths(f)); if(f) tryDo(async()=>{ toast('Importing...'); const here=Proj.current.id, parts=await IO.importFile(f,E.BASE); if(here!==Proj.current.id&&here) throw Error('Import stopped, because you opened another project.'); const n=O.insert(parts,f.name.replace(/\.[^.]+$/,'')); fitAll(); toast(n===1?`Imported ${O.current.name}.`:`Imported ${n} objects.`); }); };
$('fOpen').onchange=e=>{ const f=e.target.files[0]; e.target.value=''; if(f) tryDo(async()=>{ const p=IO.readProject(await f.text()); if(await Proj.create({scene:p,refs:p.refs,chibi:p.chibi,view:p.view},p.name||f.name.replace(/(\.3dproj)?\.json$/i,''))) toast('Project opened. It has its own card in the gallery.'); }); };

/* ---- projects ---- saving, opening and the gallery are in projects.js */
const starter=n=>({scene:{active:0,objects:[{...shape(n.toLowerCase(),E.BASE),name:n,visible:true}]}});
const view=()=>({t:(lifted?target.clone().sub(lifted):target).toArray(),s:[sph.radius,sph.phi,sph.theta],a:O.list.findIndex(o=>o.id===O.active)});
function setView(v){ lifted=null; const ok=v&&[v.t,v.s].every(a=>a?.length===3&&a.every(Number.isFinite)); if(!ok){ sph.phi=Math.PI/2-.28; sph.theta=.35; return home(); } target.fromArray(v.t); [sph.radius,sph.phi,sph.theta]=v.s; placeCam(); }
// Card picture: just the visible model, in its own colours, from the current angle. Drawn on
// the real canvas and copied before the browser can show it; the next frame draws over it.
const THUMB=320;
function thumb(){ if(Play.on||mode==='maths') return undefined; try{ const s=O.saveList().objects.filter(o=>o.visible), b=new THREE.Box3(), v=new THREE.Vector3(); for(const o of s) for(let i=0;i<o.P.length;i+=3) b.expandByPoint(v.fromArray(o.P,i)); if(b.isEmpty()) return null;
    const keep=new Set([O.group,E.mesh,R.skin?.root]), hid=scene.children.filter(o=>o.visible&&!o.isLight&&o!==camera&&!keep.has(o)), dim=O.group.children.map(m=>[m.material.color,m.material.color.getHex()]), solid=[E.mesh.material,...(R.skin?.parts||[]).map(k=>k.mesh.material)].map(m=>[m,m.visible]);
    const q=b.getBoundingSphere(new THREE.Sphere()), at=target.clone(), r=sph.radius, el2=renderer.domElement, c=document.createElement('canvas'); c.width=c.height=THUMB;
    try{ for(const o of hid) o.visible=false; for(const [k] of dim) k.set(0xffffff); for(const [m] of solid) m.visible=true; O.dressAll(true);
      target.copy(q.center); sph.radius=q.radius/Math.sin(camera.fov*Math.PI/360)/Math.min(1,camera.aspect)*1.05; placeCam(); renderer.render(scene,camera);
      const n=Math.min(el2.width,el2.height); c.getContext('2d').drawImage(el2,(el2.width-n)/2,(el2.height-n)/2,n,n,0,0,THUMB,THUMB); }
    finally{ for(const o of hid) o.visible=true; for(const [k,h] of dim) k.setHex(h); for(const [m,x] of solid) m.visible=x; target.copy(at); sph.radius=r; placeCam(); O.dressAll(); }
    return c.toDataURL('image/jpeg',.82); }catch(e){ console.warn('thumb',e); return undefined; } }
const Proj=createProjects({toast,deliver:IO.deliver,projectBlob:IO.projectBlob,app:{upgrade:IO.upgrade,thumb,blank:()=>starter('Sphere'),shown:()=>ui(true),
  busy(){ if(O.shaping) return 'Tap Done or Cancel to finish this shape first.'; if(popping) return 'Wait for the pop-in to finish first.'; if(mode==='maths') setMode('sculpt'); endOp(true); pts.clear(); return ''; },
  capture:()=>({scene:O.saveNow(),refs:Refs.get(),chibi:{...Chibi.st},view:view()}),
  apply(p){ picking=false; if(mode==='shape') mode='rig'; Anim.stop(); if(mode==='maths') setMode('sculpt'); O.boot(p.scene); Refs.load(p.refs); setView(p.view); Chibi.load(p.chibi); if(!p.view&&Chibi.st.on) fitAll(); ui(true); }}});
$('galBtn').onclick=()=>tryDo(Proj.openGallery);
const autosave=()=>Proj.dirty&&!op&&!popping?Proj.save().catch(()=>{}):Proj.saved();   // done only when any save under way is
await Proj.boot(); ready=true; lastL=JSON.stringify(E.layers.list); lastO=O.active; 
// Saves by itself in a pause: no finger down, and none for a moment. Touching the screen while it copies the model puts it off.
let touched=0; for(const t of ['pointerdown','pointermove','pointerup','wheel']) addEventListener(t,e=>{ if(t!=='pointermove'||e.buttons||e.pointerType!=='mouse') touched=performance.now(); },{capture:true,passive:true});
let saving=false; setInterval(async()=>{ if(saving||!Proj.due||op||popping||pts.size||!Proj.late&&performance.now()-touched<600) return; const from=touched, late=Proj.late; saving=true; try{ await Proj.save(false,()=>!late&&touched!==from); }catch{} saving=false; },250);
document.addEventListener('visibilitychange',()=>{ if(document.hidden){ Play.pause(); Change.pause(); Anim.pause(); endOp(true); pts.clear(); Proj.leave(); Proj.save(true).catch(()=>{}); } });
setMode('sculpt');
// The save sign by the triangle count. A stroke still under the finger isn't saved either.
const SAID={saved:'\u2713 Saved',saving:'Saving\u2026',bad:'! Not saved'}; let said=null;
function saveSign(){ let s=Proj.state; if(op==='tool'&&s==='saved') s='saving'; if(s===said) return; said=s; const e=$('saved'); e.hidden=!s; e.dataset.s=s; e.textContent=SAID[s]||''; }
renderer.setAnimationLoop(now=>{ saveSign(); if(Proj.open) return; if(Play.on) return Play.tick(now); if(Change.on) Change.tick(now); Anim.tick(now); Lively.tick(now); Swing.tick(now); step(); R.tick(); wireTick(); O.dressAll(); Mth.tick(performance.now()); renderer.render(scene,camera); Chibi.render(); });
if(TEST){ document.title='3D Editor: '+COPY; document.body.dataset.copy='TEST: '+COPY; $('viewerLink').href='../viewer/';
  // For 30 seconds after coming back: Safari's own numbers, for a screenshot if the page has slid up (fit.js).
  const box=document.createElement('div'), nums=document.createElement('pre'), shutNums=document.createElement('button'); box.id='fitNums'; box.hidden=true; shutNums.textContent='\u2715'; shutNums.setAttribute('aria-label','Close these numbers'); box.append(nums,shutNums); document.body.append(box); let until=0; const show=()=>{ box.hidden=performance.now()>until; if(!box.hidden){ nums.textContent=fitReport(); setTimeout(show,300); } };
  shutNums.onclick=()=>{ until=0; box.hidden=true; };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) return; const on=!box.hidden; until=performance.now()+3e4; if(!on) show(); }); }
tryDo(resumeBuild);
window.__app={Lively,Swing,Spot,Mth,scene,Play,Change,Anim,replay,TEST,Over,Proj,O,Chibi,Refs,wire,grid,E,M,R,IO,setMode,camera,sph,target,placeCam,autosave,get mode(){return mode},get op(){return op}};
