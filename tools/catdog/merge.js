// The controls of the Bust and the Full body scene (from the merging page of 2026-12-25). Runs once for each, the first time it is opened; `o` says which: its elements ($), where its settings are kept, its home view and how it starts.
// The Bust scene itself is tools/squish/film.mjs with gpu.mjs, the Full body scene full/scene.js. Each has its own settings; both start from the user's own numbers.
const {$}=o, msg=$('msg'), KEY=o.key, NAME=['1st time','3rd time','10th time'], WHAT=['squash and stretch','skin waves'];
let S=null, ready=false, cur=2, part=0, hold=0, again=true, pos=0, playing=true, slow=false, last=0, dirty=true, drag=false; const start=[], len=[];
// F.s squash and stretch, F.w waves, F.d wave direction (1 in, -1 out), each for the six animations: 1st merge, 1st apart, 3rd merge... A value is {v} or, keyframed, {v,k:[[seconds,value,way],...]}; way: 0 linear, 1 smooth, 2 hold, up to the next one
const DEF=/*DEF*/; // the user's own numbers, from settings.json
let F=JSON.parse(JSON.stringify(DEF)); const same=(a,b)=>a.k||b.k?JSON.stringify(a.k)===JSON.stringify(b.k):a.v===b.v;
const LS=['s','w'], num=x=>Number.isFinite(x)?Math.max(0,Math.min(100,x)):0;
const tidy=q=>{ for(const c of LS) for(let i=0;i<6;i++){ const o=q[c][i], k=Array.isArray(o.k)&&o.k.length?o.k.map(a=>[Math.max(0,+a[0]||0),num(a[1]),[0,1,2].includes(a[2])?a[2]:0]).sort((a,b)=>a[0]-b[0]):null; F[c][i]=k?{v:num(o.v),k}:{v:num(o.v)}; } for(let i=0;i<6;i++) F.d[i]=q.d[i]===-1?-1:1; };
try{ const n=localStorage.getItem(KEY+'-2'), old=localStorage.getItem(KEY); if(n) tidy(JSON.parse(n)); else if(old){ const q=JSON.parse(old), six=a=>F.d.map((_,i)=>({v:a.length===3?a[i>>1]:a[i]})); tidy({s:six(q[0]),w:six(q[1]),d:q[2]||F.d}); } }catch{}
const save=()=>{ try{ localStorage.setItem(KEY+'-2',JSON.stringify(F)); }catch{} };
const past=[], next=[]; const mark=()=>{ past.push(JSON.stringify(F)); if(past.length>100) past.shift(); next.length=0; };
const step=(a,b)=>{ if(!a.length) return; b.push(JSON.stringify(F)); F=JSON.parse(a.pop()); save(); show(); };
const now=()=>cur*2+part, WHO=()=>NAME[cur]+', '+(part?'pull apart':'merge'), end=()=>(len[now()]||1)-.001, OFF=[{v:40},{v:0}], one=k=>F[LS[k]][now()]||OFF[k]; // the animations after the first six (1 head) have no settings of their own
const val=(o,t)=>{ const K=o.k; if(!K) return o.v; let i=K.length-1; while(i>0&&K[i][0]>t) i--; const a=K[i],b=K[i+1]; if(!b||t<=a[0]||a[2]===2) return a[1]; let u=(t-a[0])/(b[0]-a[0]); if(a[2]) u=u*u*(3-2*u); return a[1]+(b[1]-a[1])*u; };
const NEAR=.02, here=o=>o.k?o.k.findIndex(a=>Math.abs(a[0]-pos)<=NEAR):-1;
const put=(o,v)=>{ if(!o.k){ o.v=v; return; } const i=here(o); if(i>=0) o.k[i][1]=v; else { let p=o.k.findLast(a=>a[0]<pos); o.k.push([pos,v,p?p[2]:0]); o.k.sort((a,b)=>a[0]-b[0]); } };
let act=0; // the slider touched last shows its keyframe buttons
$('props').innerHTML=[0,1].map(k=>`<div class="sl" id="r${k}"><button class="sw" id="w${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="14" r="7.5"/><path d="M12 14V10M9.5 2.5h5M12 2.5v4M18 7l1.5-1.5"/></svg></button><label for="i${k}">${k?'Skin waves':'Squash and stretch'}</label><span class="val" id="n${k}"></span><button class="rs" id="b${k}">↺</button><input type="range" id="i${k}" min="0" max="100" step="1" value="0"><canvas class="lane" id="l${k}" aria-hidden="true" hidden></canvas><div class="keys" id="k${k}" hidden><button class="n" id="k${k}p" aria-label="Previous keyframe">◀</button><button class="n" id="k${k}a">◆</button><button class="n" id="k${k}n" aria-label="Next keyframe">▶</button><button id="k${k}0">Linear</button><button id="k${k}1">Smooth</button><button id="k${k}2">Hold</button></div></div>`).join('');
const PAD=14, laneX=(c,t)=>PAD+t/end()*(c.clientWidth-PAD*2), laneT=(c,x)=>Math.max(0,Math.min(end(),(x-PAD)/(c.clientWidth-PAD*2)*end()));
const draw=k=>{ const c=$('l'+k), o=one(k); if(c.hidden||!ready) return; const d=Math.min(3,devicePixelRatio||1), w=c.clientWidth, h=c.clientHeight, g=c.getContext('2d'); if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){ c.width=Math.round(w*d); c.height=Math.round(h*d); } g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,w,h); const Y=v=>h-13-v/100*(h-26);
  g.strokeStyle='#8b979f'; g.lineWidth=2; g.beginPath(); for(let x=PAD;x<=w-PAD;x++) g.lineTo(x,Y(val(o,laneT(c,x)))); g.stroke();
  const x=laneX(c,pos); g.strokeStyle='#fff'; g.beginPath(); g.moveTo(x,2); g.lineTo(x,h-2); g.stroke(); const m=here(o);
  o.k.forEach((a,i)=>{ const x=laneX(c,a[0]), y=Y(a[1]), r=i===m?9:7; g.beginPath(); g.moveTo(x,y-r); g.lineTo(x+r,y); g.lineTo(x,y+r); g.lineTo(x-r,y); g.closePath(); g.fillStyle=i===m?'#d6e24a':'#c9d1d6'; g.fill(); g.strokeStyle='#1d2226'; g.lineWidth=2; g.stroke(); }); };
