// The page: draws the two dogs on top of the physics, and connects the sliders to their mind (sim.js).
import {createSim,DT,TAPE,mark,kept,keptTail,keptSim} from './sim.js';
const $=i=>document.getElementById(i), clamp=(x,a,b)=>x<a?a:x>b?b:x, BLUE='#6fa3e8', YELLOW='#f2b632';
const msg=(t,done)=>{ $('msgT').textContent=t; if(done!==undefined) $('bar').firstElementChild.style.width=Math.max(3,done*100)+'%'; $('bar').hidden=done===undefined; };

/* ---- controls ---- */
// The ways he can get up. Each has its own body, saved brains and usual strength.
const HISTORY=window.ATTEMPTS, WAYS=HISTORY||{ fours:{name:'Four legs',xml:'body-fours.xml',copies:'copies-fours.json',power:.5}, bow:{name:'Bow',xml:'body-fours.xml',copies:'copies-bow.json',power:.5}, back:{name:'Backwards',xml:'body-backwards.xml',copies:'copies-backwards.json',power:1} };
const KEY=HISTORY?'attempts.v1':'gettingUp.v2', store={get(){ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch{ return {}; } },set(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch{} }};
const pct=v=>Math.round(v*100)+'%'; let copies=[];
const SL={ age:["How long they've been merged",0,14,1,14,v=>copies[v]?.name||''], power:['Strength',.3,1.2,.05,.5,pct], floor:['Floor',.2,1.6,.05,1,v=>v<.35?'slippery tiles':v<.6?'smooth wood':v<.85?'worn floor':v<1.2?'dry floor':'carpet'], speed:['Speed of time',.1,1,.05,1,v=>v===1?'normal':pct(v)] };
const TG={ again:['Drop him again by himself',true], who:['Colour them blue and yellow',false] };
const val={...Object.fromEntries(Object.entries(SL).map(([k,s])=>[k,s[4]])),...Object.fromEntries(Object.entries(TG).map(([k,s])=>[k,s[1]])),body:false,follow:true,way:Object.keys(WAYS)[0]}; { const o=store.get(); for(const k in val) if(typeof o[k]===typeof val[k]&&(!SL[k]||o[k]>=SL[k][1]&&o[k]<=SL[k][2])) val[k]=o[k]; if(!WAYS[val.way]) val.way=Object.keys(WAYS)[0]; }
if(!HISTORY) $('t-all').insertAdjacentHTML('beforeend',`<div class="seg" role="group" aria-label="What he does">${Object.entries(WAYS).map(([k,w])=>`<button type="button" data-way="${k}">${w.name}</button>`).join('')}</div>`);
else { // the history page: pick an attempt, then how long he had practised
  $('t-pick').innerHTML=Object.entries(WAYS).map(([k,w])=>`<button type="button" data-way="${k}">${w.name}<small>${w.small}</small></button>`).join('');
  for(const b of document.querySelectorAll('[data-tab]')) b.onclick=()=>tab(b.dataset.tab); }
function tab(t){ for(const b of document.querySelectorAll('[data-tab]')){ b.classList.toggle('on',b.dataset.tab===t); b.setAttribute('aria-pressed',b.dataset.tab===t); $('t-'+b.dataset.tab).hidden=b.dataset.tab!==t; } }
function chips(){ if(!HISTORY||!copies.length) return; const box=$('times'); if(box.dataset.for!==val.way){ box.dataset.for=val.way; $('about').textContent=WAYS[val.way].about; box.innerHTML=copies.map((c,i)=>`<button type="button" data-age="${i}">${c.name}</button>`).join(''); for(const b of box.children) b.onclick=()=>{ if(b.classList.contains('on')) return; val.age=+b.dataset.age; live(); apply(); if(sim){ mark('change',WAYS[val.way].name+' · '+copies[val.age].name); sim.same(); } pause(false); }; }
  for(const b of box.children){ const on=+b.dataset.age===val.age; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); } }
