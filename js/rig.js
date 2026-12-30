// Rig mode. The rig edits one character's skeleton: the character the active object belongs
// to. Joints store {id, name, p: rest position, parent: index, q: pose rotation, o: root
// offset, m: id of the joint on the other side}.
// Intended behaviour:
//  - Add: tap the character; the joint lands mid-way through the thickest part there and
//    becomes a child of the selected joint. Tapping a joint selects it instead
//  - Move: drag a joint's rest position
//  - Pose: drag a joint and its parent bone swings to follow; drag the root to move all
//  - Twist: drag across a joint to turn it around its own bone, with everything below it
//  - a new pose or slider value, also by undo, only moves the bones of the model that is there. It is built again
//    when something else changed: a mesh, its paint, a joint's place, a slider's shape (see `made`)
//  - Mirror: all four also happen on the other side (x), around the character's middle
//  - every visible object of the character follows the pose, by its `follow` setting:
//    'auto' (weights set by hand, else nearest bones), 'near' (nearest bones), a joint id
//    (that joint only, so it never bends) or 'none'
// Weights are looked up again whenever posing starts, so sculpting after rigging never
// leaves stale weights.
import {cleanPop} from './popin.js';
import * as THREE from 'three';
import {dress} from './finish.js';
import {labelAttribute} from './label.js';
import {wearSpots} from './spots.js';
import {cleanGround} from './floor.js';
import {cleanShapes,pointCloud,movesFor,amount,poser,restOf,cleanPoses,cleanAnims} from './morph.js';
export const MAX_JOINTS=64;
const copy=j=>JSON.parse(JSON.stringify(j)), num=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);

// A joint that swings, and the balls hair stays out of: see swing.js.
function cleanSwing(w){ if(!w||typeof w!=='object') return null; const n=(x,lo,hi,d)=>Number.isFinite(x)?Math.min(hi,Math.max(lo,x)):d; return {hz:n(w.hz,.3,15,4),damp:n(w.damp,0,2,.3),hang:n(w.hang,0,2,.1),limit:n(w.limit,1,120,30),...(num(w.tip,3)?{tip:[...w.tip]}:{})}; }
// Joints from files and older saves: give ids and names, drop broken values and loops.
export function cleanJoints(a){ if(!Array.isArray(a)) return []; a=a.slice(0,MAX_JOINTS); if(!a.every(j=>num(j?.p,3))) return [];
  const ids=new Set(), names=new Set(); let next=1+Math.max(0,...a.flatMap(j=>[j.id,...Array.isArray(j.was)?j.was:[]]).filter(Number.isInteger));
  const out=a.map((j,i)=>{ const id=Number.isInteger(j.id)&&!ids.has(j.id)?j.id:next++; ids.add(id); const b=String(j.name||'Joint '+(i+1)).slice(0,40); let name=b,k=2; while(names.has(name)) name=b+' '+k++; names.add(name);
    const r={id,name,p:[...j.p],parent:Number.isInteger(j.parent)&&j.parent>=0&&j.parent<a.length&&j.parent!==i?j.parent:-1,q:num(j.q,4)&&Math.hypot(...j.q)>.01?[...j.q]:[0,0,0,1]}; if(num(j.o,3)) r.o=[...j.o]; if(Number.isInteger(j.m)) r.m=j.m; const w=cleanSwing(j.swing); if(w) r.swing=w; const R=Array.isArray(j.round)?j.round.filter(q=>num(q,4)&&q[3]>0).slice(0,12):[]; if(R.length) r.round=R.map(q=>[...q]); if(Array.isArray(j.was)) r.was=j.was.filter(Number.isInteger).slice(0,MAX_JOINTS); return r; });
  out.forEach((j,i)=>{ const seen=new Set([i]); for(let p=j.parent;p>=0;p=out[p].parent){ if(seen.has(p)){ j.parent=-1; break; } seen.add(p); } }); return out; }
