// Pop-in: shows a maths recipe's shapes appearing one by one, each springing up from
// nothing, before the finished mesh takes their place. View only: never picked or exported.
// player.js plays it.
import * as THREE from 'three';
import {dress,cleanFinish} from './finish.js';

function pieceMesh(p,mat){ const at=v=>new THREE.Vector3(...v);
  const capsule=(a,b,r)=>{ const A=at(a),B=at(b),len=A.distanceTo(B), g=new THREE.CapsuleGeometry(r,len,6,16), m=new THREE.Mesh(g,mat);
    m.position.copy(A).add(B).multiplyScalar(.5); if(len>1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()); return m; };
  if(p.kind==='sphere'){ const m=new THREE.Mesh(new THREE.SphereGeometry(p.r,24,16),mat); m.position.copy(at(p.at)); return m; }
  if(p.kind==='ellipsoid'){ const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),mat); m.scale.set(...p.size); m.position.copy(at(p.at)); return m; }
  if(p.kind==='capsule') return capsule(p.from,p.to,((p.r)+(p.r2??p.r))/2);
  if(p.kind==='box'){ const m=new THREE.Mesh(new THREE.BoxGeometry(p.size[0]*2,p.size[1]*2,p.size[2]*2),mat); m.position.copy(at(p.at)); return m; }
  if(p.kind==='tube'){ const g=new THREE.Group(), R=Array.isArray(p.r)?p.r:p.points.map(()=>p.r); for(let i=1;i<p.points.length;i++) g.add(capsule(p.points[i-1],p.points[i],(R[i-1]+R[i])/2)); return g; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p.P,3)); g.setIndex(p.F); g.computeVertexNormals(); return new THREE.Mesh(g,mat); }

// What a project keeps so a character's pop-in can be played again: the recipe as text, and
// where the build put it (fit). Anything else in a file is dropped.
export const cleanPop=p=>p&&typeof p.json==='string'&&Array.isArray(p.c)&&p.c.length===3&&p.c.every(Number.isFinite)&&Number.isFinite(p.k)&&p.k>0?{json:p.json,c:[...p.c],k:p.k}:null;

// One clip that can draw itself at any moment, so playing, scrubbing and (later) filming all
// use the same code. at(t,L) depends on nothing but t and the length L, both in seconds.
// The shapes appear one after another, then `mix` goes 0 to 1 while the finished model fades in.
// fit: {c,k} from IO.fitOf, so the pieces land exactly where the built objects are.
const POP=.32;                                                  // seconds one shape takes to spring up
const spring=t=>t<=0?0:t>=1?1:1-Math.cos(t*Math.PI*2.6)*Math.exp(-t*5.5);   // past full size, then settles
export function createPopIn(scene,pieces,fit){
  const root=new THREE.Group(); root.scale.setScalar(fit.k); root.position.copy(fit.c).multiplyScalar(-fit.k); scene.add(root);
  const mats=new Map(), items=pieces.map(p=>{ const key=JSON.stringify([p.color,p.finish]); if(!mats.has(key)){ const m=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...p.color)}); dress(m,cleanFinish(p.finish),{rough:.7}); mats.set(key,m); }
    const m=pieceMesh(p,mats.get(key)), wrap=new THREE.Group(), c=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    wrap.position.copy(c); m.position.sub(c); wrap.add(m); root.add(wrap); return wrap; });
  root.updateMatrixWorld(true); const box=new THREE.Box3().setFromObject(root), n=items.length;
  const plan=L=>{ const grow=Math.min(POP,L*.2), blend=Math.min(.6,L*.16), end=L-blend-Math.min(.5,L*.12); return {grow,blend,end,gap:(end-grow)/Math.max(1,n)}; };
  return {n,box,
    at(t,L){ const {grow,blend,end,gap}=plan(L); items.forEach((w,i)=>{ const s=spring((t-i*gap)/grow); w.visible=s>1e-4; if(w.visible) w.scale.setScalar(s); }); return Math.min(1,Math.max(0,(t-end)/blend)); },
    // How many shapes are fully up at t, and when the k-th one is.
    count(t,L){ const {grow,gap}=plan(L); return Math.min(n,Math.max(0,Math.floor((t-grow)/gap+1e-6)+1)); },
    timeOf(k,L){ const {grow,gap}=plan(L); return k<1?0:k>n?L:(k-1)*gap+grow; },
    show(v){ root.visible=v; },
    dispose(){ scene.remove(root); root.traverse(o=>o.geometry?.dispose()); for(const m of mats.values()) m.dispose(); }}; }
