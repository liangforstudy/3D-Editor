// The Animate tab: plays a character's saved animations, round and round.
// Intended behaviour:
//  - nothing saved changes: joints and sliders are only shown differently, so there is no undo step
//  - from another form it gets there first (limbs in, then the ghosts), then the movement eases in. Nothing jumps
//  - Position, dragged or played, gives the same picture
//  - Move along slides the floor back at the animation's own pace, so she seems to travel and stays in view
import {key} from './site.js'; import {animAt} from './morph.js'; import {ease,stages} from './change.js';
const KEEP=key('3d-editor-anim-speed'), AWAY=key('3d-editor-anim-along'), LO=.25, HI=2, CELL=.5, I=[0,0,0,1];
export const slerp=(a,b,t)=>{ let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3], s=1; if(d<0){ d=-d; s=-1; } let u=1-t, v=t; if(d<.9995){ const h=Math.acos(d), k=Math.sin(h); u=Math.sin(u*h)/k; v=Math.sin(v*h)/k; } const q=a.map((x,i)=>x*u+b[i]*v*s), l=Math.hypot(...q); return q.map(x=>x/l); };
export function createAnimate({O,R,grid,onStart,onStop,onChange}){
  const $=id=>document.getElementById(id); let s=null, inside=null, speed=1, along=true; try{ const v=+localStorage.getItem(KEEP); if(v>=LO&&v<=HI) speed=v; along=localStorage.getItem(AWAY)!=='off'; }catch{}
  const put=(id,t)=>{ const e=$(id); if(e.textContent!==t) e.textContent=t; }, keep=(k,v)=>{ try{ localStorage.setItem(k,v); }catch{} };
  function enter(){ if(inside) return; inside={tool:R.st.tool,hide:R.st.hide}; R.st.hide=true; if(R.joints.length>1) R.setTool('pose'); label(); }
  function leave(){ if(!inside) return; stop(); R.st.hide=inside.hide; R.st.tool=inside.tool; inside=null; $('anim').hidden=true; }
  // One colour for the whole floor, so its middle lines don't jump as it slides.
  const lines=grid.geometry.attributes.color, own=lines.array.slice(); function floor(z,plain){ grid.position.z=z; if(!!lines.plain===plain) return; lines.plain=plain; if(plain) for(let i=0;i<own.length;i+=3) lines.array.set(own.subarray(own.length-3),i); else lines.array.set(own); lines.needsUpdate=true; }
  function start(name){ if(!R.skin&&R.joints.length>1) R.setTool('pose'); const a=O.anims().find(a=>a.name===name); if(!a||!R.skin) return; const first=!s; stop(true);
    const L=O.shapes().filter(q=>q.of===undefined&&q.joint===undefined).map(q=>({id:q.id,after:q.after,from:q.value,to:a.shapes[q.id]??q.value})).filter(q=>Math.abs(q.to-q.from)>.005), rise=L.filter(q=>q.to>q.from).length>=L.length/2;
    const plan=stages(L,!rise); s={a,ch:O.character.id,on:true,t:0,at:0,go:0,last:0,L:L.map((q,i)=>({...q,...plan[i]})),lead:L.length?1.6+.7*L.length:.6}; if(first) onStart(); show(); label(); onChange(); }
  function stop(quiet){ if(!s) return; s=null; floor(0,false); R.preview(null); if(!quiet){ onStop(); label(); onChange(); } }
  function show(){ const f=Math.min(1,s.t/s.lead), w=ease(s.L.length?(f-.7)/.3:f), P=animAt(s.a,s.at); let L=null;
    if(s.L.length){ L=O.shapes().map(q=>{ const m=s.L.find(m=>m.id===q.id); return m?{...q,value:m.from+(m.to-m.from)*ease((f/.85-m.at)/m.len)}:q; }); }
    R.preview(R.joints.map(j=>({...j,q:slerp(j.q,P.q[j.id]||I,w),o:j.parent<0?[0,1,2].map(a=>(j.o?.[a]||0)*(1-w)+P.o[a]*w):j.o})),L); if(along&&s.a.go) floor(-(((s.go%CELL)+CELL)%CELL),true); else floor(0,false); }
  function tick(now){ if(!s) return; if(s.ch!==O.character?.id||!R.skin||!O.anims().includes(s.a)) return stop(); const dt=s.last?Math.min(.1,(now-s.last)/1000):0; s.last=now; if(!s.on) return;
    if(s.t<s.lead) s.t+=dt; const w=ease(s.L.length?(s.t/s.lead-.7)/.3:s.t/s.lead); s.at=(s.at+dt*speed*w/s.a.len)%1; s.go+=dt*speed*w*(s.a.go||0); show(); label(); }
  function play(v=!s?.on){ if(!s) return; s.on=v; label(); }
  function label(){ const l=O.anims(), has=!!s; $('anim').hidden=!inside; put('anTitle',has?s.a.name:'Animate'); for(const id of ['anRows','anStop','anPlay']) $(id).hidden=!has; $('anNote').hidden=has; if(!has){ put('anNote',l.length?'Tap an animation below to play it. Your model stays as it is.':(O.character?.name||'This model')+' has no animations yet.'+(O.poses().length?' Try the poses in Rig > Model poses.':'')); return; }
    put('anPlay',s.on?'Pause':'Play'); const p=Math.round(s.at*1000), b=$('anBar'); if(+b.value!==p) b.value=p; put('anAt',Math.round(s.at*100)+'%'); b.setAttribute('aria-valuetext',Math.round(s.at*100)+'%'); const r=$('anSpd'); if(+r.value!==speed) r.value=speed; put('anSpdV',speed.toFixed(2)+'×'); $('anSpdRow').classList.toggle('changed',speed!==1); }
  const pace=v=>{ speed=Math.min(HI,Math.max(LO,v)); keep(KEEP,speed); label(); };
  $('anBar').oninput=e=>{ if(!s) return; s.on=false; s.t=s.lead; const to=Math.min(.9999,e.target.value/1000); s.go+=(to-s.at)*s.a.len*(s.a.go||0); s.at=to; show(); label(); };
  $('anPlay').onclick=()=>play(); $('anStop').onclick=()=>stop(); Object.assign($('anSpd'),{min:LO,max:HI,step:.05}); $('anSpd').oninput=e=>pace(+e.target.value); $('anSpdR').onclick=()=>pace(1);
  return {enter,leave,start,stop,tick,play,label,pause(){ play(false); },seek(at){ s.on=false; s.t=s.lead; s.at=at; show(); label(); },lead(t){ s.on=false; s.t=t*s.lead; show(); label(); },get along(){ return along; },set along(v){ along=v; keep(AWAY,v?'on':'off'); if(s) show(); },get name(){ return s?.a.name; },get on(){ return !!s; },get state(){ return s&&{at:s.at,lead:s.t/s.lead,on:s.on}; }};
}
