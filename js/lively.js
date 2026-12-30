// A face in motion: eases from one expression to the next, and blinks by itself.
// Intended behaviour:
//  - only what is shown moves. The expression itself is set at once, as one undo step, so saving, undo and
//    the sliders never see a half-way face
//  - a new tap half-way through starts from the face as shown, so nothing jumps
//  - undo, a dragged slider or a new pose ends the easing there and then
//  - blinking: every slider with `blink` goes to that value and back (lids to 1, Eyes wide to 0). Eyes that are
//    shut already stay shut, so a wink blinks with the other eye. Half-shut eyes blink more slowly
//  - it rests while an animation or sliders play, while a shape is sculpted, and outside Rig and Animate
//  - the switch is under Expressions and is remembered. It starts off, and faces don't ease, on a device set to less motion
import {key} from './site.js'; import {slerp} from './animate.js';
const KEEP=key('3d-editor-blink'), FACE=.3, BONES=.42, SHUT=.07, HOLD=.04, OPEN=.14, soft=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };
export function createLively({O,R,busy}){
  const calm=matchMedia('(prefers-reduced-motion: reduce)').matches; let on=!calm, ease=null, blink=null, wait=2, last=0, dirty=false; try{ const v=localStorage.getItem(KEEP); if(v) on=v==='on'; }catch{}
  const lids=()=>O.shapes().filter(s=>s.blink!==undefined), rest=()=>{ wait=Math.random()<.15?.12:2.2+Math.random()*3.8; };   // now and then twice in a row
  // The face as shown now, half-way or not.
  const mid=()=>{ const q=new Map(R.joints.map(j=>[j.id,j.q])), v=new Map(O.shapes().map(s=>[s.id,s.value])); if(ease){ const a=soft(ease.t/BONES), b=soft(ease.t/FACE); for(const [id,x] of q) if(ease.q.has(id)) q.set(id,slerp(ease.q.get(id),x,a)); for(const [id,x] of v) if(ease.v.has(id)) v.set(id,ease.v.get(id)+(x-ease.v.get(id))*b); } return {q,v}; };
  // change: sets the new expression.
  function go(change){ const from=mid(), ch=O.character?.id; ease=null; change(); if(calm||!R.skin||O.character?.id!==ch) return; ease={...from,t:0,joints:R.joints,to:O.shapes().map(s=>s.value)}; show(); }
  function show(){ const {q,v}=mid(), b=blink?blink.t<SHUT*blink.slow?soft(blink.t/SHUT/blink.slow):1-soft((blink.t-(SHUT+HOLD)*blink.slow)/OPEN/blink.slow):0;
    R.preview(R.joints.map(j=>({...j,q:q.get(j.id)})),O.shapes().map(s=>{ let x=v.get(s.id); if(b&&s.blink!==undefined) x+=(s.blink-x)*b; return x===s.value?s:{...s,value:x}; })); dirty=true; }
  function tick(now){ const dt=last?Math.min(.05,(now-last)/1000):0; last=now; if(busy()||!R.skin){ ease=blink=null; if(dirty&&R.skin&&!busy()) R.preview(null); dirty=false; return; }
    if(ease&&(ease.joints!==R.joints||O.shapes().some((s,i)=>s.value!==ease.to[i]))) ease=null; if(ease&&(ease.t+=dt)>=BONES) ease=null;
    if(blink){ if((blink.t+=dt)>=(SHUT+HOLD+OPEN)*blink.slow){ blink=null; rest(); } } else if(on&&(wait-=dt)<=0) start();
    if(ease||blink) show(); else if(dirty){ R.preview(null); dirty=false; } }
  function start(){ const l=lids().filter(s=>s.blink>0); if(!l.length||l.every(s=>s.value>.9)) return rest(); blink={t:0,slow:1+Math.min(...l.map(s=>s.value))}; }
  return {go,tick,start,get able(){ return lids().length>0; },get on(){ return on; },set on(v){ on=v; if(!v) blink=null; else wait=.4; try{ localStorage.setItem(KEEP,v?'on':'off'); }catch{} },get easing(){ return !!ease; },get blinking(){ return !!blink; }};
}