// what follows the playhead: numbers, sliders, lanes
const follow=()=>{ const n=now(); for(let k=0;k<2;k++){ const o=one(k), v=Math.round(val(o,pos)), m=here(o); $('i'+k).value=v; $('n'+k).textContent=v+'%'; if(!o.k) continue; draw(k); if(k!==act) continue; $(`k${k}a`).setAttribute('aria-pressed',m>=0); $(`k${k}a`).setAttribute('aria-label',m>=0?'Remove this keyframe':'Add a keyframe here'); $(`k${k}p`).disabled=!o.k.some(a=>a[0]<pos-NEAR); $(`k${k}n`).disabled=!o.k.some(a=>a[0]>pos+NEAR); for(let q=0;q<3;q++){ $(`k${k}${q}`).disabled=m<0; $(`k${k}${q}`).setAttribute('aria-pressed',m>=0&&o.k[m][2]===q); } } };
const show=()=>{ const n=now(); for(let i=0;i<3;i++) $('t'+i).setAttribute('aria-pressed',i===cur);
  const word=o=>o.k?'◆':o.v, on=o=>o.k||o.v;
  for(let k=0;k<2;k++){ const m=cur*2+k; $('p'+k).setAttribute('aria-pressed',k===part); if(!F.s[m]) continue; $('v'+k).textContent=on(F.s[m])||on(F.w[m])?`Squash ${word(F.s[m])} · Waves ${word(F.w[m])}`:'Off'; }
  for(let k=0;k<2;k++){ const o=one(k); $('i'+k).setAttribute('aria-label',WHAT[k]+', '+WHO()); $('w'+k).setAttribute('aria-pressed',!!o.k); $('w'+k).setAttribute('aria-label',`Keyframes for ${WHAT[k]}`); const d=DEF[LS[k]][n]||OFF[k], to=d.k?'its keyframes':d.v+'%'; $('b'+k).title=`Reset to default (${to})`; $('b'+k).setAttribute('aria-label',`Reset ${WHAT[k]}, ${WHO()}, to ${to}`); $('r'+k).classList.toggle('changed',!same(o,d)); $('l'+k).hidden=!o.k; $('k'+k).hidden=!o.k||k!==act; }
  $('undo').disabled=!past.length; $('redo').disabled=!next.length;
  $('din').setAttribute('aria-pressed',F.d[n]>0); $('dout').setAttribute('aria-pressed',F.d[n]<0); $('tuning').textContent=WHO(); $('hint').textContent=on(one(1))?'In rolls towards the line, Out rolls away from it.':'Skin waves are off here. Turn them up to see the direction.'; follow(); dirty=true; };
