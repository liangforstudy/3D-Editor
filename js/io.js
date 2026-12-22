// Import, export, project files and autosave. Loaders download on first use.
import * as THREE from 'three';
import {weld} from './model.js';
import {buildSkinned} from './rig.js';
import {build as buildMaths,isRecipe} from './maths.js';

// Every importer returns parts: [{name,P,C,F}], one per object in the file.
export function parseOBJ(text,base){
  const V=[],K=[],parts=[]; let cur=null; const c=new THREE.Color();
  for(const raw of text.split(/\r?\n/)){ const l=raw.trim();
    if(l.startsWith('o ')) parts.push(cur={name:l.slice(2).trim(),F:[]});
    else if(l.startsWith('v ')){ const a=l.split(/\s+/).map(Number); V.push(a[1],a[2],a[3]); if(a.length>=7){ c.setRGB(a[4],a[5],a[6],THREE.SRGBColorSpace); K.push(c.r,c.g,c.b); } else K.push(base.r,base.g,base.b); }
    else if(l.startsWith('f ')){ if(!cur) parts.push(cur={name:'',F:[]}); const n=V.length/3, p=l.split(/\s+/).slice(1).map(t=>{ const i=parseInt(t,10); return i<0?n+i:i-1; }); if(p.some(i=>!(i>=0&&i<n))) continue; for(let k=1;k+1<p.length;k++) cur.F.push(p[0],p[k],p[k+1]); } }
  return parts.filter(p=>p.F.length).map(p=>{ const m=new Map(),P=[],C=[]; const F=p.F.map(v=>{ let j=m.get(v); if(j===undefined){ j=m.size; m.set(v,j); for(let a=0;a<3;a++){ P.push(V[v*3+a]); C.push(K[v*3+a]); } } return j; }); return {name:p.name,P,C,F}; });
}
// Centre and scale all parts together to radius 1, so they keep their places. Then weld each
// part's seams and turn closed inside-out parts the right way.
// The centre and scale that normalise uses, so other views can line up with the result.
export function fitOf(parts){
  const b=new THREE.Box3(),v=new THREE.Vector3(); let r=0;
  for(const p of parts) for(let i=0;i<p.P.length;i+=3) b.expandByPoint(v.fromArray(p.P,i)); const c=b.getCenter(new THREE.Vector3());
  for(const p of parts) for(let i=0;i<p.P.length;i+=3){ r=Math.max(r,v.fromArray(p.P,i).distanceTo(c)); if(!Number.isFinite(p.P[i]+p.P[i+1]+p.P[i+2])) throw Error('The file has invalid coordinates.'); }
  return {c,k:r?1/r:1}; }
