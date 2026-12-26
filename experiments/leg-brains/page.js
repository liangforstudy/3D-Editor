// The page: draws the two dogs on top of the physics, and connects the sliders to their mind (sim.js).
import {createSim,DT} from './sim.js';
const $=i=>document.getElementById(i), clamp=(x,a,b)=>x<a?a:x>b?b:x, BLUE='#6fa3e8', YELLOW='#f2b632';
const msg=(t,done)=>{ $('msgT').textContent=t; if(done!==undefined) $('bar').firstElementChild.style.width=Math.max(3,done*100)+'%'; $('bar').hidden=done===undefined; };

/* ---- controls ---- */
const store={get(){ try{ return JSON.parse(localStorage.getItem('legBrains.v1'))||{}; }catch{ return {}; } },set(o){ try{ localStorage.setItem('legBrains.v1',JSON.stringify(o)); }catch{} }};
const pct=v=>Math.round(v*100)+'%', word=v=>v<.12?'furious':v<.42?'grumpy':v<.58?'calm':v<.85?'happy':'overjoyed';
const SL={ m0:['moods','Blue, left leg',0,1,.01,.7,word,BLUE], m1:['moods','Blue, right leg',0,1,.01,.7,word,BLUE], m2:['moods','Yellow, left leg',0,1,.01,.75,word,YELLOW], m3:['moods','Yellow, right leg',0,1,.01,.6,word,YELLOW],
  close:['together','How close the two dogs are',0,1,.01,0,pct], patience:['together','Patience before waving',0,6,.1,1,v=>v.toFixed(1)+' s'], tire:['together','How fast legs tire',0,3,.05,1,v=>v?v.toFixed(2)+'x':'never'],
  speed:['look','Speed',.1,1,.05,1,pct] };
const TG={ wag:['together','Tails wag',true], help:['together','Help him up when he falls',true], who:['look','Colour them blue and yellow',false], body:['look','Show his physics body',false], follow:['look','Follow him',true] };
const val={...Object.fromEntries(Object.entries(SL).map(([k,s])=>[k,s[5]])),...Object.fromEntries(Object.entries(TG).map(([k,s])=>[k,s[2]]))}; { const o=store.get(); for(const k in val) if(typeof o[k]===typeof val[k]&&(typeof o[k]==='boolean'||o[k]>=SL[k][2]&&o[k]<=SL[k][3])) val[k]=o[k]; }
for(const [k,[tab,name,lo,hi,step,def,show,c]] of Object.entries(SL)) $('t-'+tab).insertAdjacentHTML('beforeend',`<div class="sl" data-def="${def}" ${c?`style="--c:${c}"`:''}><label for="${k}">${name}</label><input type="range" id="${k}" min="${lo}" max="${hi}" step="${step}" value="${val[k]}"><span class="val" id="${k}V"></span></div>`);
for(const [k,[tab,name]] of Object.entries(TG)) $('t-'+tab).insertAdjacentHTML('beforeend',`<label class="sw" for="${k}"><span>${name}</span><input type="checkbox" id="${k}" ${val[k]?'checked':''}></label>`);
for(const row of document.querySelectorAll('.sl')){ const r=row.querySelector('input'), def=+row.dataset.def, b=document.createElement('button'); b.className='rs'; b.type='button'; b.textContent='↺'; b.title='Reset to default'; b.setAttribute('aria-label','Reset '+row.querySelector('label').textContent); const mark=()=>row.classList.toggle('changed',Math.abs(+r.value-def)>1e-9); b.onclick=()=>{ if(!row.classList.contains('changed')) return; r.value=def; r.dispatchEvent(new Event('input',{bubbles:true})); }; row.insertBefore(b,r); r.addEventListener('input',()=>{ val[r.id]=+r.value; scene(''); apply(); }); row.mark=mark; }
let sim=null, saving=0;
function apply(){ for(const k in SL){ $(k).value=val[k]; $(k+'V').textContent=SL[k][6](val[k]); $(k).closest('.sl').mark(); } for(const k in TG) $(k).checked=val[k];
  if(sim){ const S=sim.S; S.mood=[val.m0,val.m1,val.m2,val.m3]; S.close=val.close; S.patience=val.patience; S.tire=val.tire; S.wag=val.wag; S.help=val.help; } look?.(); clearTimeout(saving); saving=setTimeout(()=>store.set(val),300); }
