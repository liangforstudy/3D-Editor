// Mesh engine: half-edge triangles, BVH, undo, dynamic topology and brushes.
// Ported from sculpt-phase3g.html. Changes there: vertex colours, three r170 upload
// ranges, stroke functions instead of its own pointer listeners (see main.js), and
// whole-mesh snapshots for modelling. Read docs in the section headers before editing.
import * as THREE from 'three';
import {TAIL,strideOf,tailed,showing} from './label.js';
export function createEngine({scene,camera,onChange,tag=()=>null,beforeUndo=()=>{},afterUndo=()=>{},onPush=()=>{}}){
let stroking=false, dabCount=0;
/* =====================================================================
   2. GEOMETRY BUFFERS (pre-allocated; GPU buffers get the full capacity)
   ===================================================================== */
const MAX_V = 300000, MAX_F = 600000;
const pos   = new Float32Array(MAX_V*3);
const nrm   = new Float32Array(MAX_V*3);
const idx   = new Uint32Array(MAX_F*3);
const faceN = new Float32Array(MAX_F*3);
const alive = new Uint8Array(MAX_F);        // dead faces are degenerate (0,0,0) and skipped
const col   = new Float32Array(MAX_V*3);      // vertex paint, linear RGB
const BASE  = new THREE.Color(0xc9b8a6), WHITE=new THREE.Color(1,1,1);
/* Paint layers. Every vertex holds a bundle of PK numbers: the Base layer's RGB, then RGBA
   for each layer above it (A = how much of that layer shows there). `col` is what is drawn:
   the visible layers stacked, each faded by its opacity. Anything that moves or blends paint
   (strokes, splits, collapses, undo, modelling) works on the bundle, then calls compose.
   A hidden Base shows the plain clay colour. Layer settings travel with snapshots.
   An object with a printed label has TL more numbers at the end of each bundle (label.js). */
const MAX_LAYERS=8;
let layers=[{name:'Base',visible:true,opacity:1}], activeL=0, PK=3, TL=0, lab=null, pd=new Float32Array(MAX_V*3);
function needPd(n){ if(n*PK<=pd.length) return; const b=new Float32Array(Math.min(MAX_V,Math.max(n,pd.length/PK*1.5|0))*PK); b.set(pd); pd=b; }
function compose(v){ const o=v*PK; let r,g,b; if(layers[0].visible){ r=pd[o]; g=pd[o+1]; b=pd[o+2]; } else { r=BASE.r; g=BASE.g; b=BASE.b; }
  for(let i=1;i<layers.length;i++){ const L=layers[i]; if(!L.visible) continue; const q=o+4*i-1, a=pd[q+3]*L.opacity; if(a>0){ r+=(pd[q]-r)*a; g+=(pd[q+1]-g)*a; b+=(pd[q+2]-b)*a; } }
  col[v*3]=r; col[v*3+1]=g; col[v*3+2]=b; if(TL){ lab[v*3]=pd[o+PK-3]; lab[v*3+1]=pd[o+PK-2]; lab[v*3+2]=showing(pd,o,PK,layers); } }
// Paint of new vertex m, between a and b (t = share of b). Layer colours are weighted by
// how much each side shows, so a stroke edge never fades through black.
function mixPaint(m,a,b,t){ needPd(Math.max(m,a,b)+1); const A=a*PK,B=b*PK,M=m*PK;
  for(let k=0;k<3;k++) pd[M+k]=pd[A+k]+(pd[B+k]-pd[A+k])*t;
  for(let i=1;i<layers.length;i++){ const o=4*i-1, aa=pd[A+o+3]*(1-t), ab=pd[B+o+3]*t, s=aa+ab;
    for(let k=0;k<3;k++) pd[M+o+k]=s>1e-6?(pd[A+o+k]*aa+pd[B+o+k]*ab)/s:pd[A+o+k]; pd[M+o+3]=s; }
  for(let k=PK-TL;k<PK;k++) pd[M+k]=pd[A+k]+(pd[B+k]-pd[A+k])*t;
  compose(m); }
function baseColor(from,to){ needPd(to); for(let v=from;v<to;v++){ const o=v*PK; pd[o]=BASE.r; pd[o+1]=BASE.g; pd[o+2]=BASE.b; for(let k=3;k<PK;k++) pd[o+k]=0; compose(v); } }
// Paint one vertex on the active layer: blend toward colour c by w, or erase by w.
function paintVert(v,c,w,erase){ const o=v*PK;
  if(activeL===0){ const has=TL&&(pd[o+PK-3]||pd[o+PK-2]), t=erase?has?WHITE:BASE:c; if(has) pd[o+PK-1]+=((erase?1:0)-pd[o+PK-1])*w; pd[o]+=(t.r-pd[o])*w; pd[o+1]+=(t.g-pd[o+1])*w; pd[o+2]+=(t.b-pd[o+2])*w; }
  else { const q=o+4*activeL-1, a=pd[q+3];
    if(erase) pd[q+3]=a*(1-w);
    else { const k=a<1e-3?1:w; pd[q]+=(c.r-pd[q])*k; pd[q+1]+=(c.g-pd[q+1])*k; pd[q+2]+=(c.b-pd[q+2])*k; pd[q+3]=a+(1-a)*w; } }
  compose(v); }
let nV = 0, nF = 0;

function buildIcosphere(level, radius){
  const t=(1+Math.sqrt(5))/2, v=[];
  const add=(x,y,z)=>{const l=Math.sqrt(x*x+y*y+z*z);v.push(x/l,y/l,z/l);return v.length/3-1;};
  [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]]
    .forEach(p=>add(...p));
  let F=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,
         3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];
  for(let l=0;l<level;l++){
    const cache=new Map(), NF=[];
    const mid=(a,b)=>{const k=a<b?a*1e6+b:b*1e6+a;let m=cache.get(k);
      if(m===undefined){m=add(v[a*3]+v[b*3],v[a*3+1]+v[b*3+1],v[a*3+2]+v[b*3+2]);cache.set(k,m);}return m;};
    for(let i=0;i<F.length;i+=3){
      const a=F[i],b=F[i+1],c=F[i+2],ab=mid(a,b),bc=mid(b,c),ca=mid(c,a);
      NF.push(a,ab,ca, b,bc,ab, c,ca,bc, ab,bc,ca);
    }
    F=NF;
  }
  nV=v.length/3; nF=F.length/3;
  for(let i=0;i<v.length;i++) pos[i]=v[i]*radius;
  idx.set(F); alive.fill(1,0,nF);
}
// open test mesh: n x n quad grid in the XY plane, facing +Z (towards the camera)
function buildPlane(n, size){
  const v=n+1; nV=v*v; nF=n*n*2;
  for(let j=0;j<v;j++) for(let i=0;i<v;i++){ const k=(j*v+i)*3; pos[k]=(i/n-0.5)*size; pos[k+1]=(j/n-0.5)*size; pos[k+2]=0; }
  let f=0;
  for(let j=0;j<n;j++) for(let i=0;i<n;i++){ const a=j*v+i, b=a+1, c=a+v+1, d=a+v;
    idx[f++]=a; idx[f++]=b; idx[f++]=c; idx[f++]=a; idx[f++]=c; idx[f++]=d; }
  alive.fill(1,0,nF);
}
buildIcosphere(5, 1); baseColor(0,nV);

/* =====================================================================
   3. HALF-EDGE STRUCTURE (implicit for triangles) + directed-edge map
   Half-edge h = 3*f + k runs from idx[h] to idx[nxt(h)].
   twin[] is kept in sync through edgeMap (directed edge a->b => h), which
   makes local edits (split/collapse) a matter of rewriting faces.
   ===================================================================== */
const twin = new Int32Array(MAX_F*3);
const vHe  = new Int32Array(MAX_V);
const nxt = h => h - h%3 + (h+1)%3;
const prv = h => h - h%3 + (h+2)%3;
const rot = h => twin[prv(h)];              // next outgoing half-edge around idx[h]
// Open meshes: rot() hits -1 at a boundary, so ring walks start from the first
// outgoing half-edge (walking backwards until the boundary). A forward walk from
// there then covers every face; the last face adds one extra neighbour.
function startHe(v){
  const s=vHe[v]; if(s<0) return -1; let h=s;
  for(;;){ const t=twin[h]; if(t<0) return h; const p=nxt(t); if(p===s) return s; h=p; }
}
const isBoundary=v=>{ const s=startHe(v); return s>=0&&twin[s]<0; };
// one-ring neighbours into a shared buffer (no closures, no garbage); returns count
const nbrBuf=new Int32Array(256);
function nbrs(v){
  const s=startHe(v); if(s<0) return 0; let h=s, last=s, n=0;
  do{ if(n<255) nbrBuf[n++]=idx[nxt(h)]; last=h; h=rot(h); }while(h>=0&&h!==s);
  if(h<0&&n<256) nbrBuf[n++]=idx[prv(last)];
  return n;
}
const edgeMap = new Map();
const ek = (a,b) => a*MAX_V+b;

function removeKeys(f){
  for(let k=0;k<3;k++){ const h=f*3+k, key=ek(idx[h],idx[nxt(h)]);
    if(edgeMap.get(key)===h) edgeMap.delete(key);
    const t=twin[h]; if(t>=0&&twin[t]===h) twin[t]=-1; twin[h]=-1; }
}
function addKeys(f){
  for(let k=0;k<3;k++){ const h=f*3+k, a=idx[h], b=idx[nxt(h)];
    edgeMap.set(ek(a,b),h);
    const t=edgeMap.get(ek(b,a));
    if(t!==undefined){ twin[h]=t; twin[t]=h; } else twin[h]=-1;
    vHe[a]=h; }
}

/* =====================================================================
   4. NORMALS (localized)
   ===================================================================== */
function computeFaceNormal(f){
  const a=idx[f*3]*3,b=idx[f*3+1]*3,c=idx[f*3+2]*3;
  const ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2];
  const vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
  faceN[f*3]=uy*vz-uz*vy; faceN[f*3+1]=uz*vx-ux*vz; faceN[f*3+2]=ux*vy-uy*vx;
}
function computeVertexNormal(v){
  const s=startHe(v); if(s<0) return;
  let x=0,y=0,z=0, h=s;
  do{ const f=(h/3|0)*3; x+=faceN[f];y+=faceN[f+1];z+=faceN[f+2]; h=rot(h); }while(h>=0&&h!==s);
  const l=Math.sqrt(x*x+y*y+z*z)||1; nrm[v*3]=x/l; nrm[v*3+1]=y/l; nrm[v*3+2]=z/l;
}