for(const [k,[name,lo,hi,step,def]] of Object.entries(SL)) $('t-all').insertAdjacentHTML('beforeend',`<div class="sl" data-def="${def}"><label for="${k}">${name}</label><input type="range" id="${k}" min="${lo}" max="${hi}" step="${step}" value="${val[k]}"><span class="val" id="${k}V"></span></div>`);
for(const [k,[name]] of Object.entries(TG)) $('t-all').insertAdjacentHTML('beforeend',`<label class="sw" for="${k}"><span>${name}</span><input type="checkbox" id="${k}"></label>`);
let sim=null, saving=0;
for(const row of document.querySelectorAll('.sl')){ const r=row.querySelector('input'), b=document.createElement('button'); b.className='rs'; b.type='button'; b.textContent='↺'; b.title='Reset to default'; b.setAttribute('aria-label','Reset '+row.querySelector('label').textContent); row.mark=()=>row.classList.toggle('changed',Math.abs(+r.value-row.dataset.def)>1e-9);
  b.onclick=()=>{ if(!row.classList.contains('changed')) return; r.value=row.dataset.def; for(const t of ['input','change']) r.dispatchEvent(new Event(t,{bubbles:true})); }; row.insertBefore(b,r); r.addEventListener('input',()=>{ val[r.id]=+r.value; apply(); });
  r.addEventListener('change',()=>{ if(r.id!=='speed'){ live(); if(sim){ mark(r.id==='age'?'change':'same',r.id==='age'?copies[val.age].name:SL[r.id][0]+' '+SL[r.id][5](val[r.id])); sim.same(); } pause(false); } }); }      // the same heap again, so you can compare
function apply(){ for(const k in SL){ $(k).value=val[k]; $(k+'V').textContent=SL[k][5](val[k]); $(k).closest('.sl').mark(); } for(const k in TG) $(k).checked=val[k]; chips(); if(sim){ sim.S.age=val.age; sim.S.power=val.power; sim.S.floor=val.floor; sim.S.again=val.again; } look?.(); clearTimeout(saving); saving=setTimeout(()=>store.set(val),300); }
for(const k in TG) $(k).addEventListener('change',e=>{ val[k]=e.target.checked; apply(); });
// Change what he does: a fresh body and brains, a new heap.
let busy=0; const sims={};
async function way(k,fresh){ const w=WAYS[k], me=++busy; if(!sims[k]){ const [xml,brains]=await Promise.all([file(w.xml,'text'),file(w.copies,'json')]); sims[k]=await createSim({mj:engine,xml,brains,way:w.kind||k}); sims[k].copies=brains; sims[k].way=k; } if(me!==busy) return;
  const other=sim&&sim!==sims[k]; live(); sim=sims[k]; copies=sim.copies; val.way=k; const last=copies.length-1, ageRow=$('age').closest('.sl'); $('age').max=last; ageRow.dataset.def=last; ageRow.hidden=!last||!!HISTORY; $('power').closest('.sl').dataset.def=w.power; if(fresh){ val.age=w.start??last; val.power=w.power; } val.age=Math.min(val.age,last);
  for(const b of document.querySelectorAll('[data-way]')){ b.classList.toggle('on',b.dataset.way===k); b.setAttribute('aria-pressed',b.dataset.way===k); } apply(); mark(other?'change':'new',HISTORY||other?w.name+(HISTORY?' · '+copies[val.age].name:''):'New heap'); sim.drop(); }