for(const k in TG) $(k).addEventListener('change',e=>{ val[k]=e.target.checked; apply(); });
const SCENES={ standing:['Standing','Not close at all',{m0:.7,m1:.7,m2:.75,m3:.6,close:0}], chaos:['Chaos','All four legs furious',{m0:.12,m1:.3,m2:0,m3:0,close:0,patience:.3}], joy:['Overjoyed','Wags himself off his feet',{m0:1,m1:1,m2:1,m3:1,close:.3,patience:.5}], tired:['Worn out','His legs give way',{m0:.6,m1:.6,m2:.8,m3:.8,close:0},s=>{ const b=s.S.bottom*2; s.S.stamina[b]=.2; s.S.stamina[b+1]=.14; }],
  four:['All fours','Best friends',{m0:.8,m1:.8,m2:.8,m3:.8,close:1},s=>s.friends('four')], rest:['Sit and rest','Feet standing on feet',{m0:.65,m1:.65,m2:.65,m3:.65,close:1},s=>s.friends('rest')], alt:['Rest, legs down','His legs miss and land on the floor',{m0:.65,m1:.65,m2:.65,m3:.65,close:1},s=>s.friends('alt')], trip:['Tumble','Trips and goes head over heels',{m0:.7,m1:.7,m2:.7,m3:.7,close:0},s=>s.trip()] };