const faceStamp=new Uint32Array(MAX_F), vertStamp=new Uint32Array(MAX_V);
const touchedF=new Int32Array(MAX_F), touchedV=new Int32Array(MAX_V);
let stamp=1;
// the single vertex-change path: faces around the given verts, their normals,
// BVH refit and GPU dirty ranges
function updateLocal(list, count){
  stamp++; let nf=0, nv=0;
  for(let i=0;i<count;i++){ const s=startHe(list[i]); if(s<0) continue; let h=s;
    do{ const f=h/3|0; if(faceStamp[f]!==stamp){faceStamp[f]=stamp;touchedF[nf++]=f;} h=rot(h); }while(h>=0&&h!==s); }
  for(let i=0;i<nf;i++){ const f=touchedF[i]; computeFaceNormal(f);
    for(let k=0;k<3;k++){const v=idx[f*3+k]; if(vertStamp[v]!==stamp){vertStamp[v]=stamp;touchedV[nv++]=v;}}}
  for(let i=0;i<nv;i++) computeVertexNormal(touchedV[i]);
  bvhRefit(touchedF,nf);
  markDirty(touchedV,nv);
}

/* =====================================================================
   5. BVH over alive triangles (flat arrays, midpoint split, local refit)
   Faces created mid-stroke go to `pending` (brute-force tested) until the
   next rebuild; reused dead slots stay in their old leaf and get refit.
   ===================================================================== */
const LEAF=8, NODE_CAP=Math.ceil(MAX_F/(LEAF/2))*2+8;
const bmin=new Float32Array(NODE_CAP*3), bmax=new Float32Array(NODE_CAP*3);
const nLeft=new Int32Array(NODE_CAP), nStart=new Int32Array(NODE_CAP), nCount=new Int32Array(NODE_CAP);
const nParent=new Int32Array(NODE_CAP), nodeStamp=new Uint32Array(NODE_CAP);
const triOrder=new Int32Array(MAX_F), triLeaf=new Int32Array(MAX_F), cen=new Float32Array(MAX_F*3);
let nodeCount=0, pending=[];
const bstack=[];
function leafBounds(n){
  const o=n*3; bmin[o]=bmin[o+1]=bmin[o+2]=Infinity; bmax[o]=bmax[o+1]=bmax[o+2]=-Infinity;
  for(let i=nStart[n],e=i+nCount[n];i<e;i++){ const f=triOrder[i]; if(!alive[f]) continue;
    for(let k=0;k<3;k++){const v=idx[f*3+k]*3;
      for(let a=0;a<3;a++){const p=pos[v+a]; if(p<bmin[o+a])bmin[o+a]=p; if(p>bmax[o+a])bmax[o+a]=p;}}}
}
function bvhBuild(){
  let na=0; triLeaf.fill(-1,0,nF);
  for(let f=0;f<nF;f++){ if(!alive[f]) continue; triOrder[na++]=f;
    for(let a=0;a<3;a++) cen[f*3+a]=(pos[idx[f*3]*3+a]+pos[idx[f*3+1]*3+a]+pos[idx[f*3+2]*3+a])/3; }
  pending=[];
  nodeCount=1; nStart[0]=0; nCount[0]=na; nParent[0]=-1;
  bstack.length=0; bstack.push(0);
  while(bstack.length){
    const n=bstack.pop(); leafBounds(n);
    const s=nStart[n], c=nCount[n];
    if(c<=LEAF){ nLeft[n]=-1; for(let i=s;i<s+c;i++) triLeaf[triOrder[i]]=n; continue; }
    let lo0=Infinity,lo1=Infinity,lo2=Infinity,hi0=-Infinity,hi1=-Infinity,hi2=-Infinity;
    for(let i=s;i<s+c;i++){const f=triOrder[i]*3;
      if(cen[f]<lo0)lo0=cen[f]; if(cen[f]>hi0)hi0=cen[f];
      if(cen[f+1]<lo1)lo1=cen[f+1]; if(cen[f+1]>hi1)hi1=cen[f+1];
      if(cen[f+2]<lo2)lo2=cen[f+2]; if(cen[f+2]>hi2)hi2=cen[f+2];}
    const e0=hi0-lo0,e1=hi1-lo1,e2=hi2-lo2; const ax=e0>e1?(e0>e2?0:2):(e1>e2?1:2);
    const mid=(ax===0?lo0+e0/2:ax===1?lo1+e1/2:lo2+e2/2);
    let i=s, j=s+c-1;
    while(i<=j){ if(cen[triOrder[i]*3+ax]<mid) i++; else { const t=triOrder[i];triOrder[i]=triOrder[j];triOrder[j]=t; j--; } }
    let split=i; if(split===s||split===s+c) split=s+(c>>1);
    const l=nodeCount; nodeCount+=2; nLeft[n]=l;
    nStart[l]=s; nCount[l]=split-s; nParent[l]=n;
    nStart[l+1]=split; nCount[l+1]=s+c-split; nParent[l+1]=n;
    bstack.push(l,l+1);
  }
}
let refitStamp=1;
const dirtyLeaves=new Int32Array(NODE_CAP);
function bvhRefit(faces,count){
  refitStamp++; let nd=0;
  for(let i=0;i<count;i++){const n=triLeaf[faces[i]]; if(n<0) continue; if(nodeStamp[n]!==refitStamp){nodeStamp[n]=refitStamp;dirtyLeaves[nd++]=n;}}
  for(let i=0;i<nd;i++){
    leafBounds(dirtyLeaves[i]);
    let p=nParent[dirtyLeaves[i]];
    while(p>=0){
      const a=nLeft[p]*3, b=a+3, o=p*3;
      for(let k=0;k<3;k++){ bmin[o+k]=Math.min(bmin[a+k],bmin[b+k]); bmax[o+k]=Math.max(bmax[a+k],bmax[b+k]); }
      p=nParent[p];
    }
  }
}

/* =====================================================================
   6. RAYCAST + RADIAL QUERIES
   ===================================================================== */
const ray=new THREE.Raycaster(), ndc=new THREE.Vector2();
const hit={t:0,face:-1,point:new THREE.Vector3(),normal:new THREE.Vector3()};
const tstack=new Int32Array(256);
function rayTri(f,o,d){
  const a=idx[f*3]*3,b=idx[f*3+1]*3,c=idx[f*3+2]*3;
  const e1x=pos[b]-pos[a],e1y=pos[b+1]-pos[a+1],e1z=pos[b+2]-pos[a+2];
  const e2x=pos[c]-pos[a],e2y=pos[c+1]-pos[a+1],e2z=pos[c+2]-pos[a+2];
  const px=d.y*e2z-d.z*e2y, py=d.z*e2x-d.x*e2z, pz=d.x*e2y-d.y*e2x;
  const det=e1x*px+e1y*py+e1z*pz; if(det<1e-14) return Infinity;
  const inv=1/det, tx=o.x-pos[a], ty=o.y-pos[a+1], tz=o.z-pos[a+2];
  const u=(tx*px+ty*py+tz*pz)*inv; if(u<0||u>1) return Infinity;
  const qx=ty*e1z-tz*e1y, qy=tz*e1x-tx*e1z, qz=tx*e1y-ty*e1x;
  const w=(d.x*qx+d.y*qy+d.z*qz)*inv; if(w<0||u+w>1) return Infinity;
  const t=(e2x*qx+e2y*qy+e2z*qz)*inv; return t>0?t:Infinity;
}
function raycastMesh(cx,cy){
  ndc.set(cx/innerWidth*2-1, -(cy/innerHeight)*2+1); ray.setFromCamera(ndc,camera);
  const o=ray.ray.origin, d=ray.ray.direction;
  // avoid 0*Infinity = NaN in the slab test when a ray component is exactly 0
  // (e.g. a tap at the exact horizontal screen centre against a box edge at x = 0)
  const nz0=v=>Math.abs(v)>1e-12?v:(v<0?-1e-12:1e-12);
  const ix=1/nz0(d.x), iy=1/nz0(d.y), iz=1/nz0(d.z);
  let best=Infinity, bf=-1, sp=0; tstack[sp++]=0;
  while(sp){
    const n=tstack[--sp], b=n*3;
    let t1=(bmin[b]-o.x)*ix, t2=(bmax[b]-o.x)*ix, tmin=Math.min(t1,t2), tmax=Math.max(t1,t2);
    t1=(bmin[b+1]-o.y)*iy; t2=(bmax[b+1]-o.y)*iy; tmin=Math.max(tmin,Math.min(t1,t2)); tmax=Math.min(tmax,Math.max(t1,t2));
    t1=(bmin[b+2]-o.z)*iz; t2=(bmax[b+2]-o.z)*iz; tmin=Math.max(tmin,Math.min(t1,t2)); tmax=Math.min(tmax,Math.max(t1,t2));
    if(!(tmax>=Math.max(tmin,0))||tmin>best) continue;
    if(nLeft[n]<0){
      for(let i=nStart[n],e=i+nCount[n];i<e;i++){const f=triOrder[i]; if(!alive[f]) continue; const t=rayTri(f,o,d); if(t<best){best=t;bf=f;}}
    } else { tstack[sp++]=nLeft[n]; tstack[sp++]=nLeft[n]+1; }
  }
  for(const f of pending){ if(!alive[f]) continue; const t=rayTri(f,o,d); if(t<best){best=t;bf=f;} }
  if(bf<0) return false;
  hit.t=best; hit.face=bf; hit.point.copy(d).multiplyScalar(best).add(o);
  hit.normal.set(faceN[bf*3],faceN[bf*3+1],faceN[bf*3+2]).normalize();
  return true;
}

