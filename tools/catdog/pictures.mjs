// Pictures of the whole page at fixed moments, to compare before and after a change (step 0 of plans/one-room.md on main).
//   node tools/catdog/pictures.mjs take before [folder of a built page]   -> out/pictures/before/*.png and all.jpg   (the page: out/page, or e.g. ../3d-editor/cat-dog)
//   node tools/catdog/pictures.mjs take after
//   node tools/catdog/pictures.mjs compare before after                   -> says which differ, and draws them side by side in out/pictures/after/changed.jpg
//   node tools/catdog/pictures.mjs list
// ONLY=first,mix takes only those stories. WIDE=1: a wide window. SHARP=2: a screen with twice as many dots, like a phone's. ROOM='{"light":"light","table":false}': what was picked for Mix's room. Take "before" and "after" on the same computer: another one draws slightly different pixels.
//
// The page runs on a clock of its own (CLOCK), so every picture is one exact moment, however slow this computer is, and chance is always the same.
// The stories press the page's real buttons. What reaches inside the page is all in HOOKS: when a step of the plan moves things, change it there, not the moments.
import fs from 'fs'; import path from 'path'; import {open,ROOT} from '../lib.mjs';
const OUT=path.join(ROOT,'out/pictures'), SIZE=process.env.WIDE?{width:1280,height:760}:{width:393,height:760}, SHARP=process.env.SHARP?{deviceScaleFactor:+process.env.SHARP}:{};

/* ---------- the clock: put into every page and frame before its own scripts ---------- */
const CLOCK=()=>{
  const top=window.top, real={raf:requestAnimationFrame.bind(window),caf:cancelAnimationFrame.bind(window),set:setTimeout.bind(window),clear:clearTimeout.bind(window),now:performance.now.bind(performance)};
  if(window===top){ let s=1; const all=(w=window)=>[w,...Array.from({length:w.frames.length},(_,i)=>w.frames[i]).flatMap(all)].filter(w=>w.__clock), breath=()=>new Promise(r=>{ const c=new MessageChannel(); c.port1.onmessage=()=>{ c.port1.close(); r(); }; c.port2.postMessage(0); });
    window.TIME={held:false,dry:false,luck:null,seed:n=>{ s=n; },random:()=>{ if(TIME.luck!==null){ const x=TIME.luck; TIME.luck=null; return x; } s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; },
      hold:()=>{ for(const w of all()) w.__clock.hold(); TIME.held=true; },
      // one frame, a 60th of a second. Only a frame that is looked at is really drawn: the software renderer is slow
      frame:async draw=>{ TIME.dry=!draw; try{ for(const w of all()) w.__clock.frame(1000/60); }finally{ TIME.dry=false; } for(let i=0;i<4;i++) await breath(); },
      step:async sec=>{ for(let i=Math.round(sec*60);i>0;i--) await TIME.frame(false); },
      // until something is true in a window; returns the seconds it took
      until:async(where,what,most=40)=>{ for(let i=0;i<most*60;i++){ if(where().eval(what)) return i/60; await TIME.frame(false); } throw Error('never came: '+what); },
      // letters that have landed are drawn afresh, or their edges keep the blur of whatever size the browser last caught them at
      landed:()=>{ for(const w of all()) for(const a of w.document.getAnimations()) if(a.animationName&&a.playState==='finished') a.effect.target.style.animation='none'; },
      settle:async()=>{ for(let i=0;i<3;i++) await new Promise(r=>real.raf(()=>real.set(r,0))); } }; }
  const T=top.TIME, raf=new Map(), late=new Map(), seen=new WeakMap(); let id=1e6, held=T.held, now=real.now();
  performance.now=()=>held?now:real.now(); Math.random=()=>T.random();
  window.requestAnimationFrame=f=>{ const k=++id; raf.set(k,{f,r:held?0:real.raf(t=>{ raf.delete(k); f(t); })}); return k; }; window.cancelAnimationFrame=k=>{ const x=raf.get(k); if(x?.r) real.caf(x.r); raf.delete(k); };
  window.setTimeout=(f,ms=0,...a)=>{ const k=++id, at=performance.now()+(+ms||0); late.set(k,{at,f:()=>f(...a),r:held?0:real.set(()=>{ late.delete(k); f(...a); },ms)}); return k; }; window.clearTimeout=k=>{ const x=late.get(k); if(x?.r) real.clear(x.r); else if(!x) real.clear(k); late.delete(k); };
  const run=f=>{ try{ f(); }catch(e){ console.error(e); } };
  let n=0; // held, it always goes on from the same number: a wait that ends exactly on a frame would otherwise be rounded up one time and down the next
  window.__clock={hold:()=>{ now=1e6; held=true; for(const x of raf.values()) real.caf(x.r); for(const x of late.values()) real.clear(x.r); },
    frame:ms=>{ now=1e6+ ++n*ms; for(const a of document.getAnimations()){ const t=(seen.get(a)??-ms)+ms, end=a.effect?.getComputedTiming().endTime??0; seen.set(a,t); if(t>=end) run(()=>a.finish()); else { a.pause(); a.currentTime=t; } }
      for(const [k,x] of [...late].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])) if(x.at<=now+.001&&late.delete(k)) run(x.f); for(const [k,x] of [...raf]) if(raf.delete(k)) run(()=>x.f(now)); }};
  for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext]) if(C) for(const n of ['clear','drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements']){ const f=C.prototype[n]; if(f) C.prototype[n]=function(...a){ if(!T.dry) return f.apply(this,a); }; }
};