export function normalise(parts){
  parts=parts.filter(p=>p.F.length); if(!parts.length) throw Error('No faces found in that file.');
  const {c,k}=fitOf(parts);
  return parts.map(p=>{ const n=p.P.length/3, pk=p.D&&p.layers?p.D.length/n:0, X=pk?[]:p.C;     // paint layers ride along with the colours through the weld
    if(pk) for(let v=0;v<n;v++){ X.push(p.C[v*3],p.C[v*3+1],p.C[v*3+2]); for(let a=0;a<pk;a++) X.push(p.D[v*pk+a]); }
    const w=weld(p.P.map((x,i)=>(x-c.getComponent(i%3))*k),X,p.F), {P,F}=w, m={P,F,C:w.C};
    if(pk){ const C=[],D=[]; for(let v=0;v<P.length/3;v++){ const o=v*(3+pk); C.push(w.C[o],w.C[o+1],w.C[o+2]); for(let a=0;a<pk;a++) D.push(w.C[o+3+a]); } Object.assign(m,{C,D,layers:p.layers}); }
    let vol=0; const E=new Map(); for(let i=0;i<F.length;i+=3){ const [A,B,D]=[F[i]*3,F[i+1]*3,F[i+2]*3]; vol+=P[A]*(P[B+1]*P[D+2]-P[B+2]*P[D+1])-P[A+1]*(P[B]*P[D+2]-P[B+2]*P[D])+P[A+2]*(P[B]*P[D+1]-P[B+1]*P[D]);
      for(let j=0;j<3;j++){ const a=F[i+j],q=F[i+(j+1)%3],key=Math.min(a,q)*1e6+Math.max(a,q); E.set(key,(E.get(key)||0)+1); } }
    if(vol<0&&![...E.values()].includes(1)) for(let i=0;i<F.length;i+=3) [F[i+1],F[i+2]]=[F[i+2],F[i+1]];
    return {name:p.name,...m}; });
}
function fromScene(root,base){
  const parts=[],v=new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o=>{ if(!o.isMesh) return; const P=[],C=[],F=[],g=o.geometry,n=g.attributes.position.count,vc=g.attributes.color;
    const mat=[o.material].flat()[0], mc=mat?.map||!mat?.color?base:mat.color;
    if(o.isSkinnedMesh) o.skeleton.update();
    for(let i=0;i<n;i++){ o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld); P.push(v.x,v.y,v.z); if(vc) C.push(vc.getX(i),vc.getY(i),vc.getZ(i)); else C.push(mc.r,mc.g,mc.b); }
    const flip=o.matrixWorld.determinant()<0, ix=g.index?g.index.array:null, m=ix?ix.length:n;
    for(let i=0;i+2<m;i+=3){ const t=[0,1,2].map(k=>ix?ix[i+k]:i+k); F.push(t[0],t[flip?2:1],t[flip?1:2]); }
    parts.push({name:(o.name||o.parent?.name||'').replace(/_/g,' '),P,C,F}); });
  return parts;
}
export async function importFile(file,base){
  const ext=file.name.split('.').pop().toLowerCase(); let m;
  if(ext==='obj') m=parseOBJ(await file.text(),base);
  else if(ext==='glb'||ext==='gltf'){ const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'); m=fromScene((await new GLTFLoader().parseAsync(await file.arrayBuffer(),'')).scene,base); }
  else if(ext==='fbx'){ const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js'); m=fromScene(new FBXLoader().parse(await file.arrayBuffer(),''),base); }
  else if(ext==='dae'){ const {ColladaLoader}=await import('three/addons/loaders/ColladaLoader.js'); m=fromScene(new ColladaLoader().parse(await file.text(),'').scene,base); }
  else if(ext==='json'){ let r; try{ r=JSON.parse(await file.text()); }catch{ throw Error("That JSON file can't be read."); } if(!isRecipe(r)) throw Error('That JSON is not a maths recipe.'); m=buildMaths(r); }
  else throw Error('Use an OBJ, GLB, FBX or DAE file, or a maths recipe (JSON).');
  const file_=file.name.replace(/\.[^.]+$/,''); const parts=normalise(m); for(const p of parts) if(!p.name||parts.length===1&&p.name==='mesh') p.name=file_; return parts;
}
export function toOBJ(objects){ const c=new THREE.Color(),L=['# 3D Editor']; let off=1;
  for(const {name,P,C,F} of objects){ L.push('o '+name); for(let i=0;i<P.length;i+=3){ const q=c.setRGB(C[i],C[i+1],C[i+2]).clone().convertLinearToSRGB(); L.push('v '+[P[i],P[i+1],P[i+2],q.r,q.g,q.b].map(x=>x.toFixed(6)).join(' ')); } for(let i=0;i<F.length;i+=3) L.push(`f ${F[i]+off} ${F[i+1]+off} ${F[i+2]+off}`); off+=P.length/3; }
  return new Blob([L.join('\n')+'\n'],{type:'text/plain'}); }
export async function toGLB(objects){
  const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js'); const s=new THREE.Scene(); s.name='3D Editor';
  for(const m of objects){ let mesh;
    if(m.joints?.length) mesh=buildSkinned(m,m.joints,true).mesh;
    else { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(m.P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(m.C,3)); g.setIndex(m.F); g.computeVertexNormals(); mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.05})); }
    mesh.name=m.name; s.add(mesh); }
  s.updateMatrixWorld(true); return new Blob([await new GLTFExporter().parseAsync(s,{binary:true})],{type:'model/gltf-binary'});
}
// iPhone/iPad get the share sheet (Save to Files, AirDrop); everything else downloads.
export async function deliver(blob,name){
  const f=new File([blob],name,{type:blob.type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){ try{ await navigator.share({files:[f]}); return 'shared'; }catch(e){ if(e.name==='AbortError') return 'cancelled'; } }
  const u=URL.createObjectURL(blob),a=document.createElement('a'); a.href=u; a.download=name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),30000); return 'downloaded';
}
export const projectBlob=s=>new Blob([JSON.stringify({format:'3d-editor',version:2,active:s.active,objects:s.objects.map(m=>({...m,P:m.P.map(x=>+x.toFixed(6)),C:m.C.map(x=>+x.toFixed(4)),...(m.D?{D:m.D.map(x=>+x.toFixed(4))}:{})}))})],{type:'application/json'});
// Version 1 files and autosaves held a single mesh at the top level.
export const upgrade=p=>p.objects?p:{active:0,objects:p.F?.length?[{name:'Model',visible:true,P:p.P,C:p.C,F:p.F,joints:p.joints||[]}]:[]};
export function readProject(t){ let p; try{ p=JSON.parse(t); }catch{ p={}; } if(p.format!=='3d-editor') throw Error("That isn't a 3D Editor project."); p=upgrade(p); if(!p.objects.length) throw Error('That project is empty.');
  for(const o of p.objects){ const n=o.P.length/3; if(o.C.length!==o.P.length||!o.F.length||o.F.some(i=>!(i>=0&&i<n))) throw Error('That project file is damaged.'); o.joints=o.joints||[]; o.name=String(o.name||'Object'); if(o.D&&(!Array.isArray(o.layers)||o.D.length!==n*(3+4*(o.layers.length-1)))){ delete o.D; delete o.layers; } } return p; }   // damaged layers: fall back to the colours as seen
const db=()=>new Promise((ok,no)=>{ const r=indexedDB.open('3d-editor',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); });
export async function saveLocal(v){ const d=await db(); await new Promise((ok,no)=>{ const t=d.transaction('kv','readwrite'); t.objectStore('kv').put(v,'autosave'); t.oncomplete=ok; t.onerror=()=>no(t.error); }); d.close(); }
export async function loadLocal(){ const d=await db(); const v=await new Promise((ok,no)=>{ const r=d.transaction('kv').objectStore('kv').get('autosave'); r.onsuccess=()=>ok(r.result); r.onerror=()=>no(r.error); }); d.close(); return v; }