const falloff=(d,R)=>{ const x=d/R; if(x>=1) return 0; const k=1-x*x; return k*k; }; // (1-(d/R)^2)^2
const sel=new Int32Array(MAX_V), selW=new Float32Array(MAX_V);
const qStamp=new Uint32Array(MAX_V); let qId=1, selCount=0;
function qVert(v,c,R2,R){
  if(qStamp[v]===qId) return; qStamp[v]=qId;
  const x=pos[v*3]-c.x, y=pos[v*3+1]-c.y, z=pos[v*3+2]-c.z, d2=x*x+y*y+z*z;
  if(d2<R2){ sel[selCount]=v; selW[selCount]=falloff(Math.sqrt(d2),R); selCount++; }
}
function querySphere(c,R){
  qId++; selCount=0; const R2=R*R; let sp=0; tstack[sp++]=0;
  while(sp){
    const n=tstack[--sp], b=n*3;
    const dx=Math.max(bmin[b]-c.x,0,c.x-bmax[b]), dy=Math.max(bmin[b+1]-c.y,0,c.y-bmax[b+1]), dz=Math.max(bmin[b+2]-c.z,0,c.z-bmax[b+2]);
    if(!(dx*dx+dy*dy+dz*dz<=R2)) continue;
    if(nLeft[n]>=0){ tstack[sp++]=nLeft[n]; tstack[sp++]=nLeft[n]+1; continue; }
    for(let i=nStart[n],e=i+nCount[n];i<e;i++){ const f=triOrder[i]; if(!alive[f]) continue;
      for(let k=0;k<3;k++) qVert(idx[f*3+k],c,R2,R); }
  }
  for(const f of pending){ if(!alive[f]) continue; for(let k=0;k<3;k++) qVert(idx[f*3+k],c,R2,R); }
}
// Topological query: breadth-first walk over edges from seed vertices, keeping
// connected vertices inside the sphere. Seeds are always expanded, even if they
// sit just outside the sphere, so the walk can't start empty.
const bfsQ=new Int32Array(MAX_V);
function queryTopo(c,R,seeds,ns){
  qId++; selCount=0; const R2=R*R; let head=0, tail=0;
  const visit=(v,force)=>{ if(qStamp[v]===qId) return; qStamp[v]=qId;
    const x=pos[v*3]-c.x, y=pos[v*3+1]-c.y, z=pos[v*3+2]-c.z, d2=x*x+y*y+z*z;
    if(d2<R2){ sel[selCount]=v; selW[selCount]=falloff(Math.sqrt(d2),R); selCount++; bfsQ[tail++]=v; }
    else if(force) bfsQ[tail++]=v; };
  for(let i=0;i<ns;i++) visit(seeds[i],true);
  while(head<tail){ const c=nbrs(bfsQ[head++]); for(let j=0;j<c;j++) visit(nbrBuf[j],false); }
}
const seedBuf=new Int32Array(3);

/* =====================================================================
   7. UNDO / REDO
   Position deltas per stroke (each vertex recorded once), plus a face-write
   log when the stroke changed topology: [f, old a,b,c, new a,b,c] with -1
   meaning "dead". Topology undo replays the log, then rebuilds adjacency,
   normals and the BVH.
   ===================================================================== */
const recIdx=new Int32Array(MAX_V), recBefore=new Float32Array(MAX_V*3), uStamp=new Uint32Array(MAX_V); let recCol=new Float32Array(MAX_V*3);   // recCol: paint bundles, grows with the layer count
let recN=0, uId=1, recording=false, topoLog=null, strokeNV0=0, strokeNF0=0;
const undoStack=[], redoStack=[], UNDO_MAX=40, PICK_MAX=300, PICK_BYTES=20e6;
// Every undoable step goes through here. Oldest steps drop past 40 steps or ~120 MB
// (whole-mesh steps are big, and iOS kills tabs that use too much memory).
// Face selections (pick: true) have limits of their own, so they never push out a real edit.
function pushUndo(e){
  if(e.obj===undefined) e.obj=tag();          // which scene object this step edits
  onPush(e); undoStack.push(e); redoStack.length=0; let b=0,n=0,pb=0,pn=0; for(const u of undoStack) if(u.pick){ pn++; pb+=u.bytes||0; } else { n++; b+=u.bytes||0; }
  while(n>UNDO_MAX||(b>120e6&&n>1)){ const u=undoStack.shift(); if(u.pick){ pn--; pb-=u.bytes||0; } else { n--; b-=u.bytes||0; } }
  while(pn>PICK_MAX||(pb>PICK_BYTES&&pn>1)){ const [u]=undoStack.splice(undoStack.findIndex(u=>u.pick),1); pn--; pb-=u.bytes||0; }
}
function recordBegin(){ uId++; recN=0; recording=true; topoLog=[]; strokeNV0=nV; strokeNF0=nF; }
function record1(v){
  if(!recording||v>=strokeNV0||uStamp[v]===uId) return; uStamp[v]=uId;
  recIdx[recN]=v; recBefore[recN*3]=pos[v*3]; recBefore[recN*3+1]=pos[v*3+1]; recBefore[recN*3+2]=pos[v*3+2];
  if((recN+1)*PK>recCol.length){ const b=new Float32Array(Math.max(recCol.length*2,(recN+1)*PK)); b.set(recCol); recCol=b; }
  for(let k=0;k<PK;k++) recCol[recN*PK+k]=pd[v*PK+k]; recN++;
}
function record(list,count){ for(let i=0;i<count;i++) record1(list[i]); }
function recordEnd(){
  recording=false;
  const topo=topoLog.length>0;
  if(!recN&&!topo){ topoLog=null; return; }
  const nNew=topo?nV-strokeNV0:0, n=recN+nNew;
  const ids=new Int32Array(n), before=new Float32Array(n*3), after=new Float32Array(n*3);
  ids.set(recIdx.subarray(0,recN)); before.set(recBefore.subarray(0,recN*3));
  for(let i=0;i<nNew;i++){ const v=strokeNV0+i; ids[recN+i]=v; for(let a=0;a<3;a++) before[(recN+i)*3+a]=pos[v*3+a]; }
  for(let i=0;i<n;i++){ const v=ids[i]*3; after[i*3]=pos[v]; after[i*3+1]=pos[v+1]; after[i*3+2]=pos[v+2]; }
  const cBefore=new Float32Array(n*PK), cAfter=new Float32Array(n*PK);
  cBefore.set(recCol.subarray(0,recN*PK));
  for(let i=0;i<n;i++) for(let k=0;k<PK;k++){ cAfter[i*PK+k]=pd[ids[i]*PK+k]; if(i>=recN) cBefore[i*PK+k]=cAfter[i*PK+k]; }
  const e={ids,before,after,cBefore,cAfter,pk:PK,bytes:n*(28+8*PK)+topoLog.length*4};
  if(topo) e.topo={log:Int32Array.from(topoLog), nF0:strokeNF0, nF1:nF, nV0:strokeNV0, nV1:nV};
  pushUndo(e); recN=0; topoLog=null;
  if(topo) bvhBuild();
  onChange();
}
function replayLog(log, forward){
  const L=log.length/7;
  for(let s=0;s<L;s++){ const j=forward?s:L-1-s, o=j*7, f=log[o], b=forward?o+4:o+1;
    if(log[b]<0){ idx[f*3]=idx[f*3+1]=idx[f*3+2]=0; alive[f]=0; }
    else { idx[f*3]=log[b]; idx[f*3+1]=log[b+1]; idx[f*3+2]=log[b+2]; alive[f]=1; } }
}
function cancelRecording(){            // 2nd finger mid-stroke: revert everything this stroke did
  recording=false;
  if(topoLog&&topoLog.length){
    replayLog(topoLog,false); nF=strokeNF0; nV=strokeNV0;
    for(let i=0;i<recN;i++){ const u=recIdx[i], v=u*3; pos[v]=recBefore[i*3]; pos[v+1]=recBefore[i*3+1]; pos[v+2]=recBefore[i*3+2]; for(let k=0;k<PK;k++) pd[u*PK+k]=recCol[i*PK+k]; compose(u); }
    fullRebuild();
  } else {
    for(let i=0;i<recN;i++){ const u=recIdx[i], v=u*3; pos[v]=recBefore[i*3]; pos[v+1]=recBefore[i*3+1]; pos[v+2]=recBefore[i*3+2]; for(let k=0;k<PK;k++) pd[u*PK+k]=recCol[i*PK+k]; compose(u); }
    if(recN){ updateLocal(recIdx,recN); flushGPU(); }
  }
  recN=0; topoLog=null;
}
function applyEntry(e,undoing){
  beforeUndo(e);
  if(e.apply){ e.apply(undoing); return; }       // whole-mesh and rig steps
  const src=undoing?e.before:e.after, csrc=undoing?e.cBefore:e.cAfter;
  if(e.topo){
    replayLog(e.topo.log,!undoing);
    nF=undoing?e.topo.nF0:e.topo.nF1; nV=undoing?e.topo.nV0:e.topo.nV1;
    for(let i=0;i<e.ids.length;i++){ const u=e.ids[i], v=u*3; pos[v]=src[i*3]; pos[v+1]=src[i*3+1]; pos[v+2]=src[i*3+2]; if(e.pk===PK){ needPd(u+1); for(let k=0;k<PK;k++) pd[u*PK+k]=csrc[i*PK+k]; } compose(u); }
    fullRebuild();
  } else {
    for(let i=0;i<e.ids.length;i++){ const u=e.ids[i], v=u*3; pos[v]=src[i*3]; pos[v+1]=src[i*3+1]; pos[v+2]=src[i*3+2]; if(e.pk===PK){ needPd(u+1); for(let k=0;k<PK;k++) pd[u*PK+k]=csrc[i*PK+k]; } compose(u); }
    updateLocal(e.ids,e.ids.length); flushGPU();
  }
}
function undo(){ if(stroking||!undoStack.length) return; const e=undoStack.pop(); applyEntry(e,true); afterUndo(e,true); redoStack.push(e); onChange(); }
function redo(){ if(stroking||!redoStack.length) return; const e=redoStack.pop(); applyEntry(e,false); afterUndo(e,false); undoStack.push(e); onChange(); }

/* =====================================================================
   8. DYNAMIC TOPOLOGY (Sculptris Pro style, local)
   ===================================================================== */
