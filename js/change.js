// Plays sliders by themselves: a character changes form in one tap (Rig > Model poses > Play).
// Intended behaviour:
//  - starts from the sliders as they are, so nothing jumps, and goes to the far end. Play again comes back
//  - face sliders only play one at a time: all together they pull against each other
//  - several sliders overlap: each starts a little after the one above it in the list
//  - ones that come after (ghost hands) wait until the others are done
//  - the picture at a moment is the same whether it was played or dragged to
//  - the big panel, bars and joints are out of the way; one finger orbits
//  - what it leaves is one undo step; the camera goes back to where it was
import {key} from './site.js';
const MIN=1, MAX=10, DEF=4, KEEP=key('3d-editor-change-length'), LAG=.5, HOLD=.7;
export const ease=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*x*(x*(6*x-15)+10); };
// When each slider starts and how long it takes, as parts of the whole. Ones with `after` (ghost hands) wait for the
// others, and are quicker. back: the same the other way round, so what came last goes first.
export function stages(list,back){ const a=list.filter(q=>!q.after).length, b=list.length-a, D=a?1+LAG*(a-1):0, all=D+(b?.6+.3*(b-1):0)||1; let i=0, j=0;
  return list.map(q=>{ const at=q.after?D+.3*j++:LAG*i++, len=q.after?.6:1; return {at:(back&&b?all-at-len:at)/all,len:len/all}; }); }
export function createChange({O,onOpen,onClose}){
  const $=id=>document.getElementById(id); let s=null, L=DEF; try{ const v=+localStorage.getItem(KEEP); if(v>=MIN&&v<=MAX) L=v; }catch{}
  const put=(id,t)=>{ const e=$(id); if(e.textContent!==t) e.textContent=t; };
  function open(ids){ close(); const list=O.shapes().filter(q=>q.joint===undefined&&q.of===undefined&&(ids?ids.includes(q.id):!q.face)); if(!list.length) return; const to=list.reduce((a,q)=>a+q.value,0)/list.length>=.5?0:1;
    const plan=stages(list,!to); s={was:O.markShapes(),list:list.map((q,i)=>({id:q.id,from:q.value,to,...plan[i]})),t:0,dir:1,on:true,loop:false,rest:0,last:0,len:L}; $('chTitle').textContent=list.length===1?list[0].name:O.character.name; $('change').hidden=false; document.body.classList.add('playing'); onOpen(); label(); }
  function close(){ if(!s) return; const q=s; s=null; $('change').hidden=true; document.body.classList.remove('playing'); O.pushShapes(q.was); onClose(); }
  function show(){ if(s.t<=0) return O.backTo(s.was);   // exactly as found, whatever keeping the feet on the floor did on the way
    const f=s.t/s.len; for(const q of s.list) O.setShape(q.id,q.from+(q.to-q.from)*ease((f-q.at)/q.len)); }
  function tick(now){ const dt=s.last?Math.min(.1,(now-s.last)/1000):0; s.last=now; if(!s.on) return;
    const end=s.dir>0?s.t>=s.len:s.t<=0; if(end){ if(!s.loop) s.on=false; else if((s.rest+=dt)>HOLD){ s.dir=-s.dir; s.rest=0; } } else { s.t=Math.min(s.len,Math.max(0,s.t+dt*s.dir)); s.rest=0; show(); } label(); }
  function play(v=!s.on){ if(v){ if(s.t>=s.len) s.dir=-1; else if(s.t<=0) s.dir=1; } s.on=v; s.rest=0; label(); }
  function label(){ put('chPlay',s.on?'Pause':s.t>=s.len?'Play back':'Play'); $('chLoop').setAttribute('aria-pressed',s.loop); const p=Math.round(s.t/s.len*1000), b=$('chBar'); if(+b.value!==p) b.value=p; b.setAttribute('aria-valuetext',Math.round(p/10)+'%'); put('chAt',Math.round(p/10)+'%');
    const r=$('chLen'); if(+r.value!==s.len) r.value=s.len; put('chLenV',s.len.toFixed(1)+' s'); $('chLenRow').classList.toggle('changed',s.len!==DEF); }
  function setLength(v){ const f=s.t/s.len; L=s.len=Math.min(MAX,Math.max(MIN,v)); s.t=f*L; try{ localStorage.setItem(KEEP,L); }catch{} label(); }
  $('chBar').oninput=e=>{ if(!s) return; s.on=false; s.t=e.target.value/1000*s.len; show(); label(); };
  $('chPlay').onclick=()=>s&&play(); $('chLoop').onclick=()=>{ if(!s) return; s.loop=!s.loop; if(s.loop&&!s.on) play(true); label(); }; $('chClose').onclick=close;
  Object.assign($('chLen'),{min:MIN,max:MAX,step:.5}); $('chLen').oninput=e=>s&&setLength(+e.target.value); $('chLenR').onclick=()=>s&&setLength(DEF);
  return {open,close,tick,play,pause(){ if(s) play(false); },get on(){ return !!s; },get at(){ return s?s.t/s.len:null; }};
}