for(const b of document.querySelectorAll('[data-way]')) b.onclick=()=>{ if(!engine||b.classList.contains('on')) return; way(b.dataset.way,true).then(()=>{ if(HISTORY) tab('age'); }).catch(e=>{ $('sub').textContent="Couldn't load that one. Check your connection and tap again."; }); pause(false); };
let paused=false, past=null;      // past: which kept pose is on show, or null for live
const pause=p=>{ paused=p; $('bPause').textContent=p?'▶':'❚❚'; $('bPause').setAttribute('aria-label',p?'Play':'Pause'); $('bPause').title=(p?'Play':'Pause')+' (Space)'; };
const live=()=>{ past=null; }, go=i=>{ const r=TAPE; past=clamp(Math.round(i),r.from,r.n-1); if(past>=r.n-1) past=null; };
const hop=k=>{ if(!sim) return; pause(true); if(past===null&&k>0) return; go((past??TAPE.n-1)+k); };
for(const [id,k] of [['bBack',-1],['bOn',1]]){ const b=$(id); let wait=0, held=false; const stop=()=>{ clearTimeout(wait); clearInterval(wait); wait=0; };      // tap: one pose. Hold: keeps going.
  b.addEventListener('pointerdown',()=>{ held=false; stop(); wait=setTimeout(()=>{ held=true; wait=setInterval(()=>hop(k),70); },380); }); for(const t of ['pointerup','pointercancel','pointerleave']) b.addEventListener(t,stop); b.addEventListener('contextmenu',e=>e.preventDefault());
  b.onclick=()=>{ if(!held) hop(k); held=false; }; }
$('bLive').onclick=()=>{ live(); pause(false); };
$('scrub').addEventListener('input',e=>{ if(!sim) return; pause(true); go(+e.target.value); });
{ const t=$('track'); let on=false; const to=e=>{ if(!sim) return; const b=t.getBoundingClientRect(), r=TAPE; pause(true); const x=clamp((e.clientX-b.left)/b.width,0,1), px=b.width/Math.max(1,r.n-1-r.from); let i=Math.round(r.from+x*(r.n-1-r.from)), best=9; for(const m of r.marks){ const d=Math.abs(m.i-i)*px+(m.kind==='auto'?3:0); if(d<best){ best=d; i=m.i; } } go(i); };      // anywhere on the strip, from one edge of the window to the other
  t.addEventListener('pointerdown',e=>{ if(on) return; on=e.pointerId+1; t.classList.add('hold'); t.setPointerCapture(e.pointerId); to(e); }); t.addEventListener('pointermove',e=>{ if(on===e.pointerId+1) to(e); });
  for(const n of ['pointerup','pointercancel']) t.addEventListener(n,e=>{ if(on===e.pointerId+1){ on=false; t.classList.remove('hold'); } });
  t.addEventListener('touchstart',e=>e.preventDefault(),{passive:false}); }      // so a drag from the very edge doesn't flip Safari back a page
// Keys: Space plays and pauses, , and . (or the arrows) move one pose. A clicked button lets go of the keyboard, so Space doesn't press it again.
addEventListener('click',e=>{ const b=e.target.closest?.('button,label,input[type=checkbox]'); if(b&&e.detail>0) document.activeElement?.blur(); });
addEventListener('keydown',e=>{ if((e.key===' '||e.key==='k')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(BUTTON|A)$/.test(e.target.tagName)&&e.target.type!=='checkbox'){ e.preventDefault(); if(!e.repeat) pause(!paused); return; } if(e.target.type==='range') return; if(e.key===','||e.key==='ArrowLeft') hop(-1); else if(e.key==='.'||e.key==='ArrowRight') hop(1); });
const ago=()=>past===null?0:(TAPE.n-1-past)*DT;
// The markers: a gap where he is dropped again by himself, a flag where you changed something.
const FLAG={new:'#fff',same:'#6fa3e8',change:'#f2b632'}; let drawn='';
function marks(){ const c=$('marks'), w=$('track').clientWidth, hold=$('track').classList.contains('hold'), r=TAPE, key=[w,r.n,r.from,r.marks.length,hold].join(); if(key===drawn||!w) return; drawn=key; const d=Math.min(devicePixelRatio,3); if(c.width!==Math.round(w*d)){ c.width=Math.round(w*d); c.height=Math.round(24*d); }
  const g=c.getContext('2d'), px=w/Math.max(1,r.n-1-r.from), y=hold?7:10, h=hold?11:5; g.setTransform(d,0,0,d,0,0); g.clearRect(0,0,w,24); let last=-99; g.fillStyle='#1a1514'; for(const m of r.marks) if(m.kind==='auto'){ const x=(m.i-r.from)*px; if(x-last<6) continue; last=x; g.fillRect(x-1,y,2,h); }
  for(const m of r.marks) if(m.kind!=='auto'){ const x=clamp((m.i-r.from)*px,3.5,w-3.5); g.fillStyle='#1a1514'; g.fillRect(x-2,y,4,h); g.beginPath(); g.moveTo(x-5,y-9); g.lineTo(x+5,y-9); g.lineTo(x+5,y-3.5); g.lineTo(x,y+1.5); g.lineTo(x-5,y-3.5); g.fill(); g.fillStyle=FLAG[m.kind]; g.fillRect(x-1,y,2,h); g.beginPath(); g.moveTo(x-3.5,y-7.5); g.lineTo(x+3.5,y-7.5); g.lineTo(x+3.5,y-4); g.lineTo(x,y-.5); g.lineTo(x-3.5,y-4); g.fill(); } }