let freeF=[];
const affStamp=new Uint32Array(MAX_V), affV=new Int32Array(MAX_V); let affId=1, affN=0;
let fMin=Infinity, fMax=-1;
const newVertBuf=new Int32Array(MAX_V); let nNew=0;     // verts created this dyntopo step
const freeV=[];                                          // verts freed by collapses, reused by splits
// a reused slot keeps its old position in the undo record, so undo puts it back
function newVertex(){ if(freeV.length){ const v=freeV.pop(); record1(v); return v; } return nV++; }
const affAdd=v=>{ if(affStamp[v]!==affId){ affStamp[v]=affId; affV[affN++]=v; } };
function topoFrameBegin(){ affId++; affN=0; nNew=0; }
function markFace(f){ if(f<fMin)fMin=f; if(f>fMax)fMax=f; }
function setFace(f,a,b,c){
  if(topoLog) topoLog.push(f, alive[f]?idx[f*3]:-1, idx[f*3+1], idx[f*3+2], a,b,c);
  if(alive[f]) removeKeys(f);
  idx[f*3]=a; idx[f*3+1]=b; idx[f*3+2]=c; alive[f]=1; addKeys(f);
  affAdd(a); affAdd(b); affAdd(c); markFace(f);
}
function killFace(f){
  if(topoLog) topoLog.push(f, idx[f*3], idx[f*3+1], idx[f*3+2], -1,0,0);
  removeKeys(f);
  affAdd(idx[f*3]); affAdd(idx[f*3+1]); affAdd(idx[f*3+2]);
  idx[f*3]=idx[f*3+1]=idx[f*3+2]=0; alive[f]=0; freeF.push(f); markFace(f);
}
function newFace(){
  if(freeF.length) return freeF.pop();
  const f=nF++; triLeaf[f]=-1; pending.push(f); return f;
}
const canGrow=()=>(freeV.length>0||nV<MAX_V-2)&&(freeF.length>=2||nF+2<=MAX_F);
const dist2=(a,b)=>{ const x=pos[a*3]-pos[b*3], y=pos[a*3+1]-pos[b*3+1], z=pos[a*3+2]-pos[b*3+2]; return x*x+y*y+z*z; };
let splitHook=null;                 // Move uses this to give new verts a stroke weight

// split edge a->b (faces (a,b,c) and (b,a,d)) at its midpoint m:
//   (a,m,c) (m,b,c) (b,m,d) (m,a,d)
function splitEdge(h){
  const t=twin[h]; if(!canGrow()) return -1;
  if(t<0) return splitBoundaryEdge(h);
  const f0=h/3|0, f1=t/3|0;
  const a=idx[h], b=idx[nxt(h)], c=idx[prv(h)], d=idx[prv(t)];
  const m=newVertex();
  for(let k=0;k<3;k++){ pos[m*3+k]=(pos[a*3+k]+pos[b*3+k])*0.5; nrm[m*3+k]=nrm[a*3+k]+nrm[b*3+k]; } mixPaint(m,a,b,.5);
  const fA=newFace(), fB=newFace();
  setFace(f0,a,m,c); setFace(fA,m,b,c); setFace(f1,b,m,d); setFace(fB,m,a,d);
  newVertBuf[nNew++]=m;
  if(splitHook) splitHook(a,b,m);
  return m;
}
// boundary edge a->b on face (a,b,c): (a,m,c) (m,b,c)
function splitBoundaryEdge(h){
  const f0=h/3|0, a=idx[h], b=idx[nxt(h)], c=idx[prv(h)];
  const m=newVertex();
  for(let k=0;k<3;k++){ pos[m*3+k]=(pos[a*3+k]+pos[b*3+k])*0.5; nrm[m*3+k]=nrm[a*3+k]+nrm[b*3+k]; } mixPaint(m,a,b,.5);
  const fA=newFace();
  setFace(f0,a,m,c); setFace(fA,m,b,c);
  newVertBuf[nNew++]=m;
  if(splitHook) splitHook(a,b,m);
  return m;
}
const ringTmpA=[], ringTmpB=[], bFaces=[];
function ring(v,out){ out.length=0; const s=startHe(v); if(s<0) return out; let h=s;
  do{ out.push(h); h=rot(h); }while(h>=0&&h!==s); return out; }
function valence(v){ let n=0; const s=startHe(v); if(s<0) return 0; let h=s; do{ n++; h=rot(h); }while(h>=0&&h!==s); return n; }
const flipP=new Float64Array(9);
// would moving vertex v of face f to p flip (or nearly flip) the face?
function flips(f,v,px,py,pz){
  const P=flipP;
  for(let k=0;k<3;k++){ const u=idx[f*3+k];
    if(u===v){P[k*3]=px;P[k*3+1]=py;P[k*3+2]=pz;} else {P[k*3]=pos[u*3];P[k*3+1]=pos[u*3+1];P[k*3+2]=pos[u*3+2];} }
  const ux=P[3]-P[0],uy=P[4]-P[1],uz=P[5]-P[2], vx=P[6]-P[0],vy=P[7]-P[1],vz=P[8]-P[2];
  const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
  const ox=faceN[f*3], oy=faceN[f*3+1], oz=faceN[f*3+2];
  const dot=nx*ox+ny*oy+nz*oz, l=Math.sqrt(nx*nx+ny*ny+nz*nz)*Math.sqrt(ox*ox+oy*oy+oz*oz);
  return l<1e-20||dot<0.2*l;
}
// collapse edge a->b into its midpoint (b is removed)
function collapseEdge(h){
  const t=twin[h]; if(t<0) return false;
  const f0=h/3|0, f1=t/3|0, a=idx[h], b=idx[nxt(h)], c=idx[prv(h)], d=idx[prv(t)];
  if(c===d||isBoundary(a)||isBoundary(b)) return false;   // keep the open outline intact
  ring(a,ringTmpA); ring(b,ringTmpB);
  if(ringTmpA.length+ringTmpB.length<7) return false;       // result needs valence >= 3
  if(valence(c)<=3||valence(d)<=3) return false;
  stamp++; for(const g of ringTmpA) vertStamp[idx[nxt(g)]]=stamp;
  let common=0; for(const g of ringTmpB) if(vertStamp[idx[nxt(g)]]===stamp) common++;
  if(common!==2) return false;                               // link condition: only c and d shared
  const px=(pos[a*3]+pos[b*3])/2, py=(pos[a*3+1]+pos[b*3+1])/2, pz=(pos[a*3+2]+pos[b*3+2])/2;
  for(const g of ringTmpA){ const f=g/3|0; if(f!==f0&&f!==f1&&flips(f,a,px,py,pz)) return false; }
  for(const g of ringTmpB){ const f=g/3|0; if(f!==f0&&f!==f1&&flips(f,b,px,py,pz)) return false; }
  record1(a); mixPaint(a,a,b,.5);
  bFaces.length=0; for(const g of ringTmpB){ const f=g/3|0; if(f!==f0&&f!==f1) bFaces.push(f); }
  killFace(f0); killFace(f1);
  for(const f of bFaces){ const i=f*3;
    setFace(f, idx[i]===b?a:idx[i], idx[i+1]===b?a:idx[i+1], idx[i+2]===b?a:idx[i+2]); }
  pos[a*3]=px; pos[a*3+1]=py; pos[a*3+2]=pz; vHe[b]=-1; freeV.push(b); affAdd(a);
  return true;
}
// candidate edges (each undirected edge once) on faces around the seed verts
// mode: 0 = all edges, 1 = longer than L2, 2 = shorter than L2. Fills cand[] with
// (len2, a, b) triples and returns the count; buffers grow once and are reused.
let cand=new Float64Array(3*4096), order=new Int32Array(4096);
function collectEdges(seeds,from,to,mode,L2){
  stamp++; let n=0;
  for(let i=from;i<to;i++){ const s=startHe(seeds[i]); if(s<0) continue; let h=s;
    do{ const f=h/3|0;
      if(faceStamp[f]!==stamp&&alive[f]){ faceStamp[f]=stamp;
        for(let k=0;k<3;k++){ const e=f*3+k, a=idx[e], b=idx[nxt(e)];
          if(a<b||twin[e]<0){ const l2=dist2(a,b);
            if(mode===0||(mode===1&&l2>L2)||(mode===2&&l2<L2)){
              if(n*3+3>cand.length){ const g=new Float64Array(cand.length*2); g.set(cand); cand=g; }
              cand[n*3]=l2; cand[n*3+1]=a; cand[n*3+2]=b; n++; } } } }
      h=rot(h); }while(h>=0&&h!==s); }
  return n;
}
// Sort by length without a JS comparator (which boxes every number): pack a
// quantised length (relative to the largest) and the index into one exact double,
// then use the native typed-array sort.
let sortKeys=new Float64Array(4096);
function sortCand(n,desc){
  if(order.length<n) order=new Int32Array(n*2);
  if(sortKeys.length<n) sortKeys=new Float64Array(n*2);
  let mx=0; for(let i=0;i<n;i++) if(cand[i*3]>mx) mx=cand[i*3];
  const q=mx>0?4e9/mx:0;
  for(let i=0;i<n;i++) sortKeys[i]=Math.floor(cand[i*3]*q)*2097152+i;
  const k=sortKeys.subarray(0,n); k.sort();
  for(let i=0;i<n;i++){ const j=k[desc?n-1-i:i]%2097152; order[i]=j; }
}
const MAX_SPLITS_FRAME=4000, MAX_COLLAPSES_FRAME=800, MAX_FLIPS_FRAME=3000;
// ---- edge flip: quad a,d,b,c with diagonal a-b becomes diagonal c-d ----
//   (a,b,c)+(b,a,d)  ->  (a,d,c)+(d,b,c)
// Flips when the edge breaks the Delaunay condition (opposite angles sum > 180),
// which is what turns split slivers back into well-shaped triangles.
// Guards: only near-flat edges (keeps creases), no fold, no duplicate edge,
// a and b keep valence >= 3.
function triN(p,q,r,out){
  const ux=pos[q*3]-pos[p*3],uy=pos[q*3+1]-pos[p*3+1],uz=pos[q*3+2]-pos[p*3+2];
  const vx=pos[r*3]-pos[p*3],vy=pos[r*3+1]-pos[p*3+1],vz=pos[r*3+2]-pos[p*3+2];
  out[0]=uy*vz-uz*vy; out[1]=uz*vx-ux*vz; out[2]=ux*vy-uy*vx;
  return Math.sqrt((out[0])*(out[0])+(out[1])*(out[1])+(out[2])*(out[2]));
}
function cotAt(o,p,q){       // cotangent of the angle at o in triangle o,p,q
  const ux=pos[p*3]-pos[o*3],uy=pos[p*3+1]-pos[o*3+1],uz=pos[p*3+2]-pos[o*3+2];
  const vx=pos[q*3]-pos[o*3],vy=pos[q*3+1]-pos[o*3+1],vz=pos[q*3+2]-pos[o*3+2];
  const cx=uy*vz-uz*vy, cy=uz*vx-ux*vz, cz=ux*vy-uy*vx;
  return (ux*vx+uy*vy+uz*vz)/(Math.sqrt(cx*cx+cy*cy+cz*cz)||1e-30);
}
const N0=new Float64Array(3),N1=new Float64Array(3),N2=new Float64Array(3),N3=new Float64Array(3);
function flipEdge(h){
  const t=twin[h]; if(t<0) return false;
  const f0=h/3|0, f1=t/3|0, a=idx[h], b=idx[nxt(h)], c=idx[prv(h)], d=idx[prv(t)];
  if(c===d||edgeMap.has(ek(c,d))||edgeMap.has(ek(d,c))) return false;
  if(cotAt(c,a,b)+cotAt(d,b,a)>=-1e-6) return false;            // already Delaunay
  if(valence(a)<=3||valence(b)<=3||isBoundary(a)||isBoundary(b)) return false;
  const l0=triN(a,b,c,N0), l1=triN(b,a,d,N1);
  if(l0<1e-20||l1<1e-20) return false;
  if((N0[0]*N1[0]+N0[1]*N1[1]+N0[2]*N1[2])<0.85*l0*l1) return false; // keep creases
  const sx=N0[0]/l0+N1[0]/l1, sy=N0[1]/l0+N1[1]/l1, sz=N0[2]/l0+N1[2]/l1;
  const l2=triN(a,d,c,N2), l3=triN(d,b,c,N3);
  if(l2<1e-20||l3<1e-20) return false;
  if((N2[0]*sx+N2[1]*sy+N2[2]*sz)<0.5*l2*2||(N3[0]*sx+N3[1]*sy+N3[2]*sz)<0.5*l3*2) return false; // no folds
  if(topoLog) topoLog.push(f0,idx[f0*3],idx[f0*3+1],idx[f0*3+2],a,d,c, f1,idx[f1*3],idx[f1*3+1],idx[f1*3+2],d,b,c);
  removeKeys(f0); removeKeys(f1);      // both first: the two faces trade edges
  idx[f0*3]=a; idx[f0*3+1]=d; idx[f0*3+2]=c;
  idx[f1*3]=d; idx[f1*3+1]=b; idx[f1*3+2]=c;
  addKeys(f0); addKeys(f1);
  affAdd(a); affAdd(b); affAdd(c); affAdd(d); markFace(f0); markFace(f1);
  return true;
}
function dynFlip(seeds,n){
  let total=0;
  for(let pass=0;pass<3&&total<MAX_FLIPS_FRAME;pass++){
    const nc=collectEdges(seeds,0,n,0,0); let flipped=0;
    for(let j=0;j<nc*3&&total<MAX_FLIPS_FRAME;j+=3){
      const h=edgeMap.get(ek(cand[j+1],cand[j+2]));
      if(h!==undefined&&flipEdge(h)){ flipped++; total++; } }
    if(!flipped) break;
  }
  return total;
}

