// The join test: node tools/catdog/join/page.mjs  -> out/join/, which goes to experiments/join/ on main. After blocks.mjs. The models are read from cat-dog/ and experiments/one-body/ there.
import fs from 'fs'; import vm from 'vm'; import {parts} from '../one/code.mjs'; const at=p=>new URL(p,import.meta.url), read=p=>fs.readFileSync(at(p),'utf8'), out=at('../../../out/join/'); fs.mkdirSync(out,{recursive:true}); const s=read('page.html'); if(s.split('/*PARTS*/').length!==2) throw Error('no place for the parts');
fs.writeFileSync(new URL('index.html',out),s.replace('/*PARTS*/',()=>parts()+'\n'+read('stand.js')+'\n'+read('join.js')));
// a stray quote in a comment of the GLSL stops the page without a word: find it here
{ const h=fs.readFileSync(new URL('index.html',out),'utf8'), code=h.slice(h.indexOf('<script type="module">')+22,h.lastIndexOf('</script>')); new vm.Script('(async()=>{'+code+'\n})'); }