/* ---------- everything that knows how the page is made ---------- */
const HOOKS=()=>{ window.H={
  app:()=>[...document.querySelectorAll('iframe.app')].find(f=>f.classList.contains('on')||f.style.visibility!=='hidden')?.contentWindow, // the window with Mix and the merges in it
  loaded:async()=>{ await OPEN.ready(); await Promise.all(Object.values(OPEN.model)); }, // the merged pair and all characters
  still:()=>{ OPEN.side.forEach(s=>Object.assign(s,{touched:true,yaw:0,v:0})); OPEN.act.forEach((a,i)=>Object.assign(a,{T:i*7.3,on:1,clip:null,t:0,v:0,was:0,turned:0,calm:0,woozy:null,next:1e9})); }, // both face us, and no idle starts by itself
  ready:()=>{ const S=OPEN.stage_; if(!S?.ghost) return; const g=S.ghost; S.ghost=()=>{ const d=TIME.dry; TIME.dry=false; try{ return g(); }finally{ TIME.dry=d; } }; }, // a copy of the picture needs a picture, also in a frame that isn't looked at
  idle:(i,name)=>{ OPEN.start(i,OPEN.clips.find(c=>c.id===name)); OPEN.act[i].next=1e9; }, spin:(i,v)=>{ OPEN.side[i].v=v; }, idles:()=>OPEN.clips.map(c=>c.id),
  room:x=>H.app().document.querySelector(x==='table'?'#s-table':`#s-room [data-l=${x}]`).click(),
  redraw:()=>{ const w=H.app(); w?.__twin?.draw(); /* not redrawSlide: that puts the line back where the slider is, also while one absorbs the other */ w?.__tabs?.FULL.redraw?.(); },
  press:id=>{ const e=document.getElementById(id)||H.app().document.getElementById(id); if(e.disabled) throw Error(id+' is greyed out'); e.click(); }, tab:t=>H.app().document.querySelector(`#tabs [data-v=${t}]`).click(),
  line:v=>{ const m=H.app().document.getElementById('mix'); m.value=v; m.dispatchEvent(new (H.app().Event)('input')); },
  state:()=>OPEN.state() }; };
// moments to wait for: [which window, what]
const MERGING=['top',"OPEN.state()==='app'"], CHOOSING=['top',"OPEN.state()==='choose'"], WORDS=['app',"!document.getElementById('party').hidden"], MENUS=['app',"!document.querySelector('main').classList.contains('acting')&&!document.getElementById('flowbar').inert&&document.getElementById('party').hidden"], ALONE=['app',"document.querySelector('main').classList.contains('single')&&!document.getElementById('apart').disabled"], LINE=['app',"!document.getElementById('slide').hidden&&document.getElementById('full').hidden"];

/* ---------- the stories: each opens the page afresh ----------
   had: what the browser remembers from before. pick: taps on the arrows, [side, direction]. play: what happens; shot(seconds later, name). */