function tip(){ const t=$('tip'), hold=$('track').classList.contains('hold'); let m=null; if(hold||past!==null) for(const k of TAPE.marks) if(k.i<=(past??TAPE.n-1)) m=k; t.hidden=!hold||!m; if(t.hidden) return; t.textContent=m.label; const w=$('track').clientWidth, x=((past??TAPE.n-1)-TAPE.from)/Math.max(1,TAPE.n-1-TAPE.from)*w, half=t.offsetWidth/2+6; t.style.left=clamp(x,half,w-half)+'px'; }
function player(){ marks(); tip(); const r=TAPE, s=$('scrub'); s.min=r.from; s.max=Math.max(r.from+1,r.n-1); s.value=past??r.n-1; $('track').style.setProperty('--at',((past??r.n-1)-r.from)/Math.max(1,r.n-1-r.from)); const a=ago(); $('bLive').textContent=past===null?'Live':a<60?'-'+a.toFixed(a<10?2:1)+' s':'-'+Math.floor(a/60)+':'+String(Math.floor(a%60)).padStart(2,'0'); $('bLive').classList.toggle('past',past!==null); }
$('bPause').onclick=()=>pause(!paused); $('bNew').onclick=()=>{ live(); if(sim){ mark('new','New heap'); sim.drop(); } pause(false); }; $('bSame').onclick=()=>{ live(); if(sim){ mark('same','Same heap'); sim.same(); } pause(false); }; $('bPush').onclick=()=>{ live(); const a=Math.random()*6.28; sim?.push(Math.cos(a),Math.sin(a)); pause(false); };

/* ---- the divider ---- */
{ const sp=$('split'), root=document.documentElement, wide=()=>matchMedia('(min-width:820px)').matches, key=()=>'gettingUp.split'+(wide()?'W':''); let on=false, p=null;
  const put=()=>{ root.style.removeProperty('--ph'); root.style.removeProperty('--pw'); if(p) root.style.setProperty(wide()?'--pw':'--ph',(100-p)+'%'); dispatchEvent(new Event('resize')); };
  const load=()=>{ let v=NaN; try{ v=parseFloat(localStorage.getItem(key())); }catch{} p=v>=15&&v<=85?v:null; put(); }; load(); matchMedia('(min-width:820px)').addEventListener('change',load);
  sp.addEventListener('pointerdown',e=>{ on=true; sp.classList.add('dragging'); root.classList.add('drag'); sp.setPointerCapture(e.pointerId); e.preventDefault(); });
  sp.addEventListener('pointermove',e=>{ if(!on) return; const r=$('app').getBoundingClientRect(); p=clamp(wide()?(e.clientX-r.left)/r.width*100:(e.clientY-r.top+22)/r.height*100,15,85); put(); });
  const end=()=>{ if(!on) return; on=false; sp.classList.remove('dragging'); root.classList.remove('drag'); try{ localStorage.setItem(key(),p); }catch{} }; sp.addEventListener('pointerup',end); sp.addEventListener('pointercancel',end); }

