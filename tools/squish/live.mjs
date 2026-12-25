// The live page with the strength sliders: node tools/squish/live.mjs  -> out/squish/live/ (index.html, scene.js, data.json, grid.json). Run prep.mjs 2 (a bigger number is coarser and faster: 2 is for phones, the film uses 1.5) and grid.mjs first.
// scene.js is film.mjs's own scene, so the page and the film always move the same.
import fs from 'fs'; const here=new URL('.',import.meta.url), out=new URL('../../out/squish/',import.meta.url), to=new URL('live/',out); fs.mkdirSync(to,{recursive:true});
let s=fs.readFileSync(new URL('film.mjs',here),'utf8'); const a=s.indexOf('async ({data,'), b=s.indexOf('},{data,W,H,LINE:'); if(a<0||b<0) throw Error('film.mjs has changed'); s=s.slice(a,b+1);
const swap=(x,y)=>{ if(s.split(x).length!==2) throw Error('not found: '+x); s=s.replace(x,()=>y); };
swap("await import('three')","await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')"); swap('SQUASH0})=>','SQUASH0},canvas)=>'); swap('antialias:true,preserveDrawingBuffer:true','antialias:true,canvas');
fs.writeFileSync(new URL('scene.js',to),'export const setup='+s+';\n');
const d=JSON.parse(fs.readFileSync(new URL('data.json',out))); for(const m of d) for(const k of ['D','fi']) delete m.body[k];
fs.writeFileSync(new URL('data.json',to),JSON.stringify(d)); fs.copyFileSync(new URL('grid.json',out),new URL('grid.json',to));
const sizes=Object.fromEntries(['data.json','grid.json'].map(f=>[f,fs.statSync(new URL(f,to)).size])); fs.writeFileSync(new URL('index.html',to),fs.readFileSync(new URL('live.html',here),'utf8').replace('/*SIZES*/{}',JSON.stringify(sizes))); console.log(sizes);