// split every edge longer than L around the seeds; repeats on the new verts
function dynSplit(seeds,n,L){
  const L2=L*L; let total=0, src=seeds, from=0, to=n;
  for(let pass=0;pass<6&&to>from&&total<MAX_SPLITS_FRAME;pass++){
    const nc=collectEdges(src,from,to,1,L2); sortCand(nc,true); const start=nNew;
    for(let i=0;i<nc;i++){ if(total>=MAX_SPLITS_FRAME) break; const j=order[i];
      const a=cand[j*3+1], b=cand[j*3+2], h=edgeMap.get(ek(a,b));
      if(h===undefined||dist2(a,b)<=L2) continue;
      if(splitEdge(h)<0) return total; total++; }
    src=newVertBuf; from=start; to=nNew;            // next pass: around the new verts
  }
  return total;
}
function dynCollapse(seeds,n,Lc){
  const L2=Lc*Lc; let total=0;
  const nc=collectEdges(seeds,0,n,2,L2); sortCand(nc,false);
  for(let i=0;i<nc;i++){ if(total>=MAX_COLLAPSES_FRAME) break; const j=order[i];
    const a=cand[j*3+1], b=cand[j*3+2], h=edgeMap.get(ek(a,b));
    if(h===undefined||!alive[h/3|0]||dist2(a,b)>=L2) continue;
    if(collapseEdge(h)) total++; }
  return total;
}
// tangential relax: move toward the one-ring average, minus the normal component,
// so spacing evens out without shrinking the shape
const relTmp=new Float32Array(MAX_V*3), relList=new Int32Array(MAX_V); let relLab=null;
// A point that slides along the skin must not drag the label with it. How far its place in the picture
// moves: the slope of (u, v) over its neighbours, by least squares in two directions along the skin.
function slide(v,c,dx,dy,dz,out,i){ out[i*2]=out[i*2+1]=0; const l=Math.sqrt(dx*dx+dy*dy+dz*dz); if(l<1e-9) return; const a=v*3, t=v*PK+PK-3, nx=nrm[a],ny=nrm[a+1],nz=nrm[a+2], x=dx/l,y=dy/l,z=dz/l, X=ny*z-nz*y,Y=nz*x-nx*z,Z=nx*y-ny*x;
  let A=0,B=0,D=0,pu=0,qu=0,pv=0,qv=0; for(let j=0;j<c;j++){ const u=nbrBuf[j], k=u*3, s=u*PK+PK-3, ex=pos[k]-pos[a],ey=pos[k+1]-pos[a+1],ez=pos[k+2]-pos[a+2], p=ex*x+ey*y+ez*z, q=ex*X+ey*Y+ez*Z, du=pd[s]-pd[t], dv=pd[s+1]-pd[t+1]; if(!pd[s]&&!pd[s+1]) return;
    const w=1/(p*p+q*q+1e-12); A+=w*p*p; B+=w*p*q; D+=w*q*q; pu+=w*p*du; qu+=w*q*du; pv+=w*p*dv; qv+=w*q*dv; }
  const det=A*D-B*B; if(det<1e-3) return; out[i*2]=(pu*D-qu*B)/det*l; out[i*2+1]=(pv*D-qv*B)/det*l; }
function relax(list,n,strength){
  for(let i=0;i<n;i++) record1(list[i]); if(TL) relLab||=new Float32Array(MAX_V*2);
  for(let i=0;i<n;i++){ const v=list[i]; let x=0,y=0,z=0,c=0;
    if(!isBoundary(v)){ c=nbrs(v); for(let j=0;j<c;j++){ const u=nbrBuf[j]*3; x+=pos[u];y+=pos[u+1];z+=pos[u+2]; } }
    if(!c){ relTmp[i*3]=relTmp[i*3+1]=relTmp[i*3+2]=0; if(TL) relLab[i*2]=relLab[i*2+1]=0; continue; }
    let dx=x/c-pos[v*3], dy=y/c-pos[v*3+1], dz=z/c-pos[v*3+2];
    const nd=dx*nrm[v*3]+dy*nrm[v*3+1]+dz*nrm[v*3+2];
    dx-=nrm[v*3]*nd; dy-=nrm[v*3+1]*nd; dz-=nrm[v*3+2]*nd;
    relTmp[i*3]=dx*strength; relTmp[i*3+1]=dy*strength; relTmp[i*3+2]=dz*strength; if(TL) slide(v,c,dx*strength,dy*strength,dz*strength,relLab,i); }
  for(let i=0;i<n;i++){ const v=list[i]*3; pos[v]+=relTmp[i*3]; pos[v+1]+=relTmp[i*3+1]; pos[v+2]+=relTmp[i*3+2]; }
  if(TL) for(let i=0;i<n;i++){ const v=list[i], t=v*PK+PK-3; if(relLab[i*2]||relLab[i*2+1]){ pd[t]+=relLab[i*2]; pd[t+1]+=relLab[i*2+1]; compose(v); } }
}
// new verts plus their one-ring
function newVertRing(){
  stamp++; let n=0;
  const add=u=>{ if(vertStamp[u]!==stamp){vertStamp[u]=stamp; relList[n++]=u;} };
  for(let i=0;i<nNew;i++){ const m=newVertBuf[i]; if(vHe[m]<0) continue; add(m);
    const c=nbrs(m); for(let j=0;j<c;j++) add(nbrBuf[j]); }
  return n;
}
const targetLen=()=>state.radius*(0.6/(state.detail+1));
// run after a brush step: refine (or decimate) around what the brush touched
function dyntopoAfter(list,n,mode){
  if(!state.dyntopo) return;
  // brush caught no vertices (e.g. a big face on a low-poly import): refine around
  // the face under the brush so the next dab has something to move
  if(n===0&&mode==='split'&&hit.face>=0&&alive[hit.face]){
    for(let k=0;k<3;k++) seedBuf[k]=idx[hit.face*3+k]; list=seedBuf; n=3; }
  topoFrameBegin();
  const L=targetLen();
  if(mode==='split'){
    if(dynSplit(list,n,L)>0){
      const snap=affV.slice(0,affN); dynFlip(snap,snap.length);
      updateLocal(affV,affN);                  // fresh normals before relaxing
      const rn=newVertRing(); relax(relList,rn,0.5);
      for(let i=0;i<rn;i++) affAdd(relList[i]);
    }
  } else if(dynCollapse(list,n,L*0.4)>0){ const snap=affV.slice(0,affN); dynFlip(snap,snap.length); }
  if(affN) updateLocal(affV,affN);
  if(pending.length>3000) bvhBuild();
}
function fullRebuild(){
  edgeMap.clear(); vHe.fill(-1,0,nV); freeF=[];
  for(let f=0;f<nF;f++){ if(alive[f]) addKeys(f); else freeF.push(f); }
  for(let f=0;f<nF;f++) if(alive[f]) computeFaceNormal(f);
  for(let v=0;v<nV;v++) computeVertexNormal(v);
  freeV.length=0; for(let v=nV-1;v>=0;v--) if(vHe[v]<0) freeV.push(v);
  bvhBuild();
  dMin=0; dMax=nV-1; fMin=0; fMax=nF-1; flushGPU();
}

