// Projects and the gallery. One project is open at a time and autosaves into its own card.
// Intended behaviour:
//  - IndexedDB `3d-editor-projects` has three stores keyed by project id: `meta` (what a card
//    shows), `data` (meshes, joints, chibi, view) and `refs` (reference images, written only
//    when they change). The gallery reads `meta` alone, so many big models can't fill memory
//  - first launch: a plain sphere that gets a card at its first change. Projects started on
//    purpose get one at once
//  - switching saves the open project first. If that fails it stays open, unless the person
//    picks again to leave it
//  - undo belongs to the open project: opening another clears it
//  - edits to a project that was also edited in another tab are saved as a copy, never written
//    over. A new picture or camera angle alone is not an edit
//  - if a project crashed the page while opening, the next start shows the gallery instead of
//    opening it again
//  - leaving the page (reload, close, switching app) can kill a save halfway. So unsaved work is
//    first put down in one go in a database of its own, `3d-editor-left`, where no running save
//    can hold it up. The next start folds it into its project. `took` in `meta` names the last
//    one a project already has, so it is never folded in twice
//  - the single autosave from before the gallery becomes the first card
//  - the test version has its own gallery, and can only read the live one (copyLive)
import {COPY,TEST,key} from './site.js';
const LIVE='3d-editor-projects', LAST=key('3d-editor-last'), OPENING=key('3d-editor-opening'), STORES=['meta','data','refs'];
const ls={get(k){ try{ return localStorage.getItem(k); }catch{ return null; } }, set(k,v){ try{ v===null?localStorage.removeItem(k):localStorage.setItem(k,v); }catch{} }};
const req=r=>new Promise((ok,no)=>{ r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); });
const newId=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const fileName=n=>(n||'').replace(/[^\p{L}\p{N}._ -]+/gu,'').trim()||'model';

let opened=null;
function db(){ return opened||=new Promise((ok,no)=>{ if(!window.indexedDB) return no(Error('no IndexedDB')); const r=indexedDB.open(key(LIVE),1);
    r.onupgradeneeded=()=>{ for(const s of STORES) r.result.createObjectStore(s,{keyPath:'id'}); };
    r.onsuccess=()=>{ const d=r.result; d.onclose=()=>{ opened=null; }; d.onversionchange=()=>{ d.close(); opened=null; }; ok(d); }; r.onerror=()=>no(r.error); }).catch(e=>{ opened=null; throw e; }); }
// Runs fn(store getter) in one transaction and resolves only once it is safely on disk.
async function tx(mode,fn){ const d=await db(); let t; try{ t=d.transaction(STORES,mode); }catch(e){ opened=null; throw e; }
  const done=new Promise((ok,no)=>{ t.oncomplete=ok; t.onabort=t.onerror=()=>no(t.error||Error('storage failed')); }); done.catch(()=>{});
  let v; try{ v=await fn(s=>t.objectStore(s)); }catch(e){ try{ t.abort(); }catch{} throw e; } await done; return v; }

// Work put down while leaving, see above. Kept open, as there is no time to open it then.
let leftDb=null;
const openLeft=()=>new Promise((ok,no)=>{ const r=indexedDB.open(key('3d-editor-left'),1); r.onupgradeneeded=()=>r.result.createObjectStore('left',{keyPath:'key'}); r.onsuccess=()=>{ leftDb=r.result; leftDb.onclose=()=>{ leftDb=null; }; leftDb.onversionchange=()=>{ leftDb?.close(); leftDb=null; }; ok(); }; r.onerror=()=>no(r.error); });
const leftDo=(mode,fn)=>req(fn(leftDb.transaction('left',mode).objectStore('left')));

