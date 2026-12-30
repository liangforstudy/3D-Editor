// A character in motion: glides from one pose to the next, eases from one expression to the next, and blinks by itself.
// Intended behaviour:
//  - only what is shown moves. The expression itself is set at once, as one undo step, so saving, undo and
//    the sliders never see a half-way face
//  - a new tap half-way through starts from the face as shown, so nothing jumps
//  - body poses, undo and redo glide too. How long is the Glide slider in Rig > Model poses, 0 to 2 seconds, remembered.
//    At 0 they jump. On a device set to less motion it starts at 0
//  - dragging a joint or a slider ends the movement there and then
//  - blinking: every slider with `blink` goes to that value and back (lids to 1, Eyes wide to 0). Eyes that are
//    shut already stay shut, so a wink blinks with the other eye. Half-shut eyes blink more slowly
//  - it rests while an animation or sliders play, while a shape is sculpted, and outside Rig and Animate
//  - the switch is under Expressions and is remembered. It starts off, and faces don't ease, on a device set to less motion
import {key} from './site.js'; import {slerp} from './animate.js';
const KEEP=key('3d-editor-blink'), GLIDE=key('3d-editor-glide'), FACE=.3, BONES=.42, SHUT=.07, HOLD=.04, OPEN=.14, soft=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };
export const LONGEST=2, USUAL=.4;
export function createLively({O,R,busy}){
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches; let on=!calm, ease=null, blink=null, wait=2, last=0, dirty=false; try{ const v=localStorage.getItem(KEEP); if(v) on=v==='on'; }catch{}
  let secs=calm?0:USUAL; try{ const v=localStorage.getItem(GLIDE); if(v!==null&&+v>=0&&+v<=LONGEST) secs=+v; }catch{}
  const lids=()=>O.shapes().filter(s=>s.blink!==undefined), rest=()=>{ wait=Math.random()<.15?.12:2.2+Math.random()*3.8; };   // now and then twice in a row
  // The character as shown now, half-way or not.
  const NONE=[0,0,0], mid=()=>{ const J=R.joints, q=new Map(J.map(j=>[j.id,j.q])), o=new Map(J.map(j=>[j.id,j.o||NONE])), v=new Map(O.shapes().map(s=>[s.id,s.value])); if(ease){ const a=soft(ease.t/ease.bones), b=soft(ease.t/ease.face), mix=(x,y,k)=>x+(y-x)*k;
    for(const [id,x] of q) if(ease.q.has(id)) q.set(id,slerp(ease.q.get(id),x,a)); for(const [id,x] of o) if(ease.o.has(id)) o.set(id,x.map((n,i)=>mix(ease.o.get(id)[i],n,a))); for(const [id,x] of v) if(ease.v.has(id)) v.set(id,mix(ease.v.get(id),x,b)); } return {q,o,v}; };
  // change: sets the new expression. bones, face: how long each takes, in seconds.
  function go(change,bones=calm?0:BONES,face=bones?Math.min(bones,FACE):0){ if(busy()) return change(); const from=mid(), ch=O.character?.id; ease=null; change(); if(!bones||!R.skin||O.character?.id!==ch) return;
    const far=(a,b)=>a?.some((x,i)=>Math.abs(x-b[i])>1e-6); if(!R.joints.some(j=>far(from.q.get(j.id),j.q)||far(from.o.get(j.id),j.o||NONE))&&!O.shapes().some(s=>from.v.has(s.id)&&from.v.get(s.id)!==s.value)) return;   // nothing moved: undo of a brush stroke, say
    ease={...from,t:0,bones,face,joints:R.joints,to:O.shapes().map(s=>s.value)}; show(); }
  // A pose, or undo and redo: everything takes as long as the Glide slider says.
  const glide=change=>go(change,secs,secs);
  function finish(){ if(!ease) return; ease=null; R.preview(null); R.redraw(); }
  function show(){ const {q,o,v}=mid(), b=blink?blink.t<SHUT*blink.slow?soft(blink.t/SHUT/blink.slow):1-soft((blink.t-(SHUT+HOLD)*blink.slow)/OPEN/blink.slow):0;
    R.preview(R.joints.map(j=>({...j,q:q.get(j.id),o:o.get(j.id)})),O.shapes().map(s=>{ let x=v.get(s.id); if(b&&s.blink!==undefined) x+=(s.blink-x)*b; return x===s.value?s:{...s,value:x}; })); if(ease&&!R.st.hide) R.redraw(); dirty=true; }
  function tick(now){ const dt=last?Math.min(.05,(now-last)/1000):0; last=now; if(busy()||!R.skin){ ease=blink=null; if(dirty&&R.skin&&!busy()) R.preview(null); dirty=false; return; }
    if(ease&&(ease.joints!==R.joints||O.shapes().some((s,i)=>s.value!==ease.to[i]))) ease=null; if(ease&&(ease.t+=dt)>=Math.max(ease.bones,ease.face)) finish();
    if(blink){ if((blink.t+=dt)>=(SHUT+HOLD+OPEN)*blink.slow){ blink=null; rest(); } } else if(on&&(wait-=dt)<=0) start();
    if(ease||blink) show(); else if(dirty){ R.preview(null); dirty=false; } }
  function start(){ const l=lids().filter(s=>s.blink>0); if(!l.length||l.every(s=>s.value>.9)) return rest(); blink={t:0,slow:1+Math.min(...l.map(s=>s.value))}; }
  return {go,glide,finish,get secs(){ return secs; },set secs(v){ secs=Math.min(LONGEST,Math.max(0,+v||0)); try{ localStorage.setItem(GLIDE,secs); }catch{} },tick,start,get able(){ return lids().length>0; },get on(){ return on; },set on(v){ on=v; if(!v) blink=null; else wait=.4; try{ localStorage.setItem(KEEP,v?'on':'off'); }catch{} },get easing(){ return !!ease; },get blinking(){ return !!blink; }};
}
