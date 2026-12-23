// Pop-in: shows a maths recipe's shapes appearing one by one, each springing up from
// nothing, before the finished mesh takes their place. View only: never picked or exported.
// player.js plays it.
import * as THREE from 'three';
import {dress,cleanFinish} from './finish.js';
import {growth,cleanStart} from './grow.js';

function pieceMesh(p,mat){ const at=v=>new THREE.Vector3(...v), tilt=m=>{ if(p.turn) m.rotation.set(...p.turn.map(x=>x*Math.PI/180)); return m; };
  const capsule=(a,b,r)=>{ const A=at(a),B=at(b),len=A.distanceTo(B), g=new THREE.CapsuleGeometry(r,len,6,16), m=new THREE.Mesh(g,mat);
    m.position.copy(A).add(B).multiplyScalar(.5); if(len>1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize()); return m; };
  if(p.kind==='sphere'){ const m=new THREE.Mesh(new THREE.SphereGeometry(p.r,24,16),mat); m.position.copy(at(p.at)); return m; }
  if(p.kind==='ellipsoid'){ const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),mat); m.scale.set(...p.size); m.position.copy(at(p.at)); return tilt(m); }
  if(p.kind==='capsule') return capsule(p.from,p.to,((p.r)+(p.r2??p.r))/2);
  if(p.kind==='box'){ const m=new THREE.Mesh(new THREE.BoxGeometry(p.size[0]*2,p.size[1]*2,p.size[2]*2),mat); m.position.copy(at(p.at)); return tilt(m); }
  if(p.kind==='tube'){ const g=new THREE.Group(), R=Array.isArray(p.r)?p.r:p.points.map(()=>p.r); for(let i=1;i<p.points.length;i++) g.add(capsule(p.points[i-1],p.points[i],(R[i-1]+R[i])/2)); return g; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p.P,3)); g.setIndex(p.F); g.computeVertexNormals(); return new THREE.Mesh(g,mat); }

// was: what the objects were like when built, to tell if they have been worked on since (objects.js).
// draft: the recipe with changes from Maths mode that aren't built yet.
// What a project keeps so a character's pop-in can be played again: the recipe as text, and
// where the build put it (fit), and where its pop-in starts from. Anything else in a file is dropped.
export const cleanPop=p=>p&&typeof p.json==='string'&&Array.isArray(p.c)&&p.c.length===3&&p.c.every(Number.isFinite)&&Number.isFinite(p.k)&&p.k>0?{json:p.json,c:[...p.c],k:p.k,start:cleanStart(p.start),...(typeof p.was==='string'?{was:p.was}:{}),...(typeof p.draft==='string'?{draft:p.draft}:{})}:null;

// One clip that can draw itself at any moment, so playing, scrubbing and (later) filming all
// use the same code. at(t,L) depends on nothing but t and the length L, both in seconds.
// The shapes appear in the recipe's order, each swelling from its middle, or grow like branches
// (grow.js), each out of the spot on the shape before it. Then `mix` goes 0 to 1 while the finished model fades in.
// fit: {c,k} from IO.fitOf, so the pieces land exactly where the built objects are.
const POP=.32;                                                  // seconds one shape takes to spring up
const spring=t=>t<=0?0:t>=1?1:1-Math.cos(t*Math.PI*2.6)*Math.exp(-t*5.5);   // past full size, then settles
// spots: leave time after the fade for painted spots to grow (spots.js). spotsAt says how far they are.
export function createPopIn(scene,pieces,fit,start='original',spots=false){
  const G=growth(pieces,start), N=pieces.length, order=G?G.order:pieces.map((p,i)=>i);
  const root=new THREE.Group(); root.scale.setScalar(fit.k); root.position.copy(fit.c).multiplyScalar(-fit.k); scene.add(root);
  const mats=new Map(), items=pieces.map((p,i)=>{ const key=JSON.stringify([p.color,p.finish]); if(!mats.has(key)){ const m=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...p.color)}); dress(m,cleanFinish(p.finish),{rough:.7}); mats.set(key,m); }
    const m=pieceMesh(p,mats.get(key)), wrap=new THREE.Group(), c=G?new THREE.Vector3(...G.bud[i]):new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3());
    wrap.position.copy(c); m.position.sub(c); wrap.add(m); root.add(wrap); return wrap; });
  root.updateMatrixWorld(true); const box=new THREE.Box3().setFromObject(root), n=N, home=new THREE.Vector3();
  const plan=L=>{ const grow=Math.min(G?.8:POP,L*.2), blend=Math.min(.6,L*.16), tail=spots?Math.min(1.5,L*.3):0, end=L-blend-tail-Math.min(.5,L*.12); return {grow,blend,tail,end,gap:(end-grow)/Math.max(1,N)}; };
  const from=(i,p)=>G?G.at[i]*(p.end-p.grow):i*p.gap, up=(k,p)=>from(order[k],p)+p.grow, size=new Float64Array(N);   // from: when shape i starts. up: when the k-th to appear is full
  const center=p=>p.at||(p.points?p.points[0]:p.root||p.from);
  return {n,box,roots:G?G.from.flatMap((v,i)=>v<0?[G.bud[i]]:[]):[center(pieces[0])],
    spotsAt(t,L){ const p=plan(L), a=p.end+p.blend*.5; return Math.min(1,Math.max(0,(t-a)/(p.blend*.5+p.tail||1))); },
    at(t,L){ const p=plan(L); for(const i of order){ const w=items[i], s=size[i]=spring((t-from(i,p))/p.grow); w.visible=s>1e-4; if(!w.visible) continue; w.scale.setScalar(s);
        // It rides on the shape it grew from while that one is still springing, so nothing hangs in the air.
        const a=G?G.from[i]:-1; if(a>=0) w.position.fromArray(G.bud[i]).sub(home.fromArray(G.bud[a])).multiplyScalar(size[a]).add(items[a].position); }
      return Math.min(1,Math.max(0,(t-p.end)/p.blend)); },
    // How many shapes are fully up at t, and when the k-th one is.
    count(t,L){ const p=plan(L); let a=0,b=N; while(a<b){ const m=(a+b)>>1; if(up(m,p)<=t+1e-6) a=m+1; else b=m; } return a; },
    timeOf(k,L){ return k<1?0:k>N?L:up(k-1,plan(L)); },
    show(v){ root.visible=v; },
    dispose(){ scene.remove(root); root.traverse(o=>o.geometry?.dispose()); for(const m of mats.values()) m.dispose(); }}; }