const KEY='cat-and-dog-merges', mix=async s=>{ await s.do('tab','mix'); for(const v of [-100,-50,0,50,100]){ await s.do('line',v); await s.shot(.1,'mix '+v); } }, sit=async s=>{ await s.do('line',0); await s.do('tab','moves'); await s.do('press','s-p1'); await s.shot(.3,'sit 1'); await s.do('press','s-p2'); await s.shot(1,'half a fold'); await s.wait(4); await s.shot(.1,'sit 2'); };
const merge=async s=>{ await s.do('press','merge'); await s.until(MERGING); }, end=async(s,first)=>{ if(first){ await s.until(WORDS); await s.shot(1.6,'party'); } await s.until(MENUS); await s.wait(.7); };
const absorb=(luck,who)=>({had:{'cat-and-dog-heads':'1'},play:async s=>{ await s.luck(luck); await merge(s); await s.shot(2.5,'tug of war'); await s.until(LINE); await s.shot(1.5,'line half-way'); await s.until(WORDS); await s.shot(1.6,'party'); await s.until(ALONE); await s.shot(.7,who+' alone'); await s.do('press','apart'); await s.until(LINE); await s.shot(.8,'coming out'); await s.until(CHOOSING); await s.shot(.5,'back'); }});
const STORIES={
  choose:{play:async s=>{ await s.shot(.5,'cat and dog'); await s.do('idle',0,'picked'); await s.shot(.5,'picked'); await s.do('still'); for(let i=0;i<3;i++){ await s.do('spin',1,9); await s.wait(.4); } await s.shot(.1,'spinning'); await s.shot(2.6,'dizzy'); }},
  'not-ready':{pick:[[0,-1]],play:async s=>{ await s.shot(.5,'medium and dog'); }},
  first:{play:async s=>{ await s.do('press','merge'); await s.shot(.7,'stepping up'); await s.until(MERGING); await s.shot(1.5,'1.5 s'); await s.shot(2,'3.5 s'); await s.shot(2,'5.5 s'); await s.until(WORDS); await s.shot(1.6,'party'); await s.until(['app',"document.getElementById('party').classList.contains('out')"]); await s.shot(.5,'menus fly in'); await end(s); await s.shot(.1,'arrived');
    await mix(s); await sit(s); await s.do('press','s-p0'); await s.shot(.2,'standing'); await s.do('press','apart'); await s.shot(.9,'menus fly out'); await s.until(['app',"document.querySelector('main').classList.contains('acting')&&!document.getElementById('full').hidden"]); await s.shot(1.2,'pulling apart'); await s.until(CHOOSING); await s.shot(.5,'back'); }},
  third:{had:{[KEY]:'1'},play:async s=>{ await merge(s); await s.shot(1.5,'1.5 s'); await s.shot(1.5,'3 s'); await end(s); await s.shot(.1,'arrived'); }},
  tenth:{had:{[KEY]:'9'},play:async s=>{ await merge(s); await s.shot(1,'1 s'); await s.shot(1,'2 s'); }},
  swapped:{pick:[[0,1],[1,-1]],play:async s=>{ await s.shot(.5,'choosing'); await s.do('press','merge'); await s.shot(.8,'walking round'); await s.until(MERGING); await s.shot(1.5,'1.5 s'); }},
  room:{had:{[KEY]:'9'},play:async s=>{ await merge(s); await end(s); await s.do('room','dark'); await s.shot(.3,'getting dark'); await s.shot(1,'dark'); await s.do('room','table'); await s.shot(.2,'turntable sinks'); await s.shot(1,'dark without'); await s.do('press','s-p1'); await s.shot(.3,'dark sitting'); await s.do('press','apart'); await s.until(CHOOSING); await s.do('press','merge'); await s.until(MERGING); await s.until(MENUS); await s.shot(.5,'remembered'); }},
  tune:{had:{[KEY]:'9'},play:async s=>{ await merge(s); await end(s); await s.do('tab','tune'); await s.shot(1,'merging'); await s.do('press','f-p1'); await s.shot(1.3,'pull apart'); await s.do('press','v-solo'); await s.shot(1,'on their own'); await s.do('press','v-both'); await s.shot(.5,'merging again'); await s.do('tab','moves'); await s.shot(.1,'half gone'); await s.shot(1,'the pair'); await s.do('tab','tune'); await s.shot(.5,'tune again'); await s.do('press','apart'); await s.shot(.2,'apart from here'); await s.shot(.5,'on the way'); await s.until(CHOOSING); await s.shot(.5,'back'); }},
  mirror:{pick:[[1,-1]],play:async s=>{ await s.shot(.5,'two Thins'); await merge(s); await s.shot(1.5,'1.5 s'); await s.shot(2,'3.5 s'); await s.shot(2.5,'6 s'); await end(s,true); await s.shot(.1,'arrived'); }},
  cats:{pick:[[1,1]],play:async s=>{ await s.shot(.5,'Thin and Medium'); await merge(s); await s.wait(2.5); await mix(s); await sit(s); }},
  'cat-wins':absorb(.1,'the cat'), 'dog-wins':absorb(.9,'the dog') };