$('t-scenes').innerHTML=Object.entries(SCENES).map(([k,[n,t]])=>`<button data-s="${k}">${n}<small>${t}</small></button>`).join('');
const scene=k=>{ for(const b of $('t-scenes').children) b.classList.toggle('on',b.dataset.s===k); };
$('t-scenes').addEventListener('click',e=>{ const b=e.target.closest('button'), s=b&&SCENES[b.dataset.s]; if(!s||!sim) return; Object.assign(val,{patience:1,wag:true},s[2]); scene(b.dataset.s); apply(); pause(false); if(['standing','chaos','joy','tired'].includes(b.dataset.s)) sim.reset(0); s[3]?.(sim); });
$('tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; for(const q of $('tabs').children){ q.classList.toggle('on',q===b); q.setAttribute('aria-pressed',q===b); $('t-'+q.dataset.t).hidden=q!==b; } });
let paused=false; const pause=p=>{ paused=p; $('bPause').textContent=p?'Play':'Pause'; };
$('bPause').onclick=()=>pause(!paused); $('bReset').onclick=()=>{ sim?.reset(0); pause(false); }; $('bHelp').onclick=()=>sim?.help(); $('bPush').onclick=()=>{ const a=Math.random()*6.28; sim?.push(Math.cos(a),Math.sin(a)); pause(false); };
$('bars').innerHTML=['Blue L','Blue R','Yellow L','Yellow R'].map((n,i)=>`<span>${n}</span><i><b style="background:${i<2?BLUE:YELLOW}"></b></i>`).join('');

/* ---- the divider ---- */
{ const sp=$('split'), root=document.documentElement, wide=()=>matchMedia('(min-width:820px)').matches, key=()=>'legBrains.split'+(wide()?'W':''); let on=false, p=null;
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
let THREE, look=null, draw=null;
async function start(){
  const [{default:load},wasm,xml,stand,tumble,poses]=await Promise.all([import('../shared/mujoco.js'),file('mujoco.wasm'),file('body.xml','text'),packed('stand-data.json'),file('roll.json','json').catch(()=>null),file('poses.json','json')]);
  sim=await createSim({load,wasm:new Uint8Array(wasm),xml,brains:{stand},roll:tumble,poses}); apply();
  try{ THREE=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js'); }
  catch{ msg("Can't download the 3D part (three.js). Check your connection and reload. The simulation is still running."); }
  if(THREE){ const [skin,meta]=await Promise.all([packed('skin-data.json'),file('skin.json','json')]); stage(skin,meta); $('msg').hidden=true; }
  window.lab={sim,val,apply,cam:v=>stage.cam?.(v)}; requestAnimationFrame(frame); }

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

  const tv=new THREE.Vector3(), tq=new THREE.Quaternion(), wq=new THREE.Quaternion(), e=new THREE.Euler(), old=[[],[]];
  const pose=()=>{ const {p,h}=sim.V, B=n=>{ const b=bodies[n]; return [V3(p[3*b],p[3*b+1],p[3*b+2],new THREE.Vector3()),Qn(h[4*b],h[4*b+1],h[4*b+2],h[4*b+3],new THREE.Quaternion())]; };
    group.forEach((G,b)=>{ V3(p[3*b],p[3*b+1],p[3*b+2],G.position); Qn(h[4*b],h[4*b+1],h[4*b+2],h[4*b+3],G.quaternion); });
    const W=B('waist'), rest=n=>tv.fromArray(J[at[n]].p), waist=new THREE.Vector3().fromArray(J[at.Waist].p), set=(n,pos,q)=>{ const b=bone[at[n]]; b.position.copy(pos); b.quaternion.copy(q); };
    set('Waist',W[0],W[1]);
    for(const [k,tw,left,w] of [['B','',1,0],['T','Twin ',-1,1]]){ const N=n=>tw?tw+n[0].toLowerCase()+n.slice(1):n, pel=B(k+'pelvis'); const place=(n,from,origin,q)=>set(n,rest(n).clone().sub(from).applyQuaternion(q).add(origin),q);
      place(N('Hips'),waist,W[0],pel[1]); place(N('Belly'),waist,W[0],W[1].clone().slerp(pel[1],.5));
      for(const s of 'LR'){ const th=B(k+'thigh'+s), sh=B(k+'shin'+s), fo=B(k+'foot'+s), to=B(k+'toe'+s), hip=new THREE.Vector3().fromArray(J[at[N('Hip')+' '+s]].p); set(N('Hip')+' '+s,th[0],pel[1].clone().slerp(th[1],.5)); place(N('Thigh')+' '+s,hip,th[0],th[1]); set(N('Knee')+' '+s,sh[0],sh[1]); set(N('Hock')+' '+s,fo[0],fo[1]); set(N('Ball')+' '+s,to[0],to[1]); place(N('Toes')+' '+s,new THREE.Vector3().fromArray(J[at[N('Ball')+' '+s]].p),to[0],to[1]); }
      // tail: the physics moves its root; the rest of it follows a moment later, so it whips
      const t=B(k+'tail'), H=old[w]; H.unshift(t[1].clone().premultiply(pel[1].clone().invert())); H.length=Math.min(H.length,12); const name=['Tail 1','Tail 2','Tail 3','Tail tip'].map(N); let P=t[0].clone(), q=t[1].clone(); set(name[0],P,q);
      for(let i=1;i<4;i++){ const a=new THREE.Vector3().fromArray(J[at[name[i]]].p).sub(tv.fromArray(J[at[name[i-1]]].p)); P=P.clone().add(a.applyQuaternion(q)); const late=H[Math.min(H.length-1,i*3)], now=H[0], lag=now.clone().invert().multiply(late), curl=new THREE.Quaternion().slerp(H[0],.22); q=q.clone().multiply(new THREE.Quaternion().slerp(lag,.45)).multiply(curl); set(name[i],P,q); } } };

  // camera: drag to look round, pinch or scroll to zoom, tap him to push him
  const mid=new THREE.Vector3(0,.95,0); let yaw=.75, pitch=.12, dist=5.6, W=1,H=1; const ptr=new Map(); let pinch=0, moved=0, downAt=0, tap=null; const ray=new THREE.Raycaster();
  cv.addEventListener('pointerdown',e=>{ if(ptr.size>=2) return; ptr.set(e.pointerId,[e.clientX,e.clientY]); cv.setPointerCapture(e.pointerId); if(ptr.size===1){ moved=0; downAt=performance.now(); tap=e; } else tap=null; if(ptr.size===2){ const [a,b]=[...ptr.values()]; pinch=Math.hypot(a[0]-b[0],a[1]-b[1]); } });
  cv.addEventListener('pointermove',e=>{ const o=ptr.get(e.pointerId); if(!o) return; const dx=e.clientX-o[0], dy=e.clientY-o[1]; ptr.set(e.pointerId,[e.clientX,e.clientY]); moved+=Math.abs(dx)+Math.abs(dy); if(ptr.size===2){ const [a,b]=[...ptr.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]); if(pinch&&d) dist=clamp(dist*pinch/d,1.6,9); pinch=d; } else { yaw-=dx*.008; pitch=clamp(pitch+dy*.006,-.02,1.45); } });
  const lift=e=>{ if(!ptr.delete(e.pointerId)) return; pinch=0; if(e.type==='pointerup'&&tap&&moved<10&&performance.now()-downAt<400){ const r=cv.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam); for(const c of caps) c.updateWorldMatrix(true,false); const h=ray.intersectObjects(caps)[0]; if(h){ const d=ray.ray.direction, l=Math.hypot(d.x,d.z)||1; sim.push(d.z/l,d.x/l,.8); } } tap=null; };
  cv.addEventListener('pointerup',lift); cv.addEventListener('pointercancel',lift); cv.addEventListener('wheel',e=>{ dist=clamp(dist*Math.exp(e.deltaY*.001),1.6,9); e.preventDefault(); },{passive:false});
  function size(){ const w=$('view').clientWidth, h=$('view').clientHeight; if(!w||!h) return; W=w; H=h; R.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); draw(); }
  draw=()=>{ const w=group[bodies.waist].position; if(val.follow){ mid.x+=(w.x-mid.x)*.08; mid.z+=(w.z-mid.z)*.08; } const look=new THREE.Vector3(mid.x,.92,mid.z), far=dist*Math.max(1,.62/cam.aspect); cam.position.set(look.x+Math.sin(yaw)*Math.cos(pitch)*far,look.y+Math.sin(pitch)*far+.05,look.z+Math.cos(yaw)*Math.cos(pitch)*far); cam.lookAt(look); floor.position.set(Math.round(w.x/2.5)*2.5,0,Math.round(w.z/2.5)*2.5); sun.position.set(w.x+1.6,4.6,w.z+1.9); sun.target.position.set(w.x,.6,w.z); R.render(sc,cam); };
  stage.pose=pose; stage.cam=v=>{ if(v){ [yaw,pitch,dist]=v; } return [yaw,pitch,dist]; }; pose(); addEventListener('resize',size); size(); }

