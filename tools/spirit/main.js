const $=i=>document.getElementById(i), clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const KEY='spirit-paws-extras', saved=(()=>{ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch{ return {}; } })();
const S={look:'fire',gait:'float',view:'all',qual:'mid',tune:'light',coat:'snow',fog:false,icon:-1,loop:false,...saved.S,act:'',tab:'main',on:true}, TEST=window.__TEST, LOOKS=['ghost','gold','fire'], NAMES=['Hand','Hand','Front','Front','Back','Back'];
// Each paw has a look and a mood of its own, and can be hidden. 0,1 hands; 2,3 front paws; 4,5 back paws
const PAWS=[0,1,2,3,4,5].map(i=>({look:'fire',mood:'',hide:false,...saved.paws?.[i]})), picked=new Set();
// Every setting belongs to one look, except those with `all`. def: blue, gold, fire
const TUNE={light:{name:'Brightness',long:'Brightness, on her and the floor',max:400,def:[100,100,250]},energy:{name:'Energy',min:20,max:180,def:[100,100,100]},smoke:{name:'Smoke',long:'Smoke and mist',max:250,def:[100,100,100]},shape:{name:'Turbulence',long:'How violent the paw effects should look',max:100,def:[0,0,25]},
  body:{name:'Body glow',long:'Glow in her body and eyes',max:250,def:[100,100,100]},glow:{name:'Haze',long:'Haze, a soft glow around the light',max:250,def:[100,100,100]},prints:{name:'Paw prints',long:'Paw prints, how long they last',max:250,def:[100,100,100]},speed:{name:'Speed',min:10,max:400,all:100},room:{name:'Room light',long:'Room light',max:100,all:15},lift:{name:'Slither front up',long:'Slither front up',max:100,all:100}};
const V=Object.fromEntries([...LOOKS,'all'].map((l,i)=>[l,Object.fromEntries(Object.entries(TUNE).filter(([,t])=>l==='all'?t.all!==undefined:t.def).map(([k,t])=>{ const s=saved.V?.[l]?.[k], d=l==='all'?t.all:t.def[i]; return [k,Number.isFinite(s)?clamp(s,t.min||0,t.max):d]; }))]));
if(saved.V&&!Number.isFinite(saved.V.all?.speed)&&Number.isFinite(saved.V[S.look]?.speed)) V.all.speed=clamp(saved.V[S.look].speed,10,400);      // Speed used to be kept once per look
// Moods sit on top of the looks: each picks a look, then turns its settings up or down.
// A mood changes the fire, the smoke and her glow, and how paws float. `speed` here is only how fast the fire and smoke move.
// pace: where the Speed slider starts in each gait while all her paws have that mood (only Furious has it). No mood picks her gait or actions.
// sink: mist falls. sparks: how many. coal: glowing coals in place of flames. eyes: glint
const CALM={energy:1,light:1,smoke:1,speed:1,body:1,sink:0,sparks:1,coal:0,eyes:1,wild:0,low:0,bounce:0,shake:0},
 MOODS={calm:{look:'ghost',speed:.75,energy:.95},sad:{look:'ghost',energy:.55,light:.45,smoke:1.8,speed:.6,body:.5,eyes:.45,sink:1,low:1},happy:{look:'gold',energy:1.2,light:1.35,sparks:2.6,speed:1.15,body:1.2,eyes:1.3,bounce:1},
  annoyed:{look:'fire',energy:.7,light:.4,smoke:1.5,body:.6,eyes:.8,coal:1},furious:{look:'fire',energy:1.5,light:1.3,smoke:1.2,speed:1.2,body:1.6,eyes:2,wild:.35,shake:1,pace:{slither:215,run:114,run6:114}}};
/* Speed while a mood has a `pace` for her gait is kept apart, once per mood and gait (`paces`), so her usual Speed comes back afterwards. V.all.speed reads and sets whichever is in use. */
let usual=V.all.speed; const paces={}, moodPace=()=>{ const a=PAWS.filter(p=>!p.hide), m=a[0]?.mood; return m&&a.every(p=>p.mood===m)&&MOODS[m]?.pace?.[S.gait]?[m+' '+S.gait,MOODS[m].pace[S.gait]]:null; };
for(const m in MOODS) for(const g in MOODS[m].pace) { const k=m+' '+g, s=saved.paces?.[k]; if(Number.isFinite(s)) paces[k]=clamp(s,10,400); }
Object.defineProperty(V.all,'speed',{enumerable:true,get(){ const m=moodPace(); return m?paces[m[0]]??m[1]:usual; },set(v){ const m=moodPace(); if(!m) usual=v; else if(v===m[1]) delete paces[m[0]]; else paces[m[0]]=v; }});
// A setting as paw l has it now: its own look's slider, blended while it changes, times its mood
const val=(k,l)=>{ if(TUNE[k].all!==undefined) return V.all[k]/100; const w=l.w, n=w.x+w.y+w.z||1; return (V.ghost[k]*w.x+V.gold[k]*w.y+V.fire[k]*w.z)/n/100*(l.feel[k]??1); };
let limbs=[]; const avg=k=>limbs.reduce((s,l)=>s+val(k,l),0)/6;
const keep=()=>{ const {on,tab,asking,repeat,act,...s}=S; try{ localStorage.setItem(KEY,JSON.stringify({S:s,V:{...V,all:{...V.all,speed:usual}},paces,paws:PAWS,split:saved.split,tips:saved.tips,cat:saved.cat})); }catch{} };

/* ---------- controls ----------
   Two tabs, Main and Settings, each one long scroll. Looks and moods act on the paws picked under Look, or on all six when none is picked. */
let api={};
/* Colour designs (Main, Designs): which look each paw gets, from the three there are. S.dz: id, flip, pos (which corner or paw, -1 is random), who (the paws it runs), hold (seconds between changes), rest (held still).
   A look or mood picked by hand takes its paws out of the design. `at` gives the looks at change n; those with `hold` keep changing. quick: how much faster paws light and burn out. */
const RING=[0,2,4,5,3,1], other=l=>l==='fire'?'ghost':'fire';      // RING: once around her, from the left hand
const DESIGNS={random:{name:'Random'},traffic:{name:'Traffic lights',hold:3,min:2,quick:1.6,at:i=>['fire','gold','ghost'][i>>1]},ice:{name:'Fire to ice',flip:1,at:(i,n,d)=>['fire','gold','ghost'][d.flip?2-(i>>1):i>>1]},split:{name:'Split in half',flip:1,at:(i,n,d)=>(i&1)===(d.flip?1:0)?'fire':'ghost'},
  diagonal:{name:'Diagonal',pos:2,at:(i,n,d)=>((i>>1)+(i&1)+d.now)%2?'fire':'ghost'},odd:{name:'Odd one out',flip:1,pos:6,at:(i,n,d)=>{ const o=d.flip?'ghost':'fire'; return i===d.now?o:other(o); }},police:{name:'Police',hold:3,min:2,quick:2.2,at:(i,n)=>(i+n)&1?'ghost':'fire'},rainbow:{name:'Rainbow',hold:5,min:4,quick:1.3,at:(i,n)=>['fire','gold','ghost'][(RING.indexOf(i)-n%3+3)%3]}};
const DIM={energy:.2,light:.08,smoke:.3,body:.08,sparks:.1,coal:1,eyes:.6}, LIT=[0,2,1];      // Traffic lights: a pair that isn't lit, and the order they light in: red, green (blue), amber (gold)
if(!DESIGNS[S.dz?.id]||!Array.isArray(S.dz.who)||!S.dz.who.length) S.dz=null; else S.dz.hold=clamp(+S.dz.hold||3,DESIGNS[S.dz.id].min||2,12);
let beat_=0, turn_=0;
const paint=()=>{ const d=S.dz, D=d&&DESIGNS[d.id]; if(D?.at) for(const i of d.who) Object.assign(PAWS[i],{look:D.at(i,turn_,d),mood:''}); };
const place=()=>{ const d=S.dz, n=DESIGNS[d.id].pos; if(!n) return; if(d.pos>=0) d.now=d.pos; else { const all=[...Array(n).keys()].filter(i=>i!==d.now&&(n<6||d.who.includes(i))); d.now=all.length?all[Math.floor(Math.random()*all.length)]:d.who[0]; } };      // random: never the same place twice in a row
function design(id){ const D=DESIGNS[id], again=S.dz?.id===id, who=mine(), was=PAWS.map(p=>p.look); if(PAWS.every(p=>p.hide)) for(const i of who) PAWS[i].hide=false;
  if(!again||picked.size) S.dz={id,flip:again&&S.dz.flip,pos:again?S.dz.pos:-1,now:again?S.dz.now:-1,who,hold:D.hold||3,rest:false}; beat_=turn_=0; place();
  if(id==='random'){ let next; do next=who.map(()=>LOOKS[Math.floor(Math.random()*3)]); while(who.length>1&&(next.every((l,k)=>l===was[who[k]])||new Set(next).size<Math.min(who.length,who.length>3?3:2))); who.forEach((i,k)=>Object.assign(PAWS[i],{look:next[k],mood:''})); }
  paint(); S.look=PAWS[who[0]].look; }
const leave=a=>{ if(!S.dz) return; S.dz.who=S.dz.who.filter(i=>!a.includes(i)); if(!S.dz.who.length) S.dz=null; };
const lamp=()=>S.dz?.id==='traffic'&&!S.dz.rest?LIT[turn_%3]:-1, dim=i=>lamp()>=0&&S.dz.who.includes(i)&&lamp()!==i>>1, quick=i=>S.dz?.who.includes(i)&&!PAWS[i].hide?DESIGNS[S.dz.id].quick||1:1;
function changes(dt){ const d=S.dz, D=d&&DESIGNS[d.id]; if(!D?.hold||d.rest) return; beat_+=dt; if(beat_<d.hold*(lamp()===1?.6:1)) return; beat_=0; turn_=(turn_+1)%6; paint(); mark(); }      // amber is the short one
const COATS=[['snow','Leopard'],['panther','Panther']], GAITS=[['float','Stand'],['run','Run on 4'],['run6','Run on 6'],['slither','Slither']], ACTIONS=[['swipe','Swipe'],['punch','Punch'],['clap','Clap'],['slam','Slam'],['jump','Jump']], VIEWS=[['all','All of her'],['hand','A hand'],['paw','A paw']], home=k=>TUNE[k].all!==undefined?'all':S.look, defOf=k=>k==='speed'?moodPace()?.[1]??TUNE.speed.all:TUNE[k].all??TUNE[k].def[LOOKS.indexOf(S.look)];
const LIGHTING=['light','body','glow'], EFFECTS=['energy','smoke','shape','prints'];      // the two groups under Fine-tune
const ONCE=new Set(ACTIONS.map(a=>a[0]));      // played once a tap, then she stands again, or over and over with Loop on (S.loop). S.repeat is for test pictures only
/* What she is doing. S.gait: stand, run on 4, run on 6 or slither; it stays until another is picked. S.act: the action playing on top, or '' for none; when it ends she goes back to her gait.
   S.move is worked out from the two. Setting it to an action plays that; setting it to a gait picks that gait and ends any action. */
{ const old=S.move; delete S.move; if(saved.S&&!saved.S.gait&&old) S.gait=old; if(!GAITS.some(g=>g[0]===S.gait)) S.gait='float'; }
Object.defineProperty(S,'move',{get:()=>S.act||S.gait,set:v=>{ if(ONCE.has(v)) S.act=v; else { S.gait=v; S.act=''; } }});
if(!TUNE[S.tune]||['speed','room','lift'].includes(S.tune)) S.tune='light'; if(PAWS.every(p=>p.hide)) for(const p of PAWS) p.hide=false;
/* The Main tab icon: one of four, a different one each visit, or the one picked under Settings (S.icon, -1 is random). 0 and 1 are the first drawings, running and rearing up; 2 and 3 are the user's own edits of them, with whiskers, and a second arm on the runner. */
const RUN='<path fill="currentColor" stroke-width="1" d="M16.4 1.2L17.8 2.3H19.4L20.8 1.2V4.2A2.2 2 0 0 1 16.4 4.2Z"/><path d="M17.8 6L14.8 13C12 14.2 9 12.4 6.2 13.6C3.6 13.4 3.8 10 1.6 9.6M14.8 13L18.6 14.6L21.4 17.4M14.8 13L16.2 17L19 20M6.2 13.6L6.4 17.2L3 20.4M6.2 13.6L4 16.4L1.4 17.4M16.6 8.8L12.8 9.6L10.2 8"/>', REAR='<path fill="currentColor" stroke-width="1" d="M13.8 1.2L15.2 2.3H16.8L18.2 1.2V4.2A2.2 2 0 0 1 13.8 4.2Z"/><path d="M15.6 6L13 12L6.6 16C3.6 16.4 4 12.4 1.8 12.2M13 12L17.4 12.2L18.6 15.4M13 12L16 14.6L15.4 17.8M6.6 16L9.6 18.4L8.6 21.4M6.6 16L5.4 18.8L6 21.4M14.9 8.2L18 9.4L20.8 7.4"/>',
 WHISK=x=>`<path stroke-width=".45" transform="translate(${x})" d="M16 3.9Q14.5 3.3 13.8 3.2M16 4.4Q14.7 4.4 13.9 4.7M21.2 3.9L23.1 3.5M21.2 4.2L22.8 4.7"/>`, CATS=[RUN,REAR,RUN+WHISK(0)+'<path d="M17 9.1L19.8 11.3L23.1 8.4"/>',REAR+WHISK(-2.6)];
let visit=TEST?.cat??Math.floor(Math.random()*4); if(visit===saved.cat&&TEST?.cat===undefined) visit=(visit+1+Math.floor(Math.random()*3))%4; saved.cat=visit;
if(![0,1,2,3].includes(S.icon)) S.icon=-1; const drawCat=()=>$('cat').innerHTML=CATS[S.icon<0?visit:S.icon]; drawCat();
$('icons').innerHTML='<button data-v="-1">Random each visit</button>'+['Running','Rearing up','Running, with whiskers','Rearing up, with whiskers'].map((n,i)=>`<button data-v="${i}" aria-label="${n}"><svg class="cat" viewBox="0 0 24 24" aria-hidden="true">${CATS[i]}</svg></button>`).join('');
const fill=(id,list)=>$(id).innerHTML=list.map(([k,n])=>`<button data-v="${k}">${n}</button>`).join('');
fill('gaits',GAITS); fill('actions',ACTIONS); fill('coats',COATS); fill('views',VIEWS); fill('lighting',LIGHTING.map(k=>[k,TUNE[k].name])); fill('effects',EFFECTS.map(k=>[k,TUNE[k].name]));
$('pawlist').innerHTML=[1,3,5,0,2,4].map(i=>`<button data-i="${i}"><i></i>${i&1?'Right':'Left'} ${NAMES[i].toLowerCase()}</button>`).join('');
const mine=()=>picked.size?[...picked]:[0,1,2,3,4,5], same=k=>{ const a=mine(), v=PAWS[a[0]][k]; return a.every(i=>PAWS[i][k]===v)?v:null; };
const SLIDERS={speed:()=>'speed',rise:()=>'lift',room:()=>'room',one:()=>S.tune};
function mark(){ const look=same('look'), mood=same('mood'), press=(r,v)=>{ for(const b of $(r).children) b.setAttribute('aria-pressed',b.dataset.v===v); }; press('looks',look); press('moods',mood||'-'); press('lighting',S.tune); press('effects',S.tune); press('quals',S.qual); press('gaits',S.gait); press('actions',S.act); $('loop').setAttribute('aria-checked',!!S.loop); press('coats',S.coat); press('views',S.view); press('icons',String(S.icon)); $('rise').hidden=S.gait!=='slither';
  document.documentElement.dataset.look=S.look; $('fog').setAttribute('aria-pressed',S.fog);
  for(const t of ['main','settings']) $('p-'+t).hidden=S.tab!==t; $('ask').hidden=!S.asking; $('over').hidden=S.asking; for(const b of $('tabs').children){ const on=b.dataset.v===S.tab; b.setAttribute('aria-selected',on); b.tabIndex=on?0:-1; }
  for(const b of $('pawlist').children){ const i=+b.dataset.i, p=PAWS[i]; b.dataset.look=p.look; b.classList.toggle('off',p.hide); b.setAttribute('aria-pressed',picked.has(i)); }
  { const d=S.dz, X=d&&DESIGNS[d.id], some=picked.size&&picked.size<6; press('designs',d?.id); $('dznote').textContent=d?.id==='random'?'Tap Random again to reshuffle':d?.id==='traffic'?'Fire is red, gold is amber, blue is green':d?.id==='diagonal'?'Which corners burn?':d?.id==='odd'?'Which one is different?':some?'Changes only the paws you picked':X?.flip?'Flip swaps the two ends':X?.hold?'The paws keep changing':'Uses blue, gold and fire';
    if(d?.id==='split') $('dznote').textContent='Flip swaps the two sides';
    $('dzcorner').hidden=d?.id!=='diagonal'; $('dzodd').hidden=d?.id!=='odd'; for(const b of [...$('dzcorner').children,...$('dzodd').children]) b.setAttribute('aria-pressed',+b.dataset.v===d?.pos);
    $('dzflip').hidden=!X?.flip; $('dzrest').hidden=$('dzmove').hidden=!X?.hold; if(X?.hold){ $('holdR').min=X.min; $('holdR').value=d.hold; $('dzmove').querySelector('.val').textContent=d.hold+' s'; $('dzmove').classList.toggle('changed',d.hold!==X.hold); $('dzrest').textContent=d.rest?'Start':'Stop'; } }
  const n=picked.size, one=n===1?[...picked][0]:0, who=n===1?(one&1?'right ':'left ')+NAMES[one].toLowerCase()+(one>1?' paw':''):n===6||!n?'all six':n+' paws';
  $('lookcap').textContent=n&&n<6?'Pick a look for her '+who:'Pick a look (changes all six)';
  $('pawhide').textContent=(mine().every(i=>PAWS[i].hide)?'Show ':'Hide ')+(n&&n<6?'picked':'all'); $('pawall').textContent=n===6?'Pick none':'Pick all';
  for(const b of [...$('lighting').children,...$('effects').children]){ const k=b.dataset.v; b.classList.toggle('changed',V[home(k)][k]!==defOf(k)); }
  for(const id in SLIDERS){ const k=SLIDERS[id](), t=TUNE[k], row=$(id), r=$(id+'R'), v=V[home(k)][k]; r.min=t.min||0; r.max=t.max; r.value=v; row.querySelector('label').textContent=(t.long||t.name)+(t.all===undefined&&new Set(PAWS.map(p=>p.look)).size>1?', '+{ghost:'blue',gold:'gold',fire:'fire'}[S.look]:''); row.querySelector('.val').textContent=v+'%'; row.classList.toggle('changed',v!==defOf(k)); const b=row.querySelector('.rs'); b.title='Reset to default ('+defOf(k)+'%)'; b.setAttribute('aria-label','Reset '+t.name); } }