// picking an animation or a direction plays it from the start, so you see it at once
const go=(t,k)=>{ cur=t; part=k; pos=hold=0; show(); play(true); };
const way=d=>{ mark(); F.d[now()]=d; save(); go(cur,part); };
const jump=t=>{ play(false); pos=Math.max(0,Math.min(end(),t)); hold=0; show(); };
const play=v=>{ playing=v; $('play').textContent=v?'Pause':'Play'; };
for(let i=0;i<3;i++) $('t'+i).onclick=()=>go(i,part);
for(let k=0;k<2;k++) $('p'+k).onclick=()=>go(cur,k);
for(let k=0;k<2;k++){ let stroke=false; const r=$('i'+k);
  r.addEventListener('input',()=>{ const v=+r.value; if(!stroke){ mark(); stroke=true; } act=k; if(one(k).k) play(false); put(one(k),v); save(); show(); }); r.addEventListener('change',()=>stroke=false);
  $('b'+k).onclick=()=>{ const d=DEF[LS[k]][now()]; if(same(one(k),d)) return; mark(); act=k; F[LS[k]][now()]=JSON.parse(JSON.stringify(d)); save(); show(); };
  $('w'+k).onclick=()=>{ if(!ready) return; const o=one(k), v=Math.round(val(o,pos)); mark(); act=k; if(o.k){ delete o.k; o.v=v; } else { play(false); o.k=[[pos,v,0]]; } save(); show(); };
  $(`k${k}a`).onclick=()=>{ const o=one(k), m=here(o); mark(); play(false); if(m<0) put(o,Math.round(val(o,pos))); else { const v=o.k[m][1]; o.k.splice(m,1); if(!o.k.length){ delete o.k; o.v=v; } } save(); show(); };
  $(`k${k}p`).onclick=()=>{ const a=one(k).k.findLast(a=>a[0]<pos-NEAR); if(a) jump(a[0]); }; $(`k${k}n`).onclick=()=>{ const a=one(k).k.find(a=>a[0]>pos+NEAR); if(a) jump(a[0]); };
  for(let q=0;q<3;q++) $(`k${k}${q}`).onclick=()=>{ const o=one(k), m=here(o); if(m<0) return; mark(); o.k[m][2]=q; save(); show(); };
  // the lane: tap a diamond to go to it, drag it to move it in time, tap or drag elsewhere to move the playhead
  const c=$('l'+k); let id=null, key=null, x0=0, moved=false;
  c.addEventListener('pointerdown',e=>{ if(id!==null||e.button) return; id=e.pointerId; c.setPointerCapture(id); const x=e.offsetX, o=one(k); act=k; x0=x; moved=false; key=null; let best=22; for(const a of o.k){ const d=Math.abs(laneX(c,a[0])-x); if(d<best){ best=d; key=a; } } jump(key?key[0]:laneT(c,x)); });
  c.addEventListener('pointermove',e=>{ if(e.pointerId!==id) return; const x=e.clientX-c.getBoundingClientRect().left; if(!key) return jump(laneT(c,x)); if(!moved&&Math.abs(x-x0)<5) return; const o=one(k); let i=o.k.indexOf(key); if(!moved){ mark(); moved=true; } const lo=i?o.k[i-1][0]+.05:0, hi=i<o.k.length-1?o.k[i+1][0]-.05:end(); key[0]=Math.max(lo,Math.min(hi,laneT(c,x))); jump(key[0]); });
  for(const n of ['pointerup','pointercancel','lostpointercapture']) c.addEventListener(n,e=>{ if(e.pointerId!==id) return; id=null; if(moved) save(); key=null; }); }
