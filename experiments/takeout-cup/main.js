import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeCup,DEPTH,RIM} from './cup.js';
const Q=new URLSearchParams(location.search), STILL=Q.has('still'), $=i=>document.getElementById(i), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const canvas=$('c'), renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:STILL}), scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(26,1,.02,6), orbit=new OrbitControls(camera,canvas);
renderer.setPixelRatio(STILL?1:Math.min(2,devicePixelRatio||1)); renderer.toneMapping=THREE.NeutralToneMapping; renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap; renderer.localClippingEnabled=true;
let dark; const lamp=new THREE.DirectionalLight('#fff',.8); scene.add(lamp);   // goes with the camera, so no side is ever dark
{ const p=new THREE.PMREMGenerator(renderer); scene.environment=p.fromScene(new RoomEnvironment(),.04).texture; scene.environmentIntensity=.6; p.dispose();
  const key=new THREE.DirectionalLight('#fff4e6',1.3); key.position.set(.3,.55,.38); key.castShadow=true; key.shadow.mapSize.set(1024,1024); Object.assign(key.shadow.camera,{left:-.26,right:.26,top:.26,bottom:-.26,near:.2,far:1.4}); key.shadow.radius=9; key.shadow.bias=-.0004; key.shadow.normalBias=.0006; scene.add(key);
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(3,3).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.17})); floor.receiveShadow=true; scene.add(floor);
  const g=document.createElement('canvas').getContext('2d'); g.canvas.width=g.canvas.height=128; const r=g.createRadialGradient(64,64,30,64,64,64); r.addColorStop(0,'#000000a0'); r.addColorStop(.3,'#00000038'); r.addColorStop(1,'#0000'); g.fillStyle=r; g.fillRect(0,0,128,128);
  dark=new THREE.Mesh(new THREE.PlaneGeometry(.118,.118).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(g.canvas),transparent:true,depthWrite:false})); dark.position.y=.0002; scene.add(dark); }   // where the foot meets the table

// ---- where things are ----
// straw: 'lid' (through the slit), 'cup' (leaning in the open cup), 'table' or 'hand'. lid: 'on', 'table' or 'hand'.
const S={kind:'soda',straw:'lid',lid:'on',pull:0,lift:0,cut:false}, app=window.app={THREE,S,scene,camera,orbit,renderer,ready:false};
const CLEAR=DEPTH+12, UP=16, LYING=V(.93,0,.37).normalize();                                                       // mm the straw and the lid travel before they are free
const strawRest={pos:V(-.102,.0047,.058).addScaledVector(LYING,DEPTH/1000),quat:new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(LYING,V(0,1,0)),LYING,V(0,1,0)))};
const lidRest={pos:V(.103,.0092,.03),quat:new THREE.Quaternion()}, lidOn=(up=S.lift)=>({pos:V(0,(RIM+up)/1000,0),quat:new THREE.Quaternion()});
const track=(host=S.straw,pull=S.pull)=>host==='cup'?cup.inCup(pull):cup.inLid(pull,S.lid==='on'?S.lift:0);
let cup, busy=3, moved=false; const again=(n=3)=>{ busy=Math.max(busy,n); }, set=(o,p)=>{ o.position.copy(p.pos); o.quaternion.copy(p.quat); };
const place=()=>{ if(S.lid!=='hand') set(cup.lid,S.lid==='on'?lidOn():lidRest); if(S.straw!=='hand') set(cup.straw,S.straw==='table'?strawRest:track()); cup.flap(S.straw==='lid'&&S.lid==='on'?S.pull:null); cup.lid.children[0].castShadow=S.lid!=='on'; cup.flaps.castShadow=false; again(); };

const pictures={}, picture=k=>pictures[k]||=new THREE.TextureLoader().loadAsync(`labels/${k}.jpg?v=2`).then(t=>{ t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); return t; }).catch(e=>{ delete pictures[k]; throw e; });
async function show(kind){ const map=(await picture(kind)).clone(), was=cup; map.needsUpdate=true; cup=app.cup=makeCup({map,kind}); S.kind=kind; for(const m of [cup.materials.print,cup.materials.paper]) m.side=THREE.DoubleSide; cup.veiled(); if(was){ scene.remove(was.group); was.dispose(); } scene.add(cup.group); clip(); place(); }

