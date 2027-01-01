// The Merge playground, version 2: node tools/catdog/playground/page.mjs  -> out/playground-v2/, which goes to experiments/merge-playground-v2/ on main. The characters are the same files as version 1's (../any/shape.mjs makes them).
// One page out of many files: PARTS are modules that know nothing of the page; PAGE are its own pieces, in this order, sharing one scope.
import fs from 'fs'; import vm from 'vm';
export const PARTS=['../stage/stage.js','../open/moves.js','parts.js','faces.js','fours.js','dial.js','curl.js','rules.js','engine.js','drawer.js'], PAGE=['scene','place','joins','heads','sliders','view','time','panel','guides','draw','hand','room','fingers','saves','test','start'].map(n=>n+'.js');
const at=p=>new URL(p,import.meta.url), read=p=>fs.readFileSync(at(p),'utf8').replace(/^export const /gm,'const '), out=at('../../../out/playground-v2/'); const models=at('../../../out/merge-playground/models/'); for(const d of [out,models]) fs.mkdirSync(d,{recursive:true});
let s=read('page.html'); for(const [mark,l] of [['/*STYLE*/',['style.css']],['/*PARTS*/',PARTS],['/*PAGE*/',PAGE]]){ if(s.split(mark).length!==2) throw Error('no place for '+mark); s=s.replace(mark,()=>l.map(read).join('\n')); } fs.writeFileSync(new URL('index.html',out),s);
for(const w of ['thin','dalmatian','medium']){ const f=at(`../../../out/any/${w}.json`); if(fs.existsSync(f)) fs.copyFileSync(f,new URL(`${w}.json`,models)); }
// /debug and /fps open the page with ?debug and ?fps
for(const k of ['debug','fps','test']){ fs.mkdirSync(new URL(k+'/',out),{recursive:true}); fs.writeFileSync(new URL(k+'/index.html',out),`<!doctype html><meta charset="utf-8"><title>Merge playground v2, ${k}</title><meta http-equiv="refresh" content="0;url=../?${k}"><script>location.replace('../?${k}')</script><a href="../?${k}">Merge playground v2, ${k}</a>\n`); }
{ const code=s.slice(s.indexOf('<script type="module">')+22,s.lastIndexOf('</script>')); new vm.Script('(async()=>{"use strict";'+code+'\n})'); }
