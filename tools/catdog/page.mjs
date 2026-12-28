// Step 4 of the cat-and-dog page: node tools/catdog/page.mjs  -> out/page/index.html, and the models of every pair built so far in files beside it. README.md has the steps before it.
import fs from 'fs'; import zlib from 'zlib'; import {SOFT} from './soft.mjs'; import {full} from './full/acting.mjs'; const at=p=>new URL(p,import.meta.url), read=p=>fs.readFileSync(at(p),'utf8'), zip=x=>JSON.stringify(zlib.gzipSync(Buffer.from(x),{level:9}).toString('base64'));
// the Merge scene is film.mjs's own; gpu.mjs moves the points
let s=read('../squish/film.mjs'); const a=s.indexOf('async ({data,'), b=s.indexOf('},{data,W,H,LINE:'); if(a<0||b<0) throw Error('film.mjs has changed'); s=s.slice(a,b+1);
const swap=(x,y)=>{ if(s.split(x).length!==2) throw Error('not found: '+x); s=s.replace(x,()=>y); };
swap("await import('three')","await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')"); swap('WAVEDIR0})=>','WAVEDIR0},canvas)=>'); swap('antialias:true,preserveDrawingBuffer:true','antialias:true,canvas');
fs.mkdirSync(at('../../out/page/'),{recursive:true});
for(const [name,slide,squish] of [['cat-dog','catdog','squish'],['two-cats','twocats','squish-cats']]){ const has=f=>fs.existsSync(at('../../out/'+f)); for(const [side,file] of [['R','right'],['L','left']]) if(has(`${slide}/slide-${side}.json`)) fs.copyFileSync(at(`../../out/${slide}/slide-${side}.json`),at(`../../out/page/${name}-${file}.json`)); if(has(slide+'/fold.json')) fs.writeFileSync(at(`../../out/page/${name}-fold.json`),zip(read(`../../out/${slide}/fold.json`))); if(!has(squish+'/data.json')) continue;
  const d=JSON.parse(read(`../../out/${squish}/data.json`)); for(const m of d) for(const k of ['D','fi','fa','dk','spot']) delete m.body[k]; fs.writeFileSync(at(`../../out/page/${name}-busts.json`),zip(JSON.stringify({data:d,grid:JSON.parse(read(`../../out/${squish}/grid.json`))}))); }
// the whole bodies, for the Full body scene (full/prep.mjs); so far only the cat and the dog
if(fs.existsSync(at('../../out/full/cat-dog.json'))) fs.writeFileSync(at('../../out/page/cat-dog-full.json'),zip(read('../../out/full/cat-dog.json')));
const put={SOFT:'const SOFT=`'+SOFT+'`;',SCENE:read('../squish/gpu.mjs').replace('export const gpu','const gpu')+'const setup='+s+';',FULL:full(),MERGE:read('merge.js').replace('/*DEF*/',()=>read('../squish/settings.json').trim())};
let page=read('page.html'); for(const k in put){ if(page.split('/*'+k+'*/').length!==2) throw Error('no place for '+k); page=page.replace('/*'+k+'*/',()=>put[k]); }
fs.writeFileSync(at('../../out/page/index.html'),page); for(const f of fs.readdirSync(at('../../out/page/'))) console.log(f,(fs.statSync(at('../../out/page/'+f)).size/1e6).toFixed(1)+' MB');