// See inside: the half of the cup and the lid that faces you is cut away, from wherever you look.
const plane=new THREE.Plane(V(0,0,-1),0), clip=()=>{ dark.visible=!S.cut; for(const n of ['print','paper','plastic','veil']){ const m=cup.materials[n], l=S.cut?[plane]:null; if(!!m.clippingPlanes!==!!l) m.needsUpdate=true; m.clippingPlanes=l; } };

// ---- the view: as close as everything still fits ----
const DIR=V(.0,.2,1).normalize(), corners=()=>{ const p=[V(-.052,0,.03),V(.052,0,.03),V(-.052,.138,0),V(.052,.138,0)]; if(S.straw==='lid') p.push(V(.052,.206,0),V(-.02,.2,0)); if(S.straw==='cup') p.push(V(.1,.185,0)); if(S.lid==='table') p.push(V(.155,0,.03),V(.103,0,.08)); if(S.straw==='table') for(const [x,y] of [[-5,-DEPTH],[5,-DEPTH],[24,72],[34,62]]) p.push(V(x/1000,y/1000,0).applyQuaternion(strawRest.quat).add(strawRest.pos)); return p; };
function framed(){ const box=corners(), at=V(), b=new THREE.Box3().setFromPoints(box), cam=camera.clone(), v=V(); b.getCenter(at); at.z=0; let lo=.1,hi=4; for(let i=0;i<22;i++){ const d=(lo+hi)/2; cam.position.copy(at).addScaledVector(DIR,d); cam.lookAt(at); cam.updateMatrixWorld(); const ok=box.every(p=>{ v.copy(p).project(cam); return Math.abs(v.x)<.9&&Math.abs(v.y)<.86; }); ok?hi=d:lo=d; } return {at,pos:at.clone().addScaledVector(DIR,hi)}; }
let glide=null; const home=(now)=>{ moved=false; const f=framed(); if(now){ camera.position.copy(f.pos); orbit.target.copy(f.at); orbit.update(); glide=null; } else glide=f; again(); };
const resize=()=>{ const w=canvas.clientWidth||1,h=canvas.clientHeight||1; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix(); again(); };

// ---- moving by itself ----
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches; let going=null, slow=1;
const play=(ms,f)=>new Promise(r=>{ let t=0; ms=calm?1:ms*slow; going=dt=>{ t=Math.min(1,t+dt*1000/ms); f(t*t*(3-2*t)); place(); if(t>=1){ going=null; r(); } }; again(); });
const arc=(o,a,b,k,high)=>{ o.position.lerpVectors(a.pos,b.pos,k); o.position.y+=high*4*k*(1-k); o.quaternion.slerpQuaternions(a.quat,b.quat,k); }, here=o=>({pos:o.position.clone(),quat:o.quaternion.clone()});
const fly=async(what,to,then,ms=620)=>{ const o=cup[what], a=here(o); S[what]='hand'; await play(ms,k=>arc(o,a,to,k,.03)); S[what]=then; place(); };
const strawOut=async()=>{ if(S.straw==='table') return; if(S.straw!=='hand'){ const a=S.pull; await play(250+650*(1-a/CLEAR),k=>{ S.pull=a+(CLEAR-a)*k; }); } await fly('straw',strawRest,'table'); S.pull=0; };
const strawIn=async()=>{ const host=S.lid==='on'?'lid':'cup'; S.pull=CLEAR; await fly('straw',track(host,CLEAR),host); await play(850,k=>{ S.pull=CLEAR*(1-k); }); };
const lidOff=async()=>{ if(S.lid==='on'){ const a=S.lift; await play(260,k=>{ S.lift=a+(UP-a)*k; }); } await fly('lid',lidRest,'table'); S.lift=0; };
const lidBack=async()=>{ S.lift=UP; await fly('lid',lidOn(UP),'on'); await play(300,k=>{ S.lift=UP*(1-k); }); };
const settle=(k,to)=>{ const a=S[k]; return play(180,t=>{ S[k]=a+(to-a)*t; }); };

