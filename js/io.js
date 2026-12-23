// Import, export and project files. Loaders download on first use.
import * as THREE from 'three';
import {weld} from './model.js';
import {buildSkinned,toCharacters} from './rig.js';
import {build as buildMaths,isRecipe} from './maths.js';
import {bake,moveSpots} from './spots.js';
import {dress,finishOf,cleanFinish} from './finish.js';
import {cleanLabel,labelAttribute,plainLabel,tailed} from './label.js';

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
// at: a fit from before, so a rebuilt model lands where the old one was.
export function normalise(from,at){   // `joints` on the list (a recipe's skeleton) and hand-set `skin` weights are fitted the same way
  let parts=from.filter(p=>p.F.length); if(!parts.length) throw Error('No faces found in that file.');
  const own=fitOf(parts), {c,k}=at||own, fit=x=>Array.from(x,(v,i)=>(v-c.getComponent(i%3))*k), joints=from.joints;
  // A label needs one place in the picture for each point of the skin, once seams are welded. If not, the model comes in plain.
  const fits=p=>{ const seen=new Map(), n=p.P.length/3, pk=p.D.length/n; for(let v=0;v<n;v++){ const q=[0,1,2].map(a=>Math.round((p.P[v*3+a]-c.getComponent(a))*k*1e5)||0).join(), u=[p.D[v*pk+pk-3],p.D[v*pk+pk-2]], o=seen.get(q); if(!o) seen.set(q,u); else if(Math.abs(o[0]-u[0])>.002||Math.abs(o[1]-u[1])>.002) return false; } return true; };
  parts=parts.map(p=>{ if(!p.label||fits(p)) return p; const {label,D,layers,...q}=p; return {...q,C:p.plain||p.C}; });
  const out=parts.map(p=>{ const n=p.P.length/3, pk=p.D&&p.layers?p.D.length/n:0, X=pk?[]:p.C;     // paint layers ride along with the colours through the weld
    if(pk) for(let v=0;v<n;v++){ X.push(p.C[v*3],p.C[v*3+1],p.C[v*3+2]); for(let a=0;a<pk;a++) X.push(p.D[v*pk+a]); }
    const w=weld(p.P.map((x,i)=>(x-c.getComponent(i%3))*k),X,p.F), {P,F}=w, m={P,F,C:w.C};
    if(pk){ const C=[],D=[]; for(let v=0;v<P.length/3;v++){ const o=v*(3+pk); C.push(w.C[o],w.C[o+1],w.C[o+2]); for(let a=0;a<pk;a++) D.push(w.C[o+3+a]); } Object.assign(m,{C,D,layers:p.layers}); }
    let vol=0; const E=new Map(); for(let i=0;i<F.length;i+=3){ const [A,B,D]=[F[i]*3,F[i+1]*3,F[i+2]*3]; vol+=P[A]*(P[B+1]*P[D+2]-P[B+2]*P[D+1])-P[A+1]*(P[B]*P[D+2]-P[B+2]*P[D])+P[A+2]*(P[B]*P[D+1]-P[B+1]*P[D]);
      for(let j=0;j<3;j++){ const a=F[i+j],q=F[i+(j+1)%3],key=Math.min(a,q)*1e6+Math.max(a,q); E.set(key,(E.get(key)||0)+1); } }
    if(vol<0&&![...E.values()].includes(1)) for(let i=0;i<F.length;i+=3) [F[i+1],F[i+2]]=[F[i+2],F[i+1]];
    return {name:p.name,...m,...(p.finish?{finish:p.finish}:{}),...(p.label?{label:p.label}:{}),...(p.skin?{skin:{...p.skin,P:fit(p.skin.P)}}:{}),...(p.follow!==undefined?{follow:p.follow}:{}),...(p.morph?{morph:{P:fit(p.morph.P),keys:p.morph.keys.map(q=>({...q,d:Array.from(q.d,x=>x*k)}))}}:{}),...(p.spots?{spots:moveSpots(p.spots,fit,k)}:{})}; });
  if(joints){ out.joints=joints.map(j=>({...j,p:fit(j.p),...(j.swing?.tip?{swing:{...j.swing,tip:fit(j.swing.tip)}}:{}),...(j.round?{round:j.round.map(q=>[...fit(q.slice(0,3)),q[3]*k])}:{})})); out.shapes=from.shapes?.map(s=>s.joints?{...s,joints:s.joints.map(j=>({id:j.id,d:j.d.map(x=>x*k)}))}:s); out.poses=from.poses?.map(p=>p.o?{...p,o:p.o.map(x=>x*k)}:p); if(from.anims) out.anims=from.anims.map(a=>({...a,...(a.o?{o:a.o.map(o=>o.map(x=>x*k))}:{}),...(a.go?{go:a.go*k}:{})})); if(from.ground) out.ground=from.ground; } return out;
}
// The pictures in a GLB, untouched, as embedded images: material -> address.
async function pictures(gltf){ const out=new Map(), mats=new Set(); gltf.scene.traverse(o=>{ if(o.isMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&o.material.map) mats.add(o.material); });
  for(const m of mats) try{ const p=gltf.parser, t=m.map, j=p.json, img=j.images[j.textures[p.associations.get(t).textures].source], plain=t.channel===0&&t.offset.x===0&&t.offset.y===0&&t.repeat.x===1&&t.repeat.y===1&&t.rotation===0; if(!plain||img.bufferView===undefined||Math.min(m.color.r,m.color.g,m.color.b)<.98) continue;
    const b=new Blob([await p.getDependency('bufferView',img.bufferView)],{type:img.mimeType}), url=cleanLabel(await new Promise((ok,no)=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=no; r.readAsDataURL(b); })); if(url) out.set(m,url); }catch(e){ console.warn('A picture was left out:',e); } return out; }
