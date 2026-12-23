// Surface finish: how see-through, shiny and metallic an object is.
// An object's `finish` is {opacity,shine,metal}, each 0-1, or missing for the plain matte skin.
// Finishes are never modified in place: undo steps and saved lists share them.
// Glass is a plain blend, not refraction (that would draw the scene twice, too slow on a phone).
// Highlights and edges stay strong however clear it is, or it would read as faded plastic.
import * as THREE from 'three';
export const PLAIN={opacity:1,shine:.35,metal:.05}, MIN_OPACITY=.05;
export const PRESETS={Matte:null,Glass:{opacity:.25,shine:.95,metal:0},Brass:{opacity:1,shine:.68,metal:.9},Glossy:{opacity:1,shine:.8,metal:.05}};
const KEYS=['opacity','shine','metal'];
// Anything -> a valid finish, or null when it is the plain one.
export function cleanFinish(f){ if(!f||typeof f!=='object') return null; const o={}; for(const k of KEYS) o[k]=typeof f[k]==='number'&&Number.isFinite(f[k])?Math.min(1,Math.max(k==='opacity'?MIN_OPACITY:0,f[k])):PLAIN[k];
  return KEYS.every(k=>Math.abs(o[k]-PLAIN[k])<1e-4)?null:o; }
export const seeThrough=f=>!!f&&f.opacity<.999;

// A small photo studio for shiny things to reflect: dark room, bright panels. Drawn once.
let studio=null, gl=null;
export function setRenderer(r){ gl=r; }
function env(){ if(studio||!gl) return studio; const s=new THREE.Scene(), box=(w,h,d,x,y,z,c)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c,c,c),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:'varying float h; void main(){ h=normalize(position).y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying float h; void main(){ gl_FragColor=vec4(vec3(mix(.1,.55,smoothstep(-.5,.9,h))),1.); }'})));
  box(5,8,.1,-8,5,7,5); box(3,8,.1,9,3,5,3.5); box(9,4,.1,0,11,1,4); box(4,9,.1,7,4,-9,3); box(4,9,.1,-8,4,-8,3);
  const p=new THREE.PMREMGenerator(gl); studio=p.fromScene(s,.03).texture; p.dispose(); s.traverse(o=>{ o.geometry?.dispose(); o.material?.dispose(); }); return studio; }

// Added to every surface material once. It does nothing while the material is solid: three.js
// defines OPAQUE then. chain() lets the chibi twin add its own shader change on top.
const GLASS=`#ifndef OPAQUE
{ float rim=pow(1.-min(1.,abs(dot(normalize(vViewPosition),normal))),2.5), hi=dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.2126,.7152,.0722));
diffuseColor.a=clamp(diffuseColor.a+(1.-diffuseColor.a)*(rim*.45+min(.85,hi*1.1)),0.,1.); }
#endif
#include <opaque_fragment>`;
const added=new WeakMap();
export function chain(m,key,fn){ const before=m.onBeforeCompile, keys=added.get(m)||[]; if(keys.includes(key)) return; keys.push(key); added.set(m,keys);
  m.onBeforeCompile=(s,r)=>{ before.call(m,s,r); fn(s,r); }; m.customProgramCacheKey=()=>keys.join(); m.needsUpdate=true; }
const ready=m=>chain(m,'glass',s=>{ s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',GLASS); });

// Put a finish on a material. rough: how matte the plain look is here. solid: ignore opacity.
export function dress(m,f,{rough=.65,solid=false}={}){ ready(m); const q=f||PLAIN, clear=seeThrough(f)&&!solid;
  m.roughness=f?Math.max(.04,1-q.shine):rough; m.metalness=q.metal; m.opacity=clear?q.opacity:1; m.name=f?'Surface':'';
  if(m.transparent!==clear){ m.transparent=clear; m.depthWrite=!clear; m.forceSinglePass=!clear; m.needsUpdate=true; }      // two passes: the far wall, then the near one
  // Reflections come in gently with shine or metal, so a small change never jumps.
  const k=f?Math.min(1,Math.max(0,(q.shine-PLAIN.shine)/.3,(q.metal-PLAIN.metal)/.3)):0, e=k>0?env():null; if(m.envMap!==e){ m.envMap=e; m.needsUpdate=true; } m.envMapIntensity=k; }
// A finish read back from an imported file: only see-through materials and our own.
export function finishOf(m){ if(!m) return null; const clear=m.transparent&&m.opacity<.999; if(!clear&&m.name!=='Surface') return null; const pbr=m.isMeshStandardMaterial; return cleanFinish({opacity:clear?m.opacity:1,...(pbr?{shine:1-m.roughness,metal:m.metalness}:{})}); }