// Saves from before characters kept joints on each object. Each rigged object becomes a
// character; the rest join the nearest one. With one rig or none, everything is one character.
export function toCharacters(s){
  if(Array.isArray(s.characters)&&s.characters.length) return {...s,characters:s.characters.map((c,i)=>{ const joints=cleanJoints(c?.joints), ground=cleanGround(c?.ground,joints), pop=cleanPop(c?.pop); return {name:String(c?.name||'Character '+(i+1)).slice(0,40),joints,shapes:cleanShapes(c?.shapes),poses:cleanPoses(c?.poses),...(c?.anims?.length?{anims:cleanAnims(c.anims)}:{}),...(ground?{ground}:{}),...(pop?{pop}:{})}; }),
    objects:s.objects.map(o=>({...o,character:s.characters[o.character]?o.character:0,follow:Number.isInteger(o.follow)||['none','near'].includes(o.follow)?o.follow:'auto'}))};
  const mid=o=>{ const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9]; for(let i=0;i<o.P.length;i++){ a[i%3]=Math.min(a[i%3],o.P[i]); b[i%3]=Math.max(b[i%3],o.P[i]); } return a.map((x,k)=>(x+b[k])/2); };
  const rigged=s.objects.filter(o=>o.joints?.length), at=rigged.map(mid), near=o=>{ const m=mid(o); let k=0,d=1e9; at.forEach((c,i)=>{ const q=Math.hypot(c[0]-m[0],c[1]-m[1],c[2]-m[2]); if(q<d){ d=q; k=i; } }); return k; };
  const characters=rigged.length>1?rigged.map(o=>({name:o.name,joints:cleanJoints(o.joints)})):[{name:'Character 1',joints:cleanJoints(rigged[0]?.joints)}];
  return {...s,characters,objects:s.objects.map(o=>{ const {joints,...r}=o; return {...r,follow:'auto',character:rigged.length>1?(rigged.includes(o)?rigged.indexOf(o):near(o)):0}; })}; }

// Weights by distance to the nearest bones.
function nearest(P,joints){
  const n=P.length/3, J=joints.length, si=new Uint16Array(n*4), sw=new Float32Array(n*4), seg=[];
  joints.forEach((j,i)=>{ const kids=joints.filter(k=>k.parent===i); if(kids.length) kids.forEach(k=>seg.push([i,j.p,k.p])); else seg.push([i,j.p,j.p]); });
  const best=new Float64Array(J), o=[0,0,0,0], K=Math.min(4,J);
  for(let v=0;v<n;v++){ best.fill(Infinity); const x=P[v*3],y=P[v*3+1],z=P[v*3+2];
    for(const [i,a,b] of seg){ const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],l=ux*ux+uy*uy+uz*uz;
      const t=l?Math.max(0,Math.min(1,((x-a[0])*ux+(y-a[1])*uy+(z-a[2])*uz)/l)):0;
      const d=(x-a[0]-ux*t)**2+(y-a[1]-uy*t)**2+(z-a[2]-uz*t)**2; if(d<best[i]) best[i]=d; }
    let c=0; for(let i=0;i<J;i++){ let k=c<K?c++:best[i]<best[o[K-1]]?K-1:-1; if(k<0) continue; while(k>0&&best[i]<best[o[k-1]]){ o[k]=o[k-1]; k--; } o[k]=i; }   // the nearest four, in order
    let s=0; for(let k=0;k<K;k++) s+=1/(best[o[k]]**2+1e-6); for(let k=0;k<K;k++){ si[v*4+k]=o[k]; sw[v*4+k]=1/(best[o[k]]**2+1e-6)/s; } }
  return {si,sw};
}
/* Weights set by hand. An object may carry `skin`: a cloud of points {P, j: 4 joint ids each,
   w: 4 weights each}. The mesh looks its weights up from the points around it, so sculpting,
   added detail and undo never have to touch them. A deleted joint leaves its id on the joint
   that took over (`was`), so its weights move there. */