/* ---- loading ---- */
const sizes={'mujoco.wasm':6143410,'skin-data.json':7596750}; const got={};
async function file(n,as='arrayBuffer'){ const r=await fetch((sizes[n]||n==='skin.json'?'../shared/':'')+n); if(!r.ok) throw Error(n+' did not load'); if(!sizes[n]||!r.body) return r[as](); const rd=r.body.getReader(), parts=[]; let t=0; for(;;){ const {done,value}=await rd.read(); if(done) break; parts.push(value); t+=value.length; got[n]=t; msg('Loading the two dogs',Object.values(got).reduce((a,b)=>a+b,0)/Object.values(sizes).reduce((a,b)=>a+b,0)); } const o=new Uint8Array(t); let k=0; for(const p of parts){ o.set(p,k); k+=p.length; } return o.buffer; }
// numbers packed as text, because some viewers won't pass plain data files on
const packed=async n=>{ const s=atob(JSON.parse(new TextDecoder().decode(await file(n))).base64), o=new Uint8Array(s.length); for(let i=0;i<s.length;i++) o[i]=s.charCodeAt(i); return o.buffer; };
let THREE, look=null, draw=null, engine=null;
async function start(){
  const [{default:load},wasm]=await Promise.all([import('../shared/mujoco.js'),file('mujoco.wasm')]);
  engine=await load({wasmBinary:new Uint8Array(wasm)}); await way(val.way,!store.get().way);
  try{ THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }
  catch{ msg("Can't download the 3D part (three.js). Check your connection and reload. The simulation is still running."); }
  if(THREE){ const [skin,meta]=await Promise.all([packed('skin-data.json'),file('skin.json','json')]); stage(skin,meta); $('msg').hidden=true; }
  window.lab={get sim(){ return sim; },way,val,hop,go,live,pause,get past(){ return past; },TAPE,mb:()=>TAPE.bytes/1e6,apply,cam:v=>stage.cam?.(v)}; requestAnimationFrame(frame); }

