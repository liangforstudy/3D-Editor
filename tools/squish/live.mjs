// The live page with the strength sliders: node tools/squish/live.mjs  -> out/squish/live/ (one index.html). Run prep.mjs 1.5 and grid.mjs first.
// It runs film.mjs's own scene; gpu.mjs does the point by point work.
import fs from 'fs'; const here=new URL('.',import.meta.url), out=new URL('../../out/squish/',import.meta.url), to=new URL('live/',out); fs.mkdirSync(to,{recursive:true});
let s=fs.readFileSync(new URL('film.mjs',here),'utf8'); const a=s.indexOf('async ({data,'), b=s.indexOf('},{data,W,H,LINE:'); if(a<0||b<0) throw Error('film.mjs has changed'); s=s.slice(a,b+1);
const swap=(x,y)=>{ if(s.split(x).length!==2) throw Error('not found: '+x); s=s.replace(x,()=>y); };
swap("await import('three')","await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')"); swap('WAVEDIR0})=>','WAVEDIR0},canvas)=>'); swap('antialias:true,preserveDrawingBuffer:true','antialias:true,canvas');
const d=JSON.parse(fs.readFileSync(new URL('data.json',out))); for(const m of d){ m.T=''; for(const k of ['D','fi','fa','dk','spot']) delete m.body[k]; }
const grid=JSON.parse(fs.readFileSync(new URL('grid.json',out))), gpu=fs.readFileSync(new URL('gpu.mjs',here),'utf8').replace('export const gpu','const gpu');
// one file: the characters sit in the page as text, so it also opens straight from Files
const page=fs.readFileSync(new URL('live.html',here),'utf8').replace('/*SCENE*/',()=>gpu+'const setup='+s+';').replace('/*DEF*/',()=>fs.readFileSync(new URL('settings.json',here),'utf8').trim()).replace('/*DATA*/',()=>JSON.stringify({data:d,grid}));
fs.writeFileSync(new URL('index.html',to),page); console.log((page.length/1e6).toFixed(1)+' MB');