let working=false, hint=0; const say=(t,ms=4500)=>{ clearTimeout(hint); $('say').textContent=t; if(t) hint=setTimeout(say,ms,''); };
const label=(b,t)=>{ if(b.dataset.t!==t){ b.dataset.t=t; b.textContent=t; } };
const buttons=()=>{ label($('straw'),S.straw==='table'?'Put straw in':'Take straw out'); label($('lid'),S.lid==='table'?'Put lid on':'Take lid off'); for(const n of ['straw','lid']) $(n).disabled=working; document.querySelectorAll('[data-kind]').forEach(b=>{ b.disabled=working; b.setAttribute('aria-pressed',b.dataset.kind===S.kind); }); };
const run=async f=>{ if(working||drag) return; working=true; buttons(); try{ await f(); }finally{ working=false; buttons(); if(!moved) home(); } };
// The straw is longer than the cup is deep, so the lid only comes off or goes on without it. The buttons see to that.
const pressStraw=()=>run(()=>S.straw==='table'?strawIn():strawOut());
const pressLid=()=>run(async()=>{ const had=S.straw!=='table'; if(S.lid==='on'){ await strawOut(); await lidOff(); } else{ await strawOut(); await lidBack(); if(had) await strawIn(); } });

// ---- by hand: pull the straw or the lid along its own way out; once free it follows the finger ----
const ray=new THREE.Raycaster(), px=e=>{ const r=canvas.getBoundingClientRect(); return [e.clientX-r.left,e.clientY-r.top]; }, screen=p=>{ const v=p.clone().project(camera); return [(v.x+1)/2*canvas.clientWidth,(1-v.y)/2*canvas.clientHeight]; }, apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
let drag=null; const aim=([x,y])=>{ ray.setFromCamera(new THREE.Vector2(x/canvas.clientWidth*2-1,1-y/canvas.clientHeight*2),camera); return ray; };
function grab(p){ const o=cup.straw, from=S.straw==='lid'?S.pull-DEPTH<0?2:S.pull-DEPTH:S.straw==='cup'?DEPTH*-.25:-DEPTH, tip=[]; cup.group.updateMatrixWorld(true);
  for(let y=from;y<=29;y+=4) tip.push(V(0,y/1000,0)); for(let d=0;d<=36;d+=4) tip.push(V((3.6+d*.68)/1000,(40+d*.73)/1000,0)); if(tip.some(q=>apart(screen(o.localToWorld(q)),p)<20)) return 'straw';
  const hit=aim(p).intersectObjects([cup.lid,cup.cup],true)[0]; let n=hit?.object; while(n&&n!==cup.lid) n=n.parent; return n?'lid':null; }
const way=what=>{ const y=what==='lid'?V(0,1,0):V(0,1,0).applyQuaternion(track().quat), a=screen(cup[what].position), b=screen(cup[what].position.clone().addScaledVector(y,.01)); return [(b[0]-a[0])/10,(b[1]-a[1])/10]; };   // pixels for each mm
const held=()=>{ const n=camera.position.clone().sub(orbit.target).setY(0).normalize(), q=new THREE.Plane().setFromNormalAndCoplanarPoint(n,V()), h=aim(drag.at).ray.intersectPlane(q,V()); return h||V(0,.1,0); };
function follow(){ // in the hand, a little behind the finger
  const {what}=drag, o=cup[what], h=held(), host=S.lid==='on'?'lid':'cup', t=what==='straw'?track(host,CLEAR):lidOn(UP); const goal=what==='straw'?h.addScaledVector(V(0,1,0).applyQuaternion(t.quat),-.012):h.add(V(0,.004,0)); goal.y=Math.max(goal.y,what==='straw'?DEPTH/1000*.99:.012);
  o.position.lerp(goal,.35); o.quaternion.slerp(t.quat,.3); again(4); const blocked=what==='lid'&&S.straw==='cup'; if(blocked&&apart(screen(o.position),screen(t.pos))<60) say('Take the straw out first. It goes back in through the lid.');
  if(!blocked&&drag.left&&apart(screen(goal),screen(t.pos))<34){ S[what]=what==='lid'?'on':host; S[what==='lid'?'lift':'pull']=what==='lid'?UP:CLEAR; Object.assign(drag,{from:drag.at,start:what==='lid'?UP:CLEAR,left:false}); place(); }
  else if(apart(screen(goal),screen(t.pos))>60) drag.left=true; }
function pulling(){ const {what}=drag, k=what==='lid'?'lift':'pull', full=what==='lid'?UP:CLEAR, d=[drag.at[0]-drag.from[0],drag.at[1]-drag.from[1]], w=way(what), l=w[0]**2+w[1]**2; if(l<.02) return;   // looking straight down it: turn the view first
  const mm=drag.start+(d[0]*w[0]+d[1]*w[1])/l, both=what==='lid'&&S.straw==='lid', max=both?40:full; S[k]=clamp(mm,0,max); place(); const side=Math.abs(d[0]*w[1]-d[1]*w[0])/Math.sqrt(l);
  if(both&&mm>max) say('The straw is still in. Pull it out first, then the lid comes off.'); if(!both&&mm>=full&&(side>44||mm>full+30)){ S[what]='hand'; drag.left=true; } }
