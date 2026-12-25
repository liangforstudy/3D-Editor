// Step 4 of the cat-and-dog page: everything into one file. node tools/catdog/page.mjs  -> out/catdog/index.html. README.md has the steps before it.
import fs from 'fs'; import zlib from 'zlib'; import {SOFT} from './soft.mjs'; const at=p=>new URL(p,import.meta.url), read=p=>fs.readFileSync(at(p),'utf8'), zip=x=>JSON.stringify(zlib.gzipSync(Buffer.from(x),{level:9}).toString('base64'));
// the Merge scene is film.mjs's own; gpu.mjs moves the points
let s=read('../squish/film.mjs'); const a=s.indexOf('async ({data,'), b=s.indexOf('},{data,W,H,LINE:'); if(a<0||b<0) throw Error('film.mjs has changed'); s=s.slice(a,b+1);
const swap=(x,y)=>{ if(s.split(x).length!==2) throw Error('not found: '+x); s=s.replace(x,()=>y); };
swap("await import('three')","await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')"); swap('WAVEDIR0})=>','WAVEDIR0},canvas)=>'); swap('antialias:true,preserveDrawingBuffer:true','antialias:true,canvas');
const d=JSON.parse(read('../../out/squish/data.json')); for(const m of d) for(const k of ['D','fi','fa','dk','spot']) delete m.body[k];
const put={HALVES:read('../../out/catdog/slide.json'),BUSTS:zip(JSON.stringify({data:d,grid:JSON.parse(read('../../out/squish/grid.json'))})),SOFT:'const SOFT=`'+SOFT+'`;',SCENE:read('../squish/gpu.mjs').replace('export const gpu','const gpu')+'const setup='+s+';',MERGE:read('merge.js').replace('/*DEF*/',()=>read('../squish/settings.json').trim())};
let page=read('page.html'); for(const k in put){ if(page.split('/*'+k+'*/').length!==2) throw Error('no place for '+k); page=page.replace('/*'+k+'*/',()=>put[k]); }
fs.writeFileSync(at('../../out/catdog/index.html'),page); console.log((page.length/1e6).toFixed(1)+' MB');