const tap=(row,f)=>{ for(const b of $(row).children) b.onclick=()=>{ f(b.dataset.v??+b.dataset.i); mark(); keep(); }; };
const give=o=>{ leave(mine()); const back=picked.size||PAWS.every(p=>p.hide); S.look=o.look; for(const i of mine()) Object.assign(PAWS[i],o,back?{hide:false}:{}); };
tap('looks',v=>give({look:v,mood:''})); tap('moods',v=>give({look:MOODS[v].look,mood:v}));
for(const r of ['lighting','effects']) tap(r,v=>S.tune=v); tap('quals',v=>{ S.qual=v; api.quality?.(); }); tap('pawlist',i=>{ if(!picked.delete(i)) picked.add(i); if(picked.has(i)) S.look=PAWS[i].look; });
tap('coats',v=>{ S.coat=v; api.coat?.(); }); tap('views',v=>{ S.view=v; api.view?.(); });
$('loop').onclick=()=>{ S.loop=!S.loop; mark(); keep(); };
for(const r of ['gaits','actions']) tap(r,v=>{ if(v===S.move&&!ONCE.has(v)) return; S.move=v; if(PAWS.every(p=>p.hide)&&v!=='float') for(const p of PAWS) p.hide=false; if(/swipe|punch|clap|run6/.test(v)&&PAWS[0].hide&&PAWS[1].hide) PAWS[0].hide=PAWS[1].hide=false; api.move?.(); });
const at_={}, go_=t=>{ at_[S.tab]=$('body').scrollTop; S.tab=t; S.asking=false; mark(); $('body').scrollTop=at_[t]||0; };      // each tab keeps its place
for(const b of $('tabs').children) b.onclick=()=>go_(b.dataset.v); $('tabs').onkeydown=e=>{ const d={ArrowRight:1,ArrowLeft:-1}[e.key]; if(!d) return; const a=[...$('tabs').children], b=a[(a.indexOf(document.activeElement)+d+2)%2]; b.focus(); go_(b.dataset.v); };
fill('designs',Object.entries(DESIGNS).map(([k,d])=>[k,d.name])); $('dzcorner').innerHTML='<button data-v="0">Left front</button><button data-v="1">Right front</button><button data-v="-1">Random</button>';
$('dzodd').innerHTML=[1,3,5,-1,0,2,4].map(i=>`<button data-v="${i}">${i<0?'Random':(i&1?'Right':'Left')+' '+NAMES[i].toLowerCase()}</button>`).join('');
$('designs').append($('dzflip'),$('dzrest'));      // the ninth place in the grid: what the chosen design can do
for(const b of $('designs').children) if(b.dataset.v) b.onclick=()=>{ design(b.dataset.v); mark(); keep(); }; for(const r of ['dzcorner','dzodd']) tap(r,v=>{ S.dz.pos=+v; if(+v>=0&&S.dz.id==='odd'&&!S.dz.who.includes(+v)) S.dz.who.push(+v); place(); paint(); });
$('dzflip').onclick=()=>{ S.dz.flip=!S.dz.flip; paint(); mark(); keep(); }; $('dzrest').onclick=()=>{ S.dz.rest=!S.dz.rest; beat_=0; mark(); keep(); };
$('holdR').oninput=()=>{ S.dz.hold=+$('holdR').value; mark(); }; $('holdR').onchange=keep; $('dzmove').querySelector('.rs').onclick=()=>{ S.dz.hold=DESIGNS[S.dz.id].hold; mark(); keep(); };
tap('icons',v=>{ S.icon=+v; drawCat(); });
$('pawall').onclick=()=>{ if(picked.size===6) picked.clear(); else for(let i=0;i<6;i++) picked.add(i); mark(); };
$('pawhide').onclick=()=>{ const off=mine().every(i=>PAWS[i].hide); for(const i of mine()) PAWS[i].hide=!off; mark(); keep(); };
$('fog').onclick=()=>{ S.fog=!S.fog; mark(); keep(); api.fog?.(); };
for(const id in SLIDERS){ const k=SLIDERS[id], r=$(id+'R'); r.oninput=()=>{ V[home(k())][k()]=+r.value; mark(); if(id==='rise') api.rise?.(); }; r.onchange=keep; $(id).querySelector('.rs').onclick=()=>{ if(V[home(k())][k()]===defOf(k())) return; V[home(k())][k()]=defOf(k()); mark(); keep(); if(id==='rise') api.rise?.(); }; }
$('over').onclick=()=>{ S.asking=true; mark(); $('ask').scrollIntoView({block:'nearest'}); $('no').focus({preventScroll:true}); }; $('no').onclick=()=>{ S.asking=false; mark(); };
$('yes').onclick=()=>{ Object.assign(S,{look:'fire',move:'float',view:'all',qual:'mid',tune:'light',coat:'snow',fog:false,icon:-1,loop:false,dz:null}); drawCat(); for(const p of PAWS) Object.assign(p,{look:'fire',mood:'',hide:false}); LOOKS.forEach((l,i)=>{ for(const k in V[l]) V[l][k]=TUNE[k].def[i]; }); for(const k in V.all) V.all[k]=TUNE[k].all; for(const k in paces) delete paces[k];
  delete saved.split; $('top').style.height=$('top').style.flex=''; $('app').classList.remove('sized'); picked.clear(); go_('main'); $('body').scrollTop=0; keep(); for(const f of ['coat','fog','quality','move','view']) api[f]?.(); };
const showTips=on=>{ $('tips').hidden=!on; $('help').setAttribute('aria-expanded',on); if(!on&&!saved.tips){ saved.tips=1; keep(); } };
if(!matchMedia('(pointer:coarse)').matches) $('zoomtip').textContent='Scroll'; $('help').onclick=()=>showTips($('tips').hidden); $('gotit').onclick=()=>showTips(false);
mark(); keep();
/* The divider. It starts slim, grows under a finger, and slims again at the next touch anywhere else.
   Resizing never scrolls the menu: part scrolled, its rows stay where they are on the screen while the edge slides over them; at the very top, they move with the edge.
   The place is worked out from where the drag began, so dragging there and back ends exactly where it started. */
{ const h=$('split'), top=$('top'), app=$('app'), body=$('body'), PUSH=32, edge=()=>body.getBoundingClientRect().top, set=p=>{ top.style.height=p+'%'; top.style.flex='none'; app.classList.add('sized'); };
  if(saved.split>=15&&saved.split<=85) set(saved.split); let id=null, off=0, moved=false, at=0, from=0;
  // At the top of the menu the tall divider would cover the first row, so it pushes the rows down. The gap closes once no finger is down and scrolling has stopped
  let pushed=false, held=false, timer=0;
  const settle=()=>{ clearTimeout(timer); if(pushed) timer=setTimeout(()=>{ if(!pushed||held||!app.classList.contains('mini')) return; pushed=false;
    const gone=Math.min(PUSH,Math.max(0,body.scrollTop)); if(gone){ const y=body.scrollTop; body.style.transition='none'; body.style.setProperty('--push',PUSH-gone+'px'); body.scrollTop=y-gone; body.offsetHeight; body.style.transition=''; }      // the part already scrolled away goes unseen
    body.style.setProperty('--push','0px'); },180); };
  const mini=on=>{ if(app.classList.contains('mini')===on) return; app.classList.toggle('mini',on); if(!on&&body.scrollTop<PUSH){ pushed=true; body.style.setProperty('--push',PUSH+'px'); } settle(); };
  app.classList.add('mini'); body.addEventListener('scroll',settle,{passive:true});
  for(const t of ['touchstart','touchend','touchcancel']) addEventListener(t,e=>{ held=e.touches.length>0; settle(); },{passive:true,capture:true});
  document.addEventListener('pointerdown',e=>{ if(!h.contains(e.target)) mini(true); },true);
  h.onpointerdown=e=>{ if(id!==null||e.button) return; id=e.pointerId; moved=false; off=e.clientY-h.getBoundingClientRect().top; body.style.overflowY='hidden'; at=body.scrollTop; from=edge(); mini(false); h.setPointerCapture(id); h.classList.add('dragging'); e.preventDefault(); };      // hidden: stops a scroll that is still gliding
  h.onpointermove=e=>{ if(e.pointerId!==id) return; moved=true; const r=app.getBoundingClientRect(); saved.split=clamp((e.clientY-off-r.top)/r.height*100,15,85); set(saved.split); body.scrollTop=at>1?at+edge()-from:0; };
  h.onpointerup=h.onpointercancel=h.onlostpointercapture=e=>{ if(e.pointerId!==id) return; id=null; h.classList.remove('dragging'); body.style.overflowY=''; if(moved) keep(); }; }

let T; try{ T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'); }catch{ const m=$('msg'); m.textContent="Can't connect to download the 3D part. Check your internet, then try again."; const b=document.createElement('button'); b.textContent='Try again'; b.style.paddingInline='20px'; b.onclick=()=>location.reload(); m.append(b); }
if(T) try{ start(T); }catch(e){ $('msg').hidden=false; $('msg').textContent='This device could not start the simulation: '+e.message; console.error(e); }

function start(T){
const D=JSON.parse($('data').textContent), bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rd=new T.WebGLRenderer({canvas:$('cv'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!TEST}); rd.autoClear=false; rd.toneMapping=T.NoToneMapping;
rd.debug.onShaderError=(gl,p,v,f)=>{ const m=(gl.getShaderInfoLog(v)||'')+(gl.getShaderInfoLog(f)||'')+(gl.getProgramInfoLog(p)||''); console.error(m); $('msg').hidden=false; $('msg').textContent='This device could not build the fire effect. Please send Claude this text: '+m.slice(0,300); };
if(!rd.extensions.has('EXT_color_buffer_float')&&!rd.extensions.has('EXT_color_buffer_half_float')) throw Error('its graphics chip is missing a feature (half-float textures).');

/* ---------- her ---------- */
function geo(d){ const q=new Uint16Array(bytes(d.p).buffer), P=new Float32Array(q.length), g=new T.BufferGeometry(); for(let i=0;i<q.length;i++) P[i]=d.lo[i%3]+q[i]/65535*d.s[i%3]; g.setAttribute('position',new T.BufferAttribute(P,3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d.i).buffer),1));
  if(typeof d.c==='string') g.setAttribute('color',new T.BufferAttribute(Float32Array.from(bytes(d.c),x=>(x/255)**2),3)); g.computeVertexNormals(); return g; }
const scene=new T.Scene(), cam=new T.PerspectiveCamera(32,1,.05,30), her=new T.Group(); scene.add(her);
// Her bones, worked out here every frame. The line from the crown of her head to her tail tip does the work, and every other bone follows the one it hangs from.
const JT=D.joints, NB=JT.length, bones=Array.from({length:NB},()=>new T.Bone()), rig=new T.Skeleton(bones,bones.map(()=>new T.Matrix4())); rig.computeBoneTexture(); rig.update=()=>{};
const named=n=>JT.findIndex(j=>j.n===n), LINE=['Head top','Head','Neck','Chest','Ribs','Waist','Fold','Front','Back','Hips','Tail 1','Tail 2','Tail 3','Tail 4','Tail 5','Tail 6','Tail tip'].map(named), UPPER=['Fold','Waist','Ribs','Chest','Neck','Head'].map(named), LOWER=['Front','Back','Hips','Tail 1','Tail 2','Tail 3','Tail 4','Tail 5','Tail 6'].map(named);
const folded={value:0}, laid={value:new T.Vector3()};      // laid: how much of each lying shape, at Front up 50%, 25% and 0% (lay.py)
                             // how far she is folded down, 0 to 1
const WAVE=1.55;                                    // length of one slither wave along her
// sway: how far each part swings sideways, growing from her head to her tail. down/rise: seconds before it starts to go down or get up. Her front goes first both ways
const SW=[.012,.016,.024,.034,.039,.044,.050,.055,.085,.14,.185,.20,.21,.21,.20,.20,.21], DOWN=[0,0,0,0,0,0,0,0,.32,.55,.68,.76,.84,.92,1,1.08,1.16], RISE=[.62,.62,.62,.62,.62,.62,.62,.62,.95,1.2,1.25,1.3,1.35,1.4,1.45,1.5,1.55];
const line=LINE.map((b,i)=>{ const j=JT[b], e=j.m; return {b,rest:new T.Vector3(...j.p),s:j.s,sway:SW[i],down:DOWN[i],rise:RISE[i],p:0,f:0,x:new T.Vector3(),q:new T.Quaternion(),lie:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(e[0],e[1],e[2],0,e[3],e[4],e[5],0,e[6],e[7],e[8],0,0,0,0,1))}; }), byBone=new Map(line.map(l=>[l.b,l]));
const boss=JT.map((j,i)=>{ let k=i; while(!byBone.has(k)) k=JT[k].up; return byBone.get(k); }), body={up:V.all.lift/100,rush:0,act:{front:0,hips:0,arch:0,lean:0,fold:0,flex:0,tail:0},want:{},whip:0,twist:0,lean:0,tv:0,lv:0,wantT:0,wantL:0,since:9,going:false}, qa=new T.Quaternion(), qb=new T.Quaternion(), va=new T.Vector3(), vb=new T.Vector3(), XX=new T.Vector3(1,0,0), YY=new T.Vector3(0,1,0), I4=new T.Quaternion(), mm=new T.Matrix4();
const front_=byBone.get(named('Front')), back_=byBone.get(named('Back')), hips_=byBone.get(named('Hips'));
let LOW=0; { const h=hips_, q=new T.Vector3().copy(front_.rest); q.y-=.427; va.subVectors(back_.rest,front_.rest).applyQuaternion(front_.lie); q.add(va); va.subVectors(hips_.rest,back_.rest).applyQuaternion(back_.lie); LOW=q.y+va.y; }      // how low her hips lie
/* Changing between a run and the slither. body.go: which one, and how long it has been going.
   dive: like a penguin. She keeps her forward lean, a little hop, then chest, belly, hips and tail land in turn. The wave starts at her head at once and she slithers very fast, which keeps the speed of the run and spends it slowly.
   Then her front comes up slowly to Front up: head first, each part below it a little later, in pushes that go with the weave, and each part on its own soft spring, so nothing moves in step (RISE_AT, RISE_LEN, LATE).
   surge: the way back. Her front lifts first, she is thrown forward, and her back paws make the first push. */
const STAGE={dive:{at:[.08,.16,.24,.26],len:[.38,.38,.40,.38]},surge:{at:[.08,.15,.18,.20],len:[.44,.42,.42,.44]}}, GROUND=-.05;
const part=l=>{ const i=line.indexOf(l); return i<=7?[0,0]:i===8?[1,0]:i===9?[2,0]:[3,i-10]; };      // front, back, hips, and which tail bone
const RISE_AT=1.9, RISE_LEN=3.7, LATE=[.95,.80,.55,.28,.08,0];      // seconds; LATE goes from her hips up to her head
const push=x=>{ x=clamp(x,0,1); return x*x*x*(x*(x*6-15)+10)-.040*Math.sin(4*Math.PI*x); };
/* Her tail carries on the same wave, stretched out longer and a little narrower, so it flows out of her hips in one bend and never turns sharply at its root.
   (A limit on how far each bone may turn does not work: the bones stop at it, and the tail seems to snap from pose to pose.) */
const TAIL_LONG=.78, TAIL_WIDE=[.158,.152,.150,.155,.165,.180,.195];
line.forEach((l,i)=>{ l.tail=i>9; l.w=l.tail?line[9].s+(l.s-line[9].s)*TAIL_LONG:l.s; if(l.tail) l.sway=TAIL_WIDE[i-10]; });
const TAIL_Y=[.12,.045,.015,.015,.015,.03];
const bump=x=>x>0&&x<1?Math.sin(Math.PI*x):0;
function start(kind,from){ body.go={kind,from,t:0,g:gait.g,v:pace,act:{...body.act},f:line.map(l=>l.f),z0:body.z||0,ups:(body.rise||UPPER.map(()=>({u:1}))).map(o=>o.u),lit:limbs.some(l=>l.lit>.1),spark:0,hit:false}; if(kind==='surge') body.beat=.70; }
function stage(l,i){ const o=body.go, s=STAGE[o.kind], [k,j]=part(l), x=clamp((o.t-s.at[k]-j*.03)/s.len[k],0,1); return o.kind==='dive'?mix(o.f[i],1,x*x*(1.6-.6*x)):o.f[i]*(1-x*x*(3-2*x)); }
function sway(l,run){ return TEST?.still?0:(l.ex||0)*l.f+(l.wv??1)*(1+(l.tail?.12:.35)*(body.rush||0))*l.sway*l.f*Math.cos(6.2832*(run-l.w/WAVE)); }
// turns a link so that its far end sits at the wave's place, keeping its length
function aim(a,c,run,tail){ va.subVectors(c.rest,a.rest).applyQuaternion(a.q); const L=va.length();
  const x=clamp(sway(c,run)-a.x.x,-.8*L,.8*L), yz=Math.hypot(va.y,va.z)||1e-6; if(a.f>.0005&&Math.abs(x)>1e-6){ const k=Math.sqrt(L*L-x*x)/yz; vb.set(x,va.y*k,va.z*k); qa.setFromUnitVectors(va.clone().divideScalar(L),vb.clone().divideScalar(L)); a.q.premultiply(qa); va.copy(vb); }
  // her tail lies along the floor however far it swings, and never goes through it. TAIL_Y: how high each tail bone is when her skin there rests on the floor
  if(tail){ const i=line.indexOf(c)-11, y=clamp(Math.max(mix(va.y,TAIL_Y[i]-a.x.y,c.f),TAIL_Y[i]-.01-a.x.y),-.92*L,.92*L), h=Math.hypot(va.x,va.z); if(i>=0&&h>1e-5&&Math.abs(y-va.y)>1e-5){ const k=Math.sqrt(L*L-y*y)/h; vb.set(va.x*k,y,va.z*k); qa.setFromUnitVectors(va.clone().divideScalar(L),vb.clone().divideScalar(L)); a.q.premultiply(qa); va.copy(vb); } }
  c.x.copy(a.x).add(va); }