/* =====================================================================
   9. THREE BINDING + dirty-range uploads
   ===================================================================== */
const geom=new THREE.BufferGeometry();
const posAttr=new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage);
const nrmAttr=new THREE.BufferAttribute(nrm,3).setUsage(THREE.DynamicDrawUsage);
const idxAttr=new THREE.BufferAttribute(idx,1).setUsage(THREE.DynamicDrawUsage);
const colAttr=new THREE.BufferAttribute(col,3).setUsage(THREE.DynamicDrawUsage); geom.setAttribute('color',colAttr);
geom.setAttribute('position',posAttr); geom.setAttribute('normal',nrmAttr); geom.setIndex(idxAttr);
geom.boundingSphere=new THREE.Sphere(new THREE.Vector3(),100);
const mesh=new THREE.Mesh(geom,new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.65,metalness:0.05,side:THREE.DoubleSide}));
scene.add(mesh);

// The label's places, made the first time an object has one. Objects without one don't draw with it.
let labAttr=null;
function setTail(on){ TL=on?TAIL:0; if(on&&!lab){ lab=new Float32Array(MAX_V*3); labAttr=new THREE.BufferAttribute(lab,3).setUsage(THREE.DynamicDrawUsage); } if(on) geom.setAttribute('label',labAttr); else geom.deleteAttribute('label'); }
let dMin=Infinity, dMax=-1, lastUpload=0, drawnF=-1;
function markDirty(list,count){ for(let i=0;i<count;i++){const v=list[i]; if(v<dMin)dMin=v; if(v>dMax)dMax=v;} }
function flushGPU(){
  if(dMax>=0){
    for(const a of [posAttr,nrmAttr,colAttr]){ a.addUpdateRange(dMin*3,(dMax-dMin+1)*3); a.needsUpdate=true; }
    if(TL){ labAttr.addUpdateRange(dMin*3,(dMax-dMin+1)*3); labAttr.needsUpdate=true; }
    lastUpload=dMax-dMin+1; dMin=Infinity; dMax=-1;
  }
  if(fMax>=0){ idxAttr.addUpdateRange(fMin*3,(fMax-fMin+1)*3); idxAttr.needsUpdate=true; fMin=Infinity; fMax=-1; }
  if(drawnF!==nF){ geom.setDrawRange(0,nF*3); drawnF=nF; }
}
fullRebuild();

/* =====================================================================
   10. BRUSHES
   ===================================================================== */
const state={tool:'clay', radius:0.25, intensity:0.6, detail:4, dyntopo:true, erase:false, invert:false, mirror:false, shift:false, alt:false, pressure:1, paint:new THREE.Color(0xd8452e)};
const inten=()=>state.intensity*state.pressure;   // pressure < 1 only for a stylus
const activeTool=()=>state.shift?'smooth':state.tool;
const inverted=()=>state.invert!==state.alt;
let strokeTool='move';

// ---- Move / Move Topo: incremental drag on a camera-facing plane.
// Incremental (not absolute) so verts created mid-stroke can join the drag:
// a split vertex inherits the average weight of its edge's ends.
const wv=new Float32Array(MAX_V), wSt=new Uint32Array(MAX_V); let wId=1;
const grabPoint=new THREE.Vector3(), planeN=new THREE.Vector3(), tmpV=new THREE.Vector3();
const delta=new THREE.Vector3(), lastDelta=new THREE.Vector3(), inc=new THREE.Vector3(), moveHitTmp=new THREE.Vector3();
function planeHit(cx,cy,through,out){
  ndc.set(cx/innerWidth*2-1, -(cy/innerHeight)*2+1); ray.setFromCamera(ndc,camera);
  const o=ray.ray.origin, d=ray.ray.direction, den=d.dot(planeN);
  if(Math.abs(den)<1e-6) return false;
  const t=tmpV.subVectors(through,o).dot(planeN)/den;
  out.copy(d).multiplyScalar(t).add(o); return true;
}
function moveBegin(topo){
  grabPoint.copy(hit.point); camera.getWorldDirection(planeN); lastDelta.set(0,0,0);
  if(topo){ for(let k=0;k<3;k++) seedBuf[k]=idx[hit.face*3+k]; queryTopo(grabPoint,state.radius,seedBuf,3); }
  else querySphere(grabPoint,state.radius);
  record(sel,selCount);
  wId++; const s=inten()*1.6;
  for(let i=0;i<selCount;i++){ selW[i]=Math.min(1,selW[i]*s); wv[sel[i]]=selW[i]; wSt[sel[i]]=wId; }
  splitHook=(a,b,m)=>{ const ia=wSt[a]===wId, ib=wSt[b]===wId; if(!ia&&!ib) return;
    const w=((ia?wv[a]:0)+(ib?wv[b]:0))*0.5; wv[m]=w; wSt[m]=wId; sel[selCount]=m; selW[selCount]=w; selCount++; };
}
function moveUpdate(cx,cy){
  const p=moveHitTmp; if(!planeHit(cx,cy,grabPoint,p)) return;
  delta.subVectors(p,grabPoint); if(inverted()) delta.negate();
  inc.subVectors(delta,lastDelta); lastDelta.copy(delta);
  if(inc.lengthSq()<1e-14) return;
  for(let i=0;i<selCount;i++){ const v=sel[i]*3, w=selW[i];
    pos[v]+=inc.x*w; pos[v+1]+=inc.y*w; pos[v+2]+=inc.z*w; }
  updateLocal(sel,selCount);
  const n0=selCount; dyntopoAfter(sel,n0,'split');
}

// ---- SnakeHook: the grab re-centres on the moving tip every step, so the tip
// keeps dragging the surface out; dyntopo splits the stretched edges into a tendril.
const tipC=new THREE.Vector3(), target=new THREE.Vector3(), stepV=new THREE.Vector3();
let tipV=-1;
function nearestOf(list,n,c){ let best=-1,bd=Infinity;
  for(let i=0;i<n;i++){ const v=list[i], x=pos[v*3]-c.x, y=pos[v*3+1]-c.y, z=pos[v*3+2]-c.z, d=x*x+y*y+z*z; if(d<bd){bd=d;best=v;} }
  return best; }
function snakeBegin(){
  tipC.copy(hit.point); camera.getWorldDirection(planeN);
  for(let k=0;k<3;k++) seedBuf[k]=idx[hit.face*3+k];
  tipV=nearestOf(seedBuf,3,tipC);
}
function snakeUpdate(cx,cy){
  if(!planeHit(cx,cy,tipC,target)) return;
  inc.subVectors(target,tipC); const len=inc.length(), R=state.radius;
  if(len<1e-6) return;
  const steps=Math.min(8,Math.ceil(len/(R*0.2)));
  stepV.copy(inc).multiplyScalar(1/steps);
  const gain=1+2.5*inten();
  for(let s=0;s<steps;s++){
    seedBuf[0]=tipV; queryTopo(tipC,R,seedBuf,1);
    if(!selCount) break;
    record(sel,selCount);
    for(let i=0;i<selCount;i++){ const v=sel[i]*3, w=Math.min(1,selW[i]*gain);
      pos[v]+=stepV.x*w; pos[v+1]+=stepV.y*w; pos[v+2]+=stepV.z*w; }
    tipC.add(stepV);
    updateLocal(sel,selCount);
    if(state.dyntopo){
      relax(sel,selCount,0.15);                // keeps the tendril's tube even
      updateLocal(sel,selCount);
      dyntopoAfter(sel,selCount,'split');
    }
    const t=nearestOf(sel,selCount,tipC), tn=nNew?nearestOf(newVertBuf,nNew,tipC):-1;
    tipV=(tn>=0&&dist2p(tn,tipC)<dist2p(t,tipC))?tn:t;
  }
}
const dist2p=(v,c)=>{ const x=pos[v*3]-c.x, y=pos[v*3+1]-c.y, z=pos[v*3+2]-c.z; return x*x+y*y+z*z; };

