// The player: plays a pop-in right after a build (auto: no controls, tap to skip), or again
// later with a time bar.
// Intended behaviour:
//  - view only. The mesh, undo, saved project and camera angle are the same after closing
//  - the picture at a moment is the same however you got there: played, dragged or stepped
//  - it ends on the model as it is now, so sculpting done since the build shows at the end
//  - each character keeps its own Start from. Picking another plays it from the beginning
//  - with controls, only that character is on screen, in its own colours
import * as THREE from 'three';
import {createPopIn} from './popin.js';
import {STARTS} from './grow.js';
import {growPaint} from './spots.js';
import {key} from './site.js';
const MIN=2, MAX=20, DEF=4, KEEP=key('3d-editor-popin-length'), HOLD=.7;   // HOLD: pause before a loop starts over
export function createPlayer({scene,camera,renderer,O,E,frame,onClose}){
  const $=id=>document.getElementById(id); let s=null, L=DEF;
  try{ const v=+localStorage.getItem(KEEP); if(v>=MIN&&v<=MAX) L=v; }catch{}

  // Mixing two pictures: the finished model is drawn first and copied off the canvas, then laid
  // over the shapes. Fading the shapes themselves would show their insides.
  let snap=null; const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{map:{value:null},mix:{value:0}},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform sampler2D map; uniform float mix; varying vec2 u; void main(){ gl_FragColor=vec4(texture2D(map,u).rgb,mix); }'})); quad.frustumCulled=false;
  const flat=new THREE.Scene(); flat.add(quad); const size=new THREE.Vector2();
  function draw(m){ const put=(shapes,model)=>{ s.pop.show(shapes); for(const o of s.real) o.visible=model; renderer.render(scene,camera); };
    if(m<=0) return put(true,false); if(m>=1) return put(false,true);
    renderer.getDrawingBufferSize(size); if(!snap||snap.image.width!==size.x||snap.image.height!==size.y){ snap?.dispose(); snap=new THREE.FramebufferTexture(size.x,size.y); quad.material.uniforms.map.value=snap; }
    put(false,true); renderer.copyFramebufferToTexture(snap); put(true,false); quad.material.uniforms.mix.value=m*m*(3-2*m); renderer.autoClear=false; try{ renderer.render(flat,camera); } finally{ renderer.autoClear=true; } }

  // ch: the character's id. keep: what stays on screen besides the model (lights are kept anyway).
  // marks: the painted spots that grow in at the end (Maths.growing).
  function start({pieces,marks=[],fit,ch,name,auto,keep,from='belly',onFrom}){ stop(); const has=marks.length>0, pop=createPopIn(scene,pieces,fit,from,has), paint=()=>has?growPaint(O.painted(ch),marks,fit,s.pop.roots):null; O.dressAll();
    const mine=new Set(O.list.filter(o=>o.ch===ch).map(o=>o.id)), all=[[E.mesh,O.active],...O.group.children.map(m=>[m,m.userData.id])], real=all.filter(([,id])=>mine.has(id)).map(([m])=>m), was=[], set=(o,k,v)=>{ was.push([o,k,o[k]]); o[k]=v; };
    for(const [m,id] of all){ set(m,'visible',m.visible&&(auto||mine.has(id))); set(m.material,'visible',true); set(m.material,'wireframe',false); }
    for(const o of scene.children) if(o.visible&&!o.isLight&&o!==camera&&o!==E.mesh&&o!==O.group&&!keep.includes(o)&&(!auto||o.isLineSegments)&&o!==scene.children.at(-1)) set(o,'visible',false);   // the last child is the pop-in itself
    const dim=auto?[]:O.group.children.map(m=>[m.material.color,m.material.color.getHex()]); for(const [c] of dim) c.set(0xffffff);
    s={pop,pieces,fit,from,onFrom,real,was,dim,auto,t:0,on:true,loop:false,rest:0,last:0,len:auto?DEF+(has?1.4:0):L,name,has,paint}; s.spots=paint(); s.ended=new Promise(ok=>s.end=ok);
    draw(1);                                                    // gets the model onto the graphics chip now, not mid-way
    if(!auto){ $('plTitle').textContent='Pop-in: '+name; $('player').hidden=false; frame(pop.box); } document.body.classList.add(auto?'popping':'playing'); label(); return s.ended; }
  function stop(){ if(!s) return; const q=s; s=null; for(const [o,k,v] of q.was.reverse()) o[k]=v; for(const [c,h] of q.dim) c.setHex(h); q.pop.dispose(); q.spots?.dispose(); snap?.dispose(); snap=null; $('player').hidden=true; document.body.classList.remove('popping','playing'); if(!q.auto) onClose(); q.end(); }
  // Called for every screen refresh while on.
  function tick(now){ const dt=s.last?Math.min(.1,(now-s.last)/1000):0; s.last=now;                 // a stall slows it down instead of skipping shapes
    if(s.on){ if(s.t<s.len) s.t=Math.min(s.len,s.t+dt); else if(s.auto) return stop(); else if(s.loop){ s.rest+=dt; if(s.rest>HOLD) seek(0); } else s.on=false; label(); }
    s.spots?.at(s.pop.spotsAt(s.t,s.len)); draw(s.pop.at(s.t,s.len)); }
  function seek(t){ s.t=Math.min(s.len,Math.max(0,t)); s.rest=0; label(); }
  function play(v=!s.on){ if(v&&s.t>=s.len) seek(0); s.on=v; label(); }
  function hop(d){ s.on=false; const k=s.pop.count(s.t,s.len), at=s.pop.timeOf(k,s.len); seek(d>0?s.pop.timeOf(k+1,s.len):s.t>at+1e-4?at:s.pop.timeOf(k-1,s.len)); }
  function setFrom(v){ if(!s||s.auto||!STARTS.includes(v)||v===s.from) return; const old=s.pop; s.pop=createPopIn(scene,s.pieces,s.fit,v,s.has); O.dressAll(); old.dispose(); s.spots?.dispose(); s.spots=s.paint(); s.from=v; s.onFrom?.(v); seek(0); play(true); }
  function setLength(v){ const f=s.t/s.len; L=s.len=Math.min(MAX,Math.max(MIN,v)); try{ localStorage.setItem(KEEP,L); }catch{} seek(f*L); }

  /* ---- controls ---- */
  const froms=[...document.querySelectorAll('#plFrom button')]; for(const b of froms) b.onclick=()=>setFrom(b.dataset.from);
  const put=(id,t)=>{ const e=$(id); if(e.textContent!==t) e.textContent=t; };          // setting it again would drop the haptic switch
  function label(){ if(!s||s.auto) return; const k=s.pop.count(s.t,s.len), end=s.t>=s.len;
    put('plCount',end?'Finished model':`Shape ${k} of ${s.pop.n}`); put('plTime',s.t.toFixed(1)+' / '+s.len.toFixed(1)+' s'); put('plPlay',s.on?'Pause':'Play'); $('plLoop').setAttribute('aria-pressed',s.loop); for(const b of froms) b.setAttribute('aria-pressed',b.dataset.from===s.from);
    const f=s.t/s.len*100, b=$('plBar'); b.style.setProperty('--n',f/100); b.setAttribute('aria-valuenow',Math.round(f)); b.setAttribute('aria-valuetext',$('plCount').textContent); $('plPrev').disabled=s.t<=0; $('plNext').disabled=end;
    const r=$('plLen'); if(+r.value!==s.len) r.value=s.len; put('plLenV',s.len.toFixed(1)+' s'); $('plLenRow').classList.toggle('changed',s.len!==DEF); }
  // Drag anywhere on the bar. A second finger can't take over a drag.
  const bar=$('plBar'); let drag=null; const to=e=>{ const r=bar.getBoundingClientRect(), pad=14; seek((e.clientX-r.left-pad)/(r.width-pad*2)*s.len); };
  bar.onpointerdown=e=>{ if(drag||!s||e.button) return; e.preventDefault(); bar.focus({preventScroll:true}); bar.setPointerCapture(e.pointerId); drag={id:e.pointerId,on:s.on}; s.on=false; to(e); };
  bar.onpointermove=e=>{ if(s&&drag?.id===e.pointerId) to(e); };
  bar.onpointerup=bar.onpointercancel=e=>{ if(drag?.id!==e.pointerId) return; const on=drag.on; drag=null; if(s){ s.on=on&&s.t<s.len; label(); } };
  bar.onkeydown=e=>{ const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key]; if(d){ e.preventDefault(); hop(d); } if(e.key==='Home') seek(0); if(e.key==='End') seek(s.len); };
  $('plPlay').onclick=()=>play(); $('plPrev').onclick=()=>hop(-1); $('plNext').onclick=()=>hop(1); $('plLoop').onclick=()=>{ s.loop=!s.loop; if(s.loop&&!s.on) play(true); label(); }; $('plClose').onclick=stop;
  Object.assign($('plLen'),{min:MIN,max:MAX,step:.5,oninput:()=>setLength(+$('plLen').value)}); $('plLenR').onclick=()=>setLength(DEF);
  return {start,stop,tick,seek,play,hop,setLength,setFrom,pause(){ if(s&&!s.auto){ s.on=false; label(); } }, get on(){return !!s}, get auto(){return !!s?.auto}, get state(){return s&&{from:s.from,t:s.t,len:s.len,on:s.on,loop:s.loop,n:s.pop.n,count:s.pop.count(s.t,s.len)}}};
}
