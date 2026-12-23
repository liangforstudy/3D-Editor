// Building from maths without freezing the app.
// Intended behaviour:
//  - the build runs in a worker. On the page itself it froze every button for up to a minute,
//    and iOS showed an empty page to anyone who switched app and came back meanwhile
//  - iOS can also throw the whole page away while it is out of sight. So a build under way is
//    noted down, and the next start begins it again in the same project
//  - a note belongs to one tab: a lock shows that tab is alive, so another tab leaves it alone
//  - a build that keeps closing the page is given up after MAX_TRIES starts
import {build} from './maths.js';
import {key} from './site.js';
const NOTE=key('3d-editor-building'), MAX_TRIES=3;

// {done: a promise of the parts, stop()}. onPart(at, of) says which part is being made.
export function buildAside(recipe,onPart=()=>{}){ let w=null, stop;
  const done=new Promise((ok,no)=>{ stop=()=>{ w?.terminate(); no(Error('Stopped.')); };
    // No worker to be had (offline before its file was ever fetched, or an old browser): build here, as before.
    const here=()=>{ w?.terminate(); w=null; setTimeout(()=>{ try{ ok(build(recipe)); }catch(e){ no(e); } },60); };
    try{ w=new Worker(new URL('./maths-worker.js',import.meta.url),{type:'module'}); }catch{ return here(); }
    w.onerror=e=>{ e.preventDefault(); console.warn('maths worker',e.message); here(); };
    w.onmessage=({data:d})=>{ if(d.at) return onPart(d.at,d.of); w.terminate(); d.error?no(Error(d.error)):ok(d.parts); };
    w.postMessage(recipe); });
  done.catch(()=>{}); return {done,stop:()=>stop()}; }

// The note. claim() is true if this tab may write or pick up the note; let go with release().
let release=null;
export const claim=()=>new Promise(ok=>{ if(!navigator.locks) return ok(true); navigator.locks.request(NOTE,{ifAvailable:true},l=>{ ok(!!l); return l&&new Promise(r=>{ release=r; }); }).catch(()=>ok(true)); });
export const letGo=()=>{ release?.(); release=null; };
export function note(n){ try{ n?localStorage.setItem(NOTE,JSON.stringify(n)):localStorage.removeItem(NOTE); }catch(e){ console.warn('build note',e); } }
// The build an earlier page didn't finish: {of: project id, name, recipe, tries}, or null.
export function unfinished(){ let n=null; try{ n=JSON.parse(localStorage.getItem(NOTE)); }catch{} if(!n?.recipe) return null; n.tries=(n.tries||1)+1; if(n.tries>MAX_TRIES){ note(null); return {gaveUp:true,name:n.name}; } note(n); return n; }
