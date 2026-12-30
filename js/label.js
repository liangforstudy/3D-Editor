// A printed picture on an object, such as the label round a cup.
// Intended behaviour:
//  - the picture belongs to the object (`label`, an embedded image). Where it sits belongs to the
//    paint: each vertex's bundle ends in TAIL numbers, the place in the picture (u, v) and how much
//    of it shows there (1 all, 0 none). So brushes, splits, modelling, undo, saving and duplicating
//    carry it along like paint
//  - painting covers it, erasing the Base layer brings it back, layers above lie on top
//  - under a label the Base layer is white, which stands for "the picture as it is"
//  - it needs one place in the picture for every vertex. An imported model whose picture is cut into
//    pieces that meet on the skin has two: that one comes in without its picture, as before (io.js)
import * as THREE from 'three';
import {chain} from './finish.js';
export const TAIL=3;
export const cleanLabel=l=>typeof l==='string'&&/^data:image\/(jpeg|png|webp);base64,/.test(l)?l:null;
// Paint numbers for each vertex before the tail, and whether a bundle has one.
export const strideOf=n=>3+4*(n-1), tailed=(pk,n)=>pk===strideOf(n)+TAIL;
// How much of the picture shows at a bundle: less where paint or a layer covers it.
export function showing(D,o,pk,ls){ if(!ls[0].visible) return 0; let k=D[o+pk-1]; for(let i=1;i<ls.length;i++) if(ls[i].visible) k*=1-D[o+4*i+2]*ls[i].opacity; return k; }
// The GPU attribute for a mesh outside the engine, or null.
export function labelAttribute(m){ const n=m.P.length/3, pk=m.D&&m.layers?m.D.length/n:0; if(!pk||!tailed(pk,m.layers.length)) return null; const A=new Float32Array(n*3);
  for(let v=0;v<n;v++){ const o=v*pk; A[v*3]=m.D[o+pk-3]; A[v*3+1]=m.D[o+pk-2]; A[v*3+2]=showing(m.D,o,pk,m.layers); } return new THREE.BufferAttribute(A,3); }

// One texture for each picture. Only the last few stay in the graphics memory: a label is big for a phone.
const kept=new Map(), KEEP=6;
export function picture(url){ let t=kept.get(url); if(t){ kept.delete(url); kept.set(url,t); return t; }
  t=new THREE.Texture(); t.colorSpace=THREE.SRGBColorSpace; t.flipY=false; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; const i=new Image(); t.ready=new Promise(ok=>{ i.onload=()=>{ t.image=i; t.needsUpdate=true; ok(true); }; i.onerror=()=>ok(false); }); i.src=url;
  kept.set(url,t); if(kept.size>KEEP){ const [k,old]=kept.entries().next().value; kept.delete(k); old.dispose(); } return t; }

// Put a label on a surface material, or take it off. The mesh needs the `label` attribute.
const on=new WeakMap();
export function wearLabel(m,url){ let U=on.get(m); if(!U){ if(!url) return; U={uLabel:{value:null},uLabelOn:{value:0}}; on.set(m,U);
    chain(m,'label',s=>{ Object.assign(s.uniforms,U); s.vertexShader='attribute vec3 label;\nvarying vec3 vLabel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvLabel=label;');
      s.fragmentShader='uniform sampler2D uLabel;\nuniform float uLabelOn;\nvarying vec3 vLabel;\n'+s.fragmentShader.replace('#include <color_fragment>',`vec3 underLabel=diffuseColor.rgb;
#include <color_fragment>
if(uLabelOn>.5) diffuseColor.rgb+=underLabel*vLabel.z*(texture2D(uLabel,vLabel.xy).rgb-1.);
diffuseColor.rgb=max(diffuseColor.rgb,vec3(0.));`); }); }
  U.uLabel.value=url?picture(url):null; U.uLabelOn.value=url?1:0; }
// The same as an ordinary texture, for GLB files. Other programs multiply paint into the picture, so there paint tints it.
export async function plainLabel(mesh,url){ const a=mesh.geometry.attributes.label; if(!a||!url) return; const t=picture(url); if(!await t.ready) return; const uv=new Float32Array(a.count*2); for(let i=0;i<a.count;i++){ uv[i*2]=a.getX(i); uv[i*2+1]=a.getY(i); }
  mesh.geometry.deleteAttribute('label'); mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2)); const map=new THREE.Texture(t.image); Object.assign(map,{colorSpace:THREE.SRGBColorSpace,flipY:false,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping}); if(/^data:image\/jpeg/.test(url)) map.userData.mimeType='image/jpeg'; mesh.material.map=map; }