/* ---------- taking them ---------- */
const clean=s=>s.replace(/[^\w.-]+/g,'-'), here=u=>path.isAbsolute(u)?u:path.resolve(u);
async function take(name,from=path.join(ROOT,'out/page')){ const dir=path.join(OUT,name), src=here(from), only=process.env.ONLY?.split(','), t0=Date.now(); if(!fs.existsSync(path.join(src,'index.html'))) throw Error('no page in '+src); for(const k of only||[]) if(!STORIES[k]) throw Error('no story '+k); fs.mkdirSync(dir,{recursive:true});
  for(const [key,S] of Object.entries(STORIES)){ if(only&&!only.includes(key)) continue; for(const f of fs.readdirSync(dir)) if(f.startsWith(key+'_')) fs.rmSync(path.join(dir,f)); const t=Date.now(), b=await open(SIZE,SHARP), p=b.page; let n=0;
    try{ await p.route('**/pictured/**',r=>{ const f=path.join(src,decodeURI(new URL(r.request().url()).pathname.split('/pictured/')[1])||'index.html'); return fs.existsSync(f)?r.fulfill({path:f,contentType:f.endsWith('.json')?'application/json':'text/html'}):r.fulfill({status:404,body:''}); });
      await p.addInitScript(CLOCK); await p.addInitScript(had=>{ if(window===top) for(const k in had) localStorage.setItem(k,had[k]); },{...(process.env.ROOM?{'cat-and-dog-room':process.env.ROOM}:{}),...S.had}); await p.goto(b.url+'pictured/'); await p.evaluate(HOOKS);
      const truth=async(f,most=300)=>{ for(const e=Date.now()+most*1000;Date.now()<e;){ if(await p.evaluate(f)) return; await new Promise(r=>setTimeout(r,100)); } throw Error('waited too long: '+f); };
      await truth(()=>globalThis.OPEN?.state()==='choose'); for(const [s,d] of S.pick||[]){ await p.click(`[data-s="${s}"][data-d="${d}"]`); await truth(()=>OPEN.side.every(s=>!s.busy)); }
      if(!await p.isDisabled('#merge')) await truth(()=>OPEN.ready()!==null&&Object.keys(OPEN.frames).length>0); await p.evaluate(()=>H.loaded()); await truth(()=>document.getElementById('splash').getAnimations().length===0); await new Promise(r=>setTimeout(r,1500));
      await p.evaluate(()=>{ TIME.hold(); TIME.seed(7); H.still(); H.ready(); });
      const s={wait:x=>p.evaluate(x=>TIME.step(x),x), until:([w,what])=>p.evaluate(([w,what])=>TIME.until(()=>w==='app'?H.app():window,what),[w,what]), do:(f,...a)=>p.evaluate(([f,a])=>{ H[f](...a); },[f,a]), luck:x=>p.evaluate(x=>{ TIME.luck=x; },x),
        shot:async(sec,what)=>{ await p.evaluate(async sec=>{ await TIME.step(sec); await TIME.settle(); H.redraw(); await TIME.frame(true); TIME.landed(); await TIME.settle(); },sec); await p.screenshot({path:path.join(dir,`${key}_${String(n++).padStart(2,'0')}-${clean(what)}.png`),animations:'allow',caret:'initial'}); } };
      await S.play(s); }catch(e){ console.log('FAIL',key,'after',n,'pictures:',e.message.slice(0,400)); process.exitCode=1; }
    if(b.errors.length){ console.log('errors on the page:',b.errors.slice(0,3).join(' ').slice(0,500)); process.exitCode=1; } await b.close(); console.log(`${key}: ${n} pictures, ${((Date.now()-t)/1000).toFixed(0)} s`); }
  const all=pics(dir); await sheet(all.map(f=>({name:f.slice(0,-4),files:[path.join(dir,f)]})),path.join(dir,'all.jpg'),8,196); console.log(`${all.length} pictures in ${path.relative(process.cwd(),dir)}, all of them in all.jpg. ${((Date.now()-t0)/60000).toFixed(1)} minutes`); }
const pics=dir=>fs.readdirSync(dir).filter(f=>f.endsWith('.png')).sort((a,b)=>{ const k=Object.keys(STORIES), o=f=>k.indexOf(f.split('_')[0]); return o(a)-o(b)||(a<b?-1:1); }), url=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');