/* ---- the stage ---- */
function stage(bin,meta){ const cv=$('cv'), R=new THREE.WebGLRenderer({canvas:cv,antialias:true}); R.setPixelRatio(Math.min(devicePixelRatio,2)); R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
  const RED=new THREE.Color('#b93424'), sc=new THREE.Scene(); sc.background=RED; sc.fog=new THREE.Fog(RED,6,15); const cam=new THREE.PerspectiveCamera(34,1,.05,60);
  sc.add(new THREE.HemisphereLight('#fff6ee','#c4604a',1.9)); const sun=new THREE.DirectionalLight('#fff',2.3); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{left:-1.7,right:1.7,top:1.7,bottom:-1.7,near:.5,far:9}); sun.shadow.radius=5; sun.shadow.bias=-.0006; sc.add(sun,sun.target);
  // floor: big soft spots, so you can see him travel
  const fc=document.createElement('canvas'); fc.width=fc.height=512; const g=fc.getContext('2d'); g.fillStyle='#c33a29'; g.fillRect(0,0,512,512); g.fillStyle='#a92d1f'; for(const [x,y,a,b,t] of [[90,110,52,40,.4],[300,70,34,28,1],[430,210,58,46,2],[190,280,40,52,.2],[350,390,50,36,1.4],[70,420,36,30,.7]]){ g.beginPath(); g.ellipse(x,y,a,b,t,0,7); g.fill(); }
  const ft=new THREE.CanvasTexture(fc); ft.colorSpace=THREE.SRGBColorSpace; ft.wrapS=ft.wrapT=THREE.RepeatWrapping; ft.repeat.set(20,20); ft.anisotropy=8; const floor=new THREE.Mesh(new THREE.PlaneGeometry(50,50),new THREE.MeshStandardMaterial({map:ft,roughness:.95})); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; sc.add(floor);
  // the skin
  const n=meta.verts; let o=0; const cut=(T,c)=>{ const a=new T(bin,o,c); o+=a.byteLength; return a; }, pos=cut(Int16Array,n*4), nor=cut(Int8Array,n*4), col=cut(Uint8Array,n*4), si=cut(Uint8Array,n*4), sw=cut(Uint8Array,n*4), idx=cut(Uint32Array,meta.index);
  const geo=new THREE.BufferGeometry(); const P=new Float32Array(n*3), C=new Uint8Array(n*4), Cw=new Uint8Array(n*4), lin=new Uint8Array(256).map((_,i)=>Math.round(((i/255)**2.2)*255)); const twin=meta.joints.map(j=>/^Twin/.test(j.name)), tint=[[.16,.35,.8],[.95,.52,.04]];
  for(let i=0;i<n;i++){ let t=0; for(let k=0;k<4;k++) if(twin[si[i*4+k]]) t+=sw[i*4+k]/255; const w=meta.joints[0]&&si[i*4]===0?.5:t; for(let c=0;c<3;c++){ P[i*3+c]=pos[i*4+c]/32767*meta.scale; const l=lin[col[i*4+c]]; C[i*4+c]=l; Cw[i*4+c]=l*(tint[0][c]*(1-w)+tint[1][c]*w); } C[i*4+3]=Cw[i*4+3]=255; }
  geo.setAttribute('position',new THREE.BufferAttribute(P,3)); geo.setAttribute('normal',new THREE.BufferAttribute(nor,4,true)); geo.setAttribute('skinIndex',new THREE.BufferAttribute(si,4)); geo.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4,true)); geo.setIndex(new THREE.BufferAttribute(idx,1));
  const plain=new THREE.BufferAttribute(C,4,true), tinted=new THREE.BufferAttribute(Cw,4,true); geo.setAttribute('color',plain);
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.02}), mesh=new THREE.SkinnedMesh(geo,mat); mesh.frustumCulled=false; mesh.receiveShadow=true;
  // Bones hang free: each is put where the physics says its piece of body is.
  const J=meta.joints, bone=J.map(()=>{ const b=new THREE.Bone(); sc.add(b); return b; }), at=Object.fromEntries(J.map((j,i)=>[j.name,i])); mesh.bind(new THREE.Skeleton(bone,J.map(j=>new THREE.Matrix4().makeTranslation(-j.p[0],-j.p[1],-j.p[2]))),new THREE.Matrix4()); sc.add(mesh);
  // the physics body: shown on request, and it always casts the shadow
  const {M}=sim, caps=[], bodies={}; for(let b=0;b<M.nbody;b++) bodies[M.body(b).name]=b; const gt=M.geom_type, gs=Array.from(M.geom_size), gb=Array.from(M.geom_bodyid), gp=Array.from(M.geom_pos), gq=Array.from(M.geom_quat);
  const V3=(x,y,z,t=new THREE.Vector3())=>t.set(y,z,x), Qn=(w,x,y,z,t=new THREE.Quaternion())=>t.set(y,z,x,w);       // physics: x front, y side, z up. Screen: z front, x side, y up.
  const group=[]; for(let b=0;b<M.nbody;b++){ const G=new THREE.Group(); sc.add(G); group.push(G); }
  for(let i=1;i<M.ngeom;i++){ const r=gs[3*i], h=gt[i]===3?gs[3*i+1]:0, name=M.body(gb[i]).name, m=new THREE.Mesh(new THREE.CapsuleGeometry(r,h*2,4,12),new THREE.MeshStandardMaterial({color:name[0]==='T'?YELLOW:name[0]==='B'?BLUE:'#ddd',roughness:.6,colorWrite:false,depthWrite:false})); m.castShadow=true; V3(gp[3*i],gp[3*i+1],gp[3*i+2],m.position); Qn(gq[4*i],gq[4*i+1],gq[4*i+2],gq[4*i+3],m.quaternion); group[gb[i]].add(m); caps.push(m); }
  look=()=>{ geo.setAttribute('color',val.who?tinted:plain); mesh.visible=!val.body; for(const c of caps){ c.material.colorWrite=c.material.depthWrite=val.body; } }; look();

  const tv=new THREE.Vector3(), tq=new THREE.Quaternion(), wq=new THREE.Quaternion(), e=new THREE.Euler();
  const pose=()=>{ const now=past??TAPE.n-1, {p,h}=kept(now), B=n=>{ const b=bodies[n]; return [V3(p[3*b],p[3*b+1],p[3*b+2],new THREE.Vector3()),Qn(h[4*b],h[4*b+1],h[4*b+2],h[4*b+3],new THREE.Quaternion())]; };
    group.forEach((G,b)=>{ V3(p[3*b],p[3*b+1],p[3*b+2],G.position); Qn(h[4*b],h[4*b+1],h[4*b+2],h[4*b+3],G.quaternion); });
    const W=B('waist'), rest=n=>tv.fromArray(J[at[n]].p), waist=new THREE.Vector3().fromArray(J[at.Waist].p), set=(n,pos,q)=>{ const b=bone[at[n]]; b.position.copy(pos); b.quaternion.copy(q); };
    set('Waist',W[0],W[1]);
    for(const [k,tw,left,w] of [['B','',1,0],['T','Twin ',-1,1]]){ const N=n=>tw?tw+n[0].toLowerCase()+n.slice(1):n, pel=B(k+'pelvis'); const place=(n,from,origin,q)=>set(n,rest(n).clone().sub(from).applyQuaternion(q).add(origin),q);
      const be=B(k+'belly'); set(N('Hips'),pel[0],pel[1]); set(N('Belly'),be[0],be[1]);
      for(const s of 'LR'){ const th=B(k+'thigh'+s), sh=B(k+'shin'+s), fo=B(k+'foot'+s), to=B(k+'toe'+s), hip=new THREE.Vector3().fromArray(J[at[N('Hip')+' '+s]].p); set(N('Hip')+' '+s,th[0],pel[1].clone().slerp(th[1],.5)); place(N('Thigh')+' '+s,hip,th[0],th[1]); set(N('Knee')+' '+s,sh[0],sh[1]); set(N('Hock')+' '+s,fo[0],fo[1]); set(N('Ball')+' '+s,to[0],to[1]); place(N('Toes')+' '+s,new THREE.Vector3().fromArray(J[at[N('Ball')+' '+s]].p),to[0],to[1]); }
      // tail: the physics moves its root; the rest of it follows a moment later, so it whips
      const t=B(k+'tail'), H=k=>Qn(...keptTail(now,k,w),new THREE.Quaternion()), H0=H(0); const name=['Tail 1','Tail 2','Tail 3','Tail tip'].map(N); let P=t[0].clone(), q=t[1].clone(); set(name[0],P,q);
      for(let i=1;i<4;i++){ const a=new THREE.Vector3().fromArray(J[at[name[i]]].p).sub(tv.fromArray(J[at[name[i-1]]].p)); P=P.clone().add(a.applyQuaternion(q)); const lag=H0.clone().invert().multiply(H(i*3)), curl=new THREE.Quaternion().slerp(H0,.22); q=q.clone().multiply(new THREE.Quaternion().slerp(lag,.45)).multiply(curl); set(name[i],P,q); } } };

  // camera: drag to look round, pinch or scroll to zoom, tap him to push him
  const mid=new THREE.Vector3(0,.95,0); let yaw=.75, pitch=.12, dist=5.6, W=1,H=1; const ptr=new Map(); let pinch=0, moved=0, downAt=0, tap=null; const ray=new THREE.Raycaster();
  cv.addEventListener('pointerdown',e=>{ if(ptr.size>=2) return; ptr.set(e.pointerId,[e.clientX,e.clientY]); cv.setPointerCapture(e.pointerId); if(ptr.size===1){ moved=0; downAt=performance.now(); tap=e; } else tap=null; if(ptr.size===2){ const [a,b]=[...ptr.values()]; pinch=Math.hypot(a[0]-b[0],a[1]-b[1]); } });
  cv.addEventListener('pointermove',e=>{ const o=ptr.get(e.pointerId); if(!o) return; const dx=e.clientX-o[0], dy=e.clientY-o[1]; ptr.set(e.pointerId,[e.clientX,e.clientY]); moved+=Math.abs(dx)+Math.abs(dy); if(ptr.size===2){ const [a,b]=[...ptr.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(pinch&&d) dist=clamp(dist*pinch/d,1.6,9); pinch=d; } else { yaw-=dx*.008; pitch=clamp(pitch+dy*.006,-.02,1.45); } });
  const lift=e=>{ if(!ptr.delete(e.pointerId)) return; pinch=0; if(e.type==='pointerup'&&tap&&moved<10&&performance.now()-downAt<400){ const r=cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam); for(const c of caps) c.updateWorldMatrix(true,false); const h=ray.intersectObjects(caps)[0]; if(h){ live(); const d=ray.ray.direction, l=Math.hypot(d.x,d.z)||1; sim.push(d.z/l,d.x/l,.8); } } tap=null; };
  cv.addEventListener('pointerup',lift); cv.addEventListener('pointercancel',lift); cv.addEventListener('wheel',e=>{ dist=clamp(dist*Math.exp(e.deltaY*.001),1.6,9); e.preventDefault(); },{passive:false});
  function size(){ const w=$('view').clientWidth, h=$('view').clientHeight; if(!w||!h) return; W=w; H=h; R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); draw(); }
  draw=()=>{ const w=group[bodies.waist].position; { const k=past===null?.08:1; mid.x+=(w.x-mid.x)*k; mid.z+=(w.z-mid.z)*k; } const look=new THREE.Vector3(mid.x,.5,mid.z), far=dist*Math.max(1,.62/cam.aspect); cam.position.set(look.x+Math.sin(yaw)*Math.cos(pitch)*far,look.y+Math.sin(pitch)*far+.05,look.z+Math.cos(yaw)*Math.cos(pitch)*far); cam.lookAt(look); floor.position.set(Math.round(w.x/2.5)*2.5,0,Math.round(w.z/2.5)*2.5); sun.position.set(w.x+1.6,4.6,w.z+1.9); sun.target.position.set(w.x,.6,w.z); R.render(sc,cam); };
  stage.pose=pose; stage.cam=v=>{ if(v){ [yaw,pitch,dist]=v; } return [yaw,pitch,dist]; }; pose(); addEventListener('resize',size); size(); }

