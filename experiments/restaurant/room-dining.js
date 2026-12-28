// The dressed tables and chairs of the rest of the restaurant, one instanced mesh per material.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {COLOUR,TABLE} from './layout.js';
import {canvas,texture,warm,rng} from './room-kit.js';
import {drapedTable} from './draped-table.js';
import {chairGeometry} from './chairs.js';
// x, z, how far the ring of chairs is turned (degrees), chairs
export const TABLES=[[-4.06,-6.37,77,3],[-1.3,-6.3,36,4],[1.47,-5.98,-20,4],[3.89,-6.16,24,3],[.14,-3.44,30,4],[-4.1,-2.95,70,3],[3.48,-3.35,-90,3],[-4.1,.75,50,4],[3.59,.68,45,4]];     // after moving one, app.furniture() or shot.mjs --check says if a chair stands in something
// Every chair round those tables: where it stands, which way it faces, which table it belongs to.
export function chairPlaces(tables=TABLES){ const r=rng(5), out=[]; tables.forEach(()=>r()); tables.forEach(([x,z,t,n],table)=>{ for(let i=0;i<n;i++){ const a=t*Math.PI/180+i/n*Math.PI*2+(r()-.5)*.12, d=1.1+r()*.12; out.push({x:x+Math.sin(a)*d,z:z+Math.cos(a)*d,turn:a+Math.PI+(r()-.5)*.22,table}); } }); return out; }
const cloth=()=>texture(canvas(256,256,(x,w,h)=>{ x.fillStyle='#fff'; x.fillRect(0,0,w,h); for(let i=0;i<w;i+=2){ x.fillStyle=`rgba(0,0,0,${.03+.05*((i*37%11)/11)})`; x.fillRect(i,0,1,h); x.fillRect(0,i,w,1); } }),{repeat:true});
export function dining(){ const group=new THREE.Group(), r=rng(5), m=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0), weave=cloth();
  const inst=(g,mat,list,name)=>{ const i=new THREE.InstancedMesh(g,mat,list.length); list.forEach((a,k)=>i.setMatrixAt(k,a)); i.name=name; i.receiveShadow=true; i.computeBoundingSphere(); group.add(i); return i; };
  const place=(x,y,z,t)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),q.setFromAxisAngle(up,t).clone(),new THREE.Vector3(1,1,1));
  const tops=TABLES.map(([x,z])=>place(x,0,z,r()*6.28));
  const chairs=chairPlaces().map(c=>place(c.x,0,c.z,c.turn));
  const D=THREE.DoubleSide, t=drapedTable(4), rows=(g,use)=>{ const w=g.attributes.uv.count/(g===t.cloth?9:3), I=[]; for(let j=1;j<use.length;j++) for(let i=0;i<w-1;i++){ const a=use[j-1]*w+i,c=use[j]*w+i; if(use[j-1]||g!==t.cloth) I.push(a,a+1,c); I.push(a+1,c+1,c); } g.setIndex(I); return g; },   // far away, fewer rows do
    std=o=>warm(new THREE.MeshStandardMaterial(o),.7);
  inst(rows(t.cloth,[0,2,4,5,7,8]),std({color:COLOUR.cloth,map:weave,roughness:.85,side:D}),tops,'tables-cloth'); inst(rows(t.skirt,[0,2]),std({color:COLOUR.skirt,map:weave,roughness:.9,side:D}),tops,'tables-skirt');
  // on each table: the turntable, folded napkins, a sauce jar and a pair of shakers
  const paint=(g,c)=>{ g=g.index?g.toNonIndexed():g; const n=g.attributes.position.count,k=new THREE.Color(c),a=new Float32Array(n*3); for(let i=0;i<n;i++) k.toArray(a,i*3); g.setAttribute('color',new THREE.BufferAttribute(a,3)); return g; }, y=TABLE.cloth, set=[paint(new THREE.CylinderGeometry(.315,.31,.024,24,1).translate(0,TABLE.cloth+.018,0),'#6b4a26')];
  const pot=(p,c,x,z,h=y+.03,n=6)=>set.push(paint(new THREE.LatheGeometry(p.map(([a,b])=>new THREE.Vector2(a,b)),n).translate(x,h,z),c));
  pot([[.02,0],[.034,.02],[.036,.06],[.02,.085],[.02,.1],[.001,.108]],'#2c1410',.05,.04); pot([[.016,0],[.018,.05],[.012,.062],[.001,.066]],'#d8d2c8',-.05,.05); pot([[.016,0],[.018,.05],[.012,.062],[.001,.066]],'#7a2a20',-.02,-.06);
  for(let i=0;i<4;i++){ const a=i*Math.PI/2+.5; pot([[.05,0],[.092,.014],[.001,.012]],'#cfc8bd',Math.sin(a)*.58,Math.cos(a)*.58,y,8); const P=[],F=8,fan=(k,q)=>{ const t=(k/F-.5)*2.5; P.push(Math.sin(t)*q,Math.cos(t)*q*1.05,(k%2?.009:-.009)*q/.1); }; for(let k=0;k<F;k++) for(const [e,l] of [[k,.018],[k+1,.018],[k+1,.105],[k,.018],[k+1,.105],[k,.105]]) fan(e,l);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(F*12),2)); g.computeVertexNormals(); g.rotateY(a); g.translate(Math.sin(a)*.58,y+.008,Math.cos(a)*.58); set.push(paint(g,'#d9d2c8')); pot([[.026,0],[.026,.026]],'#8a6428',Math.sin(a)*.58,Math.cos(a)*.58,y+.01); }
  inst(mergeGeometries(set),std({vertexColors:true,roughness:.35,side:D}),tops,'tables-ware');
  for(const {geometry,material} of chairGeometry({simple:true})){ const c=material.clone(); c.bumpMap=null; inst(geometry,warm(c,.75),chairs,'chairs-'+material.name.slice(6)); }
  return {group,chairs:chairs.length}; }
