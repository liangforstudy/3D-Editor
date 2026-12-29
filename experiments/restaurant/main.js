import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {KEY,codes,check,clashes,standing} from './check.js';
import * as layout from './layout.js';
const Q=new URLSearchParams(location.search), STILL=Q.has('still'), ONLY=Q.get('part')?.split(','), app=window.app={THREE,layout,parts:{},ready:false};
// Each piece is its own file with make(ctx) -> {group, update?(dt,t), ...}. In this order: later pieces can use app.parts.
export const PIECES=['room','curtains','chairs','table','cloth','menu','dog','cat'];
// The splash and its loading bar, like Character Merger's. The bar is true: 70% is the two characters coming in, byte by byte, the rest is one step for each piece that is built. It never goes back.
// The splash goes away with the first picture of the restaurant, so nobody sees an empty screen.
const splash=document.getElementById('splash'), got={}; let built=0, shown=0; if(STILL) splash.hidden=true;
const bar=()=>{ const k=Object.values(got); shown=Math.max(shown,.7*(k.length?k.reduce((a,b)=>a+b)/k.length:1)+.3*built/PIECES.length); splash.querySelector('i').style.width=shown*100+'%'; splash.querySelector('#bar').setAttribute('aria-valuenow',Math.round(shown*100)); };
const breathe=()=>STILL?0:new Promise(r=>{ requestAnimationFrame(()=>setTimeout(r)); setTimeout(r,100); });   // lets the bar be drawn between two heavy pieces; the timer is for a tab in the background, which gets no frames
// The characters download from the first moment, while the room is being built. SIZE is for servers that don't say how much is coming.
const SIZE={dog:4.97e6,cat:4.56e6}, bytes={}, down=async n=>{ const r=await fetch(`models/${n}.glb?v=3`); if(!r.ok) throw Error(`models/${n}.glb: ${r.status}`); const all=!r.headers.get('content-encoding')&&+r.headers.get('content-length')||SIZE[n], from=r.body.getReader(), parts=[]; let sum=0;
  for(;;){ const {done,value}=await from.read(); if(done) break; parts.push(value); sum+=value.length; got[n]=Math.min(1,sum/all); bar(); } got[n]=1; bar(); return new Blob(parts).arrayBuffer(); };
for(const n in SIZE) if(!ONLY||ONLY.includes(n)){ got[n]=0; bytes[n]=down(n); bytes[n].catch(()=>{}); }
app.model=async n=>new GLTFLoader().parseAsync(await bytes[n],'models/');
const canvas=document.getElementById('c'), renderer=app.renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:STILL,powerPreference:'high-performance'});
renderer.setPixelRatio(STILL?1:Math.min(2,devicePixelRatio||1)); renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.15; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=app.scene=new THREE.Scene(), camera=app.camera=new THREE.PerspectiveCamera(38,1,.05,40), orbit=app.orbit=new OrbitControls(camera,canvas);
if(Q.get('light')==='studio'){ scene.background=new THREE.Color('#8b9096'); scene.add(new THREE.HemisphereLight('#fff','#777',1.6)); const d=new THREE.DirectionalLight('#fff',2.2); d.position.set(2,4,3); scene.add(d); }
else { const {light}=await import('./lights.js'); light(app); }
// Far enough back for both of them, his raised arm too, on a tall phone as well as a wide screen.
app.home=()=>{ const glide=orbit.enableDamping; orbit.enableDamping=false; orbit.update(); orbit.enableDamping=glide;     // a swipe that is still gliding stops here
  const a=camera.aspect; camera.fov=a<1?50:38; const d=Math.min(4.7,Math.max(3.55,1.2/(Math.tan(camera.fov*Math.PI/360)*a))), v=new THREE.Vector3(.03,.13,1).normalize(); orbit.target.set(0,a<1?1.02:.98,-.62); camera.position.copy(orbit.target).addScaledVector(v,d); camera.updateProjectionMatrix(); orbit.update(); };
app.resize=()=>{ const w=canvas.clientWidth||1,h=canvas.clientHeight||1; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); };
app.still=(cam,at,fov)=>{ if(cam) camera.position.set(...cam); orbit.target.set(...(at||[0,.92,-.5])); if(fov) camera.fov=fov; app.resize(); if(!cam) app.home(); else camera.lookAt(orbit.target); renderer.shadowMap.needsUpdate=true; renderer.render(scene,camera); return canvas.toDataURL('image/png'); };
app.codes=on=>codes(app,on); app.check=()=>check(app); app.furniture=()=>clashes(standing(app)).map(c=>c.text);
app.count=()=>{ let on=0; scene.traverseVisible(o=>{ if(o.isMesh) on+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1); }); return {scene:Math.round(on),drawn:renderer.info.render.triangles,draws:renderer.info.render.calls}; };
try{ for(const n of PIECES){ if(ONLY&&!ONLY.includes(n)) continue; const m=await import(`./${n}.js`); const p=app.parts[n]=await m.make(app); scene.add(p.group); built=PIECES.indexOf(n)+1; bar(); await breathe(); } finish(); app.ready=true; }catch(e){ app.error=n_(e); console.error(e); }
function n_(e){ return String(e.stack||e); }

