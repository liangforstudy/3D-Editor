// Pop-in: shows a maths recipe's shapes appearing one by one, each springing up from
// nothing, before the finished mesh takes their place. View only: never picked, saved or
// exported. Tapping the model skips to the end.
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

// fit: {c,k} from IO.fitOf, so the pieces land exactly where the built objects will.
export function popIn(scene,pieces,fit,{total=2600}={}){
  const root=new THREE.Group(); root.scale.setScalar(fit.k); root.position.copy(fit.c).multiplyScalar(-fit.k); scene.add(root);
  const mats=new Map(), items=pieces.map(p=>{ const key=JSON.stringify([p.color,p.finish]); if(!mats.has(key)){ const m=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...p.color)}); dress(m,cleanFinish(p.finish),{rough:.7}); mats.set(key,m); }
    const m=pieceMesh(p,mats.get(key)), wrap=new THREE.Group(), c=new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    wrap.position.copy(c); m.position.sub(c); wrap.add(m); wrap.scale.setScalar(1e-4); root.add(wrap); return wrap; });
  const gap=Math.min(160,total/Math.max(1,items.length)), grow=320, t0=performance.now(); let done=false, skipped=false, raf=0;
  // springs past full size, then settles
  const ease=t=>t<=0?0:t>=1?1:1-Math.cos(t*Math.PI*2.6)*Math.exp(-t*5.5);
  return new Promise(ok=>{ const end=()=>{ if(done) return; done=true; cancelAnimationFrame(raf); scene.remove(root); root.traverse(o=>o.geometry?.dispose()); for(const m of mats.values()) m.dispose(); ok(skipped); };
    const tick=()=>{ const t=performance.now()-t0; items.forEach((w,i)=>w.scale.setScalar(Math.max(1e-4,ease((t-i*gap)/grow)))); if(t>items.length*gap+grow+250) end(); else raf=requestAnimationFrame(tick); };
    tick(); popIn.skip=()=>{ skipped=true; end(); }; });
}
popIn.skip=()=>{};
