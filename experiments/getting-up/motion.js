// The phone's motion sensor: shaking him, and gravity that follows how the phone is held. Both come from 'devicemotion', so one permission is enough.
// The sensor is only on while it's needed: page.js calls run(false) when he is paused, in the past, in the background, or both switches are off.
export const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
const ME=globalThis.DeviceMotionEvent;
export const hasMotion=!!ME&&matchMedia('(pointer:coarse)').matches, mustAsk=typeof ME?.requestPermission==='function';
let allowed=!mustAsk;
export const isAllowed=()=>allowed;
// Only works straight from a tap. 'yes', 'no', or 'tap' if the browser wants a tap first.
export async function ask(){ if(allowed) return 'yes'; try{ const a=await ME.requestPermission(); allowed=a==='granted'; return allowed?'yes':'no'; }catch(e){ return e?.name==='NotAllowedError'?'tap':'no'; } }
const FLAT=.14, STEEP=.61;      // radians: less tilt than this does nothing (8 degrees), and never steeper than this (35)
const SOFT=11, HARD=24;      // m/s²: a jerk that counts, and one that surely knocks him over
export function makeMotion({shook,tilted,first,silent}){
  let on=false, fresh=true, ever=false, timer=0, up=null, base=null, n=0, last=null, turns=0, peak=0, dir=null, quiet=0;
  const reset=()=>{ up=base=last=dir=null; n=turns=0; peak=0; };
  function feel(e){ const g=e.accelerationIncludingGravity; if(!g||g.x===null) return; if(fresh){ fresh=false; ever=true; clearTimeout(timer); first?.(); }
    // iPhones count the other way round. Then: turned with the screen, so x is right and y is up on the screen
    const s=IOS?-1:1, r=(screen.orientation?.angle??globalThis.orientation??0)*Math.PI/180, c=Math.cos(r), d=Math.sin(r), turn=(x,y,z)=>[s*(x*c-y*d),s*(x*d+y*c),s*z], G=turn(g.x,g.y,g.z), k=n<15?1/(n+1):.12; up=up?up.map((v,i)=>v+(G[i]-v)*k):G; n++;
    const a=e.acceleration, A=a&&a.x!==null?turn(a.x,a.y,a.z):G.map((v,i)=>v-up[i]), now=e.timeStamp||performance.now(), size=Math.hypot(...A);
    // A shake is back and forth: at least two changes of direction, half a second apart at most. Picking the phone up or walking isn't.
    if(last&&now-last.t>500){ last=null; turns=0; peak=0; dir=null; }
    if(size>SOFT&&now>quiet){ if(!last){ last={a:A,t:now}; dir=A; peak=size; } else{ peak=Math.max(peak,size); if(A[0]*last.a[0]+A[1]*last.a[1]+A[2]*last.a[2]<0){ turns++; last={a:A,t:now}; } } if(turns>=2){ shook(Math.min(1,Math.max(0,(peak-SOFT)/(HARD-SOFT))),dir[0],dir[1]); quiet=now+700; last=dir=null; turns=0; peak=0; } }
    // How far it is tipped from how it was held at the start: roll (x) and pitch (y)
    const l=Math.hypot(...up)||1, roll=Math.asin(Math.max(-1,Math.min(1,-up[0]/l))), pitch=Math.atan2(up[1],up[2]); if(n<15) return; base??=[roll,pitch]; let p=base[1]-pitch; p=Math.atan2(Math.sin(p),Math.cos(p))*Math.min(1,Math.hypot(up[1],up[2])/l/.5); const q=roll-base[0], t=Math.hypot(q,p), w=t>FLAT?Math.min(STEEP,(t-FLAT)*1.3)/t:0; tilted(q*w,p*w); }
  return {run(want){ if(want===on) return; on=want; if(on){ reset(); fresh=true; addEventListener('devicemotion',feel); clearTimeout(timer); timer=setTimeout(()=>{ if(on&&!ever) silent?.(); },2500); } else{ clearTimeout(timer); removeEventListener('devicemotion',feel); tilted(0,0); } }, level(){ reset(); tilted(0,0); }, get on(){ return on; }};
}
