// Makes the page's skin: the Reverse catdog from Examples as one mesh with its bones, packed small.
// node --max-old-space-size=5500 tools/leg-brains/skin.mjs out-folder
import fs from 'fs'; import * as THREE from 'three'; import {build} from '../../js/maths.js'; import {buildSkinned} from '../../js/rig.js';
const R=JSON.parse(fs.readFileSync(new URL('../../examples/reverse-catdog.json',import.meta.url))), out=process.argv[2]||'.', DETAIL=+(process.argv[3]||.007);
R.detail=DETAIL; for(const p of R.parts) if(p.detail) p.detail=Math.max(p.detail,DETAIL*.6);
const O=build(R), J=O.joints, all=O.map((o,i)=>({id:i,name:o.name,m:o,follow:o.follow??'auto',skin:o.skin&&{P:Float32Array.from(o.skin.P),j:o.skin.j,w:o.skin.w},morph:o.morph}));
console.log('shapes',(O.shapes||[]).map(s=>s.name).join(', '));
const k=buildSkinned(all,J.map(j=>({...j,q:[0,0,0,1]})),false,O.shapes||[]);
let nv=0,ni=0; for(const {mesh} of k.parts){ nv+=mesh.geometry.attributes.position.count; ni+=mesh.geometry.index.count; }
const pos=new Int16Array(nv*4),nor=new Int8Array(nv*4),col=new Uint8Array(nv*4),si=new Uint8Array(nv*4),sw=new Uint8Array(nv*4),idx=new Uint32Array(ni); let v=0,i=0; const S=2.2;
for(const {mesh,id} of k.parts){ const g=mesh.geometry,a=g.attributes,n=a.position.count; console.log(O[id].name,n,g.index.count/3,JSON.stringify(O[id].finish||''));
  for(let q=0;q<g.index.count;q++) idx[i++]=g.index.getX(q)+v;
  for(let q=0;q<n;q++,v++){ for(let c=0;c<3;c++){ pos[v*4+c]=Math.round(a.position.getComponent(q,c)/S*32767); nor[v*4+c]=Math.round(a.normal.getComponent(q,c)*127); col[v*4+c]=Math.round(Math.min(1,Math.max(0,a.color.getComponent(q,c)))**(1/2.2)*255); }
    let t=0; for(let c=0;c<4;c++){ si[v*4+c]=a.skinIndex.getComponent(q,c); t+=sw[v*4+c]=Math.round(a.skinWeight.getComponent(q,c)*255); } sw[v*4]+=255-t; } }
const meta={verts:nv,index:ni,scale:S,joints:J.map(j=>({name:j.name,p:j.p,parent:j.parent})),poses:R.poses}; const buf=Buffer.concat([pos,nor,col,si,sw,idx].map(a=>Buffer.from(a.buffer)));
fs.writeFileSync(out+'/skin.bin',buf); fs.writeFileSync(out+'/skin.json',JSON.stringify(meta)); console.log('verts',nv,'triangles',ni/3,'bytes',buf.length);