$('din').onclick=()=>way(1); $('dout').onclick=()=>way(-1); $('undo').onclick=()=>step(past,next); $('redo').onclick=()=>step(next,past);
$('copy').onclick=async()=>{ const t=JSON.stringify(F,(k,v)=>typeof v==='number'?Math.round(v*100)/100:v); try{ await navigator.clipboard.writeText(t); $('copied').textContent='Copied. Paste it in the chat.'; $('out').hidden=true; }catch{ $('out').hidden=false; $('out').value=t; $('out').select(); $('copied').textContent='Copy this text:'; } };
addEventListener('resize',()=>show()); show(); o.built?.();
$('play').onclick=()=>{ if(!playing&&ready&&pos>=len[cur*2+part]-.002) pos=0; hold=0; play(!playing); }; $('loop').onclick=()=>{ again=!again; $('loop').setAttribute('aria-pressed',again); }; $('slow').onclick=()=>{ slow=!slow; $('slow').setAttribute('aria-pressed',slow); };
const seek=$('seek'); seek.addEventListener('pointerdown',()=>drag=true); for(const e of ['pointerup','pointercancel','change']) seek.addEventListener(e,()=>drag=false);
seek.addEventListener('input',()=>{ if(ready){ pos=+seek.value*end(); hold=0; dirty=true; } });
const loop=T=>{ requestAnimationFrame(loop); if(o.root.hidden){ last=T; return; } const dt=Math.min(.25,(T-last)/1000); last=T; if(!ready) return;
  const n=now(), E=end(); glide(dt);
  if(playing&&!drag){ if(pos<E){ pos=Math.min(E,pos+dt*(slow?.35:1)); dirty=true; } else if(!again||o.done){ play(false); const f=o.done; o.done=null; if(f){ [again,slow]=o.was; f(); } } else if((hold+=dt)>.7) pos=hold=0; } // the end stays up for a moment
  if(o.adapt) sharp(T);
  if(!dirty) return; dirty=false; if(!drag) seek.value=pos/E; S.SQUASH[n]=val(one(0),pos)/100; S.WAVES[n]=val(one(1),pos)/100; S.WAVEDIR[n]=F.d[n]||1; S.frame(start[n]+pos); follow(); $('lab').textContent=S.SCENES[n][1]+' · '+pos.toFixed(2)+' s'; };
// the turntable: one finger turns and tilts it, two fingers zoom
// Full body only: a picture that can't keep up is drawn a little less sharp while it moves, and sharp again once it stands still.
let fullSize=null, coarse=0, slowFor=0, movedAt=0, lastT=0, drew=false; const SIZES=[1,.8,.65], sharp=T=>{ const gap=T-lastT; lastT=T; const to=k=>{ coarse=k; slowFor=0; S.resize(Math.round(fullSize[0]*SIZES[k]),Math.round(fullSize[1]*SIZES[k])); dirty=true; };
  const was=drew; drew=dirty; if(was&&gap<1500) slowFor=slowFor*.95+Math.min(gap,120)*.05; // the time a drawing took shows in the wait for the next one
  if(dirty){ movedAt=T; if(slowFor>24&&coarse<2) to(coarse+1); } else if(coarse&&!grip&&T-movedAt>250) to(0); };