/* ---- every frame ---- */
let was=0, owed=0, frames=0, since=0;
const SAY={fours:['He\'s up!','Trying to get up'],back:['He\'s up!','Trying to get up'],bow:['Bow!','Getting into his bow'],tail:['Propped up!','Trying to get up']};
function words(){ const S=past===null?sim.S:kept(past).S, one=past===null?sim:keptSim(past), [yes,no]=SAY[WAYS[one.way].kind||one.way], tail=HISTORY&&S.up&&S.tail?', on his tail':'', when=(HISTORY?[one===sim?'':WAYS[one.way].name,one.copies[S.age].name]:[one===sim?'':WAYS[one.way].name]).filter(Boolean).map(x=>x+' · ').join(''); $('state').textContent=S.state==='drop'?'Dropped in a heap':S.up?yes:S.fell?'Fell over again':no; $('sub').textContent=S.state==='drop'?when.slice(0,-3):when+(S.up?`It took ${S.took.toFixed(1)} s${tail}`:`${S.t.toFixed(1)} s`); $('score').textContent=sim.S.tries?`${sim.S.ups} of ${sim.S.tries} tries`:''; }
function frame(t){ requestAnimationFrame(frame); const gap=Math.min(.1,(t-was)/1000||0); was=t; if(!paused){ owed+=gap*val.speed; let k=0; while(owed>=DT&&k++<4){ if(past===null) sim.step(); else go(past+1); owed-=DT; } if(k>4) owed=0; }
  if(draw){ stage.pose(); draw(); } player(); frames++; if(t-since>500){ $('fps').textContent=Math.round(frames*1000/(t-since))+' fps'; frames=0; since=t; } if(frames%6===0) words(); }
start().catch(e=>{ console.error(e); msg("This couldn't start: "+e.message+'. Reload to try again.'); });