// ---- Smooth: Laplacian (Jacobi); with dyntopo it also collapses tiny edges ----
const smTmp=new Float32Array(MAX_V*3);
function smoothDab(){
  querySphere(hit.point,state.radius); record(sel,selCount);
  for(let i=0;i<selCount;i++){
    const v=sel[i], s=startHe(v); let x=0,y=0,z=0,n=0;
    if(s>=0&&twin[s]<0){                       // boundary: smooth along the boundary only
      let h=s, last=s; do{ last=h; h=rot(h); }while(h>=0&&h!==s);
      const u1=idx[nxt(s)]*3, u2=idx[prv(last)]*3;
      x=pos[u1]+pos[u2]; y=pos[u1+1]+pos[u2+1]; z=pos[u1+2]+pos[u2+2]; n=2;
    } else if(s>=0){ n=nbrs(v); for(let j=0;j<n;j++){ const u=nbrBuf[j]*3; x+=pos[u];y+=pos[u+1];z+=pos[u+2]; } }
    const w=n?selW[i]*inten()*0.5:0, px=n?x/n:0, py=n?y/n:0, pz=n?z/n:0;
    smTmp[i*3]=pos[v*3]+(px-pos[v*3])*w; smTmp[i*3+1]=pos[v*3+1]+(py-pos[v*3+1])*w; smTmp[i*3+2]=pos[v*3+2]+(pz-pos[v*3+2])*w;
  }
  for(let i=0;i<selCount;i++){const v=sel[i]*3; pos[v]=smTmp[i*3];pos[v+1]=smTmp[i*3+1];pos[v+2]=smTmp[i*3+2];}
  updateLocal(sel,selCount);
  dyntopoAfter(sel,selCount,'collapse');
}
// ---- Standard: push along each vertex's own normal ----
const dispTmp=new Float32Array(MAX_V*3);
function standardDab(){
  querySphere(hit.point,state.radius); record(sel,selCount);
  const amt=state.radius*0.035*inten()*(inverted()?-1:1);
  for(let i=0;i<selCount;i++){ const v=sel[i]*3, d=amt*selW[i];
    dispTmp[i*3]=nrm[v]*d; dispTmp[i*3+1]=nrm[v+1]*d; dispTmp[i*3+2]=nrm[v+2]*d; }
  for(let i=0;i<selCount;i++){ const v=sel[i]*3; pos[v]+=dispTmp[i*3]; pos[v+1]+=dispTmp[i*3+1]; pos[v+2]+=dispTmp[i*3+2]; }
  updateLocal(sel,selCount);
  dyntopoAfter(sel,selCount,'split');
}
// ---- Clay: fill up to an offset plane built from the brush area ----
function clayDab(){
  querySphere(hit.point,state.radius); if(!selCount){ dyntopoAfter(sel,0,'split'); return; } record(sel,selCount);
  let nx=0,ny=0,nz=0,cx=0,cy=0,cz=0,ws=0;
  for(let i=0;i<selCount;i++){ const v=sel[i]*3, w=selW[i];
    nx+=nrm[v]*w; ny+=nrm[v+1]*w; nz+=nrm[v+2]*w; cx+=pos[v]*w; cy+=pos[v+1]*w; cz+=pos[v+2]*w; ws+=w; }
  if(ws<=0) return;
  const nl=Math.sqrt(nx*nx+ny*ny+nz*nz)||1; nx/=nl; ny/=nl; nz/=nl; cx/=ws; cy/=ws; cz/=ws;
  const sgn=inverted()?-1:1, off=state.radius*0.12*sgn;
  const px=cx+nx*off, py=cy+ny*off, pz=cz+nz*off, k=0.35*inten();
  for(let i=0;i<selCount;i++){ const v=sel[i]*3;
    const d=(px-pos[v])*nx+(py-pos[v+1])*ny+(pz-pos[v+2])*nz;
    if(d*sgn<=0) continue;
    const m=d*selW[i]*k; pos[v]+=nx*m; pos[v+1]+=ny*m; pos[v+2]+=nz*m; }
  updateLocal(sel,selCount);
  dyntopoAfter(sel,selCount,'split');
}
// ---- Paint: blend vertex colours toward state.paint. With "Add detail" on, dyntopo
// refines under the brush first so a coarse mesh still gets a crisp edge.
function paintDab(){
  if(state.dyntopo){ querySphere(hit.point,state.radius); dyntopoAfter(sel,selCount,'split'); }
  querySphere(hit.point,state.radius); record(sel,selCount);
  for(let i=0;i<selCount;i++) paintVert(sel[i],state.paint,Math.min(1,selW[i]*2)*inten(),state.erase);
  markDirty(sel,selCount);
}
const DAB_TOOLS={smooth:smoothDab, standard:standardDab, clay:clayDab, paint:paintDab};
// Mirror repeats a dab at -x. The mirrored dab has no hit face, so it never seeds the
// low-poly refine from the wrong side. Dab brushes and paint only.
function dab(){
  DAB_TOOLS[strokeTool](); dabCount++;
  if(state.mirror&&Math.abs(hit.point.x)>1e-4){ const f=hit.face; hit.point.x*=-1; hit.face=-1; DAB_TOOLS[strokeTool](); hit.point.x*=-1; hit.face=f; }
}
const isMove=t=>t==='move'||t==='topo';
/* =====================================================================
   11. CURSOR RING
   ===================================================================== */
const ring3=new THREE.Mesh(new THREE.RingGeometry(0.96,1,48),
  new THREE.MeshBasicMaterial({color:0xffc070,transparent:true,opacity:.8,depthTest:false,side:THREE.DoubleSide}));
ring3.renderOrder=10; ring3.visible=false; scene.add(ring3);
const Z=new THREE.Vector3(0,0,1);
const RING_COL={smooth:0x70c0ff, topo:0x9be37a, snake:0xd78cff};
function placeRing(){
  ring3.visible=true; ring3.position.copy(hit.point).addScaledVector(hit.normal,0.002);
  ring3.quaternion.setFromUnitVectors(Z,hit.normal); ring3.scale.setScalar(state.radius);
  const t=stroking?strokeTool:activeTool();
  if(t==='paint'){ if(state.erase) ring3.material.color.set(0xffffff); else ring3.material.color.copy(state.paint); return; }
  ring3.material.color.set(RING_COL[t] ?? (inverted()?0xff7070:0xffc070));
}
/* =====================================================================
   12. STROKES (called by main.js, which owns all pointer routing)
   ===================================================================== */
let dabX=0, dabY=0;
// Grab brushes need vertices to hold. On big faces there may be none inside the
// radius, so refine around the hit until the brush has something to move.
function refineForGrab(x,y){
  for(let i=0;i<6&&state.dyntopo;i++){
    querySphere(hit.point,state.radius); if(selCount>=12) break;
    dyntopoAfter(sel,0,'split'); if(!raycastMesh(x,y)) return false;
  }
  return true;
}
function strokeBegin(x,y,tool){
  if(stroking||!raycastMesh(x,y)) return false;
  stroking=true; strokeTool=tool||activeTool(); recordBegin();
  if(isMove(strokeTool)){ if(refineForGrab(x,y)) moveBegin(strokeTool==='topo'); else selCount=0; }
  else if(strokeTool==='snake'){ if(refineForGrab(x,y)) snakeBegin(); else tipV=0; }
  else { dab(); dabX=x; dabY=y; }
  placeRing(); flushGPU(); return true;
}
function brushPx(){ return state.radius/(Math.max(hit.t,1e-3)*Math.tan(camera.fov*Math.PI/360))*(innerHeight/2); }
// Dabs land every 20% of the on-screen radius, however fast the finger moves.
function dabAlong(x,y){
  const dx=x-dabX, dy=y-dabY, d=Math.hypot(dx,dy), sp=Math.max(2,brushPx()*0.2);
  if(d<sp) return;
  const n=Math.min(16,Math.floor(d/sp)), ux=dx/d, uy=dy/d;
  for(let k=1;k<=n;k++) if(raycastMesh(dabX+ux*sp*k,dabY+uy*sp*k)) dab();
  if(n===16){ dabX=x; dabY=y; } else { dabX+=ux*sp*n; dabY+=uy*sp*n; }
}
function strokeMove(x,y){
  if(!stroking) return;
  if(isMove(strokeTool)) moveUpdate(x,y); else if(strokeTool==='snake') snakeUpdate(x,y); else dabAlong(x,y);
  if(raycastMesh(x,y)) placeRing(); flushGPU();
}
function strokeEnd(){ if(!stroking) return; splitHook=null; recordEnd(); stroking=false; }
function strokeCancel(){ if(!stroking) return; splitHook=null; cancelRecording(); flushGPU(); stroking=false; ring3.visible=false; }
function hover(x,y){ if(raycastMesh(x,y)) placeRing(); else ring3.visible=false; }

/* =====================================================================
   13. WHOLE-MESH ACCESS (modelling, import, save)
   Snapshots keep raw slots, dead ones included, because older undo steps refer to
   vertices and faces by slot number.
   ===================================================================== */
function snapshot(){ return {nV,nF,pos:pos.slice(0,nV*3),col:col.slice(0,nV*3),idx:idx.slice(0,nF*3),alive:alive.slice(0,nF),
  pd:pd.slice(0,nV*PK),pk:PK,layers:layers.map(l=>({...l})),activeL}; }
const layersOk=(ls,pk,n,D)=>Array.isArray(ls)&&ls.length>=1&&ls.length<=MAX_LAYERS&&(strideOf(ls.length)===pk||tailed(pk,ls.length))&&D&&D.length>=n*pk;
// Whether the engine still holds exactly this snapshot. Comparing takes a few milliseconds; loading a mesh again
// rebuilds everything and sends it all to the graphics chip, which takes a phone seconds.
const alike=(a,b,n)=>{ if(!b||b.length<n) return false; for(let i=0;i<n;i++) if(a[i]!==b[i]) return false; return true; };
function holds(s){ return !!s&&s.nV===nV&&s.nF===nF&&s.pk===PK&&s.activeL===activeL&&JSON.stringify(s.layers)===JSON.stringify(layers)&&alike(alive,s.alive,nF)&&alike(idx,s.idx,nF*3)&&alike(pos,s.pos,nV*3)&&alike(pd,s.pd,nV*PK); }
function restore(s){
  const oldF=nF; nV=s.nV; nF=s.nF; pos.set(s.pos); col.set(s.col); idx.set(s.idx); alive.set(s.alive);
  if(layersOk(s.layers,s.pk,s.nV,s.pd)){ layers=s.layers.map(l=>({...l})); PK=s.pk; setTail(tailed(PK,layers.length)); activeL=Math.min(s.activeL||0,layers.length-1); needPd(nV); pd.set(s.pd.length>nV*PK?s.pd.subarray(0,nV*PK):s.pd); }
  else { layers=[{name:'Base',visible:true,opacity:1}]; PK=3; setTail(false); activeL=0; needPd(nV); pd.set(s.col); }   // older snapshots: their colours become the Base layer
  if(oldF>nF){ alive.fill(0,nF,oldF); } for(let v=0;v<nV;v++) compose(v); fullRebuild();
}
// Make the change from `before` to the current mesh one undo step. Which paint layer is picked
// is not part of the step, unless the step changes the layers themselves.
function commit(before,layerEdit){
  const after=snapshot();
  pushUndo({bytes:(before.nV+after.nV)*24+(before.pd?.length||0)*4+after.pd.length*4+(before.nF+after.nF)*13, apply(undoing){ const on=activeL; restore(undoing?before:after); if(!layerEdit) activeL=Math.min(on,layers.length-1); }});
  onChange();
}
// Compact copy: live vertices only. P positions, C colours as seen, F triangle indices,
// D paint bundles (PK numbers per vertex) with the layer list that reads them.
function getMesh(){
  const map=new Int32Array(nV).fill(-1), P=[],C=[],F=[],D=[]; let n=0;
  for(let f=0;f<nF;f++){ if(!alive[f]) continue;
    for(let k=0;k<3;k++){ const v=idx[f*3+k]; if(map[v]<0){ map[v]=n++; P.push(pos[v*3],pos[v*3+1],pos[v*3+2]); C.push(col[v*3],col[v*3+1],col[v*3+2]); for(let j=0;j<PK;j++) D.push(pd[v*PK+j]); } F.push(map[v]); } }
  return {P,C,F,D,layers:layers.map(l=>({...l})),activeLayer:activeL};
}
// Colours as seen, from paint bundles and a layer list (for meshes outside the engine).
function composeArray(D,ls,n){ const pk=D.length/n, C=new Float32Array(n*3);
  for(let v=0;v<n;v++){ const o=v*pk; let r,g,b; if(ls[0].visible){ r=D[o]; g=D[o+1]; b=D[o+2]; } else { r=BASE.r; g=BASE.g; b=BASE.b; }
    for(let i=1;i<ls.length;i++){ if(!ls[i].visible) continue; const q=o+4*i-1, a=D[q+3]*ls[i].opacity; if(a>0){ r+=(D[q]-r)*a; g+=(D[q+1]-g)*a; b+=(D[q+2]-b)*a; } }
    C[v*3]=r; C[v*3+1]=g; C[v*3+2]=b; } return C; }