const HOME=o.home, O={...HOME}, cv=$('cv'), P=new Map(); let grip=0, spin=0, moved=0;
const see=()=>{ O.el=Math.max(-.08,Math.min(1.3,O.el)); O.di=Math.max(1.7,Math.min(o.farthest,O.di)); $('front').hidden=Math.abs(Math.sin((O.az-HOME.az)/2))<.01&&Math.abs(O.el-HOME.el)<.01&&Math.abs(O.di-HOME.di)<.02; dirty=true; };
const gap=()=>{ const [a,b]=[...P.values()]; return Math.max(20,Math.hypot(a.x-b.x,a.y-b.y)); };
// only the first two fingers count, so a stray touch can't take over; after a zoom the finger left behind does nothing until all are lifted
cv.addEventListener('pointerdown',e=>{ if(P.size>1||grip===3||e.button) return; e.preventDefault(); cv.focus({preventScroll:true}); P.set(e.pointerId,{x:e.clientX,y:e.clientY}); cv.setPointerCapture(e.pointerId); grip=P.size; spin=0; });
cv.addEventListener('pointermove',e=>{ const q=P.get(e.pointerId); if(!q) return; const dx=e.clientX-q.x, dy=e.clientY-q.y, was=grip===2&&P.size===2?gap():0; q.x=e.clientX; q.y=e.clientY;
  if(was) O.di*=was/gap(); else if(grip===1){ const k=5/Math.max(280,Math.min(600,cv.clientWidth)); O.az-=dx*k; O.el+=dy*k*.7; const t=performance.now(); spin=spin*.6-dx*k/Math.max(.008,(t-moved)/1000)*.4; moved=t; } see(); });
const lift=e=>{ if(!P.delete(e.pointerId)) return; if(grip===2) grip=3; if(!P.size){ if(grip!==1||performance.now()-moved>80||matchMedia('(prefers-reduced-motion:reduce)').matches) spin=0; grip=0; } };
for(const e of ['pointerup','pointercancel','lostpointercapture']) cv.addEventListener(e,lift);
const glide=dt=>{ if(grip||Math.abs(spin)<.03) return; O.az+=Math.max(-8,Math.min(8,spin))*dt; spin*=Math.exp(-dt*4); see(); };
cv.addEventListener('wheel',e=>{ e.preventDefault(); O.di*=Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.002); see(); },{passive:false});
cv.addEventListener('keydown',e=>{ const m={ArrowLeft:['az',.15],ArrowRight:['az',-.15],ArrowUp:['el',.1],ArrowDown:['el',-.1]}[e.key]; if(!m) return; e.preventDefault(); O[m[0]]+=m[1]; see(); });
$('front').onclick=()=>{ spin=0; Object.assign(O,HOME); see(); };
try{ await new Promise(r=>setTimeout(r,30)); o.redraw=()=>{ dirty=true; };
  // for the opening: stand at the first moment of an animation, play one through once at its own speed, jump to its end
  o.hold=(t,k)=>{ go(t,k); play(false); spin=0; Object.assign(O,HOME); see(); }; o.run=(t,k,f)=>{ o.was=[again,slow]; slow=false; o.done=f; go(t,k); }; o.skip=()=>{ if(o.done){ pos=end(); play(true); dirty=true; } }; o.now=()=>{ if(ready) S.frame(start[now()]+pos); }; o.test={at:(t,k,x)=>{ cur=t; part=k; again=false; play(false); pos=Math.min(x,end()); hold=0; show(); },O,see}; const size=()=>{ const w=$('stage').clientWidth, h=$('stage').clientHeight, d=Math.min(2,devicePixelRatio||1,1400/Math.max(w,h)); return w&&h?[Math.round(w*d),Math.round(h*d)]:null; }; fullSize=size()||[600,600]; S=await o.start($('cv'),...fullSize,O,F); const fit=()=>{ const z=size(); if(!z) return; fullSize=z; S.resize(...z.map(x=>Math.round(x*SIZES[coarse]))); S.frame(start[now()]+pos); dirty=true; /* drawn at once: a new size clears the picture, and waiting for the next frame shows as a flicker (the user's fix) */ };
  for(let i=0,t=0;i<S.SCENES.length;i++){ start[i]=t; len[i]=S.SCENES[i][0]; t+=len[i]; } msg.textContent=''; ready=true; if(o.quiet){ playing=false; S.frame(0); } show(); new ResizeObserver(fit).observe($('stage')); }
catch(e){ console.error(e); msg.textContent=/downloaded/.test(e?.message)?e.message:"The 3D library couldn't load.\nCheck your connection, then reload the page."; }
requestAnimationFrame(loop);
