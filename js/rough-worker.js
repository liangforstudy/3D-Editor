// Makes Maths mode's quick skins beside the page. See rough.js.
import {createRough} from './rough.js';
const rough=createRough();
onmessage=({data:{id,recipe}})=>{ try{ const parts=rough(recipe); postMessage({id,parts},parts.flatMap(p=>[p.P,p.C,p.F,p.who,p.t,p.w,...(p.areas||[]).flatMap(r=>r?[r.on,r.w,r.N,r.room]:[])].map(a=>a.buffer))); }catch(e){ postMessage({id,error:e.message||'The quick skin went wrong.'}); } };