/* ---------- pictures side by side, with names. `diff`: a third one shows where the first two differ ---------- */
async function sheet(list,out,cols,w,diff=false){ if(!list.length) return; const b=await open({width:300,height:300}), h=Math.round(w*SIZE.height/SIZE.width), k=list[0].files.length+(diff?1:0); await b.page.goto(b.url+'tools/blank'); cols=Math.min(cols,list.length);
  await b.page.evaluate(([W,H])=>{ const c=document.createElement('canvas'); c.width=W; c.height=H; window.G=c.getContext('2d'); G.fillStyle='#1d2226'; G.fillRect(0,0,W,H); },[cols*(k*w+8),Math.ceil(list.length/cols)*(h+26)]);
  for(const [i,x] of list.entries()) await b.page.evaluate(async([x,X,Y,w,h,diff])=>{ const I=await Promise.all(x.files.map(async u=>{ const i=new Image(); i.src=u; await i.decode(); return i; })); I.forEach((m,j)=>G.drawImage(m,X+j*w,Y+22,w,h)); if(diff){ const [a,b]=I.map(m=>{ const c=new OffscreenCanvas(m.width,m.height), g=c.getContext('2d'); g.drawImage(m,0,0); return g.getImageData(0,0,m.width,m.height); }), c=new OffscreenCanvas(a.width,a.height); for(let i=0;i<a.data.length;i+=4){ const d=Math.max(...[0,1,2].map(k=>Math.abs(a.data[i+k]-b.data[i+k]))); a.data[i]=Math.min(255,d*6); a.data[i+1]=a.data[i+2]=d>8?0:20; } c.getContext('2d').putImageData(a,0,0); G.drawImage(c,X+I.length*w,Y+22,w,h); } G.fillStyle='#fff'; G.font='12px sans-serif'; G.fillText(x.name,X+4,Y+15); },[{name:x.name,files:x.files.map(url)},(i%cols)*(k*w+8),Math.floor(i/cols)*(h+26),w,h,diff]);
  fs.writeFileSync(out,Buffer.from((await b.page.evaluate(()=>G.canvas.toDataURL('image/jpeg',.85))).split(',')[1],'base64')); await b.close(); }

async function compare(one,two){ const A=path.join(OUT,one), B=path.join(OUT,two), only=process.env.ONLY?.split(','), names=[...new Set([...pics(A),...pics(B)])].filter(f=>!only||only.includes(f.split('_')[0])), b=await open({width:300,height:300}), changed=[]; let same=0; await b.page.goto(b.url+'tools/blank');
  for(const f of names){ const a=path.join(A,f), c=path.join(B,f); if(!fs.existsSync(a)||!fs.existsSync(c)){ console.log('MISSING ',f,'in',fs.existsSync(a)?two:one); process.exitCode=1; continue; }
    // `part`: percent of the picture that differs by more than can be seen (8 of 255). `most`: the biggest difference
    const r=await b.page.evaluate(async l=>{ const [a,b]=await Promise.all(l.map(async u=>{ const i=new Image(); i.src=u; await i.decode(); const c=new OffscreenCanvas(i.width,i.height), g=c.getContext('2d'); g.drawImage(i,0,0); return g.getImageData(0,0,i.width,i.height); })); if(a.width!==b.width||a.height!==b.height) return {part:100,most:255}; let n=0, most=0; for(let i=0;i<a.data.length;i+=4){ let d=0; for(let k=0;k<3;k++) d=Math.max(d,Math.abs(a.data[i+k]-b.data[i+k])); if(d>8) n++; most=Math.max(most,d); } return {part:n/a.data.length*400,most}; },[url(a),url(c)]);
    if(r.part<=.02) same++; else { changed.push({name:`${f.slice(0,-4)}  ${r.part.toFixed(2)}%`,files:[a,c]}); console.log('CHANGED ',f.slice(0,-4).padEnd(34),r.part.toFixed(2).padStart(6)+'% of the picture, by up to',r.most); } }
  await b.close(); const out=path.join(B,'changed.jpg'); fs.rmSync(out,{force:true}); await sheet(changed,out,2,262,true); console.log(`${same} the same, ${changed.length} changed`+(changed.length?`: ${path.relative(process.cwd(),out)} (${one}, ${two}, where they differ)`:'')); if(changed.length) process.exitCode=1; }

const [,,what,...rest]=process.argv; if(what==='take'&&rest[0]) await take(...rest); else if(what==='compare'&&rest[1]) await compare(...rest); else if(what==='list') console.log(Object.keys(STORIES).join('\n')); else { console.log('node tools/catdog/pictures.mjs take <name> [page folder] | compare <name> <name> | list'); process.exitCode=1; }
