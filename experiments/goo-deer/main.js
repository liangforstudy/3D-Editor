// Goo deer: it melts on a hot day, and you can steer it while it does. deer.js reads him, act.js moves his bones, goo.js is the melting, drips.js the drips, draw.js the picture.
// For photos and tests: ?still doesn't run by itself; app.run(seconds) and app.photo(w,h,position,target,fov) do.
import * as THREE from 'three'; import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {unpack} from './deer.js'; import {createGoo} from './goo.js'; import {createActor} from './act.js'; import {createDrips} from './drips.js'; import {createDrawing} from './draw.js';
const Q=new URLSearchParams(location.search), STILL=Q.has('still'), $=i=>document.getElementById(i), canvas=$('c'), V=(...a)=>new THREE.Vector3(...a), calm=matchMedia('(prefers-reduced-motion:reduce)').matches, STEP=1/60;
const app=window.app={ready:false}; let hint=0; const say=(t,ms=5000)=>{ clearTimeout(hint); $('say').textContent=t; if(t&&ms) hint=setTimeout(say,ms,''); };
try{
  const file=await fetch('deer.bin?v=5'); if(!file.ok) throw Error('deer.bin '+file.status); const D=unpack(await file.arrayBuffer()), goo=createGoo(D), actor=createActor(D), drips=createDrips(D,actor.sk,goo); actor.reset(goo);
  let art; try{ art=createDrawing(canvas,D,goo,actor.sk,{still:STILL}); }catch(e){ console.error(e); lost("This browser can't draw the deer. Try a newer one."); throw e; } drips.hold(art.hold);
  // ---- the sun: how fast he melts, and how it looks ----
  const S={sun:50,slow:false,paused:false,done:false,rest:0}, strength=()=>.25*2**((S.sun-50)/18), words=v=>v<12?'Mild':v<32?'Warm':v<60?'Hot':v<85?'Very hot':'Scorching';
  let shown=S.sun; const sunny=()=>{ $('how').textContent=words(S.sun); };
  // ---- the view: follows the deer. Once you turn it yourself it keeps your angle and only goes along. At the end it shows the whole mess ----
  const cam=art.cam, orbit=new OrbitControls(cam,canvas); Object.assign(orbit,{enableDamping:true,dampingFactor:.12,enablePan:false,minDistance:.7,maxDistance:9,minPolarAngle:.05,maxPolarAngle:1.5}); let mine=false, glide=null;
  const DIR=V(.52,.3,.8).normalize(), hull=new THREE.Box3(), aimed=V(), v=V(); function wanted(){ const T=goo.melted, {x}=goo; hull.makeEmpty(); for(let i=0;i<goo.n0;i+=5) if(T>=1||!goo.free[i]||Math.hypot(x[i*3]-actor.x,x[i*3+2]-actor.z)<.75) hull.expandByPoint(v.set(x[i*3],x[i*3+1],x[i*3+2])); hull.expandByScalar(.06); const d=DIR.clone(); d.y+=.34*T; d.normalize(); const at=hull.getCenter(V()), side=V(-d.z,0,d.x).normalize(), up=side.clone().cross(d).normalize(), th=Math.tan(cam.fov*Math.PI/360); let far=.1; for(let k=0;k<8;k++){ v.set(k&1?hull.max.x:hull.min.x,k&2?hull.max.y:hull.min.y,k&4?hull.max.z:hull.min.z).sub(at); const n=v.dot(d); far=Math.max(far,Math.abs(v.dot(side))/(th*cam.aspect*.9)+n,Math.abs(v.dot(up))/(th*.82)+n); } return {at,pos:at.clone().addScaledVector(d,Math.min(far,8.6))}; }
  const look=now=>{ const w=wanted(); if(now){ orbit.target.copy(w.at); cam.position.copy(w.pos); } else glide=w; };
  // ---- picture size: as sharp as the device manages ----
  let sharp=Math.min(2,devicePixelRatio||1); const fit=keep=>{ const w=canvas.clientWidth||1,h=canvas.clientHeight||1; art.size(w*sharp,h*sharp); if(!mine&&!keep) look(true); };   // a turned phone frames him again
  const wet=()=>Math.min(.85,.1+goo.time*.02+goo.melted*1.5);
  function step(){ const s=strength(); actor.step(goo,s); drips.step(s); }
  let clock=0, k=1; const draw=()=>{ art.load(drips.beads(),k,actor); art.render(calm?0:clock,shown/100,wet(),actor.face,actor); };
  function restart(){ actor.reset(goo); was=[0,0]; drips.reset(); S.done=false; S.rest=0; left=0; k=1; if(!mine) look(); pausing(false); say(''); } let left=0, was=[0,0];
  const pausing=p=>{ S.paused=p; $('pause').textContent=p?'Play':'Pause'; };
  Object.assign(app,{S,goo,actor,drips,art,orbit,restart,strength,run(sec){ for(let i=0;i<Math.round(sec*60);i++){ step(); clock+=STEP; } },photo(w,h,pos,at,fov=30){ cam.fov=fov; art.size(w,h); cam.updateProjectionMatrix(); if(pos){ cam.position.set(...pos); cam.lookAt(...at); } else{ look(true); cam.lookAt(orbit.target); } k=1; shown=S.sun; draw(); return canvas.toDataURL('image/png'); }});
  for(const b of ['again','pause','slow','roam','paint','home']) $(b).disabled=false; sunny(); fit(); orbit.update(); draw(); app.ready=true; say('');
  if(!STILL){ $('again').onclick=restart; $('pause').onclick=()=>pausing(!S.paused); $('slow').onclick=()=>{ S.slow=!S.slow; $('slow').setAttribute('aria-pressed',S.slow); }; $('home').onclick=()=>{ mine=false; look(); }; $('sun').oninput=e=>{ S.sun=+e.target.value; sunny(); };
    const roam=on=>{ actor.wander=on; $('roam').setAttribute('aria-pressed',on); }; $('roam').onclick=()=>roam(!actor.wander);
    // ---- steering: the round pad, or the arrow keys and WASD. Up is away from you, whichever way you look ----
    const pad=$('pad'), knob=$('knob'), keys=new Set(); let stick=[0,0], finger=null; const KEYS={ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
    const hold=(x,y)=>{ stick=[x,y]; knob.style.transform=`translate(${x*34}px,${-y*34}px)`; }, reach=e=>{ const r=pad.getBoundingClientRect(); let x=(e.clientX-r.left-r.width/2)/40, y=-(e.clientY-r.top-r.height/2)/40; const l=Math.hypot(x,y); if(l>1){ x/=l; y/=l; } hold(x,y); };
    pad.addEventListener('pointerdown',e=>{ if(finger!==null) return; finger=e.pointerId; pad.setPointerCapture(e.pointerId); reach(e); }); pad.addEventListener('pointermove',e=>{ if(e.pointerId===finger) reach(e); }); for(const n of ['pointerup','pointercancel','lostpointercapture']) pad.addEventListener(n,e=>{ if(e.pointerId===finger){ finger=null; hold(0,0); } });
    addEventListener('keydown',e=>{ if(!KEYS[e.code]||e.metaKey||e.ctrlKey||e.altKey||e.target.type==='range') return; keys.add(e.code); e.preventDefault(); }); addEventListener('keyup',e=>keys.delete(e.code)); addEventListener('blur',()=>keys.clear());
    app.steer=()=>{ let [x,y]=stick; for(const k of keys){ x+=KEYS[k][0]; y+=KEYS[k][1]; } const l=Math.hypot(x,y); if(l<.12) return actor.steer=null; if(l>1){ x/=l; y/=l; } const f=V().subVectors(orbit.target,cam.position).setY(0).normalize(); actor.steer=[f.x*y-f.z*x,f.z*y+f.x*x]; if(actor.wander) roam(false); };
    // ---- Paint: how big the spots are, and how two colours meet ----
    $('paint').onclick=()=>{ const open=$('look').hidden; $('look').hidden=!open; $('paint').setAttribute('aria-expanded',open); };
    const L={spot:70,blend:0,width:30}; try{ const kept=JSON.parse(localStorage.getItem('goo-deer-edges')||'{}'); for(const k in L) if(kept[k]>=0&&kept[k]<=100) L[k]=kept[k]; }catch{} const edges=()=>{ for(const k in L){ $(k).value=L[k]; $(k+'Is').textContent=k==='spot'?(L.spot<20?'Speckled':L.spot<55?'Spotted':'Calm'):k==='blend'&&!L.blend?'None':L[k]+'%'; } $('width').disabled=!L.blend; art.edges(L.blend/100,L.width/100,L.spot/100); }; for(const k in L) $(k).oninput=e=>{ L[k]=+e.target.value; edges(); try{ localStorage.setItem('goo-deer-edges',JSON.stringify(L)); }catch{} }; edges();
    orbit.addEventListener('start',()=>{ mine=true; glide=null; }); new ResizeObserver(()=>fit()).observe($('view')); say("It's a hot day. Steer the deer with the round pad.");
    let t0=0, ms=0, n=0, sim=0, steps=0, slowFor=0, told=0, tried=null; const frame=t=>{ requestAnimationFrame(frame); const gap=t-t0; t0=t; const dt=Math.min(.05,gap/1000); clock+=dt; shown+=(S.sun-shown)*(1-Math.exp(-dt*5));
      app.steer(); if(!S.paused&&S.rest<6){ left+=dt*(S.slow?.22:1); let c=0; while(left>=STEP&&c<3){ const a=performance.now(); step(); sim+=performance.now()-a; steps++; left-=STEP; c++; } if(c===3) left=Math.min(left,STEP); k=Math.min(1,left/STEP); if(goo.melted>=1&&!drips.list.length) S.rest+=dt; }
      const dx=actor.x-was[0], dz=actor.z-was[1]; was=[actor.x,actor.z]; if(mine&&(dx||dz)){ for(const q of [orbit.target,cam.position]){ q.x+=dx; q.z+=dz; } }
      if(goo.melted>=1&&!S.done){ S.done=true; say("Nothing left but paint. Start over?",8000); }
      if(!mine){ const w=wanted(), e=1-Math.exp(-dt*(glide?4:goo.melted<1&&actor.speed>.02?2.4:1.1)); orbit.target.lerp(w.at,e); cam.position.lerp(w.pos,e); if(glide&&cam.position.distanceTo(w.pos)<.02) glide=null; } orbit.update(); draw();
      if(gap<400){ ms+=gap; n++; } if(ms>1000){ const each=ms/n; $('speed').textContent=`${Math.round(1000/each)} pictures a second, goo ${(sim/Math.max(1,steps)).toFixed(1)} ms`; app.speed={each,sim:sim/Math.max(1,steps),sharp}; // Too slow for two seconds: a little less sharp. If that didn't help, it isn't the drawing (a phone saving power, say), so put it back and leave it.
        if(tried&&tried.n++>=2){ if(each>tried.each*.95){ sharp=tried.sharp; told=9; fit(true); } tried=null; } slowFor=each>17.8?slowFor+1:0; if(!tried&&slowFor>=2&&sharp>1&&told<8){ told++; tried={each,sharp,n:0}; sharp=Math.max(1,sharp*.88); slowFor=0; fit(true); } ms=n=sim=steps=0; } };
    document.addEventListener('visibilitychange',()=>{ ms=n=0; }); requestAnimationFrame(frame); }
}catch(e){ app.error=String(e.stack||e); console.error(e); if(!/browser/.test($('say').textContent)) lost(); }