$('view').addEventListener('pointerdown',e=>{ if(!app.ready||working||drag||e.button) return; const p=px(e), what=grab(p); if(!what) return; e.stopPropagation(); canvas.setPointerCapture(e.pointerId); glide=null; const table=S[what]==='table'; drag={id:e.pointerId,what,at:p,from:p,start:S[what==='lid'?'lift':'pull'],left:true,tap:true}; if(table) drag.lying=true; say(''); again(); },true);
canvas.addEventListener('pointermove',e=>{ if(e.pointerId!==drag?.id) return; drag.at=px(e); if(drag.tap&&apart(drag.at,drag.from)<6) return; drag.tap=false; if(drag.lying){ drag.lying=false; S[drag.what]='hand'; } if(S[drag.what]!=='hand') pulling(); again(4); });
const drop=async e=>{ if(e.pointerId!==drag?.id) return; const {what,tap,lying}=drag; drag=null;
  if(tap) return lying&&e.type==='pointerup'?(what==='lid'?pressLid():pressStraw()):undefined;
  await run(async()=>{ if(what==='lid'){ if(S.lid==='hand') await fly('lid',lidRest,'table'); else if(S.lift>=UP*.8&&S.straw!=='lid') await lidOff(); else await settle('lift',0); }
    else if(S.straw==='hand') await fly('straw',strawRest,'table'); else if(S.pull>60) await strawOut(); else if(S.pull<5) await settle('pull',0); }); };   // up to 60 mm the slit holds the straw where you leave it; further, it comes out
for(const n of ['pointerup','pointercancel']) canvas.addEventListener(n,drop);

// ---- drawing, only while something changes ----
let t0=0; const draw=()=>{ const n=camera.position.clone().setY(0).normalize(); plane.normal.copy(n).negate(); plane.constant=0; lamp.position.copy(camera.position); lamp.position.y+=.15; renderer.render(scene,camera); };
function frame(t){ requestAnimationFrame(frame); const dt=Math.min(.05,(t-t0)/1000); t0=t; if(!app.ready) return; if(going) going(dt); if(drag&&S[drag.what]==='hand') follow();
  if(glide){ const k=1-Math.exp(-dt*6); camera.position.lerp(glide.pos,k); orbit.target.lerp(glide.at,k); again(); if(camera.position.distanceTo(glide.pos)<.0005) glide=null; } orbit.update(); if(busy>0){ busy--; draw(); } }
app.still=(cam,at,fov=26)=>{ camera.fov=fov; resize(); if(cam){ camera.position.set(...cam); orbit.target.set(...at); camera.lookAt(orbit.target); } else home(true); camera.updateMatrixWorld(); draw(); return canvas.toDataURL('image/png'); };
Object.assign(app,{show,place,home,screen,clip,draw,speed:x=>{ slow=x; },working:()=>working||!!going,strawOut,lidOff});

try{ resize(); await show(Q.get('cup')==='coffee'?'coffee':'soda'); buttons(); say(''); home(true); app.ready=true; }catch(e){ app.error=String(e.stack||e); console.error(e); window.lost(); }
if(app.ready&&!STILL){ Object.assign(orbit,{enableDamping:true,dampingFactor:.12,enablePan:false,minDistance:.16,maxDistance:1.6,minPolarAngle:.02,maxPolarAngle:1.56}); orbit.addEventListener('start',()=>{ moved=true; glide=null; }); orbit.addEventListener('change',()=>again());
  new ResizeObserver(()=>{ resize(); if(!moved) home(true); }).observe($('view')); $('straw').onclick=()=>{ say(''); pressStraw(); }; $('lid').onclick=()=>{ say(''); pressLid(); }; $('home').onclick=()=>home();
  $('cut').onclick=()=>{ S.cut=!S.cut; $('cut').setAttribute('aria-pressed',S.cut); clip(); again(); };
  document.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>run(async()=>{ try{ await show(b.dataset.kind); $('save').href=`../../examples/${b.dataset.kind}-cup.glb`; }catch{ say("That cup couldn't load. Check your connection and try again."); } }));
  $('save').href=`../../examples/${S.kind}-cup.glb`; say('Drag the straw up to pull it out.',6000); requestAnimationFrame(frame); }
