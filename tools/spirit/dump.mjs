// Her floating form and the shapes of her ghost paws, from the recipe: node tools/spirit/dump.mjs
import fs from 'fs'; import {build} from '../../js/maths.js';
const out=new URL('../../out/spirit/',import.meta.url); fs.mkdirSync(out,{recursive:true});
const ps=build(JSON.parse(fs.readFileSync(new URL('../../examples/snow-leopard-arms.json',import.meta.url)))), FULL=4;   // sliders 1 to 4, all the way on: limbs away, ghost paws out
fs.writeFileSync(new URL('pads.json',out),JSON.stringify(ps.filter(p=>/ads$/.test(p.name)).map(p=>({name:p.name,P:[...(p.morph?p.morph.P:p.P)],F:[...p.F]}))));
fs.writeFileSync(new URL('m.json',out),JSON.stringify(ps.map(p=>{ const P=Float64Array.from(p.P); for(const k of p.morph?.keys||[]) if(k.id<=FULL) k.i.forEach((v,m)=>{ for(let a=0;a<3;a++) P[v*3+a]+=k.d[m*3+a]; }); return {name:p.name,P:[...P].map(x=>+x.toFixed(5)),C:[...p.C].map(x=>+x.toFixed(4)),F:[...p.F],finish:p.finish}; })));