function fromScene(root,base,pics){
  const parts=[],v=new THREE.Vector3(); root.updateMatrixWorld(true);
  root.traverse(o=>{ if(!o.isMesh) return; const P=[],C=[],F=[],g=o.geometry,n=g.attributes.position.count,vc=g.attributes.color;
    const mat=[o.material].flat()[0], mc=mat?.map||!mat?.color?base:mat.color;
    const uv=g.attributes.uv, label=uv&&pics?.get(mat), D=[], tint=vc&&!mat?.map&&mat?.color; if(o.isSkinnedMesh) o.skeleton.update();
    for(let i=0;i<n;i++){ o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld); P.push(v.x,v.y,v.z); if(vc) C.push(...(tint?[vc.getX(i)*tint.r,vc.getY(i)*tint.g,vc.getZ(i)*tint.b]:[vc.getX(i),vc.getY(i),vc.getZ(i)])); else C.push(mc.r,mc.g,mc.b); if(label) D.push(...(vc?C.slice(-3):[1,1,1]),uv.getX(i),uv.getY(i),1); }
    const flip=o.matrixWorld.determinant()<0, ix=g.index?g.index.array:null, m=ix?ix.length:n;
    for(let i=0;i+2<m;i+=3){ const t=[0,1,2].map(k=>ix?ix[i+k]:i+k); F.push(t[0],t[flip?2:1],t[flip?1:2]); }
    parts.push({name:(o.name||o.parent?.name||'').replace(/_/g,' '),P,C,F,finish:finishOf(mat),...(label?{label,D,layers:[{name:'Base',visible:true,opacity:1}],plain:C}:{})}); });
  return parts;
}
export async function importFile(file,base){
  const ext=file.name.split('.').pop().toLowerCase(); let m;
  if(ext==='obj') m=parseOBJ(await file.text(),base);
  else if(ext==='glb'||ext==='gltf'){ const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'); const g=await new GLTFLoader().parseAsync(await file.arrayBuffer(),''); m=fromScene(g.scene,base,await pictures(g)); }
  else if(ext==='fbx'){ const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js'); m=fromScene(new FBXLoader().parse(await file.arrayBuffer(),''),base); }
  else if(ext==='dae'){ const {ColladaLoader}=await import('three/addons/loaders/ColladaLoader.js'); m=fromScene(new ColladaLoader().parse(await file.text(),'').scene,base); }
  else if(ext==='json'){ let r; try{ r=JSON.parse(await file.text()); }catch{ throw Error("That JSON file can't be read."); } if(!isRecipe(r)) throw Error('That JSON is not a maths recipe.'); m=buildMaths(r); }
  else throw Error('Use an OBJ, GLB, FBX or DAE file, or a maths recipe (JSON).');
  const file_=file.name.replace(/\.[^.]+$/,''); const parts=normalise(m); for(const p of parts) if(!p.name||parts.length===1&&p.name==='mesh') p.name=file_; return parts;
}
export function toOBJ(objects){ const c=new THREE.Color(),L=['# 3D Editor']; let off=1;
  for(const {name,P,C,F} of objects){ L.push('o '+name); for(let i=0;i<P.length;i+=3){ const q=c.setRGB(C[i],C[i+1],C[i+2]).clone().convertLinearToSRGB(); L.push('v '+[P[i],P[i+1],P[i+2],q.r,q.g,q.b].map(x=>x.toFixed(6)).join(' ')); } for(let i=0;i<F.length;i+=3) L.push(`f ${F[i]+off} ${F[i+1]+off} ${F[i+2]+off}`); off+=P.length/3; }
  return new Blob([L.join('\n')+'\n'],{type:'text/plain'}); }
// Each character exports as one skeleton with its parts skinned to it.
export async function toGLB(objects,characters=[]){
  const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js'); const s=new THREE.Scene(); s.name='3D Editor';
  const labels=[]; characters.forEach((c,k)=>{ const mine=objects.filter(o=>o.character===k&&o.follow!=='none'); if(!c.joints.length||!mine.length) return;
    const built=buildSkinned(mine.map(o=>({name:o.name,label:o.label,m:o.spots?{...o,C:bake(o.spots,c.joints,o.P,o.C)}:o,follow:o.follow,skin:o.skin,morph:o.morph,finish:o.finish})),c.joints,true,c.shapes), r=built.root; built.parts.forEach((p,i)=>labels.push([p.mesh,mine[i].label])); if(!objects.some(o=>o.name===c.name)) r.name=c.name; s.add(r); });
  for(const m of objects){ if(characters[m.character]?.joints.length&&m.follow!=='none') continue; let mesh;
    { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(m.P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(m.C,3)); g.setIndex(m.F); g.computeVertexNormals(); const lb=m.label&&labelAttribute(m); if(lb) g.setAttribute('label',lb); mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide})); dress(mesh.material,m.finish); }
    mesh.name=m.name; labels.push([mesh,m.label]); s.add(mesh); }
  for(const [mesh,l] of labels) await plainLabel(mesh,l);
  s.updateMatrixWorld(true); return new Blob([await new GLTFExporter().parseAsync(s,{binary:true})],{type:'model/gltf-binary'});
}
// iPhone/iPad get the share sheet (Save to Files, AirDrop); everything else downloads.
export async function deliver(blob,name){
  const f=new File([blob],name,{type:blob.type});
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){ try{ await navigator.share({files:[f]}); return 'shared'; }catch(e){ if(e.name==='AbortError') return 'cancelled'; } }
  const u=URL.createObjectURL(blob),a=document.createElement('a'); a.href=u; a.download=name; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),30000); return 'downloaded';
}
export const projectBlob=s=>new Blob([JSON.stringify({format:'3d-editor',version:3,name:s.name,active:s.active,characters:s.characters,objects:s.objects.map(m=>({...m,P:Array.from(m.P,x=>+x.toFixed(6)),C:Array.from(m.C,x=>+x.toFixed(4)),F:Array.from(m.F),...(m.D?{D:Array.from(m.D,x=>+x.toFixed(4))}:{}),...(m.skin?{skin:{P:Array.from(m.skin.P,x=>+x.toFixed(4)),j:Array.from(m.skin.j),w:Array.from(m.skin.w,x=>+x.toFixed(3))}}:{}),...(m.morph?{morph:{P:Array.from(m.morph.P,x=>+x.toFixed(4)),keys:m.morph.keys.map(k=>({id:k.id,i:Array.from(k.i),d:Array.from(k.d,x=>+x.toFixed(5))}))}}:{})})),refs:s.refs,chibi:s.chibi,view:s.view})],{type:'application/json'});
// Version 1 files and autosaves held a single mesh at the top level.
export const upgrade=p=>p.objects?p:{active:0,objects:p.F?.length?[{name:'Model',visible:true,P:p.P,C:p.C,F:p.F,joints:p.joints||[]}]:[]};
export function readProject(t){ let p; try{ p=JSON.parse(t); }catch{ p={}; } if(p.format!=='3d-editor') throw Error("That isn't a 3D Editor project."); p=upgrade(p); if(!p.objects.length) throw Error('That project is empty.');
  for(const o of p.objects){ const n=o.P.length/3; if(o.C.length!==o.P.length||!o.F.length||o.F.some(i=>!(i>=0&&i<n))) throw Error('That project file is damaged.'); o.name=String(o.name||'Object'); o.finish=cleanFinish(o.finish); if(!o.finish) delete o.finish; o.label=cleanLabel(o.label); if(!o.label) delete o.label; if(o.D&&(!Array.isArray(o.layers)||o.D.length!==n*(3+4*(o.layers.length-1))&&!tailed(o.D.length/n,o.layers.length))){ delete o.D; delete o.layers; } }   // damaged layers: fall back to the colours as seen
  // Only embedded pictures: a project file must never make the app fetch an address.
  const nums=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite); p.refs=(Array.isArray(p.refs)?p.refs:[]).filter(r=>/^data:image\/(jpeg|png|webp);/.test(r?.url)&&r.h>0&&nums(r.p,3)&&nums(r.q,4)); return toCharacters(p); }
