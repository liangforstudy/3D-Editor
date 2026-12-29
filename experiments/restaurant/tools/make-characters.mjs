// Turns the app's own Dalmatian and Thin cat into rigged models for the restaurant.
// Run from the repo: node experiments/restaurant/tools/make-characters.mjs [dog|cat]
// Same shape, size, joints and colours as in the app. Triangles are taken away where they don't show (flat, one colour), so a phone can draw it.
// It needs meshoptimizer, which the app doesn't: npm install --no-save meshoptimizer
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url'; import * as THREE from 'three';
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js';
import {MeshoptSimplifier as S} from 'meshoptimizer';
import {build} from '../../../js/maths.js'; import {buildSkinned,cleanJoints} from '../../../js/rig.js'; import {cleanFinish} from '../../../js/finish.js';
globalThis.FileReader??=class{ async readAsArrayBuffer(b){ this.result=await b.arrayBuffer(); this.onloadend(); } async readAsDataURL(b){ this.result='data:;base64,'+Buffer.from(await b.arrayBuffer()).toString('base64'); this.onloadend(); } };
const HERE=path.dirname(fileURLToPath(import.meta.url)), ROOT=path.join(HERE,'../../..');
const LIST=[{from:'dalmatian-face',to:'dog',coarser:1.15,keep:.36,shapes:['Mouth shut','Eyes wide','Brow up L','Brow up R','Smile']},{from:'thin-cat-open',to:'cat',coarser:1.15,keep:.3,shapes:['Mouth shut','Eyes closed']}];
await S.ready;
// Every point that stays is one of the app's own, so its colour, joints and mouth shape stay exactly right.
function thin(mesh,keep){ const g=mesh.geometry, P=g.attributes.position.array, N=g.attributes.normal.array, C=g.attributes.color.array, n=P.length/3, at=new Float32Array(n*6), ix=Uint32Array.from(g.index.array); if(ix.length<4500) return;
  for(let v=0;v<n;v++) for(let k=0;k<3;k++){ at[v*6+k]=N[v*3+k]; at[v*6+3+k]=Math.sqrt(Math.max(0,C[v*3+k])); }
  const [out]=S.simplifyWithAttributes(ix,P,3,at,6,[.35,.35,.35,1.2,1.2,1.2],null,Math.floor(ix.length*keep/3)*3,.02,['LockBorder']), to=new Int32Array(n).fill(-1), from=[]; for(const v of out) if(to[v]<0) to[v]=from.push(v)-1;
  const cut=a=>{ const o=new a.array.constructor(from.length*a.itemSize); from.forEach((v,i)=>{ for(let k=0;k<a.itemSize;k++) o[i*a.itemSize+k]=a.array[v*a.itemSize+k]; }); const b=new THREE.BufferAttribute(o,a.itemSize,a.normalized); b.name=a.name; return b; };
  for(const k in g.attributes) g.setAttribute(k,cut(g.attributes[k])); for(const k in g.morphAttributes) g.morphAttributes[k]=g.morphAttributes[k].map(cut); g.setIndex([...out].map(v=>to[v])); }
const pack=(a,T,max)=>new THREE.BufferAttribute(T.from(a.array,x=>Math.round(Math.max(-1,Math.min(1,x))*max)),a.itemSize,true);
for(const c of LIST.filter(c=>!process.argv[2]||c.to===process.argv[2])){
  const r=JSON.parse(fs.readFileSync(path.join(ROOT,'examples',c.from+'.json'))); delete r.poses; delete r.animations; delete r.expressions;
  { const later=new Set((r.shapes||[]).flatMap(s=>s.grow?.parts||[])); r.parts=r.parts.filter(p=>!later.has(p.name)); }   // parts only a slider brings in, like the Thin cat's tears
  const all=(r.shapes||[]).map(s=>s.name); r.shapes=(r.shapes||[]).filter(s=>c.shapes.includes(s.name)); if(!r.shapes.length) delete r.shapes;
  const k=c.coarser; r.detail=(r.detail??.01)*k; for(const p of r.parts){ if(p.detail) p.detail*=k; if(p.fine) p.fine.detail*=k; }
  const parts=build(r), {root,parts:made}=buildSkinned(parts.map((p,i)=>({id:i,name:p.name,m:{P:p.P,C:p.C,F:p.F},follow:p.follow,skin:p.skin,morph:p.morph,finish:cleanFinish(p.finish)})),cleanJoints(parts.joints),false,parts.shapes||[]);
  let tris=0; for(const {mesh} of made){ if(mesh.name!=='Fur') thin(mesh,c.keep); const g=mesh.geometry, a=g.attributes; tris+=g.index.count/3; g.setAttribute('normal',pack(a.normal,Int16Array,32767)); g.setAttribute('color',pack(a.color,Uint16Array,65535));
    g.setAttribute('skinIndex',new THREE.BufferAttribute(Uint8Array.from(a.skinIndex.array),4)); const w=new Uint8Array(a.skinWeight.array.length); for(let v=0;v<w.length;v+=4){ let left=255; for(let q=3;q>0;q--) left-=w[v+q]=Math.round(a.skinWeight.array[v+q]*255); w[v]=left; } g.setAttribute('skinWeight',new THREE.BufferAttribute(w,4,true));
    if(g.index.count&&a.position.count<65536) g.setIndex(new THREE.BufferAttribute(Uint16Array.from(g.index.array),1)); delete g.morphAttributes.normal; mesh.material.flatShading=false; }
  root.name=c.to; const glb=Buffer.from(await new GLTFExporter().parseAsync(root,{binary:true})); fs.writeFileSync(path.join(HERE,'../models',c.to+'.glb'),glb);
  console.log(c.to,'shapes in the app:',all.join(', '),'|',Math.round(tris),'triangles',(glb.length/1e6).toFixed(2)+' MB',made.map(m=>m.mesh.name+' '+m.mesh.geometry.index.count/3).join(', '));
}