const SLIDE=.145;      // how far her human half slides back towards the cat half when folded, in metres, so the skin of her back isn't pulled long. After a change: tuck.mjs, tuck.py, make
const FLEX=[.12,.22,.24,.20,.02,-.07];      // curling, from her hips up to her head: her human half carries on the curve of her cat back, so both make one arc, and her head stays steady
const LYING=[1.45,1.95,2.12,2.0,1.12,.06];      // lying on the floor, hips to head: chest down, head up and looking ahead
// Going down, her waist meets the floor first and her chest last
const LAY=[[0,.75],[0,.82],[.06,.94],[.16,1],[.16,1],[.16,1]].map(([a,b])=>d=>smooth(0,1,clamp((d-a)/(b-a),0,1))*.6+.4*clamp((d-a)/(b-a),0,1));
function bend(run,dt){ const go=S.move==='slither'; if(go!==body.going){ body.going=go; body.since=0; } body.since+=dt;
  for(const l of line){ if(body.since>(go?l.down:l.rise)) l.p=clamp(l.p+dt/(go?.95:1.05)*(go?1:-1),0,1); l.f=smooth(0,1,l.p); l.q.copy(I4).slerp(l.lie,l.f); }
  const G=body.go; line.forEach((l,i)=>{ if(G){ l.f=clamp(stage(l,i),0,1); l.p=.5-Math.sin(Math.asin(clamp(1-2*l.f,-1,1))/3); l.q.copy(I4).slerp(l.lie,l.f); } l.wv=G?.kind==='dive'?smooth(0,.38,G.t-.34-.10*l.s):Math.min(1,(l.wv??1)+dt); const x=G?.kind==='dive'?G.t-RISE_AT:0; l.ex=x>0&&i<7?.085*[1,.96,.86,.66,.44,.24,.10][i]*V.all.lift/100*smooth(0,.8,x)*(1-smooth(RISE_LEN*.55,RISE_LEN+.9,x))*Math.sin(3.3*x-.28*i):0; });
  // Front up, for the slither: 100% is upright. Below it her human half folds down until her chest lies on the floor, head up, looking ahead. Her cat half never leaves the floor (the user's rule)
  // each part of her human half has its own height (1 upright, 0 on the floor) on a soft spring, from her hips up to her head
  const J=body.rise||=UPPER.map(()=>({u:V.all.lift/100,v:0})); J.forEach((o,i)=>{ const to=G?.kind==='dive'?G.ups[i]*(1-smooth(0,.25,G.t))+V.all.lift/100*push((G.t-RISE_AT-LATE[i])/(RISE_LEN-.3)):V.all.lift/100; if(G?.kind==='dive'&&G.t<RISE_AT){ o.u=to; o.v=0; return; } const n=Math.max(1,Math.ceil(dt/.008)); for(let k=0;k<n&&dt>0;k++){ o.v+=((to-o.u)*38-o.v*7.6)*dt/n; o.u+=o.v*dt/n; } });
  const low=J.map(o=>clamp(1-o.u,-.06,1)*front_.f), down=clamp((low[0]+low[1]*2+low[2]*2+low[3])/6,0,1); body.up=1-down; UPPER.forEach((u,i)=>{ const l=byBone.get(u); l.q.copy(I4).slerp(l.lie,l.f*(1-low[i])); });
  const h=Math.min(.008,dt||.008), n=Math.max(1,Math.ceil(dt/.008)); for(let i=0;i<n&&dt>0;i++){ body.tv+=((body.wantT-body.twist)*420-body.tv*30)*h; body.twist+=body.tv*h; body.lv+=((body.wantL-body.lean)*420-body.lv*30)*h; body.lean+=body.lv*h; }
  // her front can go down or come up before her hips: tip her back to match
  const A=body.act, a=front_, b=back_, c=hips_; folded.value=smooth(0,1,A.fold); { const near=at=>1-Math.abs(down-at)*4; laid.value.set(down<.5?down*2:Math.max(0,near(.5)),Math.max(0,near(.75)),Math.max(0,near(1))); } a.x.copy(a.rest);      // her bones are placed in the world itself: moving `her` does nothing to her skin
  a.x.y+=-.427*a.f+A.front-.07*a.f; a.x.z+=body.z||0; a.x.x+=sway(a,run); qb.setFromAxisAngle(XX,A.arch); a.q.premultiply(qb); qb.setFromAxisAngle(XX,-A.arch); b.q.premultiply(qb); qb.setFromAxisAngle(XX,-A.arch*1.1); c.q.premultiply(qb); va.subVectors(b.rest,a.rest).applyQuaternion(a.q); vb.subVectors(c.rest,b.rest).applyQuaternion(b.q); const y=a.x.y+va.y+vb.y, len=Math.hypot(va.z+vb.z,1e-3), tip=Math.asin(clamp((mix(c.rest.y,LOW-.085,c.f)+A.hips-y)/len,-.75,.75)); qb.setFromAxisAngle(XX,tip); a.q.premultiply(qb); b.q.premultiply(qb); qb.setFromAxisAngle(XX,tip*.55); c.q.premultiply(qb);
  const w=byBone.get(UPPER[0]); // when her front tips, her hips and waist share the bend, so neither her back nor her tummy pinches. Folded right down, tuck.py has already dealt with it
  const free=(1-folded.value)*(1-a.f), tipped=(A.arch+tip)*free; w.x.subVectors(w.rest,a.rest).applyQuaternion(I4.clone().slerp(a.lie,a.f).premultiply(qb.setFromAxisAngle(XX,tipped))).add(a.x); [.15,.45,.7,1,.75,.25].forEach((k,i)=>{ const l=byBone.get(UPPER[i]); qb.setFromAxisAngle(YY,body.twist*k); l.q.premultiply(qb); qb.setFromAxisAngle(XX,tipped*[.72,.42,.18,.04,0,0][i]+(body.lean+A.lean)*[.2,.5,.75,1,.6,.1][i]+A.fold*(TEST?.share||[1.15,1.6,1.76,1.78,1.0,.12])[i]+low[i]*mix([1.27,1.80,2.0,2.02,1.32,.26][i],LYING[i],smooth(.5,1,low[i]))+A.flex*FLEX[i]); l.q.premultiply(qb); });
  if(a.f>.001) for(let i=0;i<4;i++){ qb.setFromAxisAngle(XX,[-.10,-.10,-.05,-.02][i]*a.f); byBone.get(LOWER[i+2]).q.premultiply(qb); }      // her tail lies on the floor
  if(Math.abs(A.tail)>.001) for(let i=0;i<6;i++){ qb.setFromAxisAngle(XX,A.tail*[.55,.8,.95,1,1,1][i]+body.whip*.16*(i+1)/6*Math.sin((body.beat||0)*6.2832-1.2-i*.55)); byBone.get(LOWER[i+3]).q.premultiply(qb); }
  const slide=Math.max(SLIDE*A.fold,(TEST?.sl??.07)*smooth(.4,1,down)); w.x.z-=slide*.5; const sink=.071*smooth(.3,1,down); w.x.y-=sink; for(let i=0;i<6;i++){ aim(byBone.get(UPPER[i]),i<5?byBone.get(UPPER[i+1]):line[0],run); if(!i) { const q=byBone.get(UPPER[1]).x; q.z-=slide*.5; q.y-=sink; } } for(let i=0;i<LOWER.length;i++) aim(byBone.get(LOWER[i]),i<LOWER.length-1?byBone.get(LOWER[i+1]):line.at(-1),run,i>1); line[0].q.copy(byBone.get(UPPER[5]).q); line.at(-1).q.copy(line.at(-2).q);
  const M=rig.boneMatrices; for(let i=0;i<NB;i++){ const l=boss[i]; va.copy(l.rest).applyQuaternion(l.q); mm.makeRotationFromQuaternion(l.q); mm.setPosition(l.x.x-va.x,l.x.y-va.y,l.x.z-va.z); mm.toArray(M,i*16); } if(rig.boneTexture) rig.boneTexture.needsUpdate=true; }
bend(0,0);
const spine=[[0,1.3,-.05],[0,.95,-.05],[0,.62,-.12],[0,.6,-.5],[0,.6,-.85],[0,.62,-1.15]].map(p=>({p:new T.Vector3(...p),x:new T.Vector3()}));
const CORES=[[.17,1.2,-.056],[.12,.5,-.09],[.12,.5,-.80]], inner={tint:{value:[0,1,2,3,4,5].map(()=>new T.Vector3())},ctr:{value:[0,1,2,3,4,5].map(i=>{ const c=CORES[i>>1]; return new T.Vector3(i&1?-c[0]:c[0],c[1],c[2]); })},eyes:{value:new T.Vector3()},core:{value:0},flow:{value:0},aura:{value:0},run:{value:0},time:{value:0},tuck:folded,laid};
const skin=D.body.map(b=>{ const g=geo(b), n=g.attributes.position.count, mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1-b.shine*.75,fog:false,side:b.name==='Whiskers'?T.DoubleSide:T.FrontSide}), seen={value:1}, snow=g.attributes.color.array.slice(), pale=new Float32Array(n);
  for(let i=0;i<n;i++) pale[i]=smooth(.03,.24,snow[i*3]*.3+snow[i*3+1]*.59+snow[i*3+2]*.11); g.setAttribute('pale',new T.BufferAttribute(pale,1)); g.setAttribute('skinIndex',new T.BufferAttribute(bytes(b.si),4)); const w=bytes(b.sw); g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true)); g.setAttribute('far',new T.BufferAttribute(new Uint16Array(bytes(b.far).buffer),1,true));
  // inner: light under the skin where her arms and legs went in, blocked by her spots. flow: while she slithers it runs down the spots instead
  // tuck: her underside, reshaped for when she is folded right down (tuck.py)
  const tuck=b.name==='Body'&&D.tuck; if(tuck){ g.setAttribute('tuckP',new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(tuck.p).buffer),x=>x/32767*tuck.s),3)); g.setAttribute('tuckN',new T.BufferAttribute(new Int8Array(bytes(tuck.n).buffer),3,true)); }
  if(tuck) D.lay.forEach((d,i)=>{ g.setAttribute('layP'+i,new T.BufferAttribute(Float32Array.from(new Int16Array(bytes(d.p).buffer),x=>x/32767*d.s),3)); g.setAttribute('layN'+i,new T.BufferAttribute(new Int8Array(bytes(d.n).buffer),3,true)); });
  mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,{seen,...inner}); if(tuck) s.vertexShader='attribute vec3 tuckP,tuckN,layP0,layP1,layP2,layN0,layN1,layN2; uniform float tuck; uniform vec3 laid;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(objectNormal+tuckN*2.*tuck);'); s.vertexShader='attribute float pale,far; varying float vPale,vFar; varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPale=pale; vFar=far*3.; vRest=position;'+(tuck?' transformed+=tuckP*tuck;':''));
    if(tuck) s.vertexShader=s.vertexShader.replace('#include <skinnormal_vertex>',`#include <skinnormal_vertex>
      vec3 across=normalize((skinMatrix*vec4(1.,0.,0.,0.)).xyz); mat3 lying=mat3(across,vec3(0.,1.,0.),cross(across,vec3(0.,1.,0.))); // the way she faces here in the wave
      vec3 layN=layN0*laid.x+layN1*laid.y+layN2*laid.z; objectNormal=normalize(objectNormal)*(1.-min(1.,length(layN)))+lying*layN;`).replace('#include <skinning_vertex>','#include <skinning_vertex>\ntransformed+=lying*(layP0*laid.x+layP1*laid.y+layP2*laid.z);');
    s.fragmentShader='uniform float seen,core,flow,aura,run,time; uniform vec3 tint[6],ctr[6],eyes; varying float vPale,vFar; varying vec3 vRest;\n'+s.fragmentShader.replace('#include <opaque_fragment>',b.name==='Eyes'?'outgoingLight*=seen; outgoingLight+=eyes*(.5+5.*vPale);\n#include <opaque_fragment>':`outgoingLight*=seen; { vec3 here=vec3(0), deep=vec3(0); float all_=0.; for(int i=0;i<6;i++){ vec3 e=vRest-ctr[i]; float d2=dot(e,e), k=1./(d2*d2+.003); here+=tint[i]*k; all_+=k; deep+=tint[i]*exp(-d2/(i<2?.013:.020))*(.82+.18*sin(time*1.7+float(i/2))); } here/=all_;      // each part of her takes the colour of the paws nearest to it
      float face=abs(dot(normalize(vViewPosition),normal)), wave=pow(.5+.5*cos(6.2832*(vFar/${WAVE.toFixed(3)}-run)),4.);
      outgoingLight+=deep*core*(.10+.9*vPale)*(.35+.65*face)+here*aura*pow(1.-face,3.)*.55${b.name==='Body'?'+here*flow*((1.-vPale)*(.05+1.25*wave)+vPale*wave*.035)':''}; }
#include <opaque_fragment>`); };
  mat.customProgramCacheKey=()=>b.name; const mesh=new T.SkinnedMesh(g,mat); mesh.frustumCulled=false; mesh.bind(rig,new T.Matrix4()); her.add(mesh); return {name:b.name,seen,g,mat,rough:mat.roughness,snow}; });
// The black panther is her own coat repainted: near black, with her spots still faintly there, as on a real one
function coat(){ const p=S.coat==='panther'; for(const {name,g,mat,rough,snow} of skin){ if(name==='Eyes') continue; const C=g.attributes.color.array; for(let i=0;i<C.length;i+=3){ const l=snow[i]*.3+snow[i+1]*.59+snow[i+2]*.11, fur=name==='Body'?mix(.0035,.020,smooth(.05,.4,l)):name==='Whiskers'?.12:.009; C[i]=p?fur:snow[i]; C[i+1]=p?fur*.94:snow[i+1]; C[i+2]=p?fur*1.08:snow[i+2]; } g.attributes.color.needsUpdate=true; mat.roughness=p&&name==='Body'?.52:rough; } }
coat();
// Fog: she fades into the night the further the camera is, as in the first version. Without it only the floor fades.
function fogOn(){ for(const s of skin) if(s.mat.fog!==S.fog){ s.mat.fog=S.fog; s.mat.needsUpdate=true; } }
fogOn();
const FLOOR=-.05, floor=new T.Mesh(new T.CircleGeometry(12,96).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x5d6470,roughness:.72})); floor.position.set(0,FLOOR,-.45); scene.add(floor);
// The shadow under her, from her crown to her tail tip: dark where she touches the floor, gone where she is high above it. x,y: place on the floor, z: how dark, w: how wide. THICK: how high that part's bone is when its skin rests on the floor
const WIDE=[.10,.13,.10,.17,.16,.15,.17,.19,.19,.17,.08,.07,.06,.06,.06,.06,.05], THICK=[.12,.15,.10,.15,.14,.18,.38,.28,.27,.26,.12,.08,.07,.07,.06,.06,.06], under={value:line.map(()=>new T.Vector4())};
function shade(){ line.forEach((l,i)=>{ const up=l.x.y-FLOOR-THICK[i]; under.value[i].set(l.x.x,l.x.z,.93*Math.exp(-Math.max(0,up)/.16),WIDE[i]*1.2+.25*Math.max(0,up)); }); }
floor.material.onBeforeCompile=s=>{ s.uniforms.under=under; s.vertexShader='varying vec2 vF;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=(modelMatrix*vec4(position,1.)).xz;');
  s.fragmentShader='varying vec2 vF; uniform vec4 under[17];\n'+s.fragmentShader.replace('#include <opaque_fragment>',`float dark=0.; for(int i=0;i<16;i++){ vec4 a=under[i], b=under[i+1]; vec2 e=b.xy-a.xy, p=vF-a.xy; float t=clamp(dot(p,e)/max(dot(e,e),1e-6),0.,1.); vec4 m=mix(a,b,t); float d=length(p-e*t)/m.w; dark=max(dark,m.z*exp(-d*d*1.1)); } outgoingLight*=1.-dark;
  #include <opaque_fragment>`); };
scene.fog=new T.Fog(0x05070b,2.6,6.5);
const sky=new T.HemisphereLight(0x9db8e8,0x1a1d28,1), moon=new T.DirectionalLight(0xa8c4ff,1); moon.position.set(-2,3.2,-1.6); const front=new T.DirectionalLight(0xffffff,1); front.position.set(1.5,2,3); scene.add(sky,moon,front);

/* ---------- the six paws: 0,1 hands; 2,3 front paws; 4,5 back paws. Odd ones are mirrored ---------- */
const BOT=[-.19,-.157,-.157], WRIST=[.03,-.03,-.03];              // in each paw's own space: its lowest point, and where it stops being a paw
limbs=[0,1,2,3,4,5].map(i=>{ const k=i>>1, d=D.limbs[k], sx=i&1?-1:1, home=new T.Vector3(d.c[0]*sx,d.c[1]+(k?.03:0),d.c[2]);
  return {i,k,sx,d,home,x:home.clone(),was:home.clone(),v:new T.Vector3(),lag:new T.Vector3(),lv:new T.Vector3(),tilt:new T.Vector2(),R:new T.Matrix3(),q:new T.Quaternion(),ig:0,bo:0,a:0,wait:0,fl:1,ph:i*1.7,look:PAWS[i].look,shown:PAWS[i].look,turn:null,w:new T.Vector3(...{ghost:[1,0,0],gold:[0,1,0],fire:[0,0,1]}[PAWS[i].look]),feel:{...CALM,...MOODS[PAWS[i].mood]},pose:new T.Vector3(),fist:0,wantFist:0,pow:0,lit:0,here:false,sag:new T.Vector3()}; });
const U={X:{value:limbs.map(l=>l.x)},R:{value:limbs.map(l=>l.R)},lag:{value:limbs.map(l=>l.sag)},vel:{value:limbs.map(l=>l.v)},shift:{value:limbs.map(()=>new T.Vector3())},drift:{value:limbs.map(()=>new T.Vector3())},H:{value:D.limbs.map(l=>new T.Vector3(...l.h))},bw:{value:[0,1,2].map(k=>new T.Vector2(BOT[k],WRIST[k]))},
  life:{value:limbs.map(()=>new T.Vector4())},more:{value:limbs.map(()=>new T.Vector4())},wL:{value:limbs.map(l=>l.w)},tu:{value:limbs.map(()=>new T.Vector4())},tv:{value:limbs.map(()=>new T.Vector4())},t:{value:0},dt:{value:0},N:{value:new T.Vector3()},cell:{value:.01},sdf:{value:null},crease:{value:null},amb:{value:.02},noise:{value:null},V:{value:null},S:{value:null},P:{value:null},C:{value:null}};
{ const t=new T.Data3DTexture(bytes(D.sdf),D.N[0],D.N[1],D.N[2]*4); t.format=T.RGFormat; t.type=T.UnsignedByteType; t.minFilter=t.magFilter=T.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; U.sdf.value=t;
  const c=new T.Data3DTexture(bytes(D.crease),D.N[0],D.N[1],D.N[2]*4); c.format=T.RedFormat; c.type=T.UnsignedByteType; c.minFilter=c.magFilter=T.LinearFilter; c.unpackAlignment=1; c.needsUpdate=true; U.crease.value=c; }
{ // tiling noise: a swirl direction in rgb, soft lumps in a
  const n=48, G=(seed,p)=>{ let s=seed; const r=()=>{ s=(s*1664525+1013904223)>>>0; return s/2**32; }, g=new Float32Array(p*p*p*3); for(let i=0;i<g.length;i+=3){ const z=r()*2-1, a=r()*6.2832, q=Math.sqrt(1-z*z); g[i]=q*Math.cos(a); g[i+1]=q*Math.sin(a); g[i+2]=z; } return g; };
  const perlin=(seed,p)=>{ const g=G(seed,p), out=new Float32Array(n**3), f=t=>t*t*t*(t*(t*6-15)+10), I=[], F=[]; for(let i=0;i<n;i++){ const x=i/n*p; I.push(Math.floor(x)); F.push(x-Math.floor(x)); }
    for(let z=0,o=0;z<n;z++) for(let y=0;y<n;y++) for(let x=0;x<n;x++,o++){ let s=0; for(let c=0;c<8;c++){ const a=c&1,b=c>>1&1,d=c>>2, k=(((I[z]+d)%p*p+(I[y]+b)%p)*p+(I[x]+a)%p)*3, X=F[x]-a,Y=F[y]-b,Z=F[z]-d; s+=(g[k]*X+g[k+1]*Y+g[k+2]*Z)*(a?f(F[x]):1-f(F[x]))*(b?f(F[y]):1-f(F[y]))*(d?f(F[z]):1-f(F[z])); } out[o]=s; } return out; };
  const a=perlin(1,4),b=perlin(2,8),c=perlin(3,14), A=[4,5,6].map(s=>perlin(s,4)), B=[7,8,9].map(s=>perlin(s,8)), at=(x,y,z)=>((z+n)%n*n+(y+n)%n)*n+(x+n)%n, out=new Uint8Array(n**3*4), pot=(k,i)=>A[k][i]+B[k][i]*.4, d=(k,x,y,z,e)=>pot(k,at(x+(e===0),y+(e===1),z+(e===2)))-pot(k,at(x-(e===0),y-(e===1),z-(e===2)));
  for(let z=0,o=0;z<n;z++) for(let y=0;y<n;y++) for(let x=0;x<n;x++,o++){ const v=[d(2,x,y,z,1)-d(1,x,y,z,2),d(0,x,y,z,2)-d(2,x,y,z,0),d(1,x,y,z,0)-d(0,x,y,z,1)]; for(let e=0;e<3;e++) out[o*4+e]=clamp(128+v[e]*230,0,255); out[o*4+3]=clamp(128+(a[o]+b[o]*.55+c[o]*.3)*190,0,255); }
  const t=new T.Data3DTexture(out,n,n,n); t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping; t.minFilter=t.magFilter=T.LinearFilter; t.needsUpdate=true; U.noise.value=t; }