export function cleanSkin(s){ const n=s?.P?.length/3, all=(a,l)=>a?.length===l&&Array.prototype.every.call(a,Number.isFinite); return n>0&&Number.isInteger(n)&&all(s.P,n*3)&&all(s.j,n*4)&&all(s.w,n*4)?{P:Float32Array.from(s.P),j:Uint16Array.from(s.j),w:Float32Array.from(s.w)}:null; }
function fromSkin(P,joints,skin){ const n=P.length/3, at=new Map(), J=joints.length, si=new Uint16Array(n*4), sw=new Float32Array(n*4), sum=new Float64Array(J), lost=[], cloud=pointCloud(skin.P);
  joints.forEach((q,i)=>{ for(const id of [q.id,...q.was||[]]) at.set(id,i); }); const to=Int32Array.from(skin.j,id=>at.get(id)??-1);
  for(let v=0;v<n;v++){ const m=cloud.near(P,v); sum.fill(0); let s=0;
    for(let c=0;c<m;c++){ const i=cloud.i[c], q=1/(cloud.d[c]+1e-9); for(let k=i*4;k<i*4+4;k++) if(skin.w[k]>0&&to[k]>=0){ const w=skin.w[k]*q; sum[to[k]]+=w; s+=w; } }
    if(!s){ lost.push(v); continue; }
    let all=0; for(let k=0;k<4;k++){ let b=0; for(let i=1;i<J;i++) if(sum[i]>sum[b]) b=i; if(!(sum[b]>0)) break; si[v*4+k]=b; sw[v*4+k]=sum[b]; all+=sum[b]; sum[b]=0; } for(let k=v*4;k<v*4+4;k++) sw[k]/=all; }
  if(lost.length){ const r=nearest(P,joints); for(const v of lost) for(let k=v*4;k<v*4+4;k++){ si[k]=r.si[k]; sw[k]=r.sw[k]; } }
  return {si,sw}; }
// follow: 'auto' = set by hand if there is a skin, else nearest bones; 'near' = always nearest.
export function weightsFor(P,joints,follow='auto',skin=null){ const only=joints.findIndex(j=>j.id===follow||j.was?.includes(follow));
  if(only>=0){ const n=P.length/3, si=new Uint16Array(n*4), sw=new Float32Array(n*4); for(let v=0;v<n;v++){ si[v*4]=only; sw[v*4]=1; } return {si,sw}; }
  return skin&&follow!=='near'?fromSkin(P,joints,skin):nearest(P,joints); }
const cache=new WeakMap();      // a mesh that hasn't changed keeps its weights
function weights({m,follow,skin},joints){ const key=JSON.stringify([follow,joints.map(j=>[j.id,j.p,j.parent,j.was])]); let w=cache.get(m); if(w?.key!==key||w.skin!==skin){ w={key,skin,...weightsFor(m.P,joints,follow,skin)}; cache.set(m,w); } return w; }
const moved=new WeakMap();      // likewise for shapes
function moves({m,morph}){ let w=moved.get(m); if(w?.morph!==morph) moved.set(m,w={morph,at:movesFor(m.P,morph)}); return w.at; }
const lit=g=>{ g.deleteAttribute('normal'); g.computeVertexNormals(); return g.attributes.normal.array; };
// Where the joints take a point, as 12 numbers (rows) each. joints: the pose.
function bonesAt(joints,shapes,full){ const g=buildSkinned([],joints,true); settle(g,joints,shapes,full); g.root.updateMatrixWorld(true); return g.bones.map((b,i)=>{ const e=new THREE.Matrix4().multiplyMatrices(b.matrixWorld,g.skeleton.boneInverses[i]).elements; return [e[0],e[4],e[8],e[12],e[1],e[5],e[9],e[13],e[2],e[6],e[10],e[14]]; }); }
// An automatic shape is only seen in its pose, so it is lit for that pose: bones alone would
// light skin that stretches around a joint as if it were pleated.
function posedNormals(g,joints,s,w){ const pose=poser(w.si,w.sw,bonesAt(joints.map(j=>({...j,o:undefined,q:j.id===s.joint||j.was?.includes(s.joint)?s.q:[0,0,0,1]})))), a=g.attributes.position.array, o=[0,0,0], P=a.slice(); for(let v=0;v<a.length/3;v++) P.set(pose.point(a,v,o),v*3);
  g.setAttribute('position',new THREE.BufferAttribute(P,3)); const N=lit(g); for(let v=0;v<N.length/3;v++){ const n=pose.back(v,[N[v*3],N[v*3+1],N[v*3+2]]), l=Math.hypot(...n)||1; for(let k=0;k<3;k++) N[v*3+k]=n[k]/l; } return N; }