// Their legs hold the cloth up, so it lies over their laps.
function laps(){ const c=[], {dog,cat}=app.parts, v=n=>cat.bone[n].getWorldPosition(new THREE.Vector3()).toArray(); if(dog) c.push(...dog.capsules()); if(cat){ cat.group.updateWorldMatrix(true,true); for(const s of ['L','R']) for(const [a,b,r] of [['Hip_','Knee_',.085],['Knee_','Hock_',.06],['Hock_','Toes_',.045]]) c.push({a:v(a+s),b:v(b+s),r}); } return c; }
function finish(){ const {cloth}=app.parts; if(cloth&&(app.parts.dog||app.parts.cat)){ cloth.setCapsules(laps()); cloth.settle(3); } if(app.parts.room) app.parts.room.update(); }

// ---- the page: camera, buttons, and drawing only when something changes, to save the battery ----
const $=i=>document.getElementById(i), say=t=>$('say').textContent=t; let hint=0;
if(app.error) window.lost();
else if(!STILL){ const {cloth,dog,cat,menu,table}=app.parts; let busy=2, shadow=true, dropping=false, pulling=false, t0=0; const again=()=>{ busy=2; shadow=true; };
  app.resize(); app.home(); renderer.shadowMap.autoUpdate=false; new ResizeObserver(()=>{ const was=camera.aspect; app.resize(); if((was<1)!==(camera.aspect<1)||!moved) app.home(); again(); }).observe($('view'));
  let moved=false; orbit.addEventListener('start',()=>moved=true); orbit.addEventListener('change',()=>{ busy=2; });
  Object.assign(orbit,{enableDamping:true,dampingFactor:.12,minDistance:.7,maxDistance:4.9,minPolarAngle:.35,maxPolarAngle:1.66,zoomSpeed:.8});
  const {ROOM}=layout, keep=(v,m)=>{ v.x=Math.min(ROOM.x1-m,Math.max(ROOM.x0+m,v.x)); v.y=Math.min(ROOM.h-m,Math.max(m,v.y)); v.z=Math.min(ROOM.z1-m,Math.max(ROOM.z0+m,v.z)); };   // the camera stays in the room
  const show=on=>{ for(const p of [dog,cat,table]) if(p) (p.props?Object.values(p.props).concat(p.lazySusan):[p.group]).forEach(o=>o.visible=on); };
  const press=(q,b)=>document.querySelectorAll(q).forEach(x=>x.setAttribute('aria-pressed',x===b));
  document.querySelectorAll('[data-dog]').forEach(b=>b.onclick=()=>{ dog.setPose(b.dataset.dog); press('[data-dog]',b); cloth.setCapsules(laps()); again(); });
  const chosen={cat:'showing',back:''}; for(const k of ['cat','back']) document.querySelectorAll(`[data-${k}]`).forEach(b=>b.onclick=()=>{ chosen[k]=b.dataset[k]; cat.setPose(chosen.cat+chosen.back); press(`[data-${k}]`,b); if(!dropping) cloth.setCapsules(laps()); again(); });
  $('home').onclick=()=>{ moved=false; app.home(); again(); };
  $('codes').onclick=()=>{ const on=$('key').hidden; app.codes(on); $('key').hidden=!on; $('codes').setAttribute('aria-pressed',on); again(); };
  $('key').innerHTML=Object.entries(KEY).map(([n,c])=>`<li><i style="background:${c}"></i>${n}</li>`).join('');
  // Nothing can stand on a cloth that is in the air, so the table is cleared until it has landed.
  $('drop').onclick=()=>{ if(dropping) return; dropping=true; $('drop').disabled=true; show(false); cloth.setCapsules([]); cloth.drop(.5); again(); };
  const landed=()=>{ dropping=false; $('drop').disabled=false; show(true); cloth.setCapsules(laps()); again(); };
  $('pull').onclick=()=>{ pulling=!pulling; $('pull').setAttribute('aria-pressed',pulling); say(pulling?'Drag the hanging part of the red cloth.':''); clearTimeout(hint); hint=setTimeout(say,4000,''); };
  const ray=new THREE.Raycaster(), aim=e=>{ const r=canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera); return ray.ray; }; let finger=null;
  // Capture: this must decide before the orbit control sees the finger.
  $('view').addEventListener('pointerdown',e=>{ if(!pulling||finger!==null||!cloth.dragStart(aim(e))) return; e.stopPropagation(); finger=e.pointerId; canvas.setPointerCapture(finger); say(''); again(); },true);
  canvas.addEventListener('pointermove',e=>{ if(e.pointerId===finger) cloth.dragMove(aim(e)); }); for(const n of ['pointerup','pointercancel']) canvas.addEventListener(n,e=>{ if(e.pointerId===finger){ finger=null; cloth.dragEnd(); } });
  let since=0; renderer.setAnimationLoop(t=>{ const dt=Math.min(.05,(t-t0)/1000); t0=t; orbit.update(); keep(camera.position,.25); const live=cloth.awake; for(const p of Object.values(app.parts)) p.update?.(dt,t/1000); if(live){ busy=2; shadow=true; }
    if(dropping){ since+=dt; if(!live&&since>.3||since>4){ since=0; landed(); } }
    if(busy<=0) return; busy--; if(shadow){ renderer.shadowMap.needsUpdate=true; shadow=false; } renderer.render(scene,camera); splash.classList.add('gone'); }); }