/* ---------- the simulation: six little boxes of air, laid out as slices on one flat picture ---------- */
const BOX=new T.Vector3(.26,.39,.26), UP=.18;                     // half size, and how far each box sits above its paw
const COMMON=`precision highp float; precision highp sampler3D;
uniform vec3 X[6],lag[6],vel[6],shift[6],drift[6],H[3]; uniform mat3 R[6]; uniform vec2 bw[3]; uniform vec4 life[6],more[6],tu[6],tv[6]; uniform vec3 N,wL[6]; uniform float t,dt,cell;
// each paw's own settings. power: the kick when a move lands
#define energy tu[L].x
#define smoke tu[L].y
#define wild tu[L].z
#define coal tu[L].w
#define sink tv[L].x
#define power tv[L].y
#define fist tv[L].z
 uniform sampler3D sdf,noise,crease; uniform sampler2D V,S,P,C;
const vec3 BOX=vec3(${BOX.x},${BOX.y},${BOX.z}); const float UP=${UP};
vec4 at(sampler2D q,vec3 c,int L){ c.xy=clamp(c.xy,vec2(.5),N.xy-.5); float z=clamp(c.z-.5,0.,N.z-1.),a=floor(z),b=min(a+1.,N.z-1.); vec2 A=1./vec2(N.x*N.z,N.y*6.); float y=(float(L)*N.y+c.y)*A.y; return mix(textureLod(q,vec2((a*N.x+c.x)*A.x,y),0.),textureLod(q,vec2((b*N.x+c.x)*A.x,y),0.),z-a); }
vec4 cel(sampler2D q,ivec3 c,int L){ ivec3 n=ivec3(N); if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,n))) return vec4(0); return texelFetch(q,ivec2(c.z*n.x+c.x,L*n.y+c.y),0); }
vec4 edge(sampler2D q,ivec3 c,int L){ ivec3 n=ivec3(N); c=clamp(c,ivec3(0),n-1); return texelFetch(q,ivec2(c.z*n.x+c.x,L*n.y+c.y),0); }
// a point beside paw L (room directions) in the paw's own space: turned, and leaning over the way its flames are dragged
vec2 ends(int L){ int k=L/2; return k==0?vec2(mix(bw[0].x,-.085,fist),bw[0].y):bw[k]; }        // lowest point and wrist. A fist is shorter
vec3 own(vec3 q,int L){ vec2 e=ends(L); q=q*R[L]; float u=clamp((q.y-e.x)/(e.y-e.x),0.,3.); q-=(lag[L]*R[L])*u*u*.5; if((L&1)==1) q.x=-q.x; return q; }
float up(vec3 p,int L){ vec2 e=ends(L); return (p.y-e.x)/(e.y-e.x); }        // 0 under the pads, 1 at the wrist
// x: distance to the paw's surface (inside is below 0). y: distance to its pads. The fourth shape is her closed fist
vec2 dist(vec3 p,int L){ int k=L/2; vec3 h=H[k], o=max(abs(p)-h,0.), u=clamp(p/h*.5+.5,vec3(.5)/vec3(48,80,48),1.-vec3(.5)/vec3(48,80,48)); vec2 r=textureLod(sdf,vec3(u.xy,(u.z+float(k))/4.),0.).xy; if(k==0&&fist>.01) r=mix(r,textureLod(sdf,vec3(u.xy,(u.z+3.)/4.),0.).xy,fist); return (r-.5)*vec2(.1,.06)+vec2(0,.03)+length(o); }
`;
const head=COMMON+`out vec4 o; 
#define CELL ivec2 g=ivec2(gl_FragCoord.xy); ivec3 sz=ivec3(N); ivec3 c=ivec3(g.x%sz.x,g.y%sz.y,g.x/sz.x); int L=g.y/sz.y; vec3 f=vec3(c)+.5;
`;
const quad=new T.BufferGeometry(); quad.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)); quad.boundingSphere=new T.Sphere(new T.Vector3(),9);
const flat=new T.Scene(), flatMesh=new T.Mesh(quad); flatMesh.frustumCulled=false; flat.add(flatMesh); const flatCam=new T.Camera();
const pass=(frag,more={})=>new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...U,...more},vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:frag,depthTest:false,depthWrite:false,blending:T.NoBlending});
const run=(m,to)=>{ flatMesh.material=m; rd.setRenderTarget(to); rd.render(flat,flatCam); };
const M={
 advV:pass(head+`void main(){ CELL vec3 v=edge(V,c,L).xyz; vec3 b=f+shift[L]-v*dt/cell; vec3 r=at(V,b,L).xyz; bool out_=any(lessThan(b,vec3(0)))||any(greaterThan(b,N)); o=vec4(out_?vec3(0):r*exp(-dt*.9),0); }`),
 // S: x heat, y smoke, z mist
 advS:pass(head+`void main(){ CELL vec3 v=edge(V,c,L).xyz; vec3 b=f+shift[L]-v*dt/cell; vec4 s=at(S,b,L); if(any(lessThan(b,vec3(0)))||any(greaterThan(b,N))) s=vec4(0);
   vec3 q=f*cell-BOX+vec3(0,UP,0), p=own(q,L); float d=dist(p,L).x, h=up(p,L), n=textureLod(noise,p*6.-vec3(0,t*1.1,0),0.).a, on=1.-smoothstep(life[L].x-.1,life[L].x,h), in_=smoothstep(cell*.8,-cell*.4,d), burn=life[L].y;
   s.x=max(0.,s.x*exp(-dt*1.5)-dt*mix(2.7,1.7,min(energy,1.5)-.5));
   float top=smoothstep(.55,1.05,h), src=in_*on*(1.-burn)*wL[L].z*mix(1.,.8,top)*smoothstep(.25,.62,n+.12*energy)*(h>1.?smoothstep(2.1,1.,h):1.)*(1.-.62*coal);
   s.x=max(s.x,src*(.75+.35*energy)*(1.+.6*power));
   s.y+=dt*smoke*(60.*smoothstep(.03,.14,s.x)*smoothstep(.6,.25,s.x)*smoothstep(.95,1.3,h)+(burn>0.&&burn<1.?in_*wL[L].z*40.*burn*n:0.)+coal*wL[L].z*on*(1.-burn)*in_*smoothstep(.75,1.15,h)*smoothstep(2.,1.3,h)*n*9.); s.y*=exp(-dt*(.55+5.*(1.-smoothstep(.8,1.2,h))*smoothstep(.05,.01,d)*(1.-step(.01,burn))));
   float shell=smoothstep(cell*1.6,0.,abs(d+.004)); s.z+=dt*life[L].z*smoke*shell*(wL[L].x*3.4+wL[L].y*.7)*smoothstep(.45,.75,n)*(.35+h);
   s.z+=dt*smoke*wL[L].x*abs(more[L].x)*(more[L].x>0.?smoothstep(.02,.05,d)*smoothstep(.15,.07,d+.10*(n-.5))*3.:shell*4.)*smoothstep(.55,.8,n);      // gathering out of the air, or let go again
   s.z*=exp(-dt*(.9+.6*wL[L].y));
   s.z+=dt*power*(wL[L].x*9.+wL[L].y*4.)*shell*n; vec3 e=min(f,N-f)/(N*.12); s*=mix(.8,1.,smoothstep(0.,1.,min(e.x,min(e.y,e.z)))); o=min(s,vec4(2)); }`),
 curl:pass(head+`void main(){ CELL vec3 a=edge(V,c-ivec3(1,0,0),L).xyz,b=edge(V,c+ivec3(1,0,0),L).xyz,d=edge(V,c-ivec3(0,1,0),L).xyz,e=edge(V,c+ivec3(0,1,0),L).xyz,i=edge(V,c-ivec3(0,0,1),L).xyz,j=edge(V,c+ivec3(0,0,1),L).xyz; vec3 k=vec3((e.z-d.z)-(j.y-i.y),(j.x-i.x)-(b.z-a.z),(b.y-a.y)-(e.x-d.x))/(2.*cell); o=vec4(k,length(k)); }`),
 push:pass(head+`#define W(a,b,d) edge(C,c+ivec3(a,b,d),L).w
 void main(){ CELL vec3 v=edge(V,c,L).xyz; vec4 s=edge(S,c,L); vec3 k=edge(C,c,L).xyz, g2=vec3(W(1,0,0)-W(-1,0,0),W(0,1,0)-W(0,-1,0),W(0,0,1)-W(0,0,-1)); g2/=length(g2)+1e-3; float any_=min(1.,s.x*1.5+s.y+s.z);
   vec3 q=f*cell-BOX+vec3(0,UP,0), p=own(q,L), z=X[L]+q; float d=dist(p,L).x;
   v+=dt*cross(g2,k)*cell*mix(6.,3.,wL[L].x)*any_;                                              // keeps small swirls alive
   v+=dt*(textureLod(noise,z*2.7+vec3(0,-t*.45,t*.13),0.).rgb-.5)*(s.x*17.*energy+s.y*5.+s.z*2.6);   // gusts
   v.y+=dt*(s.x*9.5*energy+s.y*1.1+s.z*(wL[L].x*mix(.42,-.62,sink)+wL[L].y*.2));
   v-=dt*wL[L].x*more[L].x*vec3(q.x,q.y*.4,q.z)*(more[L].x>0.?55.:22.)*min(1.,s.z*4.+.15);      // blue: drawn into the paw, or blown out of it                                    // heat rises
   float in_=smoothstep(cell,-cell,d); v=mix(v,vel[L]*.85+vec3(0,.35*wL[L].z*energy+.05,0),in_*(1.-exp(-dt*14.)));   // the paw stirs the air
   v+=dt*power*70.*normalize(q+vec3(1e-4))*smoothstep(.28,.02,length(q)); float m=length(v); o=vec4(v*min(1.,3.6/max(m,1e-4)),0); }`),
 div:pass(head+`void main(){ CELL float a=cel(V,c+ivec3(1,0,0),L).x-cel(V,c-ivec3(1,0,0),L).x+cel(V,c+ivec3(0,1,0),L).y-cel(V,c-ivec3(0,1,0),L).y+cel(V,c+ivec3(0,0,1),L).z-cel(V,c-ivec3(0,0,1),L).z; o=vec4(edge(P,c,L).x*.8,a*.5,0,0); }`),
 jac:pass(head+`void main(){ CELL vec2 m=edge(P,c,L).xy; float a=cel(P,c+ivec3(1,0,0),L).x+cel(P,c-ivec3(1,0,0),L).x+cel(P,c+ivec3(0,1,0),L).x+cel(P,c-ivec3(0,1,0),L).x+cel(P,c+ivec3(0,0,1),L).x+cel(P,c-ivec3(0,0,1),L).x; o=vec4((a-m.y)/6.,m.y,0,0); }`),
 grad:pass(head+`void main(){ CELL vec3 v=edge(V,c,L).xyz; o=vec4(v-.5*vec3(cel(P,c+ivec3(1,0,0),L).x-cel(P,c-ivec3(1,0,0),L).x,cel(P,c+ivec3(0,1,0),L).x-cel(P,c-ivec3(0,1,0),L).x,cel(P,c+ivec3(0,0,1),L).x-cel(P,c-ivec3(0,0,1),L).x),0); }`)};
const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false,...o});
let G=null; const QUAL={low:{n:[28,42,28],it:7,steps:36,px:1.25,vol:.46},mid:{n:[36,54,36],it:9,steps:48,px:1.75,vol:.46},high:{n:[52,78,52],it:16,steps:80,px:2,vol:.66}};
function grid(){ if(G) for(const p of [G.v,G.s,G.p,[G.c]]) p.forEach(x=>x.dispose()); const n=QUAL[S.qual].n, A=()=>rt(n[0]*n[2],n[1]*6); G={v:[A(),A()],s:[A(),A()],p:[A(),A()],c:A()}; U.N.value.set(...n); U.cell.value=BOX.x*2/n[0]; rd.setClearColor(0,0); for(const x of [...G.v,...G.s,...G.p,G.c]){ rd.setRenderTarget(x); rd.clear(); } bind(); }
const bind=()=>{ U.V.value=G.v[0].texture; U.S.value=G.s[0].texture; U.P.value=G.p[0].texture; U.C.value=G.c.texture; };
const go=(m,k)=>{ run(M[m],G[k][1]); G[k].reverse(); bind(); };
let owed=0; function simulate(){ go('advS','s'); go('advV','v'); run(M.curl,G.c); go('push','v'); go('div','p'); for(let i=0;i<QUAL[S.qual].it;i++) go('jac','p'); go('grad','v'); }

/* ---------- drawing the flames, smoke and mist ---------- */
const cube=new T.BoxGeometry(BOX.x*2,BOX.y*2,BOX.z*2), volScene=new T.Scene(), far={value:null}, res={value:new T.Vector2()}, steps={value:56}, frame={value:0};
const VOL=COMMON+`uniform int L; uniform float steps,frame,amb; uniform vec2 res; uniform sampler2D far; in vec3 W; out vec4 o;
vec3 hot(float x){ x=clamp(x,0.,1.25); return x<.45?mix(vec3(.10,.004,.0),vec3(.95,.055,.004),smoothstep(.05,.45,x)):x<.8?mix(vec3(.95,.055,.004),vec3(1.9,.46,.045),(x-.45)/.35):mix(vec3(1.9,.46,.045),vec3(3.1,1.45,.36),min(1.,(x-.8)/.35)); }
float sq(float x){ return x*x; }
void main(){ vec3 rd=normalize(W-cameraPosition), c=X[L]+vec3(0,UP,0), iv=1./rd, a=(c-BOX-cameraPosition)*iv, b=(c+BOX-cameraPosition)*iv, lo=min(a,b), hi=max(a,b); float t0=max(max(lo.x,max(lo.y,lo.z)),.02), t1=min(min(hi.x,min(hi.y,hi.z)),texture(far,gl_FragCoord.xy/res).x); if(t1<=t0) discard;
  float up0=life[L].x, burn=life[L].y, vis=life[L].z, flick=life[L].w, fire=wL[L].z, tmin=1e9, dmin=1e9, hmin=9.;
  // find the paw along this line of sight first, so smoke in front of it can be thinned out
  if(fire>.01) for(int i=0;i<12;i++){ float s=mix(t0,t1,(float(i)+.5)/12.); vec3 q=cameraPosition+rd*s-X[L]; vec3 pp=own(q,L); float d=dist(pp,L).x; if(d<dmin){ dmin=d; tmin=s; hmin=up(pp,L); } }
  float cover=smoothstep(.06,.0,dmin)*.92*(1.-smoothstep(.75,1.35,hmin));
  float s=t0, big=(t1-t0)/(steps*.55), j=fract(52.9829189*fract(dot(gl_FragCoord.xy+frame*5.588,vec2(.06711056,.00583715)))); s+=big*j*.5; vec3 col=vec3(0); float tr=1.;
  for(float i=0.;i<steps;i++){ if(s>t1||tr<.03) break; vec3 q=cameraPosition+rd*s-X[L], p=own(q,L); vec2 dd=dist(p,L); float d=dd.x, h=up(p,L), st=clamp(abs(d)*.7,.0045,big); if(d>.04) st=big; st=min(st,t1-s+.001);
    vec3 air=q+drift[L]-vec3(0,UP,0)+BOX; if(d>.05){ vec4 z=at(S,air/cell,L); if(z.x+z.y+z.z<.012){ s+=big; continue; } }
    vec3 fine=(textureLod(noise,(X[L]+q)*5.5-vec3(0,t*1.5,0),0.).rgb-.5)*.05*smoothstep(.7,1.5,h); vec4 S_=at(S,(air+fine)/cell,L); vec3 e=vec3(0), wall=1.-abs(q-vec3(0,UP,0))/BOX; float ext=0.; S_*=smoothstep(0.,.3,min(wall.x,wall.z))*(q.y>UP?smoothstep(0.,.6,wall.y):1.);
    vec3 np=p*7.-vec3(0,t*2.5*mix(.8,1.2,energy*.5),0); float n=textureLod(noise,np+.13*float(L),0.).a, m=textureLod(noise,np*2.1+vec3(.3,-t*1.1,.1)+(n-.5)*.35,0.).a, r=n*2.-1., sheet=pow(1.-abs(m*2.-1.),4.);
    if(fire>.01){
      vec3 uu=clamp(p/H[L/2]*.5+.5,.01,.99); float gap=smoothstep(-.03,.15,((L/2==0&&fist>.5?textureLod(crease,vec3(uu.xy,(uu.z+3.)/4.),0.).x:textureLod(crease,vec3(uu.xy,(uu.z+float(L/2))/4.),0.).x)-.5)*2.);
      vec3 tp=vec3(p.x*11.,p.y*4.2-t*2.3,p.z*11.); float big_=textureLod(noise,tp+.31*float(L)+(n-.5)*.22,0.).a, tongue=smoothstep(.36,.66,big_);      // tall licks climbing the paw
      float g=d+r*(mix(.002,.024,wild)+.012*smoothstep(.7,1.6,h))+(.5-big_)*(.012+.03*wild)*smoothstep(.35,1.4,h), skin=exp(-sq((g+.0025)/.0036)), in_=smoothstep(.0,-.02,g), pad=smoothstep(.010,-.004,dd.y)*smoothstep(.006,-.002,d); st=min(st,max(abs(g)*.6,.0032));
      float heat=mix(.84,.36,smoothstep(0.,1.,h))+r*.10+.16*(tongue-.5)+.22*pad-.10*in_-.5*gap;
      float crk=textureLod(noise,p*13.+vec3(0,t*.03,.4),0.).a, ember=pow(1.-abs(crk*2.-1.),3.)*(.7+.3*sin(t*1.6+float(L)*1.3+p.y*20.)); heat=mix(heat,.03+.62*ember+.22*pad-.2*gap-.12*smoothstep(.5,1.2,h),coal); float amt=skin*(.10+.55*tongue+1.5*sheet*(.35+tongue))+in_*(.015+.10*sheet)+pad*.42; amt=mix(amt,skin*(.10+.95*ember)+pad*.25*ember,coal); amt*=1.-.88*gap; amt*=smoothstep(1.95,.95,h+r*.55);
      float on=1.-smoothstep(up0-.07,up0,h+r*.1), lip=exp(-sq((h-up0+.05)/.07))*step(up0,1.9); amt*=on*(1.+2.2*lip); heat+=lip*.3;
      amt*=smoothstep(burn*1.5-.5,burn*1.5,n+.02)*(1.-smoothstep(.75,1.,burn)); heat-=burn*.45;
      float near=smoothstep(.045,.012,d)*(1.-smoothstep(.8,1.2,h)), T_=S_.x*(1.+(m-.5)*1.1)+r*.07, loose=smoothstep(.16,.42,T_)*(.16+1.1*sheet)*(1.-.93*near);
      e+=fire*(hot(heat)*amt*27.+hot(mix(.26,.72,smoothstep(.2,1.,T_)))*loose*17.)*flick; ext+=fire*(amt*5.+loose*1.5);
      float k=S_.y*2.6*smoothstep(.12,.85,n*.75+S_.y*.5)*(1.-cover*smoothstep(tmin+.04,tmin-.03,s)); e+=fire*k*(vec3(.95,.2,.035)*exp(-max(h-1.,0.)*.95)*.8*(1.-burn*.8)*vis+vec3(.75,.85,1.)*amb); ext+=fire*k*13.; }
    if(wL[L].x>.01){ float k=S_.z*(.25+1.6*sheet)*smoothstep(.02,.22,S_.z*(.6+n)); float hf=smoothstep(more[L].y,more[L].y-.35,h+r*.2); vec3 em=mix(vec3(1.7,.42,.05),vec3(.85,.07,.008),clamp(h,0.,1.)), c1=mix(mix(vec3(.13,.62,1.),vec3(.46,.24,1.),clamp(h*.42-.1+r*.3,0.,1.)),em,hf); e+=wL[L].x*(c1*k*7.*energy+mix(vec3(.08,.45,.9),em*.8,hf)*exp(-max(d,0.)/.012)*vis*(.5+n)*.75*smoothstep(1.9,.8,h))*flick; ext+=wL[L].x*k*.8; }
    if(wL[L].y>.01){ vec3 c2=mix(vec3(1.,.51,.13),vec3(1.,.2,.02),smoothstep(more[L].y,more[L].y-.35,h+r*.2)); float a2=exp(-max(d,0.)/.017), k=S_.z*(.4+sheet); e+=wL[L].y*(c2*a2*vis*(.55+.5*n)*energy*smoothstep(2.1,.7,h)+vec3(1.,.8,.45)*k*1.6)*flick; ext+=wL[L].y*a2*.6; }
    float al=1.-exp(-ext*st); col+=tr*e*st*(ext>0.?al/max(ext*st,1e-4):1.); tr*=1.-al; s+=st; }
  o=vec4(col,1.-tr); }`;