/* ---- every frame ---- */
let was=0, owed=0, frames=0, since=0; const TITLE={stand:'Standing',tumble:'Tumbling',heap:'In a heap',lift:'Being helped up',four:'All fours',rest:'Sit and rest',alt:'Rest, legs down',bow:'Getting down'};
function words(){ const S=sim.S, n=['Blue','Yellow'], d=S.bottom, o=1-d, say=w=>{ const a=S.doing[2*w], b=S.doing[2*w+1]; return a===b?a:a+' and '+b; };
  $('state').textContent=TITLE[S.state]||S.state; let t=S.state==='stand'?`${n[d]} holds him up. ${n[o]}: ${say(o)}.`:S.state==='tumble'?`${Math.abs(S.turns).toFixed(1)} turns so far`:S.state==='heap'?'Catching his breath':S.state==='lift'?'An unseen hand: he can\'t get up by himself yet':S.state==='four'?'Working together':S.state==='rest'||S.state==='alt'?'Getting his strength back':''; t+=`\nTails: ${S.tail[0].how||''} / ${S.tail[1].how||''}`; $('sub').style.whiteSpace='pre-line'; $('sub').textContent=t; $('bHelp').disabled=!['heap','tumble'].includes(S.state);
  [...$('bars').querySelectorAll('b')].forEach((b,i)=>{ b.style.transform=`scaleX(${S.stamina[i].toFixed(2)})`; }); }
function frame(t){ requestAnimationFrame(frame); const gap=Math.min(.1,(t-was)/1000||0); was=t; if(!paused){ owed+=gap*val.speed; let k=0; while(owed>=DT&&k++<4){ sim.step(); owed-=DT; } if(k>4) owed=0; }
  if(draw){ stage.pose(); draw(); } frames++; if(t-since>500){ $('fps').textContent=Math.round(frames*1000/(t-since))+' fps'; frames=0; since=t; } if(frames%6===0) words(); }
start().catch(e=>{ console.error(e); msg("This couldn't start: "+e.message+'. Reload to try again.'); });