// app: what main.js lends. capture() gives {scene,refs,chibi,view}, apply(p) loads one,
// thumb() gives a picture, busy() a reason not to switch now, blank() the starting sphere.
export function createProjects({app,toast,deliver,projectBlob}){
  const $=id=>document.getElementById(id);
  let cur={id:null,name:'',rev:0}, dirty=false, refsDirty=false, savedView='', chain=Promise.resolve(), warned=false, broken=false, leaveAt=0, crashed=null, menuFor=null, writing=null, moved=false, first=0, last=0;   // moved: changed since `leave`. first, last: when the unsaved changes began and ended
  let left=null, took=null;     // the record put down and not yet in a save, and the last one that is
  const drop=key=>{ if(leftDb) leftDo('readwrite',s=>s.delete(key)).catch(()=>{}); };
  const all=()=>tx('readonly',s=>req(s('meta').getAll())).then(a=>a.sort((x,y)=>y.updated-x.updated));
  const taken=async()=>new Set((await all()).map(m=>m.name));
  function unique(n,has){ n=String(n||'').trim().slice(0,40); if(n&&!has.has(n)) return n; const b=n?n.replace(/ \d+$/,''):'Untitled'; let i=n?2:1; while(has.has(b+' '+i)) i++; return b+' '+i; }
  function setCur(c){ cur=c; ls.set(LAST,c.id); }
  const queue=fn=>{ const p=chain.then(fn); chain=p.catch(()=>{}); return p; };

  const pack=o=>({...o,P:Float32Array.from(o.P),C:Float32Array.from(o.C),F:Uint32Array.from(o.F),...(o.D?{D:Float32Array.from(o.D)}:{})}), typed=s=>({...s,objects:s.objects.map(pack)});
  const breathe=()=>new Promise(ok=>setTimeout(ok));
  const count=s=>s.objects.reduce((n,o)=>n+o.F.length/3,0);
  // `stop` (background saves only) says the person wants to draw. The copying is done in small steps and
  // given up if so; the changes stay unsaved until the next pause. Writing the copy never waits for them.
  async function write(withThumb,stop){
    const c=app.capture(), view=JSON.stringify(c.view), edited=dirty||refsDirty||!!left; if(!edited&&(!cur.id||view===savedView)&&!(withThumb&&cur.id&&!cur.pic)) return;
    const refsToo=refsDirty||!cur.id, had=left, fresh=newId(), since=first; dirty=refsDirty=false; let copied=false;
    writing={id:cur.id||fresh,rev:newId(),refs:refsToo,had};
    try{ let scene=null; if(stop){ const objects=[]; for(const o of [null,...c.scene.objects]){ if(o) objects.push(pack(o)); await breathe(); if(stop()){ dirty=edited||dirty; refsDirty=refsDirty||refsToo&&!!cur.id; first=since; return; } } scene={...c.scene,objects}; }
      const id0=cur.id, name=id0?cur.name:unique(cur.name,await taken()), pic=withThumb?app.thumb():undefined, now=Date.now(), rev=writing.rev, data={...(scene||typed(c.scene)),chibi:c.chibi,view:c.view};
      const m=await tx('readwrite',async s=>{ const old=id0&&await req(s('meta').get(id0)); const stale=!!old&&old.rev!==cur.rev; if(stale&&!edited) return null; copied=stale;
        const id=copied?newId():id0||fresh, m={id,name:copied?(old.name+' (copy)').slice(0,48):old?old.name:name,tris:count(c.scene),thumb:pic??old?.thumb??null,updated:edited||!old?now:old.updated,rev:edited||!old?rev:old.rev,took:had||took};
        s('data').put({id,...data}); if(refsToo||copied||!old) s('refs').put({id,list:c.refs}); s('meta').put(m); return m; });
      if(!m) return; if(had){ took=had; drop(had); if(left===had) left=null; } setCur({id:m.id,name:m.name,rev:m.rev,pic:!!m.thumb}); savedView=view; warned=broken=false;
      if(copied) toast('This project was also changed in another tab, so your version was saved as "'+m.name+'".');
    }catch(e){ dirty=edited||dirty; refsDirty=refsToo||refsDirty; broken=true; console.warn('save',e);
      if(!warned){ warned=true; toast("Couldn't save in this browser. Use File > Save project to keep your work."); } throw e; } finally{ writing=null; } }
  // Unsaved work, put down at once: nothing here may wait, as the page may be about to go.
  function leave(){ if(!leftDb||left&&!moved||!(dirty||refsDirty||writing)) return;
    try{ const c=app.capture(), refs=refsDirty||writing?.refs||!cur.id, key=newId(), old=left, t=leftDb.transaction('left','readwrite'), s=t.objectStore('left');
      s.put({key,of:cur.id||writing?.id||newId(),name:cur.name,revs:[cur.rev,writing?.rev],took:[old,took,writing?.had],when:Date.now(),data:{...typed(c.scene),chibi:c.chibi,view:c.view},...(refs?{refs:c.refs}:{})}); if(old) s.delete(old); t.commit?.(); left=key; moved=false; }catch(e){ console.warn('leave',e); } }
  // Fold in what an earlier page had to put down. If its project changed since, it becomes a copy.
  async function bringBack(){ await openLeft(); const keys=await leftDo('readonly',s=>s.getAllKeys()); if(!keys.length) return; const has=await taken();
    for(const k of keys){ const r=await leftDo('readonly',s=>s.get(k)); if(!r) continue;
      await tx('readwrite',async s=>{ const old=await req(s('meta').get(r.of)); if(old?.took===k) return; const copy=!!old&&!r.revs.includes(old.rev)&&!(old.took&&r.took.includes(old.took)), id=copy?newId():r.of, name=copy?(old.name+' (copy)').slice(0,48):old?old.name:unique(r.name,has);
        const refs=r.refs||(copy?(await req(s('refs').get(r.of)))?.list:null); has.add(name); s('data').put({...r.data,id}); if(refs||!old) s('refs').put({id,list:refs||[]}); s('meta').put({id,name,tris:count(r.data),thumb:old?.thumb??null,updated:r.when,rev:newId(),took:k}); if(!old||copy) ls.set(LAST,id); });
      await leftDo('readwrite',s=>s.delete(k)); } }
  const save=(thumb,stop)=>queue(()=>write(thumb,stop));
  // Before leaving the open project. False means: stay.
  async function settle(){ const why=app.busy(); if(why){ toast(why); return false; }
    try{ await save(true); return true; }catch{ if(Date.now()-leaveAt<8000){ leaveAt=0; return true; } leaveAt=Date.now(); toast("Couldn't save the open project, so it's still open. Choose again within 8 seconds to leave it without saving."); return false; } }

  // Safari finishes nothing once a page is going, so don't sit on changes: save at the first pause.
  // Someone drawing without a pause is only interrupted, between strokes, after 15 seconds.
  const late=()=>performance.now()-first>15000, due=()=>(dirty||refsDirty)&&(performance.now()-last>600||late()), touch=()=>{ last=performance.now(); if(!dirty) first=last; dirty=moved=true; };
  function show(p,c){ app.apply(p); dirty=refsDirty=false; left=null; took=c.took; setCur(c); savedView=JSON.stringify(app.capture().view); }
  async function open(id){ if(id===cur.id) return close(); if(!await settle()) return;
    try{ await load(id); close(); }catch(e){ console.error(e); toast(e.message||"Couldn't open that project."); render(); } }
  async function load(id){ const [m,d,r]=await tx('readonly',s=>Promise.all(STORES.map(k=>req(s(k).get(id))))); if(!m||!d) throw Error("That project isn't in this browser any more.");
    ls.set(OPENING,id); try{ show({scene:{active:d.active,objects:d.objects,characters:d.characters},refs:r?.list||[],chibi:d.chibi,view:d.view},{id,name:m.name,rev:m.rev,pic:!!m.thumb,took:m.took}); }catch(e){ ls.set(OPENING,null); throw e; }
    setTimeout(()=>ls.set(OPENING,null),1500); }                          // drawn a few frames by then
  // A new card from parts: {scene, refs?, chibi?, view?}. Throws, leaving the open one alone, if the parts are unusable.
  async function create(p,name){ if(!await settle()) return false; show({refs:[],...p},{id:null,name:name||'',rev:0}); dirty=refsDirty=true;
    save(true).catch(()=>{}); await chain; navigator.storage?.persist?.().catch(()=>{}); return true; }

  /* ---- gallery ---- */
  const G=$('gallery'), isOpen=()=>!G.hidden;
  async function openGallery(){ if(!await settle()) return; closeMenu(); copying=false; G.hidden=false; await render(); $('galClose').focus({preventScroll:true}); }
  function close(){ closeMenu(); if(copying){ copying=false; render(); return; } G.hidden=true; crashed=null; app.shown(); }
  const el=(t,cls,text)=>{ const e=document.createElement(t); if(cls) e.className=cls; if(text!==undefined) e.textContent=text; return e; };
  const ago=t=>{ const s=(Date.now()-t)/1000; return s<60?'just now':s<3600?(s/60|0)+' min ago':s<86400?(s/3600|0)+' h ago':new Date(t).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}); };
  /* ---- test version only: copying from the live gallery ---- opened to read, never to write.
     If it doesn't exist it is not created: an empty one would stop the live app from saving. */
  let copying=false;
  async function live(fn){ const d=await new Promise((ok,no)=>{ const r=indexedDB.open(LIVE); r.onupgradeneeded=()=>r.transaction.abort(); r.onsuccess=()=>ok(r.result); r.onerror=e=>{ e.preventDefault(); no(Error('There is no gallery from the live app in this browser yet.')); }; });
    try{ const t=d.transaction(STORES,'readonly'); return await fn(s=>t.objectStore(s)); } finally{ d.close(); } }
  async function showLive(){ const list=(await live(s=>req(s('meta').getAll()))).sort((x,y)=>y.updated-x.updated); if(!list.length) throw Error('The live gallery is empty.'); copying=true;
    $('galNote').className=''; $('galNote').textContent='Tap a project to copy it here. The original stays as it is.'; $('galCopy').hidden=true; $('galClose').textContent='Back';
    $('galGrid').replaceChildren(...list.map(m=>{ const c=el('div','pcard'), b=el('button','open'); b.dataset.nohaptic=''; if(m.thumb){ const i=el('img'); i.src=m.thumb; i.alt=''; i.draggable=false; b.append(i); } else b.append(el('i','','Empty')); b.append(el('span','',m.name),el('small','',m.tris.toLocaleString()+' tris')); b.onclick=()=>run(()=>copyLive(m)); c.append(b); return c; })); $('galGrid').scrollTop=0; }
  async function copyLive(m){ toast('Copying '+m.name+'...'); const recs=await live(s=>Promise.all(STORES.map(k=>req(s(k).get(m.id))))); if(!recs[0]||!recs[1]) throw Error("That project isn't in the live gallery any more."); const id=newId(), name=unique(m.name,await taken());
    await tx('readwrite',s=>{ STORES.forEach((k,i)=>{ if(recs[i]) s(k).put({...recs[i],id,...(k==='meta'?{name,updated:Date.now(),rev:newId()}:{})}); }); }); copying=false; await render(); toast('Copied '+name+'.'); }
  if(TEST) $('galCopy').onclick=()=>run(showLive);
  async function render(){ $('galCopy').hidden=!TEST; $('galClose').textContent='Close'; let list=[]; try{ list=await all(); }catch(e){ broken=true; console.warn('gallery',e); }
    const n=$('galNote'); n.className=broken||crashed?'warn':''; const bad=crashed&&list.find(m=>m.id===crashed);
    n.textContent=(TEST?'Test gallery for "'+COPY+'", separate from your live one. ':'')+(bad?`"${bad.name}" closed the app while opening last time. Its \u22ef menu can save it as a file.`:broken?"Saving in this browser isn't working. Use File > Save project to keep your work.":'Saved in this browser only. Safari can clear it after 7 days without a visit, so export the ones you care about (\u22ef > Export project).');
    const box=$('galGrid'), at=box.scrollTop, add=el('button','new'); add.dataset.nohaptic=''; add.append(el('b','','+'),el('span','','New project')); add.onclick=()=>run(async()=>{ if(await create(app.blank())) close(); });
    box.replaceChildren(add,...list.map(card)); box.scrollTop=at; }
  function card(m){ const c=el('div','pcard'+(m.id===cur.id?' on':'')), b=el('button','open'); b.dataset.nohaptic=''; c.dataset.id=m.id;      // no switch overlay: it could catch scrolling
    if(m.thumb){ const i=el('img'); i.src=m.thumb; i.alt=''; i.loading='lazy'; i.draggable=false; b.append(i); } else b.append(el('i','','Empty'));
    b.append(el('span','',m.name),el('small','',m.tris.toLocaleString()+' tris \u00b7 '+(m.id===cur.id?'open':ago(m.updated))));
    let t=0, held=false, x=0, y=0; const stop=()=>clearTimeout(t);
    b.onpointerdown=e=>{ held=false; x=e.clientX; y=e.clientY; stop(); if(e.isPrimary&&!e.button) t=setTimeout(()=>{ held=true; openMenu(m); },550); };
    b.onpointermove=e=>{ if(Math.hypot(e.clientX-x,e.clientY-y)>10) stop(); }; b.onpointerup=b.onpointercancel=b.onpointerleave=stop;
    b.oncontextmenu=e=>{ e.preventDefault(); if(!held){ stop(); held=true; openMenu(m); } };
    b.onclick=e=>{ if(held&&e.detail){ held=false; return; } run(()=>open(m.id)); };
    const d=el('button','dots','\u22ef'); d.setAttribute('aria-label','Options for '+m.name); d.onclick=()=>openMenu(m); c.append(b,d); return c; }
  let running=false; async function run(fn){ if(running) return; running=true; try{ await fn(); }catch(e){ console.error(e); toast(e.message||'Something went wrong.'); } finally{ running=false; } }

  /* ---- a card's menu ---- */
  let armed=0, menuAt=0; const DEL='Delete';
  function openMenu(m){ menuFor=m; menuAt=Date.now(); disarm(); $('pmTitle').textContent=m.name; $('pmForm').hidden=true; $('pmActs').hidden=false; $('projMenu').hidden=false; }
  function closeMenu(){ disarm(); menuFor=null; $('projMenu').hidden=true; }
  function disarm(){ clearTimeout(armed); armed=0; $('pmDelete').textContent=DEL; }
  $('projMenu').onclick=e=>{ if(e.target===$('projMenu')&&Date.now()-menuAt>400) closeMenu(); }; $('pmClose').onclick=closeMenu;      // letting go of a long press must not close it
  $('pmRename').onclick=()=>{ $('pmActs').hidden=true; $('pmForm').hidden=false; const i=$('pmName'); i.value=menuFor.name; i.focus(); i.select(); };
  $('pmForm').onsubmit=e=>{ e.preventDefault(); const m=menuFor, v=$('pmName').value.trim(); closeMenu(); if(v&&m&&v!==m.name) run(async()=>{ const n=unique(v,await taken());
    await tx('readwrite',async s=>{ const o=await req(s('meta').get(m.id)); if(o){ o.name=n; s('meta').put(o); } }); if(cur.id===m.id) cur.name=n; await render(); }); };
  $('pmDup').onclick=()=>{ const m=menuFor; closeMenu(); run(async()=>{ const n=unique(m.name,await taken()), id=newId();
    await tx('readwrite',async s=>{ const recs=await Promise.all(STORES.map(k=>req(s(k).get(m.id)))); STORES.forEach((k,i)=>{ if(recs[i]) s(k).put({...recs[i],id,...(k==='meta'?{name:n,updated:Date.now(),rev:newId()}:{})}); }); }); await render(); }); };
  $('pmExport').onclick=()=>{ const m=menuFor; closeMenu(); run(async()=>{ const [d,r]=await tx('readonly',s=>Promise.all([req(s('data').get(m.id)),req(s('refs').get(m.id))])); if(!d) throw Error("That project isn't in this browser any more.");
    await deliver(projectBlob({...d,name:m.name,refs:r?.list||[]}),fileName(m.name)+'.3dproj.json'); }); };
  $('pmDelete').onclick=()=>{ if(!armed){ $('pmDelete').textContent='Tap again to delete for good'; armed=setTimeout(disarm,4000); return; }
    const m=menuFor; closeMenu(); run(async()=>{ await chain; if(cur.id===m.id&&left) drop(left); await tx('readwrite',s=>{ for(const k of STORES) s(k).delete(m.id); });
      if(cur.id===m.id) show({refs:[],...app.blank()},{id:null,name:'',rev:0}); toast('Deleted '+m.name+'.'); await render(); }); };
  $('galClose').onclick=close;
  addEventListener('pagehide',()=>{ ls.set(OPENING,null); leave(); });

  // The one autosave slot and shared references used before the gallery existed.
  async function adoptOld(){ const d=await new Promise((ok,no)=>{ const r=indexedDB.open(key('3d-editor'),1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); });
    try{ const s=d.transaction('kv').objectStore('kv'), [a,refs]=await Promise.all([req(s.get('autosave')),req(s.get('refs'))]); if(!a&&!refs?.length) return;
      const scene=a?app.upgrade(a):app.blank().scene, id=newId(), name=unique('My model',await taken()); let chibi=null; try{ chibi=JSON.parse(ls.get(key('3d-editor-chibi'))); }catch{}
      await tx('readwrite',t=>{ t('meta').put({id,name,tris:count(scene),thumb:null,updated:Date.now(),rev:newId()}); t('data').put({id,...typed(scene),chibi,view:null}); t('refs').put({id,list:refs||[]}); });
      const t=d.transaction('kv','readwrite'); t.objectStore('kv').clear(); await new Promise((ok,no)=>{ t.oncomplete=ok; t.onerror=()=>no(t.error); }); ls.set(key('3d-editor-chibi'),null); ls.set(LAST,id); }finally{ d.close(); } }
  async function boot(){ try{ await db(); }catch(e){ broken=true; console.warn('projects',e); toast("This browser can't keep projects. Use File > Save project before you close the page."); return; }
    try{ await adoptOld(); }catch(e){ console.warn('old autosave',e); }
    try{ await bringBack(); }catch(e){ console.warn('unsaved work',e); }
    crashed=ls.get(OPENING); ls.set(OPENING,null); const last=ls.get(LAST);
    if(last&&last!==crashed) try{ await load(last); return; }catch(e){ console.warn('reopen',e); }
    ls.set(LAST,null); if((await all().catch(()=>[])).length){ G.hidden=false; await render(); } }

  // What another project holds, for looking at only.
  const peek=async id=>{ const d=await tx('readonly',s=>req(s('data').get(id))); if(!d) throw Error("That project isn't in this browser any more."); return d.objects.filter(o=>o.visible!==false); };
  return {boot,create,save,leave,saved:()=>chain,openGallery,cards:all,peek,close,get open(){return isOpen()},get current(){return cur},
    // For the sign on screen. 'saved' only once everything up to now is really stored.
    get state(){return broken?'bad':dirty||refsDirty||writing||left?'saving':cur.id?'saved':''},get dirty(){return dirty||refsDirty},
    escape(){ if(!$('projMenu').hidden) closeMenu(); else close(); },
    get due(){return due()}, get late(){return late()}, changed:touch, refsChanged(){ touch(); refsDirty=true; }};
}