// parts: [{id,name,m:{P,C,F},follow,skin,morph}]. All of them share one set of bones.
// shapes: the character's shapes. They become morph targets, blended before the bones.
// finish: see finish.js.
// spots: see spots.js. Sized by the pose, like shapes.
export function buildSkinned(parts,joints,posed,shapes=[]){
  const root=new THREE.Group();
  const bones=joints.map(j=>{ const b=new THREE.Bone(); b.name=j.name; const p=j.parent>=0?joints[j.parent].p:[0,0,0]; b.position.set(j.p[0]-p[0],j.p[1]-p[1],j.p[2]-p[2]); return b; });
  const out=parts.map(q=>{ const {id,name,m}=q, w=weights(q,joints);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(m.P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(m.C,3)); g.setIndex(Array.from(m.F)); g.computeVertexNormals(); const lb=q.label&&labelAttribute(m); if(lb) g.setAttribute('label',lb);
    g.setAttribute('skinIndex',new THREE.BufferAttribute(w.si,4)); g.setAttribute('skinWeight',new THREE.BufferAttribute(w.sw,4));
    const D=q.morph?moves(q):null, mine=D?shapes.filter(s=>D.has(s.id)):[];
    if(mine.length){ g.morphTargetsRelative=true; g.morphAttributes.position=[]; g.morphAttributes.normal=[]; const n0=g.attributes.normal.array, t=new THREE.BufferGeometry(); t.setIndex(g.index);
      for(const s of mine){ const d=D.get(s.id); t.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(m.P,(x,i)=>x+d[i]),3)); const N=s.joint===undefined?lit(t):posedNormals(t,joints,s,w); const a=new THREE.BufferAttribute(d,3), b=new THREE.BufferAttribute(N.map((x,i)=>x-n0[i]),3); a.name=b.name=s.name; g.morphAttributes.position.push(a); g.morphAttributes.normal.push(b); } }
    const mesh=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.05,side:THREE.DoubleSide,flatShading:m.F.length<1200})); dress(mesh.material,q.finish); const spot=q.spots?wearSpots(mesh.material,q.spots):null; mesh.name=name; mesh.frustumCulled=false; if(mine.length) mesh.updateMorphTargets(); root.add(mesh); return {id,mesh,shapes:mine,spot}; });
  joints.forEach((j,i)=>(j.parent>=0?bones[j.parent]:root).add(bones[i])); root.updateMatrixWorld(true);
  const sk=new THREE.Skeleton(bones); for(const p of out) p.mesh.bind(sk,new THREE.Matrix4());
  if(posed) joints.forEach((j,i)=>{ bones[i].quaternion.fromArray(j.q); if(j.o) bones[i].position.add(new THREE.Vector3(...j.o)); });
  const made={root,bones,parts:out,skeleton:sk}; blend(made,posed?joints:joints.map(j=>({...j,q:[0,0,0,1],o:undefined})),shapes); return made;
}
// Put the bones where the shapes say they rest now. Skin and bones move together: the skin by its
// morph target, the bones here, so each part still turns around its own joint.
function settle({bones,skeleton},joints,shapes,full){ if(!shapes?.some(s=>s.joints)) return; const R=restOf(joints,shapes,full);
  joints.forEach((j,i)=>{ const p=R[j.parent]||[0,0,0], o=j.o||[0,0,0]; bones[i].position.set(R[i][0]-p[0]+o[0],R[i][1]-p[1]+o[1],R[i][2]-p[2]+o[2]); skeleton.boneInverses[i].makeTranslation(-R[i][0],-R[i][1],-R[i][2]); }); }

// Show each part's shapes as far as the pose and sliders say.
function blend(skin,joints,shapes){ if(!skin) return; settle(skin,joints,shapes); for(const p of skin.parts) p.shapes.forEach((s,k)=>{ p.mesh.morphTargetInfluences[k]=amount(shapes.find(q=>q.id===s.id)||s,joints,shapes); }); for(const p of skin.parts) p.spot?.(joints); }