const boxes=limbs.map(l=>{ const m=new T.Mesh(cube,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...U,L:{value:l.i},far,res,steps,frame},vertexShader:'out vec3 W; void main(){ vec4 p=modelMatrix*vec4(position,1.); W=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:VOL,side:T.BackSide,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor})); m.frustumCulled=false; volScene.add(m); return m; });
const farMat=new T.ShaderMaterial({vertexShader:'#include <skinning_pars_vertex>\nvarying vec3 v; void main(){ vec3 transformed=position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\nvec4 p=modelViewMatrix*vec4(transformed,1.); v=p.xyz; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 v; void main(){ gl_FragColor=vec4(length(v),0.,0.,1.); }',side:T.DoubleSide});

/* ---------- the see-through skins of the blue and gold looks ---------- */
const skins=limbs.map(l=>{ const g=geo(l.d), shut=l.k?null:new Float32Array(bytes(l.d.fist).buffer.slice(0)); g.setAttribute('closed',new T.BufferAttribute(shut||g.attributes.position.array,3)); if(l.sx<0&&shut) for(let k=0;k<shut.length;k+=3) shut[k]*=-1; if(l.sx<0){ const p=g.attributes.position.array, i=g.index.array; for(let k=0;k<p.length;k+=3) p[k]*=-1; for(let k=0;k<i.length;k+=3){ const a=i[k]; i[k]=i[k+1]; i[k+1]=a; } g.computeVertexNormals(); }
  const m=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...U,L:{value:l.i}},vertexShader:`precision highp sampler3D; in vec3 closed; uniform vec3 X[6],lag[6]; uniform mat3 R[6]; uniform vec2 bw[3]; uniform vec4 life[6],tu[6],tv[6]; uniform float t; uniform sampler3D noise; uniform int L; out vec3 vN,vP,vW; out float h;
   void main(){ int k=L/2; float fi=tv[L].z; vec2 e=k==0?vec2(mix(bw[0].x,-.085,fi),bw[0].y):bw[k]; vec3 p=mix(position,closed,fi); h=(p.y-e.x)/(e.y-e.x); float top=smoothstep(.9,2.,h); p.xz+=(textureLod(noise,vec3(float(L)*.37,p.y*1.6-t*.22,t*.05),0.).rb-.5)*.09*top; float wob=textureLod(noise,p*3.2-vec3(0,t*.35,float(L)*.3),0.).a*1.6+textureLod(noise,p*7.-vec3(0,t*.7,0),0.).a*.6-1.1; p+=normal*wob*tu[L].z*.034*smoothstep(-.4,.9,h); vP=position; vec3 q=R[L]*p; float u=clamp(h,0.,3.); q+=lag[L]*u*u*.5; q+=X[L]; vW=q; vN=R[L]*normal; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
   fragmentShader:`precision highp sampler3D; uniform vec4 life[6],more[6],tu[6]; uniform vec3 wL[6]; uniform float t; uniform sampler3D noise; uniform int L; in vec3 vN,vP,vW; in float h; out vec4 o;
   void main(){ vec3 e=normalize(cameraPosition-vW), n=normalize(vN); float f=1.-abs(dot(n,e)), rim=pow(f,2.4), a=textureLod(noise,vP*5.-vec3(0,t*.32,0),0.).a, b=textureLod(noise,vP*9.-vec3(0,t*.5,t*.1)+a*.4,0.).a, vein=pow(1.-abs(b*2.-1.),6.), end=1.-smoothstep(1.,2.05,h+(a-.5)*.5), sh=pow(max(dot(reflect(-e,n),normalize(vec3(-.3,.9,.4))),0.),30.);
     vec3 blue=mix(vec3(.10,.55,.95),vec3(.42,.26,1.),smoothstep(.7,1.6,h+(a-.5)*.7)), g=vec3(1.,.55,.15), c=vec3(0), em=mix(vec3(1.6,.42,.05),vec3(.9,.07,.01),clamp(h,0.,1.)); float al=0., hf=smoothstep(more[L].y,more[L].y-.35,h+(a-.5)*.45), come=smoothstep(a-.05,a+.22,life[L].z*1.3-.05); blue=mix(blue,em,hf); g=mix(g,em,hf);
     c+=wL[L].x*(blue*(.10+1.35*rim+.38*vein*(.4+f))+vec3(.7,.95,1.)*sh*.5)*tu[L].x; al+=wL[L].x*(.14+.42*rim);
     c+=wL[L].y*(g*(.13+.20*(1.-f)*(1.-f)+.85*rim+.30*vein)+vec3(1.,.82,.45)*(rim*.35+sh*.35))*tu[L].x; al+=wL[L].y*(.32+.4*rim);
     float v=come*life[L].w*end; o=vec4(c*v*(1.+1.5*come*(1.-come)*4.*step(life[L].z,.98)),min(1.,al*come*end)); }`,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));
  m.frustumCulled=false; m.renderOrder=2; scene.add(m); return m; });

/* ---------- embers and sparks ---------- */
const DOTS=760, dots=Array.from({length:DOTS},()=>({p:new T.Vector3(0,-9,0),v:new T.Vector3(),life:0,len:1,s:1,kind:0,l:null,a:0,r:0})), dg=new T.BufferGeometry(); dg.setAttribute('position',new T.BufferAttribute(new Float32Array(DOTS*3),3)); dg.setAttribute('look',new T.BufferAttribute(new Float32Array(DOTS*4),4));
const dotM=new T.Points(dg,new T.ShaderMaterial({uniforms:{px:{value:1}},vertexShader:'attribute vec4 look; uniform float px; varying vec4 c; void main(){ c=look; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float s=length(look.rgb)>0.?look.a*px/-p.z:0.; gl_PointSize=max(s,1.5); c.a=s<1.5?s/1.5:1.; }',fragmentShader:'varying vec4 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*5.)-.0067; if(a<=0.) discard; gl_FragColor=vec4(c.rgb*a*c.a,0.); }',transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor})); dotM.frustumCulled=false; dotM.renderOrder=3; scene.add(dotM);
let nextDot=0; let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
function spawn(l,kind){ const d=dots[nextDot++%DOTS], k=l.k; d.kind=kind; d.l=l; d.life=0; d.s=.4+rnd()*rnd()*1.1; d.a=rnd()*6.283;
  if(kind===0){ d.len=.5+rnd()*.9; d.p.copy(l.x); d.p.x+=(rnd()-.5)*.09; d.p.z+=(rnd()-.5)*.1; d.p.y+=mix(BOT[k],WRIST[k],.3+rnd()*.9); d.v.set((rnd()-.5)*.25,.5+rnd()*.7,(rnd()-.5)*.25).addScaledVector(l.v,.5); }
  else if(kind===2){ d.len=.25+rnd()*.3; d.p.copy(l.x); d.p.x+=(rnd()-.5)*.1; d.p.z+=(rnd()-.5)*.12; d.p.y+=BOT[k]; const a=rnd()*6.283; d.v.set(Math.cos(a)*.5,.15+rnd()*.7,Math.sin(a)*.5); }   // the strike that lights the fire
  else if(kind>=3){ const P=skins[l.i].geometry.attributes.position.array, i=Math.floor(rnd()*P.length/3)*3; d.to=new T.Vector3(P[i],P[i+1],P[i+2]); const a=rnd()*6.283, z=rnd()*1.7-.7, q=Math.sqrt(Math.max(0,1-z*z)), f=.22+rnd()*.38; d.from=new T.Vector3(Math.cos(a)*q,z,Math.sin(a)*q).multiplyScalar(f).add(d.to); d.len=.55+rnd()*.6; d.w=rnd()<.5?-1:1; }      // 3 flies in and joins the paw, 4 flies off it
  else { d.len=2+rnd()*2.5; d.r=.07+rnd()*.09; d.y=mix(BOT[k],WRIST[k]+.1,rnd()); d.w=(.4+rnd()*.7)*(rnd()<.5?-1:1); } }
const l0=d=>d.l.x;
function moveDots(dt){ for(const l of limbs){ const w=l.w, e=val('energy',l), live=l.ig>=1?1-l.bo:0; if(rnd()<dt*w.z*live*7*e*(1+l.v.length()*2)) spawn(l,0); for(let k=0;k<3;k++) if(rnd()<dt*w.y*l.a*5*e*l.feel.sparks/3) spawn(l,1); if(w.y>.25&&l.wait<=0&&(l.here?l.a<.8:l.a>.12)) for(let k=0;k<4;k++) if(rnd()<dt*20) spawn(l,l.here?3:4); if(l.strike>0){ l.strike-=dt; for(let k=0;k<3;k++) if(rnd()<dt*60) spawn(l,2); } }
  const P=dg.attributes.position.array, C=dg.attributes.look.array; dots.forEach((d,i)=>{ d.life+=dt; const u=d.life/d.len, o=i*4; if(u>=1||!d.l){ C[o]=C[o+1]=C[o+2]=C[o+3]=0; return; } const gold=d.l.w.y, fire=d.l.w.z;
    if(pace>.05&&d.kind!==1) d.p.z-=pace*.45*dt; if(d.kind===5){ d.v.multiplyScalar(Math.exp(-dt*3.2)); d.v.y-=dt*1.1; d.p.addScaledVector(d.v,dt); if(d.p.y<FLOOR+.005){ d.p.y=FLOOR+.005; d.v.y*=-.35; } const b=(1-u)**1.6*7; C[o]=d.c.x*b; C[o+1]=d.c.y*b; C[o+2]=d.c.z*b; C[o+3]=d.s*.012; }
    else
    if(d.kind>=3){ const f=d.kind===3?1-(1-u)**2:1-u*u, s=Math.sin(f*Math.PI)*.10*d.w; v3.lerpVectors(d.from,d.to,d.kind===3?u*u*(3-2*u):f); d.p.copy(l0(d)).add(v3); d.p.x+=s*Math.cos(d.a+u*4); d.p.z+=s*Math.sin(d.a+u*4); const b=(d.kind===3?.35+.9*u*u:1.1*(1-u))*Math.min(1,u*8)*gold; C[o]=4.4*b; C[o+1]=2.5*b; C[o+2]=.7*b; C[o+3]=.007+d.s*.009; }
    else if(d.kind===1){ d.a+=d.w*dt; d.y+=dt*.035; const l=d.l, q=1+.25*Math.sin(d.a*2.3+i); d.p.set(l.x.x+Math.cos(d.a)*d.r*q,l.x.y+d.y,l.x.z+Math.sin(d.a)*d.r*q); const b=Math.sin(u*Math.PI)*(.65+.35*Math.sin(d.life*5+i))*d.l.a*gold; C[o]=3.4*b; C[o+1]=2*b; C[o+2]=.55*b; C[o+3]=d.s*.016; }
    else { d.a+=dt*7; d.v.x+=Math.sin(d.a+i)*dt*1.6; d.v.z+=Math.cos(d.a*.8+i*2)*dt*1.6; d.v.multiplyScalar(Math.exp(-dt*(d.kind?3.5:1.1))); if(d.kind) d.v.y-=dt*1.4; d.p.addScaledVector(d.v,dt); const b=(1-u)**1.4*(d.kind?1:fire); C[o]=(d.kind?7:4.5)*b; C[o+1]=mix(d.kind?3.4:1.6,.25,u)*b; C[o+2]=.25*b*(1-u); C[o+3]=d.s*(d.kind?.012:.0095); }
    P[i*3]=d.p.x; P[i*3+1]=d.p.y; P[i*3+2]=d.p.z; }); dg.attributes.position.needsUpdate=dg.attributes.look.needsUpdate=true; }

/* ---------- light from each paw ---------- */
const lamps=limbs.map(()=>{ const p=new T.PointLight(0xffffff,0,2.4,2); scene.add(p); return p; }), BLUE=new T.Vector3(.10,.5,1), GOLD=new T.Vector3(1,.54,.16), FIRE=new T.Vector3(1,.20,.02), LAMP=[new T.Vector3(.16,.6,1),new T.Vector3(1,.54,.17),new T.Vector3(1,.27,.045)];
const tone=(out,w,[a,b,c])=>out.set(0,0,0).addScaledVector(a,w.x).addScaledVector(b,w.y).addScaledVector(c,w.z);
function shine(){ limbs.forEach((l,i)=>{ const p=lamps[i], w=l.w, a=w.x*l.a*(l.k?.2:.11), b=w.y*l.a*(l.k?.24:.12), c=w.z*Math.min(1,l.ig)*(1-l.bo)*(l.k?.33:.18), s=a+b+c; v3.set(a,b,c).divideScalar(s||1); tone(va,v3,LAMP); p.color.setRGB(va.x,va.y,va.z,T.LinearSRGBColorSpace); p.intensity=s*val('light',l)*val('energy',l)*l.fl*(1+7*l.pow); p.position.copy(l.x); p.position.y+=.05+.05*w.z;
    const q=spine[i], f=front_.f, e=val('light',l)/(w.z>.5?1.8:1); if(f>.002&&!PAWS[i].hide){ tone(vb,w,[BLUE,GOLD,FIRE]); const wave=(.5+.5*Math.cos(6.2832*(q.s/WAVE-run_)))**2; p.color.lerp(new T.Color().setRGB(vb.x,vb.y,vb.z,T.LinearSRGBColorSpace),f); p.intensity=mix(p.intensity,(.03+.16*wave)*e*val('energy',l),f); p.position.lerp(q.x,f); } });
  const r=val('room'), seen=(S.fog?smooth(0,.15,r):smooth(-.04,.32,r))*(r>.005?1:0); for(const s of skin) s.seen.value=s.name==='Eyes'?Math.max(.35,seen):seen; sky.intensity=.12+r*1.7; moon.intensity=.25+r*1.6; front.intensity=r*1.5; U.amb.value=.11+r*.25; }

/* ---------- moving the paws ---------- */
let clock=0, moveT=0, run_=0, quake=0, shakeT=0, stop=0; const v3=new T.Vector3(), want=new T.Vector3(), eul=new T.Euler(0,0,0,'XYZ'), m4=new T.Matrix4();
/* The three attacks. Each line is one moment for a hand: when (share of the round), then from its resting place: out to its own side, up, forward,
   then tip, twist and roll in degrees, how closed the fist is, and hit: 1 when the hand is thrown there, slow to start and fastest at the end. at: when it lands. */
const ATTACK={
 swipe:{every:1.7,apart:.5,at:.335,keys:[[0,-.02,.06,.08,-30,0,0,.2],[.24,.24,.50,-.10,-168,0,24,.3],[.335,-.44,.12,.72,-100,0,-30,.3,1],[.385,-.66,-.20,.46,-55,0,-62,.3,2],[.47,-.62,-.24,.38,-45,0,-60,.3],[.78,-.02,.06,.08,-30,0,0,.2],[1,-.02,.06,.08,-30,0,0,.2]]},
 punch:{every:1.35,apart:.5,at:.315,keys:[[0,-.14,.30,.26,-98,0,0,1],[.23,.05,.20,-.20,-84,20,0,1],[.315,-.27,.31,.98,-92,-80,0,1,1],[.39,-.27,.31,.95,-92,-80,0,1],[.60,-.14,.30,.26,-98,0,0,1],[1,-.14,.30,.26,-98,0,0,1]]},
 clap:{every:2.1,apart:0,at:.37,keys:[[0,.04,.14,.20,-80,0,0,0],[.29,.36,.44,.22,-128,0,-22,0],[.37,-.312,.36,.52,-122,0,0,0,1],[.56,-.312,.36,.52,-122,0,0,0],[.80,.04,.14,.20,-80,0,0,0],[1,.04,.14,.20,-80,0,0,0]]}};
/* Slam and Jump move all of her. body: when, front lifted, hips lifted, back curled, leaning forward, tail lifted. The paws: when, up from where they float, forward, tip in degrees.
   A 1 at the end: thrown there, fastest at the end. -.08 up is on the floor. hits: when a pair lands. In both her front goes up first. */
const WHOLE={
 slam:{every:2.5,body:[[0,0,0,0,0,0],[.15,-.08,-.04,.12,.14,.1],[.38,.46,-.09,-.10,-.24,-.15],[.49,.49,-.09,-.12,-.30,-.2],[.565,-.14,.08,.20,.42,.5,1],[.66,-.08,.03,.12,.28,.25],[.78,.02,-.01,0,.02,0],[1,0,0,0,0,0]],
  front:[[0,0,0,0],[.15,-.08,.02,0],[.20,-.06,.03,0],[.38,.62,.20,-32],[.49,.68,.24,-42],[.565,-.08,.16,0,1],[.80,-.08,.14,0],[.90,.02,.05,0],[1,0,0,0]],
  back:[[0,0,0,0],[.12,-.08,0,0],[.86,-.08,0,0],[1,0,0,0]], hands:[[0,0,0,0],[.15,-.10,-.06,0],[.38,.62,.08,-70],[.49,.70,.06,-95],[.565,-.20,.34,-55,1],[.68,-.12,.24,-40],[.9,0,0,0],[1,0,0,0]], hits:[[.565,1]]},
 jump:{every:2.9,body:[[0,0,0,0,0,0],[.17,-.17,-.16,.16,.30,.1],[.25,.30,-.12,-.16,-.10,-.1],[.35,.64,.46,-.10,-.08,.3],[.45,.70,.70,.22,.10,.6],[.54,.34,.62,.10,.22,.8],[.60,-.13,.34,.06,.34,.8,1],[.665,-.12,-.17,.22,.34,.4,1],[.74,-.08,-.10,.14,.2,.2],[.84,.02,.01,0,.02,0],[1,0,0,0,0,0]],
  front:[[0,0,0,0],[.15,-.08,0,0],[.19,-.08,.02,0],[.34,.74,.12,38],[.45,.78,.08,48],[.53,.42,.20,-12],[.60,-.08,.14,0,1],[.86,-.08,.10,0],[1,0,0,0]],
  back:[[0,0,0,0],[.15,-.08,0,0],[.27,-.08,0,0],[.31,.10,-.10,35],[.45,.72,.10,42],[.56,.52,.16,10],[.665,-.08,.06,0,1],[.86,-.08,.03,0],[1,0,0,0]],
  hands:[[0,0,0,0],[.17,-.26,-.12,30],[.30,.40,.06,-50],[.45,.95,.02,-80],[.54,.72,.12,-90],[.61,-.20,.22,-50,1],[.72,-.16,.12,-20],[.9,0,0,0],[1,0,0,0]], hits:[[.60,1],[.665,2]]}};
function between(K,u,n){ for(let i=1;i<K.length;i++) if(u<=K[i][0]){ const a=K[i-1], b=K[i], x=(u-a[0])/(b[0]-a[0]), f=b[n]===1?x**2.1:x*x*(3-2*x); return b.slice(0,n).map((v,j)=>mix(a[j],v,f)); } return K.at(-1); }
/* Running. A stride is one turn of `beat`. Each paw is planted for `duty` of it, moving back exactly as fast as the ground, then swings forward again.
   STEP has the two ways of running. Speed picks one: gallop from 65% up, jog below 55%, and in between she keeps the one she is in. The change takes about a third of a second.
   beat: seconds a stride takes. reach: how far ahead of its middle a paw lands. run, run6: when in the stride each paw lands: hands, front, back (on four the hands don't step).
   gait.g: 0 jog, 1 gallop. since: seconds since the move changed (her body and hands). feet: seconds since she started running, kept from Run on 4 to Run on 6, so her paws never break step. */
const STEP={jog:{beat:.62,reach:.15,duty:.46,run:[0,0,0,.5,.5,0],run6:[0,.5,.5,0,0,.5]},gallop:{beat:.56,reach:.27,duty:.27,run:[0,0,.50,.62,0,.11],run6:[.68,.79,.35,.46,0,.11]}};
const gait={fast:true,g:1,beat:.56,speed:0,reach:.27,duty:.27,rail:0,footing:0,since:9,feet:9,was:''}, tempo=()=>tempo_; let tempo_=V.all.speed/100;      // eases to the slider, so a new gait or mood never jerks her
const running=()=>S.move==='run'||S.move==='run6';
function plan(dt){ const W=body.want, A=body.act, R=running(), Z=WHOLE[S.move]; if(gait.was!==S.move){ if(!R||!/^run/.test(gait.was)) gait.feet=0; gait.was=S.move; gait.since=0; } gait.since+=dt; gait.feet+=dt; const onto=t=>!R&&!Z?0:body.go?.kind==='surge'?smooth(.1,.75,t):smooth(0,.4,t); gait.rail=onto(gait.since); gait.footing=onto(gait.feet); Object.assign(W,{front:0,hips:0,arch:0,lean:0,fold:0,flex:0,tail:0});
  if(R){ const six=S.move==='run6', {jog,gallop}=STEP; gait.fast=tempo()>=(gait.fast?.55:.65); if(gait.feet<=dt) gait.g=+gait.fast; const g=gait.g=clamp(gait.g+(gait.fast?1:-1)*dt/.3,0,1); for(const k of ['beat','reach','duty']) gait[k]=mix(jog[k],gallop[k],g); body.beat=((body.beat||0)+dt/gait.beat)%1; gait.speed=2*gait.reach/(gait.duty*gait.beat); const c=o=>Math.cos(6.2832*(body.beat-o)), j=Math.cos(12.566*(body.beat-.1));
    W.front=-.03+g*.085*c(.17)+(1-g)*.018*j; W.hips=-.02+g*.080*c(.72)+(1-g)*.018*j; W.arch=g*(.12+.34*c(.96)); W.lean=mix(.36,1.20,g)+g*.05*c(.6); W.fold=0;      // on four she leans into it, head up
    if(six){ W.front=-.19+g*.060*c(.06)+(1-g)*.014*j; W.hips=-.08+g*.075*c(.72)+(1-g)*.014*j; W.arch=.31+g*.20*c(.96); W.lean=0; W.fold=1+.03*g*c(.55); W.flex=g*c(.94); }      // on six her human half slides back as it folds, and curls and stretches gently with the cat half, a moment later (flex: 1 curled, -1 long)
    W.tail=mix(.35,1.0,g)+g*.10*c(.3); }
  else if(Z){ const k=between(Z.body,round(Z),6); W.front=k[1]; W.hips=k[2]; W.arch=k[3]; W.lean=k[4]; W.tail=k[5]; }
  else if(ATTACK[S.move]) W.front=W.hips=-.045;      // she settles onto her planted paws
  if(TEST?.hold){ Object.assign(W,TEST.hold); Object.assign(A,W); }      // test pictures: one pose, held still
  body.whip+=((R?1:0)-body.whip)*(1-Math.exp(-dt*5)); const q=gait.rail>=1?1:Math.max(1-Math.exp(-dt*8),gait.rail*gait.rail*.5), G=body.go; if(!G){ body.z=(body.z||0)*Math.exp(-dt*5); for(const k in A) A[k]+=(W[k]*(1-front_.f)-A[k])*q; return; }
  const t=G.t+=dt, up=k=>1-(k==='hips'||k==='tail'?stage(hips_,9):stage(front_,7)), e=.35+.65*G.g;
  if(G.kind==='dive'){ for(const k in A) A[k]=G.act[k]*up(k); A.front+=.10*e*bump(t/.34); A.hips+=.12*e*bump((t-.08)/.40); body.z=G.z0*(1-smooth(0,.5,t))+.24*e*(smooth(0,.4,t)-.45*smooth(.44,.85,t)-.55*smooth(1.0,2.8,t));
    const chest=byBone.get(UPPER[3]).x; if(G.lit&&t>.46&&pace>.45&&(G.spark-=dt)<=0){ G.spark=.055; const s=rnd()<.5?-1:1, l=limbs[s>0?2:3]; burst(l,new T.Vector3(chest.x+s*.16,FLOOR+.03,chest.z-.25*rnd()),new T.Vector3(s*.55,.35,-1),2+Math.round(3*G.g),pace*.75,.5); }      // sparks fly back from under her while she slides
    if(!G.hit&&t>.45){ G.hit=true; quake=still?0:Math.max(quake,.45*e); if(G.lit) for(const s of [-1,1]) burst(limbs[s>0?2:3],new T.Vector3(chest.x+s*.14,FLOOR+.03,chest.z),new T.Vector3(s,.45,.35),12,1.9*e,.6); }
    if(t>RISE_AT+RISE_LEN+1.6) body.go=null; }
  else { { const mixed=smooth(0,.35,t); for(const k in A) A[k]=mix(G.act[k],W[k]*up(k),mixed); } A.arch+=.12*bump((t-.10)/.40); A.hips+=.09*bump(t/.36); body.z=G.z0*(1-smooth(0,.5,t))-.07*bump(t/.30)+.24*(smooth(.12,.42,t)-smooth(.5,1.3,t)); if(t>1.4) body.go=null; } }
/* One paw's own step. While planted it goes back with the ground, whatever else changes, so it can't slide; it lifts when it has gone as far back as it reaches.
   In the air it goes from where it lifted to where it will land. There, and only there, it catches up with the pattern (hurry), so a new gait comes in paw by paw.
   l.go: {down, z: along, forward of its middle, y: up, u: how far through the air, from: where it lifted, g and g0: how much of the gallop's stance it has} */
function stride(l,dt){ const at=k=>STEP[k][S.move][l.i], {g,duty:d,reach:r,speed}=gait, air=(1-d)*gait.beat, turn_=x=>((x%1)+1)%1, due=turn_(body.beat-mix(at('jog'),at('jog')+turn_(at('gallop')-at('jog')+.5)-.5,g));
  let p=l.go; const fresh=!p||gait.feet<=dt*1.001||l.k===0&&gait.since<=dt*1.001; if(fresh){ p=l.go={down:due<d,z:r-2*r*due/d,y:0,u:due<d?0:(due-d)/(1-d),from:-r,g,g0:g}; }
  else if(p.down){ p.z-=speed*dt; if(p.z<=-r){ p.down=false; p.from=-r; p.g0=p.g; p.u=(-r-p.z)/speed/air; } }
  else { const late=turn_(due-dt/gait.beat-(d+(1-d)*p.u)+.5)-.5, hurry=clamp(1+4*late,.6,1.8); p.u+=dt/air*hurry; if(p.u>=1){ p.down=true; p.z=r-speed*(p.u-1)*air/hurry; p.u=0; p.g=g; } }
  if(p.down) p.y=0; else { const x=p.u, m=2*r*(1-d)/d, h=x*x*(3-2*x), carry=(x*x*x-2*x*x+x)*-m+(x*x*x-x*x)*-m; p.z=p.from+(r-p.from)*h+carry*.55; p.y=Math.sin(Math.PI*x**.85)*mix(.10,.20,g); p.g=mix(p.g0,g,h); }
  return p; }
// where her shoulder is now
const chest_=byBone.get(named('Chest')); function shoulder(l,o){ return o.set(.20*l.sx,1.385,-.055).sub(chest_.rest).applyQuaternion(chest_.q).add(chest_.x); }
// how far through its round a hand is, and all of her. Played once, one hand follows the other and each waits at its first or last moment
// `rounds`: how many she plays. With Loop on it stays one ahead; turned off, she finishes the round she is in
let rounds=1; const turn=t=>t<=0?0:t>=rounds?1:t%1, phase=(A,l)=>S.repeat?((moveT/A.every+(l.i?A.apart:0)+.12)%1+1)%1:turn(moveT/A.every-(l.i?A.apart:0)), round=Z=>S.repeat?(moveT/Z.every)%1:turn(moveT/Z.every);
let rest=0; function finish(real){ const A=ATTACK[S.move], Z=WHOLE[S.move], O=A||Z; if(O&&moveT<O.every*rounds) rounds=Math.floor(moveT/O.every)+(S.loop?2:1); if(O&&!S.repeat&&moveT>=O.every*(rounds+(O.apart||0))){ if(S.loop){ moveT=0; rounds=2; gait.u=0; for(const l of limbs) l.u=0; return; } S.act=''; if(S.gait!=='float') api.move(); else { before='float'; moveT=0; rest=1.2; } mark(); keep(); } else if(rest>0&&(rest-=real)<=0&&S.move==='float'&&!moved) setView(); }      // the camera waits a moment before it comes back, in case of another tap
function keyed(K,u){ for(let i=1;i<K.length;i++) if(u<=K[i][0]){ const a=K[i-1], b=K[i], x=(u-a[0])/(b[0]-a[0]), f=b[8]===1?x**2.4:b[8]===2?1-(1-x)**1.7:x*x*(3-2*x); return b.map((v,j)=>j&&j<8?mix(a[j],v,f):0); } return K.at(-1); }
/* A hand pulled down to the floor lies flat on its palm: it turns palm down on the way, touches with its fingertips, and tips over as far as the floor pushes it.
   PALM: how high its middle is above the floor when it touches, from standing on its fingertips (0) to flat (1), measured on the hand itself. */
const FLAT=[-1.4,-1.6,.2], PALM=(()=>{ const p=skins[0].geometry.attributes.position.array, q=new T.Quaternion(), e=new T.Euler(), v=new T.Vector3(), out=[]; for(let n=0;n<=16;n++){ const f=n/16; q.setFromEuler(e.set(FLAT[0]*f,FLAT[1],FLAT[2]*f)); let y=0; for(let i=0;i<p.length;i+=9) if(p[i+1]<.02) y=Math.min(y,v.set(p[i],p[i+1],p[i+2]).applyQuaternion(q).y); out.push(.003-y); } for(let n=1;n<=16;n++) out[n]=Math.min(out[n],out[n-1]); return out; })();
const lowAt=f=>{ f=clamp(f,0,1)*16; const n=Math.min(15,Math.floor(f)); return mix(PALM[n],PALM[n+1],f-n); }, flatAt=h=>{ if(h>=PALM[0]) return 0; for(let n=1;n<=16;n++) if(PALM[n]<=h) return (n-1+(PALM[n-1]-h)/Math.max(1e-6,PALM[n-1]-PALM[n]))/16; return 1; };
function target(l,out,dt){ const s=clock+l.ph, dn=(l.k===2?hips_:front_).f, A=ATTACK[S.move]; out.copy(l.home); l.pose.set(0,0,0); l.wantFist=0; l.flat=0; if(l.grab){ out.copy(l.grab); if(l.k===0){ out.y=Math.max(out.y,FLOOR+PALM[16]); const h=out.y-FLOOR, f=l.flat=flatAt(h); l.pose.set(FLAT[0]*f,FLAT[1]*l.sx*smooth(.46,.24,h),FLAT[2]*l.sx*f); } return; } out.x+=Math.sin(s*.9)*.012; out.y+=Math.sin(s*1.25)*.016; out.z+=Math.cos(s*.75)*.012;
  if(body.go?.kind==='dive'){ const t=body.go.t, low=FLOOR-BOT[l.k];
    if(l.k===0&&body.go.from==='run6'){ out.set(.25*l.sx,FLOOR+.12+.10*bump(t/.4),.60+.22*smooth(0,.3,t)-.62*smooth(.4,1.1,t)); l.pose.set(-.5-.6*smooth(.3,.8,t),-1.45*l.sx,0); }      // hands reach out ahead, and she slides past them
    else if(l.k===0){ shoulder(l,v3); out.set(v3.x+.10*l.sx,Math.max(FLOOR+.17,v3.y+.02),v3.z-.36); l.pose.set(1.5,0,.12*l.sx); }      // still thrown back from Run on 4
    else if(l.k===1) out.set(l.home.x*1.45,low+.02,l.home.z+.22-.55*smooth(.1,.7,t)); else out.set(l.home.x*1.3,low+.14*bump(t/.6),l.home.z-.30*smooth(0,.3,t)); return; }
  // while she is down her paws wait at her sides, and she gets up over them
  if(dn>0){ if(l.k===0){ out.x+=.05*l.sx*dn; out.y-=.36*dn; out.z+=.10*dn; } else { out.x+=.17*l.sx*dn; out.z+=(l.k===1?.13:0)*dn; } }
  if(A&&l.k===0){ const k=keyed(A.keys,phase(A,l)); out.x+=k[1]*l.sx; out.y+=k[2]; out.z+=k[3]; l.pose.set(k[4],k[5]*l.sx,k[6]*l.sx).multiplyScalar(Math.PI/180); l.wantFist=k[7]; }
  else if(A){ out.y=FLOOR-BOT[l.k]+.002; out.x+=.02*l.sx; out.z+=l.k===1?.03:-.03; }                                                                                         // the other four stand on the floor and brace
  else if(WHOLE[S.move]){ const Z=WHOLE[S.move], k=between(l.k===0?Z.hands:l.k===1?Z.front:Z.back,round(Z),4), up=mix(1,.25,smooth(.02,.0,k[1]+.08)); out.x=l.home.x+(l.k?.03*l.sx:.05*l.sx*smooth(0,.4,Math.abs(k[1]))); out.y=(l.k?l.home.y:out.y)+k[1]*(l.k?1:1); out.z=(l.k?l.home.z:out.z)+k[2]; if(!l.k) out.z+=clamp(shoulder(l,v3).z+.055,-.3,.45)*smooth(0,.3,Math.abs(body.act.front)+Math.abs(body.act.hips)); l.pose.x=k[3]*Math.PI/180; }      // her hands go where her shoulders go
  else if(running()){ const six=S.move==='run6';
    if(l.k===0&&!six){ shoulder(l,v3); const g=gait.g, w=6.2832*(body.beat-.13*l.i), t=clock*17+l.i*2.1; out.x=v3.x+.075*l.sx+.012*g*Math.sin(t*.61); out.y=v3.y+mix(-.12,.0,g)+.022*Math.cos(w)+.010*g*Math.sin(t); out.z=v3.z-mix(.28,.37,g); l.pose.set(mix(.85,1.50,g)+.10*g*Math.sin(t+.9)+.06*Math.cos(w-.8),0,(.10+.08*g*Math.sin(t*.61+1))*l.sx); }      // on four her hands are thrown straight back from her shoulders, trailing in the wind, fingers last
    else { const p=TEST?.hold?{z:0,y:0,down:true,u:0,g:gait.g}:stride(l,dt), low=FLOOR-BOT[l.k]; out.x=l.home.x*(l.k===0?.60:mix(1,.82,p.g)); out.z=(l.k===0?.70-SLIDE*.75:l.home.z+(l.k===2?.07:.05)*p.g)+p.z;
      if(l.k===0){ out.y=FLOOR+.105+p.y; l.pose.set(mix(-1.12,-.35,Math.sin(Math.PI*p.u)),-1.45*l.sx,0); } else { out.y=low+.002+p.y; l.pose.x=p.down?0:Math.sin(Math.PI*Math.min(1,p.u*1.25))*.75*gait.g-(p.u>.8?(p.u-.8)*1.2*gait.g:0); }
      l.step=p.down; } } }
function moveLimbs(dt){ const A=ATTACK[S.move], Z=WHOLE[S.move]; body.wantT=body.wantL=0;
  if(Z){ const u=round(Z); for(const [at,k] of Z.hits) if((gait.u??0)<at&&u>=at&&u-(gait.u??0)<.5) thump(k); gait.u=u; } else gait.u=0;
  if(A){ for(const l of limbs.slice(0,2)){ const u=phase(A,l), last=l.u??u; l.u=u; if(last<A.at&&u>=A.at&&u-last<.5&&l.here&&!l.grab) l.due=.25;
      if(l.due>0){ l.due-=dt; const k=keyed(A.keys,A.at), there=S.move==='clap'?Math.abs(l.x.x)<.062:S.move==='punch'?l.x.z>l.home.z+k[3]-.07:true; if(there||l.due<=0){ l.due=0; land(l); } } } const [a,b]=limbs; body.wantT=clamp((b.x.z-a.x.z)*(S.move==='clap'?0:.62)*-1,-.55,.55)*-1; body.wantL=S.move==='clap'?.20*smooth(.35,.05,Math.abs(a.x.x)):.16*smooth(.35,.9,Math.max(a.x.z,b.x.z)); }
  for(const l of limbs){ target(l,want,dt); const F=l.feel, hard=A&&l.k===0&&!l.grab, K=hard?2400:260, C=hard?84:21; const floats=S.move==='float'||S.move==='slither'||l.k===0&&S.move!=='run6'; if(!l.grab&&floats){ want.y+=-.022*F.low+.035*F.bounce*Math.abs(Math.sin(clock*4.2+(l.i%2)*.5)); if(F.shake>.01){ want.x+=.006*F.shake*Math.sin(clock*47+l.ph*5); want.y+=.005*F.shake*Math.sin(clock*53+l.ph*3); } }
    const n=Math.max(1,Math.ceil(dt/.008)), h=dt/n, floor_=l.k?FLOOR-BOT[l.k]+.002:FLOOR+lowAt((l.ang?.x||0)/FLAT[0]); for(let i=0;i<n;i++){ v3.subVectors(want,l.x).multiplyScalar(K).addScaledVector(l.v,-C); l.v.addScaledVector(v3,h); l.x.addScaledVector(l.v,h);
      if(l.x.y<floor_&&!(l.k===0&&!l.grab&&l.pose.x<-.5)){ l.x.y=floor_; if(l.v.y<0) l.v.y=0; }      // the floor stops it: without this it kept gaining speed and tore the flame in two
      v3.copy(l.v); v3.z+=pace*.45; v3.multiplyScalar(-.075).clampLength(0,.11).sub(l.lag).multiplyScalar(150).addScaledVector(l.lv,-8); l.lv.addScaledVector(v3,h); l.lag.addScaledVector(l.lv,h); }
    const rail=l.k?gait.footing:gait.rail; if(rail>0&&!l.grab&&front_.f<.02&&dt>0){ v3.copy(l.x); l.x.lerp(want,rail>=1?1:rail*rail*.6); vb.subVectors(l.x,l.px||v3).divideScalar(dt); if(vb.length()<14) l.v.lerp(vb,.6); }      // running and slamming follow their paths exactly, so a planted paw doesn't slide
    (l.px||=new T.Vector3()).copy(l.x); l.was.z-=pace*.42*dt;      // the air she runs through streams back past her
    const g=1-Math.exp(-dt*12), g2=1-Math.exp(-dt*38), slow=hard||gait.rail>.3?0:1-l.flat; l.tilt.x+=(clamp(l.v.z*.32,-.7,.7)*slow-l.tilt.x)*g; l.tilt.y+=(clamp(-l.v.x*.32,-.6,.6)*slow-l.tilt.y)*g; l.ang||=new T.Vector3(); l.ang.lerp(l.pose,g2); l.fist+=(l.wantFist-l.fist)*g2; if(l.fist<.003) l.fist=0;
    eul.set(l.tilt.x+l.ang.x,l.ang.y,l.tilt.y+l.ang.z); l.R.setFromMatrix4(m4.makeRotationFromEuler(eul));
    // the flames lean by lag, but along the paw itself only a little, or it would show twice
    const e=l.R.elements, k=l.lag.x*e[3]+l.lag.y*e[4]+l.lag.z*e[5], c=clamp(k,-.03,.012)-k; l.sag.set(l.lag.x+e[3]*c,l.lag.y+e[4]*c,l.lag.z+e[5]*c);
    U.drift.value[l.i].subVectors(l.x,l.was); } }

/* ---------- appear, vanish, and changing look, each paw by itself ----------
   ig: how far up the fire has climbed (0 pads, 1 wrist, 2.4 all of it). bo: burning out. a: how much of the blue or gold paw has come together.
   turn: a change of look under way. To fire: a heat climbs the old paw from the pads, then it catches. From fire: it burns out to smoke first. */
const GOAL={ghost:[1,0,0],gold:[0,1,0],fire:[0,0,1]}, COME=[.30,.38,0,.07,.42,.49], GO=[.42,.46,.36,.40,.86,.90], DIVE_GO=[.20,.24,.26,.30,.42,.46], SURGE_COME=[.12,.16,.05,.08,0,.03];
function show(v){ S.on=v; mark(); }
const catchFire=(l,wait=0)=>{ l.ig=0; l.bo=0; l.lit_=false; l.wait=wait; };
function changeLook(l,dt){ const here=S.on&&S.move!=='slither'&&!PAWS[l.i].hide, to=PAWS[l.i].look;
  if(here!==l.here){ l.here=here; l.wait=S.move==='slither'?(body.go?DIVE_GO:GO)[l.i]:body.go?SURGE_COME[l.i]:here&&body.since<.1||here&&!l.once?COME[l.i]:.03*l.i*(S.on?0:1); l.once=true; if(here){ if(l.bo>0||l.ig===0){ l.ig=0; l.bo=0; l.lit_=false; } if(l.a<.05) l.lit_=false; } }
  if(to!==l.shown&&!l.turn){ const from=l.shown; if(!here||from!=='fire'&&to!=='fire'){ l.shown=to; if(to==='fire') catchFire(l); else if(from==='fire'&&!here) l.a=0; } else l.turn={to,t:-.05*l.i}; }
  const u=l.turn; if(u){ u.t+=dt; if(u.to==='fire'){ if(u.t>1.15&&l.shown!=='fire'){ l.shown='fire'; catchFire(l); } if(u.t>2.3) l.turn=null; } else if(u.t>.8&&l.shown==='fire'){ l.shown=u.to; l.a=0; l.lit_=false; l.wait=0; } else if(u.t>1.9) l.turn=null; }
  const a=GOAL[l.shown], g=dt/(u?.75:1.1); l.w.x+=clamp(a[0]-l.w.x,-g,g); l.w.y+=clamp(a[1]-l.w.y,-g,g); l.w.z+=clamp(a[2]-l.w.z,-g,g); }
function lives(dt_){ for(const l of limbs){ const dt=dt_*(body.go&&body.go.t<2.4?1.9:quick(l.i)), w=l.w, here=l.here, cooling=l.turn&&l.turn.to!=='fire'; if((l.wait-=dt_)<=0){ if(here){ if(!l.lit_){ l.lit_=true; l.strike=l.shown==='fire'?.4:0; l.hold=l.strike?.28:0; } if((l.hold-=dt)<=0) l.ig=Math.min(2.4,l.ig+dt*(.55+l.ig*1.1)); else l.ig=.06; l.a=Math.min(1,l.a+dt*.62); } else { l.a=Math.max(0,l.a-dt*.85); if(l.ig>0) l.bo=Math.min(1,l.bo+dt*.85); } }
    if(cooling&&w.z>.02&&l.shown==='fire'||cooling&&l.bo>0) l.bo=Math.min(1,l.bo+dt*1.05); l.pow*=Math.exp(-dt*7);
    const s=clock+l.ph*9, f=Math.sin(s*11)*.4+Math.sin(s*17.3+1)*.35+Math.sin(s*29.1+2)*.25; l.fl=(w.x*(1+.14*Math.sin(clock*1.6+l.ph))+w.y+w.z*(1+.2*f)*(1-.25*l.feel.coal))*(1+.9*l.pow); const g=smooth(.38,1,l.a)*w.x+smooth(.1,1,l.a)*w.y+w.z*Math.min(1,l.a*2);
    l.lit=(w.x+w.y)*smooth(.1,1,l.a)+w.z*smooth(.1,1.2,l.ig)*(1-l.bo); l.after=l.lit>.01||l.a>0?2.5:(l.after||0)-dt; U.life.value[l.i].set(l.ig,l.bo,g,l.fl); const mid=l.wait<=0?(here?smooth(1,.55,l.a):l.a>0?-smooth(0,.5,l.a):0):0; U.more.value[l.i].set(mid,l.turn?.to==='fire'?l.turn.t*1.25-.3:-1,0,0); } }

/* ---------- when a move lands: a ring, sparks, a flash, a shake, and a ripple through the picture ---------- */
const fx=new T.Group(); scene.add(fx); const shock={p:new T.Vector3(),r:9,k:0};
const rings=Array.from({length:12},()=>{ const m=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{u:{value:1},c:{value:new T.Vector3()},noise:U.noise,seed:{value:0},cut:{value:0}},glslVersion:T.GLSL3,vertexShader:'out vec2 q; out float wz; void main(){ q=position.xy; wz=(modelMatrix*vec4(position,1.)).z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'precision highp sampler3D; uniform float u,seed,cut; uniform vec3 c; uniform sampler3D noise; in vec2 q; in float wz; out vec4 o; void main(){ float r=length(q), a=atan(q.y,q.x), n=textureLod(noise,vec3(cos(a),sin(a),seed)*.55+u*.3,0.).a, R=.16+.78*(1.-pow(1.-u,2.6)), w=.012+.05*u, d=(r-R-(n-.5)*.10*u)/w, k=exp(-d*d)+.35*exp(-max(R-r,0.)*9.)*step(r,R); k*=pow(1.-u,1.5)*(.35+1.3*n)*smoothstep(1.,.9,r)*(1.-cut*smoothstep(.30,-.04,wz)); o=vec4(c*k*1.5,0.); }',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor})); m.frustumCulled=false; m.renderOrder=3; m.life=1; m.len=.45; fx.add(m); return m; }); let nextRing=0;
const colour=(l,out)=>tone(out,l.w,[new T.Vector3(.14,.6,1.2),new T.Vector3(1.1,.62,.2),new T.Vector3(1.25,.42,.06)]);
function ring(p,dir,l,size,len){ const m=rings[nextRing++%12]; m.position.copy(p); m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),dir); m.scale.setScalar(size); m.life=0; m.len=len; m.clap=dir.x===1; colour(l,m.material.uniforms.c.value); m.material.uniforms.seed.value=rnd(); }
function burst(l,p,dir,n,speed,spread){ for(let i=0;i<n;i++){ const d=dots[nextDot++%DOTS]; d.kind=5; d.l=l; d.life=0; d.len=.35+rnd()*.7; d.s=.5+rnd()*1.2; d.p.copy(p); d.c=colour(l,new T.Vector3()); d.v.set(rnd()-.5,rnd()-.5,rnd()-.5).normalize().multiplyScalar(spread).add(dir).normalize().multiplyScalar(speed*(.35+rnd()*.9)); } }
const waiting=[], later=(t,f)=>waiting.push({t,f});
function land(l){ const F=new T.Vector3(0,0,1), m=S.move, k_=keyed(ATTACK[m].keys,ATTACK[m].at), p=l.home.clone().add(new T.Vector3(k_[1]*l.sx,k_[2],k_[3])), e=.75+.5*val('energy',l); l.pow=.5*e;
  if(m==='punch'){ p.z+=.12; ring(p,F,l,.40*e,.42); ring(p.clone().add(new T.Vector3(0,0,-.10)),F,l,.22*e,.30); burst(l,p,F,46,3.4*e,.62); quake=Math.max(quake,.75*e); stop=.05; shock.k=1; shock.p.copy(p); shock.r=0; }
  else if(m==='swipe'){ const d=new T.Vector3(-l.sx*.8,-.45,.55).normalize(); burst(l,p,d,34,3*e,.45); quake=Math.max(quake,.35*e); stop=.02; }
  else if(l.i===0||!limbs[0].here){ // the clap first: flash and sparks between her palms. The wave in the air leaves with them; it reaches the floor a moment later
    p.set(0,l.x.y+.05,l.x.z+.02); const o=limbs[1].here?limbs[1]:l; for(const [k,s] of [[l,1],[o,-1]]) burst(k,p,new T.Vector3(.15*s,.35,.5),44,3.2*e,1.5); quake=Math.max(quake,1*e); stop=.06;
    ring(p,new T.Vector3(1,0,0),l,.60*e,.55); ring(p,new T.Vector3(1,0,0),o,.34*e,.38); shock.k=1.5; shock.p.copy(p); shock.r=0; later(.26,()=>ring(new T.Vector3(0,FLOOR+.012,p.z),new T.Vector3(0,1,0),l,1.0*e,.75)); } if(still) quake=0; }
// A pair of paws hits the floor: a small ring round each, then the big wave from between them, with a second one chasing it
function thump(k){ const pair=limbs.filter(l=>l.k===k&&l.here); if(!pair.length) return; const Y=new T.Vector3(0,1,0), mid=new T.Vector3(), e=.75+.5*val('energy',pair[0]), big=S.move==='slam'?1.75:k===1?1.25:1.65; for(const l of pair){ mid.add(l.x); l.pow=Math.max(l.pow,.45*e); const p=new T.Vector3(l.x.x,FLOOR+.02,l.x.z); ring(p,Y,l,.42*e,.35); burst(l,p,new T.Vector3(l.sx*.35,.55,.1),30,2.7*e,1.3); }
  mid.divideScalar(pair.length).setY(FLOOR+.014); const b=pair.at(-1); ring(mid,Y,pair[0],big*e,.85); later(.10,()=>ring(mid.clone().setY(FLOOR+.012),Y,b,big*.62*e,.75)); quake=still?0:Math.max(quake,(S.move==='slam'?1.3:k===1?.7:1.2)*e); stop=k===1&&S.move==='jump'?.02:.06; shock.k=1.1; shock.p.copy(mid); shock.r=0; }
// Streaks behind her fingertips, or knuckles, when a hand moves fast
const LEN=13, tips=D.tips, SM=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({vertexShader:'attribute vec3 c; attribute float e; varying vec3 k; varying float v; void main(){ k=c; v=e; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec3 k; varying float v; void main(){ float a=1.-v*v; gl_FragColor=vec4(k*a*a,0.); }',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor})), trails=[]; SM.frustumCulled=false; SM.renderOrder=3; fx.add(SM);
{ const n=8*LEN*2, g=SM.geometry, I=[], E=new Float32Array(n); for(let s=0;s<8;s++){ trails.push(Array.from({length:LEN},()=>({p:new T.Vector3(),k:0}))); for(let i=0;i<LEN;i++){ const a=(s*LEN+i)*2; E[a]=-1; E[a+1]=1; if(i<LEN-1) I.push(a,a+1,a+2,a+1,a+3,a+2); } } g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('c',new T.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('e',new T.BufferAttribute(E,1)); g.setIndex(I); }
function streaks(dt){ const P=SM.geometry.attributes.position.array, C=SM.geometry.attributes.c.array, col=new T.Vector3(), a=new T.Vector3(), b=new T.Vector3(), side=new T.Vector3(); for(let s=0;s<8;s++){ const l=limbs[s>>2], t=tips[s&3], h=trails[s], fast=l.lit*smooth(1.6,4.5,l.v.length())*(1-smooth(.35,.7,l.fist))*(running()||body.go?0:1); if(dt>0){ const q=h.pop(); q.p.set(t[0]*l.sx*(1-l.fist),mix(t[1],-.085,l.fist),t[2]*(1-.25*l.fist)).applyMatrix3(l.R).add(l.x); q.k=fast; h.unshift(q); } colour(l,col);
    for(let i=0;i<LEN;i++){ const q=h[i], n=h[Math.min(LEN-1,i+1)], m=h[Math.max(0,i-1)]; a.subVectors(m.p,n.p); b.subVectors(cam.position,q.p); side.crossVectors(a,b).normalize().multiplyScalar(.017*(1-i/LEN)*(.4+.6*q.k)); if(!Number.isFinite(side.x)) side.set(0,0,0); const f=q.k*(1-i/(LEN-1))**1.3*2.4; for(let e=0;e<2;e++){ const o=((s*LEN+i)*2+e)*3, z=e?1:-1; P[o]=q.p.x+side.x*z; P[o+1]=q.p.y+side.y*z; P[o+2]=q.p.z+side.z*z; C[o]=col.x*f; C[o+1]=col.y*f; C[o+2]=col.z*f; } } }
  SM.geometry.attributes.position.needsUpdate=SM.geometry.attributes.c.needsUpdate=true; }
// A punch: one broad, soft smear the width of the fist, torn along its length, only on the way out
const SMN=12, smears=[0,1].map(i=>{ const g=new T.BufferGeometry(), n=SMN*2, uv=new Float32Array(n*2), I=[]; for(let k=0;k<SMN;k++){ uv.set([-1,k/(SMN-1),1,k/(SMN-1)],k*4); if(k<SMN-1) I.push(k*2,k*2+1,k*2+2,k*2+1,k*2+3,k*2+2); } g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('st',new T.BufferAttribute(uv,2)); g.setAttribute('k',new T.BufferAttribute(new Float32Array(n),1)); g.setIndex(I);
  const mesh=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{noise:U.noise,t:U.t,c:{value:new T.Vector3()}},vertexShader:'in vec2 st; in float k; out vec2 q; out float v; void main(){ q=st; v=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',fragmentShader:'precision highp sampler3D; uniform sampler3D noise; uniform float t; uniform vec3 c; in vec2 q; in float v; out vec4 o; void main(){ float u=q.y, n=textureLod(noise,vec3(q.x*.10,u*.30-t*.6,.3),0.).a, m=textureLod(noise,vec3(q.x*.05,u*.45-t*.9,.7),0.).a, edge=1.-abs(q.x), a=smoothstep(0.,.75,edge-n*.7*u)*pow(max(0.,1.-u),1.9); a*=.55+.6*m; o=vec4((c+vec3(.2)*(1.-u)*(1.-u)*edge)*a*v*1.1,0.); }',transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor})); mesh.frustumCulled=false; mesh.renderOrder=3; fx.add(mesh); return {mesh,h:Array.from({length:SMN},()=>({p:new T.Vector3(),k:0}))}; });
function smear(dt){ const a=new T.Vector3(), b=new T.Vector3(), s=new T.Vector3(); smears.forEach((w,i)=>{ const l=limbs[i], P=w.mesh.geometry.attributes.position.array, K=w.mesh.geometry.attributes.k.array; if(dt>0){ const q=w.h.pop(); q.p.set(-.012*l.sx,-.045,0).applyMatrix3(l.R).add(l.x); q.k=l.lit*smooth(.5,.9,l.fist)*smooth(1.8,5,l.v.z); w.h.unshift(q); } colour(l,w.mesh.material.uniforms.c.value);
    for(let k=0;k<SMN;k++){ const q=w.h[k]; a.subVectors(w.h[Math.max(0,k-1)].p,w.h[Math.min(SMN-1,k+1)].p); b.subVectors(cam.position,q.p); s.crossVectors(a,b).normalize().multiplyScalar(.082*(1-.85*k/(SMN-1))); if(!Number.isFinite(s.x)) s.set(0,0,0); for(let e=0;e<2;e++){ const o=(k*2+e)*3, z=e?1:-1; P[o]=q.p.x+s.x*z; P[o+1]=q.p.y+s.y*z; P[o+2]=q.p.z+s.z*z; K[k*2+e]=q.k; } } w.mesh.geometry.attributes.position.needsUpdate=w.mesh.geometry.attributes.k.needsUpdate=true; }); }
// 1 when she is seen from behind, 0 from the side or front. The clap's wave is wide enough to come out through her back: good from the side, but from behind it was a line down her back
function behind(){ v3.copy(cam.position).sub(shock.p).setY(0).normalize(); return smooth(-.05,.35,-v3.z)*smooth(.82,.45,Math.abs(v3.x)); }
function effects(dt){ for(let i=waiting.length;i--;) if((waiting[i].t-=dt)<=0) waiting.splice(i,1)[0].f(); shock.r+=dt*3.2; for(const m of rings){ m.life+=dt/m.len; m.visible=m.life<1; m.material.uniforms.u.value=Math.min(1,m.life); m.material.uniforms.cut.value=m.clap?behind():0; } streaks(dt); smear(dt); }

/* ---------- paw prints, and handprints: the ones whose size (at.w) is over 1.1 ---------- */
const PR=44, pg=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(.30,.30).rotateX(-Math.PI/2)), prints=Array.from({length:PR},()=>({x:0,z:0,age:9,kind:new T.Vector3(),s:1})), pa=new T.InstancedBufferAttribute(new Float32Array(PR*4),4), pk=new T.InstancedBufferAttribute(new Float32Array(PR*3),3); pg.instanceCount=PR; pg.setAttribute('at',pa); pg.setAttribute('kind',pk); let nextPrint=0;
const printM=new T.Mesh(pg,new T.ShaderMaterial({uniforms:{noise:U.noise,t:U.t,far:{value:new T.Vector2(3,7)}},glslVersion:T.GLSL3,vertexShader:'in vec4 at; in vec3 kind; out vec4 A; out vec3 K,W; out vec2 q; void main(){ A=at; K=kind; q=vec2(position.x*sign(at.w),position.z)/.15; W=position*vec3(abs(at.w),1.,abs(at.w))+vec3(at.x,'+(FLOOR+.003).toFixed(4)+',at.y); gl_Position=at.z>=1.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(W,1.); }',
  fragmentShader:`precision highp sampler3D; uniform sampler3D noise; uniform float t; uniform vec2 far; in vec4 A; in vec3 K,W; in vec2 q; out vec4 o; 
  float el(vec2 p,vec2 c,vec2 r,float a){ p-=c; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; return (length(p/r)-1.)*min(r.x,r.y); }
  float soft(float a,float b,float k){ float h=max(k-abs(a-b),0.)/k; return min(a,b)-h*h*k*.25; }
  // her handprint, life size, drawn over her own palm lying flat: four fingertips with a pad behind each, her thumb, and a palm of three soft mounds with two creases
  float hand(vec2 p){ float d=min(min(el(p,vec2(-.31,.50),vec2(.082,.105),-.22),el(p,vec2(-.15,.655),vec2(.085,.110),-.08)),min(el(p,vec2(.06,.675),vec2(.085,.110),.04),el(p,vec2(.255,.53),vec2(.078,.100),.16)));
    d=min(d,min(min(el(p,vec2(-.262,.305),vec2(.058,.072),-.26),el(p,vec2(-.135,.42),vec2(.062,.092),-.08)),min(el(p,vec2(.05,.43),vec2(.062,.092),.04),el(p,vec2(.228,.325),vec2(.056,.072),.12))));
    d=min(d,min(el(p,vec2(-.405,.16),vec2(.080,.115),-.62),el(p,vec2(-.275,-.005),vec2(.062,.068),-.62)));
    float palm=soft(el(p,vec2(.05,.06),vec2(.225,.115),-.05),soft(el(p,vec2(-.085,-.13),vec2(.115,.185),.45),el(p,vec2(.135,-.13),vec2(.115,.175),-.10),.10),.10);
    float life_=abs(length((p-vec2(-.235,-.17))*vec2(1.,.82))-.235)-.007, across=abs(p.y-(.015+.9*(p.x-.03)*(p.x-.03)))-.007; palm=max(palm,-max(life_,-.34-p.y)); palm=max(palm,-max(across,-.02-p.x));
    return min(d,palm); }
  void main(){ vec2 p=vec2(q.x,q.y); bool isHand=abs(A.w)>1.1; float d=isHand?hand(p*1.16):min(el(p,vec2(0.,-.16),vec2(.36,.27),0.),min(el(p,vec2(-.38,.20),vec2(.13,.18),-.35),min(el(p,vec2(-.14,.42),vec2(.135,.19),-.1),min(el(p,vec2(.14,.42),vec2(.135,.19),.1),el(p,vec2(.38,.20),vec2(.13,.18),.35)))));
    float n=texture(noise,vec3(W.xz*5.,.3)).a, m=texture(noise,vec3(W.xz*14.,t*.12)).a, u=A.z, in_=isHand?smoothstep(.012,-.016,d+(m-.5)*.045*K.z):smoothstep(.02,-.03,d+(m-.5)*.10*K.z), rim=exp(-d*d*(isHand?1900.:700.)), halo=isHand?exp(-max(d,0.)*13.)*smoothstep(.32,.12,d):exp(-max(d,0.)*7.), fade=pow(1.-u,1.6)*smoothstep(0.,.03,u+.012);
    vec3 fire=mix(vec3(.55,.03,.002),vec3(3.,.95,.12),smoothstep(.35,.8,m+.35-u*1.3))*in_*(.25+1.5*smoothstep(.42,.72,m))*step(u*.75,n+.15)+vec3(.35,.05,.005)*halo*.35;
    float frost=pow(1.-abs(texture(noise,vec3(W.xz*22.,.7)).a*2.-1.),5.); vec3 ice=vec3(.16,.62,1.)*(in_*(.28+.9*frost)+rim*.9+halo*(.12+.5*frost)*.5); vec3 gold=vec3(1.,.56,.16)*(in_*.75+halo*.35)+vec3(1.,.85,.5)*rim*.35;
    vec3 c=(fire*K.z+ice*K.x+gold*K.y)*fade*(1.-smoothstep(far.x,far.y,distance(W,cameraPosition))); o=vec4(c*smoothstep(1.,isHand?.94:.8,max(abs(q.x),abs(q.y))),0.); }`,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor})); printM.frustumCulled=false; printM.renderOrder=1; scene.add(printM);
let pace=0;
function stamp(dt){ const go=running(), G=body.go; if(G?.kind==='dive') /* the floor drags at her as chest, belly and hips land in turn; she slithers hard to hold on to the rest, and then it runs out */ pace=G.v*(1-.12*smooth(.42,.54,G.t)-.10*smooth(.52,.66,G.t)-.08*smooth(.62,.78,G.t)-.70*smooth(1.25,3.7,G.t)); else pace+=((go?gait.speed*gait.footing:0)-pace)*(go&&gait.footing>=1?1:1-Math.exp(-dt*7)); for(const l of limbs){ const y=l.x.y-(FLOOR-BOT[l.k]), last=val('prints',l)*3.6; const on_=go&&!(l.k===0&&S.move==='run')?!!l.step:l.k===0&&l.grab?l.flat>.9&&l.x.y<FLOOR+PALM[16]+.03:y<.02&&!(l.k===0&&l.pose.x<-.5); if(l.down&&(go?!on_:y>.05)) l.down=false; else if(!l.down&&on_){ l.down=true; if(l.lit>.7&&last>.05){ const p=prints[nextPrint++%PR]; p.x=l.x.x; p.z=l.x.z+(l.k?.035:.045); p.age=0; p.last=last; p.kind.copy(l.w); p.s=l.k===0?1.45*l.sx:l.k===1?l.sx:.9*l.sx; } } }
  prints.forEach((p,i)=>{ p.age+=dt/(p.last||1); p.z-=pace*dt; pa.setXYZW(i,p.x,p.z,p.age,p.s); pk.setXYZ(i,p.kind.x,p.kind.y,p.kind.z); }); pa.needsUpdate=pk.needsUpdate=true; printM.material.uniforms.far.value.set(scene.fog.near,scene.fog.far); }

/* ---------- the light inside her: whenever her paws are lit she glows too, in their colours ---------- */
function inside(dt){ shade(); const f=front_.f; 
  for(const s of spine){ if(!s.bone){ let best=9; const P=skin[0].g.attributes.position.array, A=skin[0].g.attributes, W=A.skinWeight.array; for(let i=0;i<P.length/3;i+=5){ const d=Math.hypot(P[i*3]-s.p.x,P[i*3+1]-s.p.y,P[i*3+2]-s.p.z); if(d<best){ best=d; let k=0; for(let j=1;j<4;j++) if(W[i*4+j]>W[i*4+k]) k=j; s.bone=boss[A.skinIndex.array[i*4+k]]; s.s=A.far.array[i]/65535*3; } } } const b=s.bone; s.x.subVectors(s.p,b.rest).applyQuaternion(b.q).add(b.x); s.x.y=mix(Math.max(.12,s.x.y),GROUND+.12,smooth(0,.35,1-body.up)*front_.f); }      // lying low, the lights stay low inside her: one used to come out through her back
  let sum=0; const eye=inner.eyes.value.set(0,0,0), g=1-Math.exp(-dt*5); limbs.forEach((l,i)=>{ const heat=l.turn?.to==='fire'?smooth(.2,1.2,l.turn.t):0, z=Math.min(1,l.w.z+heat*(1-l.w.z)), hid=PAWS[i].hide?0:1; tone(va,{x:l.w.x*(1-heat),y:l.w.y*(1-heat),z},[BLUE,GOLD,FIRE]); l.in=(l.in||0)+(Math.max(l.lit,S.on?hid*f:0)-(l.in||0))*g; const k=l.in*val('body',l)*(1+1.2*l.pow)*Math.sqrt(val('energy',l)); inner.tint.value[i].copy(va).multiplyScalar(k); eye.addScaledVector(va,l.in*l.in*val('body',l)*l.feel.eyes*.8); sum+=l.in; });
  eye.divideScalar(Math.max(sum,.35)); inner.core.value=.85*(1-f); inner.flow.value=mix(.62,1.5,f); inner.aura.value=mix(1,.35,f); inner.run.value=run_%1; inner.time.value=clock%600; }

/* ---------- camera ---------- */
let moved=false; const view={th:.62,ph:.13,r:4,c:new T.Vector3(0,.8,-.5)}, goal={...view,c:view.c.clone()};
function setView(now){ moved=false; const a=cam.aspect, wide=x=>x/Math.min(1,a*1.02); if(S.view==='all'||S.move==='slither') Object.assign(goal,{th:running()?.95:.66,ph:.12,r:wide({jump:5.7,slam:5.2,run6:4.6,slither:4.4}[S.move]||4.4)}), goal.c.set(0,{slither:.45-.10*(1-V.all.lift/100),jump:.92,slam:.80,run6:.55}[S.move]??.71,ATTACK[S.move]?-.22:S.move==='run6'?-.28:-.5); else if(S.view==='hand'&&/swipe|punch|clap/.test(S.move)){ Object.assign(goal,{th:.75,ph:.1,r:wide(2.5)}); goal.c.set(0,1.02,.2); } else { const l=limbs[S.view==='hand'?0:2]; Object.assign(goal,{th:S.view==='hand'?.22:.5,ph:S.view==='hand'?.06:.24,r:wide(1.35)}); goal.c.copy(l.home); goal.c.y+=.06; } if(now){ Object.assign(view,{th:goal.th,ph:goal.ph,r:goal.r}); view.c.copy(goal.c); } }
function camera(dt){ const g=1-Math.exp(-dt*(body.go&&body.go.t<3&&!moved?3:9)); for(const k of ['th','ph','r']) view[k]+=(goal[k]-view[k])*g; view.c.lerp(goal.c,g); cam.position.set(view.c.x+Math.sin(view.th)*Math.cos(view.ph)*view.r,Math.max(FLOOR+.04,view.c.y+Math.sin(view.ph)*view.r),view.c.z+Math.cos(view.th)*Math.cos(view.ph)*view.r); if(quake>.001){ cam.position.x+=quake*.03*Math.sin(shakeT*91); cam.position.y+=quake*.03*Math.sin(shakeT*113+1); } cam.lookAt(view.c); cam.updateMatrixWorld(); scene.fog.near=S.fog?2.74:Math.max(.5,view.r-1); scene.fog.far=S.fog?6.85:view.r+3; }
{ const cv=$('cv'), F=new Map(); let held=null, pinch=null; const plane=new T.Plane(), ray=new T.Raycaster(), nd=new T.Vector2(), off=new T.Vector3();
  const aim=e=>{ const r=cv.getBoundingClientRect(); nd.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2); ray.setFromCamera(nd,cam); return r; };
  cv.onpointerdown=e=>{ if(F.size>=2) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const r=aim(e); F.set(e.pointerId,{x:e.clientX,y:e.clientY});      // a third finger is ignored, so it can't steal a pinch
    if(F.size===2){ if(held){ held.l.grab=null; held=null; } const [a,b]=F.values(); pinch={d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}; return; }
    let best=null, near=1e9; for(const l of limbs){ if(!l.here) continue; v3.copy(l.x); v3.y-=l.k?.07:.05; const z=cam.position.distanceTo(v3); v3.project(cam); const px=Math.hypot((v3.x-nd.x)*r.width/2,(v3.y-nd.y)*r.height/2), size=Math.max(26,.13/z*r.height/(2*Math.tan(cam.fov*Math.PI/360))); if(px<size&&px/size+z*.05<near){ near=px/size+z*.05; best=l; } }
    if(best){ cam.getWorldDirection(v3); plane.setFromNormalAndCoplanarPoint(v3,best.x); const hit=ray.ray.intersectPlane(plane,new T.Vector3()); if(hit){ off.subVectors(best.x,hit); best.grab=best.x.clone(); held={l:best,id:e.pointerId}; } } };
  cv.onpointermove=e=>{ const f=F.get(e.pointerId); if(!f) return; const dx=e.clientX-f.x, dy=e.clientY-f.y; f.x=e.clientX; f.y=e.clientY; const r=aim(e);
    if(held){ if(held.id===e.pointerId){ const hit=ray.ray.intersectPlane(plane,v3); if(hit){ hit.add(off).sub(held.l.home).clampLength(0,held.l.k?.9:1.05).add(held.l.home); hit.y=Math.max(hit.y,held.l.k?FLOOR-BOT[held.l.k]:FLOOR+PALM[16]); held.l.grab.copy(hit); } } return; }
    moved=true; if(F.size===2&&pinch){ const [a,b]=F.values(), d=Math.hypot(a.x-b.x,a.y-b.y), x=(a.x+b.x)/2, y=(a.y+b.y)/2, s=goal.r*2*Math.tan(cam.fov*Math.PI/360)/r.height; goal.r=clamp(goal.r*pinch.d/Math.max(d,1),.5,9); v3.setFromMatrixColumn(cam.matrixWorld,0); goal.c.addScaledVector(v3,-(x-pinch.x)*s); v3.setFromMatrixColumn(cam.matrixWorld,1); goal.c.addScaledVector(v3,(y-pinch.y)*s); goal.c.clamp(new T.Vector3(-1,0,-2),new T.Vector3(1,2,1)); pinch={d,x,y}; }
    else if(F.size===1){ goal.th-=dx*.008; goal.ph=clamp(goal.ph+dy*.006,-.12,1.45); } };
  cv.onpointerup=cv.onpointercancel=e=>{ if(!F.delete(e.pointerId)) return; if(held?.id===e.pointerId){ held.l.grab=null; held=null; } pinch=null; };
  cv.addEventListener('wheel',e=>{ e.preventDefault(); goal.r=clamp(goal.r*Math.exp(e.deltaY*.0012),.5,9); },{passive:false}); for(const t of ['gesturestart','gesturechange']) document.addEventListener(t,e=>e.preventDefault()); }

/* ---------- putting the picture together ---------- */
let B=null, drs=1, fitted=false; const tex={value:null}, volT={value:null}, blur={value:null}, px={value:new T.Vector2()}, glow={value:1}, FS=`precision highp float; uniform sampler2D tex,volT,blur; uniform highp sampler3D noise; uniform vec4 hotS[6],hit; uniform float t; uniform vec2 px,res; uniform float glow,frame; out vec4 o;\n`, hotS={value:limbs.map(()=>new T.Vector4())}, hit={value:new T.Vector4()}, fu={tex,volT,blur,px,res,glow,frame,hotS,hit};
const join=pass(FS+'void main(){ vec2 u=gl_FragCoord.xy*px, off=vec2(0); float asp=px.y/px.x, hz=0.; for(int i=0;i<6;i++){ vec4 q=hotS[i]; if(q.w<=0.) continue; vec2 d=(u-q.xy)*vec2(asp,1.)/q.z; hz+=q.w*exp(-d.x*d.x*2.2-(d.y>0.?d.y*d.y*.55:d.y*d.y*5.)); } if(hz>.02){ vec3 s=vec3(u.x*asp*7.,u.y*7.-t*1.15,t*.35); off=(texture(noise,s).rg-.5+(texture(noise,s*2.3).rg-.5)*.5)*min(hz,1.3)*hotS[0].z*.045; } if(hit.w>.001){ vec2 d=(u-hit.xy)*vec2(asp,1.); float l=length(d), g=exp(-pow((l-hit.z)/(.02+hit.z*.18),2.)); off-=normalize(d+1e-5)/vec2(asp,1.)*g*hit.w*.022; } vec2 k=px*1.1; vec4 v=texture(volT,u)*.36+(texture(volT,u+k)+texture(volT,u-k)+texture(volT,u+vec2(k.x,-k.y))+texture(volT,u+vec2(-k.x,k.y)))*.16; o=vec4(min(texture(tex,u+off).rgb*(1.-v.a)+v.rgb,vec3(40)),1.); }',fu),
 down=pass(FS+'void main(){ vec2 u=gl_FragCoord.xy*px, d=px*.5; o=(texture(tex,u)*4.+texture(tex,u+d)+texture(tex,u-d)+texture(tex,u+vec2(d.x,-d.y))+texture(tex,u+vec2(-d.x,d.y)))/8.; }',fu),
 upM=pass(FS+'void main(){ vec2 u=gl_FragCoord.xy*px, d=px; vec4 s=texture(blur,u)*4.+(texture(blur,u+vec2(d.x,0))+texture(blur,u-vec2(d.x,0))+texture(blur,u+vec2(0,d.y))+texture(blur,u-vec2(0,d.y)))*2.+texture(blur,u+d)+texture(blur,u-d)+texture(blur,u+vec2(d.x,-d.y))+texture(blur,u+vec2(-d.x,d.y)); o=texture(tex,u)*.55+s/16.*.75; }',fu),
 last=pass(FS+`vec3 film(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
 void main(){ vec2 u=gl_FragCoord.xy*px; vec3 c=texture(tex,u).rgb+texture(blur,u).rgb*.11*glow; float l=max(c.r,max(c.g,c.b)); c=mix(c,vec3(l),smoothstep(6.,24.,l)*.2); c*=1.-.35*dot(u-.5,u-.5)*1.6; c=film(c*.95); c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.; o=vec4(c,1.); }`,fu);
function size(){ const r=$('top').getBoundingClientRect(), Q=QUAL[S.qual], p=TEST?.px||Math.min(devicePixelRatio||1,Q.px), W=Math.max(2,Math.round(r.width*p)), Hh=Math.max(2,Math.round(r.height*p)); if(B&&B.W===W&&B.H===Hh&&B.q===S.qual&&B.drs===drs) return false; if(B) [B.scene,B.hdr,B.far,B.vol,...B.d,...B.u].forEach(x=>x.dispose());
  rd.setPixelRatio(1); rd.setSize(W,Hh,false); cam.aspect=W/Hh; cam.updateProjectionMatrix(); const v=[Math.max(1,Math.round(W*Q.vol*drs)),Math.max(1,Math.round(Hh*Q.vol*drs))], lv=[1,2,3,4,5].map(k=>[Math.max(1,W>>k),Math.max(1,Hh>>k)]);
  B={W,H:Hh,q:S.qual,drs,scene:rt(W,Hh,{depthBuffer:true,samples:4}),hdr:rt(W,Hh),far:rt(...v,{depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),vol:rt(...v),d:lv.map(q=>rt(...q)),u:lv.slice(0,-1).map(q=>rt(...q))}; steps.value=Math.round(Q.steps*(.55+.45*drs)); if(!moved&&fitted) setView(true); dotM.material.uniforms.px.value=Hh/(2*Math.tan(cam.fov*Math.PI/360)); return true; }
const draw1=(m,to,W,H)=>{ px.value.set(1/W,1/H); run(m,to); };
function draw(){ glow.value=avg('glow'); const seen_=()=>skins.forEach((m,i)=>m.visible=limbs[i].w.x+limbs[i].w.y>.004&&limbs[i].a>.001); seen_(); rd.setRenderTarget(B.scene); rd.setClearColor(0x05070b,1); rd.clear(); rd.render(scene,cam);
  scene.overrideMaterial=farMat; skins.forEach(m=>m.visible=false); dotM.visible=printM.visible=false; fx.visible=false; const fog=scene.fog; rd.setRenderTarget(B.far); rd.setClearColor(new T.Color(99,0,0),1); rd.clear(); rd.render(scene,cam); scene.overrideMaterial=null; seen_(); dotM.visible=printM.visible=fx.visible=true; boxes.forEach((b,i)=>b.visible=limbs[i].ig>0&&limbs[i].bo<1&&limbs[i].w.z>.004||limbs[i].a>.001||limbs[i].after>0);
  far.value=B.far.texture; res.value.set(B.vol.width,B.vol.height); limbs.forEach((l,i)=>{ boxes[i].position.copy(l.x); boxes[i].position.y+=UP; boxes[i].renderOrder=-cam.position.distanceTo(l.x); }); rd.setRenderTarget(B.vol); rd.setClearColor(0,0); rd.clear(); rd.render(volScene,cam);
  limbs.forEach((l,i)=>{ const live=l.w.z*Math.min(1,l.ig)*(1-l.bo)*(1-.5*l.feel.coal)*Math.min(1.4,val('energy',l)); v3.copy(l.x); v3.y+=.22; const z=cam.position.distanceTo(v3); v3.project(cam); hotS.value[i].set(v3.x*.5+.5,v3.y*.5+.5,.16/(z*2*Math.tan(cam.fov*Math.PI/360)),live); });
  if(shock.r<1.2){ v3.copy(shock.p).project(cam); hit.value.set(v3.x*.5+.5,v3.y*.5+.5,shock.r*.55/(cam.position.distanceTo(shock.p)*Math.tan(cam.fov*Math.PI/360)),shock.k*(1-shock.r/1.2)*(S.move==='clap'?1-.9*behind():1)); } else hit.value.w=0;
  tex.value=B.scene.texture; volT.value=B.vol.texture; draw1(join,B.hdr,B.W,B.H); let src=B.hdr; for(const q of B.d){ tex.value=src.texture; draw1(down,q,q.width,q.height); src=q; } for(let k=B.u.length-1;k>=0;k--){ tex.value=B.d[k].texture; blur.value=src.texture; draw1(upM,B.u[k],B.u[k].width,B.u[k].height); src=B.u[k]; }
  tex.value=B.hdr.texture; blur.value=src.texture; draw1(last,null,B.W,B.H); }

/* ---------- the clock ---------- */
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
// Two clocks. own: her body, gaits and actions, from the Speed slider alone (Furious moves that slider). dt: the fire, smoke and floating, which her moods also slow down or hurry
function step(real){ const to_=V.all.speed/100; tempo_=Math.abs(to_-tempo_)<.002?to_:mix(to_,tempo_,Math.exp(-real*6)); let own=real*tempo(); if(stop>0){ stop-=real; own*=.1; } const dt=own*limbs.reduce((s,l)=>s+l.feel.speed,0)/6;
  changes(real); for(const l of limbs){ const to={...CALM,...MOODS[PAWS[l.i].mood],...(dim(l.i)?DIM:{})}, q=1-Math.exp(-dt*2.4); for(const k in CALM) l.feel[k]+=(to[k]-l.feel[k])*q; changeLook(l,dt*quick(l.i)); }
  // she moves in steps of at most 1/30 s, so a high Speed doesn't skip past a landing or a planted paw
  for(let n=Math.max(1,Math.ceil(own*30-.01)), fire=dt/n, i=0;i<n;i++){ const dt=own/n; clock+=fire; if(!S.act||Math.max(front_.f,hips_.f)<.02) moveT+=dt; /* an action waits until she is up from the slither */ finish(real/n); lives(fire); body.rush=body.go?.kind==='dive'?smooth(.30,.60,body.go.t)*Math.min(1,body.go.v/3.57)*(1-smooth(1.25,3.7,body.go.t)):body.rush*Math.exp(-dt*4); run_+=dt/2.4*mix(.42,1,front_.f)*(1+3.3*body.rush); plan(dt); bend(run_,dt); moveLimbs(dt); stamp(dt); effects(dt); }
  U.t.value=clock%480; inside(dt); moveDots(dt);
  limbs.forEach((l,i)=>{ U.tu.value[i].set(val('energy',l)*(1+.5*l.pow),val('smoke',l),Math.min(1,val('shape',l)+l.feel.wild),l.feel.coal); U.tv.value[i].set(l.feel.sink,l.pow,l.fist,0); });
  owed+=dt; if(owed>=1/31){ U.dt.value=Math.min(owed,1/20); owed=0; for(const l of limbs){ U.shift.value[l.i].subVectors(l.x,l.was).divideScalar(U.cell.value); l.was.copy(l.x); U.drift.value[l.i].set(0,0,0); } simulate(); } frame.value=(frame.value+1)%64; shakeT+=real; quake*=Math.exp(-real*9); camera(real); shine(); }
let slid=S.move==='slither'; let before=S.move; api={show,coat,fog:fogOn,move(){ const ran=/^run/.test(before), runs=/^run/.test(S.move); body.go=null; if(ran&&S.move==='slither'&&gait.since>.25) start('dive',before); else if(before==='slither'&&runs&&front_.f>.5) start('surge',S.move); before=S.move; moveT=0; rounds=1; rest=0; gait.u=0; if(S.act) gait.was=''; for(const l of limbs){ l.u=0; l.due=0; } const v=S.move==='slither'; if(v!==slid||S.view==='hand'||!moved) setView(); slid=v; },view(){ setView(); },rise(){ if(!moved&&S.move==='slither') setView(); },quality(){ drs=1; size(); grid(); }};
size(); grid(); setView(true); fitted=true; show(true); $('msg').hidden=true; if(!saved.tips&&!TEST) showTips(true);
addEventListener('resize',()=>size()); new ResizeObserver(()=>{ size(); }).observe($('top'));
if(TEST){ window.__fx={PALM,design,changes,DESIGNS,FLOOR,her,fold:()=>folded.value,laid:()=>laid.value,skin,rig,cam,JT,get pace(){return pace;},S,V,MOODS,PAWS,body,line,step,draw,limbs,view,goal,setView,show,api,mark,rd,U}; return; }
let then=0, busy=0, count=0, sum=0, good=0, low=0; $('cv').addEventListener('webglcontextlost',e=>{ e.preventDefault(); busy=1; $('msg').hidden=false; $('msg').textContent='The graphics were reset. Reload the page to carry on.'; });
rd.setAnimationLoop(now=>{ if(busy||document.hidden){ then=0; return; } const dt=then?Math.min((now-then)/1000,.1):1/60; then=now; size(); step(Math.min(dt,1/30)); draw(); count++; sum+=dt; if(sum>=1){ const f=Math.round(count/sum); $('fps').textContent=f+' fps'; low=f<36?low+1:0; good=f>=48?good+1:0; if(low>=2&&drs>.6){ drs=Math.max(.6,drs-.14); low=0; } if(good>=6&&drs<1){ drs=Math.min(1,drs+.07); good=0; } count=sum=0; } });
}