// Turn plain arrays into snapshot form. Faces reusing a directed edge are dropped: the half-edge
// structure cannot hold them. Returns an error string on failure.
function prepare({P,C,F,D,layers:ls,activeLayer}){
  if(P.length/3>MAX_V*0.8||F.length/3>MAX_F*0.8) return `Too big: ${Math.round(F.length/3).toLocaleString()} triangles (limit ${(MAX_F*0.8).toLocaleString()}).`;
  const W=P.length/3, used=new Set(), G=[];
  for(let i=0;i<F.length;i+=3){ const a=F[i],b=F[i+1],c=F[i+2]; if(a===b||b===c||a===c) continue;
    const k=[a*W+b,b*W+c,c*W+a]; if(k.some(x=>used.has(x))) continue; k.forEach(x=>used.add(x)); G.push(a,b,c); }
  if(!G.length) return 'That would leave an empty mesh.';
  const lay=Array.isArray(ls)&&ls.length>=1&&ls.length<=MAX_LAYERS&&D&&(D.length===W*strideOf(ls.length)||tailed(D.length/W,ls.length))?ls.map((l,i)=>({name:String(l.name||(i?'Layer '+i:'Base')).slice(0,40),visible:l.visible!==false,opacity:Number.isFinite(+l.opacity)&&l.opacity!==null&&l.opacity!==''?Math.min(1,Math.max(0,+l.opacity)):1})):null;
  const pdA=lay?Float32Array.from(D):Float32Array.from(C||[]), L=lay||[{name:'Base',visible:true,opacity:1}];
  if(!lay&&pdA.length!==W*3) return 'The colours in there don\'t match the shape.';
  return {nV:W,nF:G.length/3,pos:Float32Array.from(P),col:lay?composeArray(pdA,L,W):pdA.slice(),idx:Uint32Array.from(G),alive:new Uint8Array(G.length/3).fill(1),
    pd:pdA,pk:pdA.length/W,layers:L,activeL:Math.min(activeLayer||0,L.length-1)};
}
function setMesh(m){ const d=prepare(m); if(typeof d==='string') return d; restore(d); return null; }
// Both sides of every triangle under a screen point, nearest first (joint placement).
function rayAll(x,y){
  ndc.set(x/innerWidth*2-1,-(y/innerHeight)*2+1); ray.setFromCamera(ndc,camera);
  const o=ray.ray.origin,d=ray.ray.direction,A=new THREE.Vector3(),B=new THREE.Vector3(),Cc=new THREE.Vector3(),h=new THREE.Vector3(),out=[];
  for(let f=0;f<nF;f++){ if(!alive[f]) continue; A.fromArray(pos,idx[f*3]*3);B.fromArray(pos,idx[f*3+1]*3);Cc.fromArray(pos,idx[f*3+2]*3);
    if(ray.ray.intersectTriangle(A,B,Cc,false,h)) out.push(h.distanceTo(o)); }
  out.sort((a,b)=>a-b); return {dist:out, at:t=>d.clone().multiplyScalar(t).add(o)};
}
/* Layer edits. Everything is an undo step except picking the layer to paint on. Settings
   (name, Hide, opacity) must be steps: whole-mesh steps carry them, so a setting changed
   outside the undo order would be lost by undoing something older. */
function recomposeAll(){ for(let v=0;v<nV;v++) compose(v); dMin=0; dMax=nV-1; flushGPU(); onChange(); }
// New layer list; from[j] is the old index of new layer j (-1: a new, empty layer). Base stays at 0.
function repack(ls,from){ const npk=strideOf(ls.length)+TL, out=new Float32Array(Math.max(nV+4096,1024)*npk);
  for(let v=0;v<nV;v++){ const o=v*PK, n=v*npk; out[n]=pd[o]; out[n+1]=pd[o+1]; out[n+2]=pd[o+2];
    for(let j=1;j<ls.length;j++){ const f=from[j]; if(f>0){ const q=o+4*f-1, p=n+4*j-1; out[p]=pd[q]; out[p+1]=pd[q+1]; out[p+2]=pd[q+2]; out[p+3]=pd[q+3]; } }
    for(let k=1;k<=TL;k++) out[n+npk-k]=pd[o+PK-k]; }
  layers=ls; PK=npk; pd=out; }
function layerStep(fn){ if(stroking) return 'Finish the stroke first.'; const b=snapshot(), err=fn(); if(err) return err; for(let v=0;v<nV;v++) compose(v); dMin=0; dMax=nV-1; flushGPU(); commit(b,true); return null; }
function setLayers(s){ s.forEach((l,i)=>{ if(layers[i]) layers[i]={...l}; }); recomposeAll(); }
function pushSettings(before){ const after=L.list; if(JSON.stringify(before)!==JSON.stringify(after)) pushUndo({bytes:500,apply(u){ setLayers(u?before:after); }}); onChange(); }
const keepIdx=n=>[...Array(n).keys()];
const L={
  get list(){ return layers.map(l=>({...l})); }, get active(){ return activeL; }, MAX:MAX_LAYERS,
  setActive(i){ if(i>=0&&i<layers.length){ activeL=i; onChange(); } },
  setVisible(i,v){ if(!layers[i]) return; const b=L.list; layers[i].visible=!!v; recomposeAll(); pushSettings(b); },
  // A slider being dragged: no undo step until pushSettings(the list from before).
  setOpacity(i,o){ if(!layers[i]) return; layers[i].opacity=Math.min(1,Math.max(0,o)); recomposeAll(); },
  rename(i,n){ n=String(n||'').trim().slice(0,40); if(!layers[i]||!n) return; const b=L.list; layers[i].name=n; pushSettings(b); },
  pushSettings,
  add(){ return layerStep(()=>{ if(layers.length>=MAX_LAYERS) return `Up to ${MAX_LAYERS} layers.`; let k=layers.length, name; do name='Layer '+k++; while(layers.some(l=>l.name===name));
    const at=activeL+1, from=keepIdx(layers.length); from.splice(at,0,-1); const ls=layers.map(l=>l); ls.splice(at,0,{name,visible:true,opacity:1}); repack(ls,from); activeL=at; }); },
  remove(i){ return layerStep(()=>{ if(i<1||i>=layers.length) return "The Base layer can't be deleted. Clear it instead."; const from=keepIdx(layers.length); from.splice(i,1); repack(layers.filter((l,j)=>j!==i),from); activeL=Math.min(i-1,layers.length-1); }); },
  move(i,d){ const j=i+d; return layerStep(()=>{ if(i<1||j<1||j>=layers.length) return 'The Base layer stays at the bottom.'; const from=keepIdx(layers.length); [from[i],from[j]]=[from[j],from[i]]; const ls=layers.slice(); [ls[i],ls[j]]=[ls[j],ls[i]]; repack(ls,from); if(activeL===i) activeL=j; else if(activeL===j) activeL=i; }); },
  // Stack layer i onto the one below, at its current opacity, as one layer.
  mergeDown(i){ return layerStep(()=>{ if(i<1||i>=layers.length) return 'Nothing below to merge into.'; const op=layers[i].opacity, t=4*i-1, b=4*(i-1)-1;
    for(let v=0;v<nV;v++){ const o=v*PK, at=pd[o+t+3]*op; if(at<=0) continue;
      if(i===1){ for(let k=0;k<3;k++) pd[o+k]+=(pd[o+t+k]-pd[o+k])*at; if(TL) pd[o+PK-1]*=1-at; }
      else { const ab=pd[o+b+3], oa=at+ab*(1-at); for(let k=0;k<3;k++) pd[o+b+k]=(pd[o+t+k]*at+pd[o+b+k]*ab*(1-at))/oa; pd[o+b+3]=oa; } }
    const from=keepIdx(layers.length); from.splice(i,1); repack(layers.filter((l,j)=>j!==i),from); activeL=i-1; }); },
  clear(i){ return layerStep(()=>{ if(!layers[i]) return 'No such layer.'; for(let v=0;v<nV;v++){ const o=v*PK; if(i===0){ const has=TL&&(pd[o+PK-3]||pd[o+PK-2]), c=has?WHITE:BASE; pd[o]=c.r; pd[o+1]=c.g; pd[o+2]=c.b; if(has) pd[o+PK-1]=1; } else pd[o+4*i+2]=0; } }); },
};
const api={THREE,pos,col,nrm,idx,alive,twin,faceN,mesh,state,hit,ring:ring3,undoStack,redoStack,nxt,
  strokeBegin,strokeMove,strokeEnd,strokeCancel,hover,raycastMesh,rayAll,undo,redo,pushUndo,
  recordBegin,record,recordEnd,cancelRecording,updateLocal,flushGPU,markDirty,fullRebuild,
  snapshot,restore,holds,commit,getMesh,setMesh,prepare,activeTool,BASE,layers:L,paintVert,composeArray,
  setRadius(r){ state.radius=Math.min(1,Math.max(0.02,r)); onChange(); },
  get nV(){return nV}, get nF(){return nF}, get tris(){return nF-freeF.length}, get verts(){return nV-freeV.length}, get stroking(){return stroking},
  check(){ let bad=0,live=0,boundary=0;
    for(let f=0;f<nF;f++){ if(!alive[f]) continue; live++;
      for(let k=0;k<3;k++){ const h=f*3+k,t=twin[h]; if(t<0){boundary++;continue;}
        if(twin[t]!==h||idx[t]!==idx[nxt(h)]||idx[nxt(t)]!==idx[h]||!alive[t/3|0]) bad++;
        if(edgeMap.get(ek(idx[h],idx[nxt(h)]))!==h) bad++; } }
    return {live,bad,boundary}; }};
return api;
}