// host: the object list. shapes() this character's shapes. parts() visible objects of this character, veil(ids) hides their
// resting copies, light(on) shows the character undimmed, middle() {x,w} its centre and
// width, through(x,y) the thickest part under a screen point.
export function createRig({E,scene,camera,toast,onChange,host}){
  let joints=[],sel=-1,skin=null,drag=null,owner=null; const st={tool:'add',mirror:false,hide:false}; let held=null;      // held: the object being sculpted as a shape, in its pose
  const grp=new THREE.Group(); scene.add(grp); const ball=new THREE.SphereGeometry(1,16,12);
  const mats=[0xf3f5f7,0xffa63d].map(c=>new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));
  const line=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xf3f5f7,depthTest:false,transparent:true,opacity:.8})); line.renderOrder=8; line.frustumCulled=false; grp.add(line);
  const balls=[], posing=()=>st.tool==='pose'||st.tool==='twist'||st.tool==='spot';
  const at=i=>skin?skin.bones[i].getWorldPosition(new THREE.Vector3()):new THREE.Vector3(...joints[i].p);
  function draw(){
    while(balls.length>joints.length) grp.remove(balls.pop());
    while(balls.length<joints.length){ const b=new THREE.Mesh(ball,mats[0]); b.renderOrder=9; balls.push(b); grp.add(b); }
    if(skin) skin.root.updateMatrixWorld(true);
    const L=[]; joints.forEach((j,i)=>{ const p=at(i); balls[i].position.copy(p); balls[i].material=mats[i===sel?1:0]; if(j.parent>=0) L.push(...at(j.parent).toArray(),...p.toArray()); });
    line.geometry.dispose(); line.geometry=new THREE.BufferGeometry(); line.geometry.setAttribute('position',new THREE.Float32BufferAttribute(L,3));
  }
  // constant on-screen joint size at any zoom
  function tick(){ line.visible=!st.hide&&!held&&st.tool!=='spot'; for(const b of balls) b.visible=line.visible; for(const b of balls) b.scale.setScalar(camera.position.distanceTo(b.position)*.011); }
  const get=()=>copy(joints);
  // who: the character these joints belong to. The selection only survives within one character.
  function set(j,who=owner){ joints=j; if(who!==owner){ owner=who; sel=joints.length-1; } if(sel>=joints.length) sel=joints.length-1; refresh(); }
  // A new pose for the same skeleton, shown without building the skin again.
  function put(j){ joints=j; if(skin) joints.forEach((q,i)=>skin.bones[i].quaternion.fromArray(q.q)); blend(skin,joints,host().shapes()); draw(); }
  // For animations: shows a pose and slider values without changing the real ones. null goes back.
  function preview(j,shapes){ if(!skin) return; j||=joints; joints.forEach((_,i)=>{ const p=j[i].parent>=0?j[j[i].parent].p:[0,0,0], o=j[i].o||[0,0,0]; skin.bones[i].quaternion.fromArray(j[i].q); skin.bones[i].position.set(...[0,1,2].map(a=>j[i].p[a]-p[a]+o[a])); }); blend(skin,j,shapes||host().shapes()); }
  function push(before){ const after=get(); E.pushUndo({bytes:4000,apply(u){ set(copy(u?before:after)); }}); onChange(); }
  function dropSkin(){ if(!skin) return; scene.remove(skin.root); for(const {mesh:m} of skin.parts){ m.geometry.dispose(); m.material.dispose(); m.children.forEach(c=>c.material?.dispose()); } skin.skeleton.dispose(); skin=null; host().veil(null); }
  // What a posed model was made of, apart from the pose and the slider values. The same again: it can stay.
  // The surface (shine and so on) isn't in it, as that is put on every frame.
  const made=(parts,shapes)=>[...parts.flatMap(p=>[p.id,p.name,p.m,p.follow,p.skin,p.morph,p.label,p.spots]),JSON.stringify([joints.map(({q,o,...j})=>j),shapes.map(({value,...s})=>s)])];
  let active=false, of=null;
  function refresh(){ if((active&&posing()||held)&&joints.length){ const parts=host().parts().filter(p=>p.follow!=='none'&&p.id!==held), shapes=host().shapes(), now=made(parts,shapes);
      if(skin&&of?.length===now.length&&now.every((x,i)=>x===of[i])) preview(null); else { dropSkin(); skin=buildSkinned(parts,joints,true,shapes); of=now; scene.add(skin.root); } host().veil(new Set(parts.map(p=>p.id))); } else dropSkin(); draw(); }
  function pick(x,y){ if(st.hide||st.tool==='spot') return -1; let b=-1,bd=30; joints.forEach((_,i)=>{ const p=at(i).project(camera), q=Math.hypot((p.x+1)/2*innerWidth-x,(1-p.y)/2*innerHeight-y); if(q<bd){bd=q;b=i;} }); return b; }
  const rc=new THREE.Raycaster(), pl=new THREE.Plane();
  function onPlane(x,y,through){ rc.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera); pl.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),through); return rc.ray.intersectPlane(pl,new THREE.Vector3())||through; }

  /* ---- the other side ---- */
  // Joint opposite i, or -1: its linked twin, else one sitting where the mirror image would.
  function twin(i,mid){ const j=joints[i], k=joints.findIndex(q=>q.id===j.m); if(k>=0) return k; const tol=mid.w*.03, x=2*mid.x-j.p[0]; if(Math.abs(j.p[0]-mid.x)<tol) return -1;
    return joints.findIndex((q,n)=>n!==i&&Math.hypot(q.p[0]-x,q.p[1]-j.p[1],q.p[2]-j.p[2])<tol); }
  const centred=(x,mid)=>Math.abs(x-mid.x)<mid.w*.04, flipQ=q=>[q[0],-q[1],-q[2],q[3]], pairMid=(i,k,mid)=>k<0?mid.x:(joints[i].p[0]+joints[k].p[0])/2;
  const freshId=()=>1+Math.max(0,...joints.flatMap(j=>[j.id,...j.was||[]]));
  function unique(n,skip=-1){ const has=x=>joints.some((j,i)=>i!==skip&&j.name===x); if(!has(n)) return n; const b=n.replace(/ \d+$/,''); let k=2; while(has(b+' '+k)) k++; return b+' '+k; }
  // The same name for the other side; '' if the name doesn't say a side.
  function otherName(n){ const m={left:'right',right:'left',l:'r',r:'l'}, r=n.replace(/\b(left|right)\b|(?<= )[lr]$/i,s=>{ const t=m[s.toLowerCase()]; return s===s.toUpperCase()?t.toUpperCase():s[0]===s[0].toUpperCase()?t[0].toUpperCase()+t.slice(1):t; }); return r===n?'':r; }
  const plain=()=>{ let k=joints.length+1; while(joints.some(j=>j.name.replace(/ [LR]$/,'')==='Joint '+k)) k++; return 'Joint '+k; };
  function pairNames(i,k,name){ let a=name, b=otherName(name); if(!b){ const left=joints[i].p[0]>=joints[k].p[0]; a=name+(left?' L':' R'); b=name+(left?' R':' L'); } joints[i].name=unique(a,i); joints[k].name=unique(b,k); }   // models face +z, so their left is +x
  function link(i,k){ joints[i].m=joints[k].id; joints[k].m=joints[i].id; }
  function addTwin(i,parent,mid){ const j=joints[i], k=joints.push({id:freshId(),name:'',p:[2*mid.x-j.p[0],j.p[1],j.p[2]],parent,q:flipQ(j.q)})-1; link(i,k); pairNames(i,k,j.name); return k; }

  function down(x,y){
    if(st.hide) return false; const i=pick(x,y), mid=st.mirror&&joints.length?host().middle():null;
    if(i>=0){ sel=i; drag={x,y,i,lx:x,ly:y,before:get(),moved:false,mid}; if(mid){ drag.k=twin(i,mid); drag.px=pairMid(i,drag.k,mid); drag.pk=joints[i].parent>=0?twin(joints[i].parent,mid):-1; drag.stay=drag.k<0&&centred(joints[i].p[0],mid); } draw(); onChange(); return true; }
    if(st.tool!=='add') return false;
    const spot=host().through(x,y); if(!spot) return false; drag={x,y,i:-1,spot,mid:st.mirror?host().middle():null}; return true;
  }
  function turn(i,q){ skin.bones[i].quaternion.copy(q); joints[i].q=q.toArray(); }
  // Rotate joint i by world rotation R, keeping the joints above it still.
  function rotate(i,R,other){ const b=skin.bones[i], par=b.parent.getWorldQuaternion(new THREE.Quaternion()); turn(i,new THREE.Quaternion(...joints[i].q).premultiply(par).premultiply(R).premultiply(par.invert()).normalize()); if(other>=0&&other!==i) turn(other,new THREE.Quaternion(...flipQ(joints[i].q))); }
  function move(x,y){ if(!drag) return; if(Math.hypot(x-drag.x,y-drag.y)>=8) drag.moved=true; if(!drag.moved||drag.i<0||st.tool==='add') return;
    const i=drag.i,j=joints[i];
    if(st.tool==='move'){ j.p=onPlane(x,y,at(i)).toArray(); if(drag.mid){ if(drag.stay) j.p[0]=drag.mid.x; else if(drag.k>=0) joints[drag.k].p=[2*drag.px-j.p[0],j.p[1],j.p[2]]; } }
    else if(skin&&st.tool==='twist'){ const c=at(i), ax=new THREE.Vector3(); joints.forEach((q,n)=>{ if(q.parent===i) ax.add(at(n).sub(c).normalize()); });
      if(ax.length()<.2&&j.parent>=0) ax.copy(c).sub(at(j.parent)); if(ax.lengthSq()<1e-8) ax.set(0,1,0); ax.normalize();
      // The near side of the bone follows the finger. End-on there is no "across", so sideways turns it.
      const r=new THREE.Vector3(),u=new THREE.Vector3(),b=new THREE.Vector3(); camera.matrixWorld.extractBasis(r,u,b); const v=ax.clone().cross(b); let sx=v.dot(r), sy=-v.dot(u); const l=Math.hypot(sx,sy); if(l<.2){ sx=1; sy=0; } else { sx/=l; sy/=l; }
      rotate(i,new THREE.Quaternion().setFromAxisAngle(ax,((x-drag.lx)*sx+(y-drag.ly)*sy)*.012),drag.k); drag.lx=x; drag.ly=y; }
    else if(skin){ const t=onPlane(x,y,at(i)); if(j.parent<0){ const p=new THREE.Vector3(...restOf(joints,host().shapes())[i]); j.o=t.sub(p).toArray(); skin.bones[i].position.copy(p).add(new THREE.Vector3(...j.o)); }
      else { const c=at(j.parent),u=at(i).sub(c).normalize(),w=t.sub(c); if(w.lengthSq()<1e-8) return; rotate(j.parent,new THREE.Quaternion().setFromUnitVectors(u,w.normalize()),drag.pk); } }
    blend(skin,joints,host().shapes()); draw();
  }
  function up(){ if(!drag) return; const d=drag; drag=null;
    if(d.i<0){ if(d.moved) return; const p=d.spot.toArray(), first=!joints.length, mid=d.mid; if(mid&&(first||centred(p[0],mid))) p[0]=mid.x; const pair=mid&&!first&&p[0]!==mid.x;
      if(joints.length+(pair?2:1)>MAX_JOINTS) return toast(MAX_JOINTS+' joints is the limit.');
      const before=get(), parent=first?-1:Math.max(sel,0), other=pair?twin(parent,mid):-1; const i=joints.push({id:freshId(),name:plain(),p,parent,q:[0,0,0,1]})-1; if(pair) addTwin(i,other>=0?other:parent,mid); sel=i; push(before); draw(); }
    else if(d.moved&&st.tool!=='add') push(d.before); }
  function cancel(){ if(!drag) return; const d=drag; drag=null; if(d.before&&d.moved) set(d.before); }
  // A deleted joint's children move up to its parent (a root's first child becomes the root).
  function drop(i){ const p=joints[i].parent; let heir=p; joints.forEach((j,n)=>{ if(j.parent===i){ if(heir<0){ heir=n; j.parent=-1; } else j.parent=heir; } });
    if(heir>=0) joints[heir].was=[...joints[heir].was||[],joints[i].id,...joints[i].was||[]];
    joints.splice(i,1); joints.forEach(j=>{ if(j.parent>i) j.parent--; }); return p>i?p-1:p; }
  function del(){ if(sel<0||!joints.length) return toast('Select a joint first.'); const before=get(), k=st.mirror?twin(sel,host().middle()):-1, other=joints[k]?.id; let p=drop(sel);
    if(other!==undefined){ const pid=joints[p]?.id, n=joints.findIndex(j=>j.id===other); drop(n); p=joints.findIndex(j=>j.id===pid); } sel=joints.length?Math.min(Math.max(p,0),joints.length-1):-1; push(before); refresh(); }
  function rename(name){ name=String(name||'').trim().slice(0,36); if(!name||!joints[sel]) return; const before=get(), k=joints.findIndex(q=>q.id===joints[sel].m); if(k>=0) pairNames(sel,k,name); else joints[sel].name=unique(name,sel); push(before); }
  // Give the selected joint and everything below it a mirrored copy, where there is none yet.
  function copyAcross(){ if(sel<0) return toast('Select a joint first.'); const before=get(), mid=host().middle(), to=new Map(), todo=[sel]; let n=0;
    while(todo.length){ const i=todo.shift(); joints.forEach((j,k)=>{ if(j.parent===i&&!to.has(k)) todo.push(k); }); const k=twin(i,mid); if(k>=0){ to.set(i,k); continue; } if(centred(joints[i].p[0],mid)||joints[i].parent<0){ to.set(i,i); continue; }
      if(joints.length>=MAX_JOINTS){ joints=before; draw(); return toast(MAX_JOINTS+' joints is the limit.'); }
      const p=joints[i].parent, pk=to.get(p)??twin(p,mid); to.set(i,addTwin(i,pk>=0?pk:p,mid)); n++; }
    if(!n) return toast('Nothing to copy: these joints are in the middle, or already have the other side.'); push(before); refresh(); toast(`Copied ${n} joint${n===1?'':'s'} to the other side.`); }
  // The joint an automatic shape would follow: the selected one, or the bone above it (dragging a tip turns that).
  function turnedJoint(turned){ const j=joints[sel], up=joints[j?.parent]; return j&&turned(j.q)?j:up&&turned(up.q)?up:null; }
  // Everything needed to sculpt one part in its pose: where its bones take each vertex of P.
  function poseFor(q,P,full){ const w=weightsFor(P,joints,q.follow,q.skin); return poser(w.si,w.sw,bonesAt(joints,host().shapes(),full)); }
  // Other growing spots on one part, without building the skin again.
  function wear(id,list,sel){ const p=skin?.parts.find(p=>p.id===id); if(!p||!p.spot&&!list.length) return; of=null;   // not what it was made of any more
    p.spot||=wearSpots(p.mesh.material,list); p.spot.list(list,sel); p.spot(joints); }
  // Which joint a finger is turning now (a tip turns the bone above it), as its id.
  const held_=()=>{ const j=drag&&joints[drag.i]; return j&&(st.tool==='twist'?j:joints[j.parent])?.id; };
  return {wear,turnedJoint,redraw:draw,get turning(){ return held_(); },poseFor,hold(id){ held=id; refresh(); },blend(){ blend(skin,joints,host().shapes()); draw(); },st,get,set,put,preview,down,move,up,cancel,del,refresh,tick,rename,copyAcross,hits:(x,y)=>pick(x,y)>=0,get joints(){return joints},get sel(){return sel},get selected(){return joints[sel]||null},get skin(){return skin},
    setTool(t){ if((t==='pose'||t==='twist'||t==='spot')&&joints.length<2) return toast('Add at least two joints first.'); st.tool=t; refresh(); },
    show(v){ active=v; grp.visible=v; host()?.light(v); refresh(); }};
}
