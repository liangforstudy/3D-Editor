// Scene objects. One object is active: it lives in the engine and every tool acts on it
// alone. The others are dimmed display meshes that cannot be edited.
// Intended behaviour:
//  - each object stores an engine snapshot (raw slots) plus its own joints. Switching puts
//    the active one back in its slot and loads the other, so old undo steps stay valid
//  - undoing an edit made on another object switches to that object first
//  - add, import, rename, duplicate, delete are scene edits: one undo step restoring the
//    whole list. Snapshots are shared between steps, so never modify one in place
//  - positions are baked into the vertices; objects have no transform of their own
import * as THREE from 'three';
export const SCENE_LIMIT=480000;

// Live vertices only, as plain arrays. Cached, because snapshots never change.
const packed=new WeakMap();
// C is the colour as seen. Paint layers come too (D bundles + layer list) when there is more
// than a plain Base layer, so saving and duplicating keep them.
export function compact(d){ let m=packed.get(d); if(m) return m;
  const lay=d.layers&&d.pd&&(d.layers.length>1||!d.layers[0].visible), pk=d.pk||3, map=new Int32Array(d.nV).fill(-1),P=[],C=[],F=[],D=[]; let n=0;
  for(let f=0;f<d.nF;f++){ if(!d.alive[f]) continue; for(let k=0;k<3;k++){ const v=d.idx[f*3+k]; if(map[v]<0){ map[v]=n++; for(let a=0;a<3;a++){ P.push(d.pos[v*3+a]); C.push(d.col[v*3+a]); } if(lay) for(let a=0;a<pk;a++) D.push(d.pd[v*pk+a]); } F.push(map[v]); } }
  m=lay?{P,C,F,D,layers:d.layers.map(l=>({...l})),activeLayer:d.activeL}:{P,C,F}; packed.set(d,m); return m; }

export function createObjects({E,R,scene,camera,toast,onChange,onSwitch}){
  let list=[{id:1,name:'Sphere',visible:true,data:null,joints:[]}], active=1, nextId=2, look=0;
  const grp=new THREE.Group(), shown=new Map(); scene.add(grp);
  const find=id=>list.find(o=>o.id===id), cur=()=>find(active);
  const clone=j=>JSON.parse(JSON.stringify(j));
  function stash(){ const o=cur(); if(o){ o.data=E.snapshot(); o.joints=R.get(); } }
  const EMPTY={nV:0,nF:0,pos:[],col:[],idx:[],alive:[],pd:[],pk:3,layers:[{name:'Base',visible:true,opacity:1}],activeL:0};
  function loadActive(){ const o=cur(); E.restore(o?o.data:EMPTY); onSwitch(); R.set(o?clone(o.joints):[]); sync(); onChange(); }
  function activate(id,quiet){ if(id===active||!find(id)) return; stash(); active=id; loadActive(); if(!quiet) toast('Editing '+cur().name); }
  // Keep display meshes in step with the list.
  function sync(){
    for(const [id,s] of shown){ const o=find(id); if(!o||id===active||!o.visible||s.data!==o.data){ grp.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); shown.delete(id); } }
    for(const o of list){ if(o.id===active||!o.visible||shown.has(o.id)) continue; const m=compact(o.data), g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(m.P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(m.C,3)); g.setIndex(m.F); g.computeVertexNormals();
      const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,color:0xa3abb1,roughness:.8,side:THREE.DoubleSide,flatShading:m.F.length<1200,wireframe:look===2})); mesh.userData.id=o.id; grp.add(mesh); shown.set(o.id,{mesh,data:o.data}); }
  }
  // Nearest inactive object under a screen point, or null.
  const rc=new THREE.Raycaster();
  function pick(x,y){ rc.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera); grp.updateMatrixWorld(true); const h=rc.intersectObjects(grp.children,false)[0]; return h?{id:h.object.userData.id,t:h.distance}:null; }
  // The inactive object in front of the active one at this point, or null. A drag there orbits.
  function covering(x,y){ if(!grp.children.length) return null; const p=pick(x,y); if(!p) return null; return E.raycastMesh(x,y)&&E.hit.t<=p.t?null:p.id; }

  const capture=()=>{ stash(); return {active,list:list.map(o=>({...o,joints:clone(o.joints)}))}; };
  function load(s){ list=s.list.map(o=>({...o,joints:clone(o.joints)})); active=s.active; loadActive(); }
  function edit(fn){ const b=capture(); fn(); loadActive(); const a=capture(); let bytes=0; for(const d of new Set([...b.list,...a.list].map(o=>o.data))) bytes+=d.nV*24+d.nF*13;
    E.pushUndo({obj:'scene',bytes,apply(u){ load(u?b:a); }}); onChange(); }
  function unique(n){ n=(n||'Object').trim().slice(0,40)||'Object'; const has=x=>list.some(o=>o.name===x); if(!has(n)) return n; const base=n.replace(/ \d+$/,''); let i=2; while(has(base+' '+i)) i++; return base+' '+i; }
  const trisOf=o=>o.id===active?E.tris:o.data.alive.reduce((a,b)=>a+b,0);
  const total=()=>list.reduce((n,o)=>n+trisOf(o),0);
  // parts: [{name,P,C,F,joints?}]. Returns usable parts as objects; throws if none fit.
  function make(parts,replace){ const out=[]; let n=replace?0:total();
    for(const p of parts){ const d=E.prepare(p); if(typeof d==='string'){ if(parts.length===1) throw Error(d); continue; } n+=d.nF; out.push({id:nextId++,name:p.name,visible:p.visible!==false,data:d,joints:p.joints||[]}); }
    if(!out.length) throw Error('Nothing in there can be edited.'); if(n>SCENE_LIMIT) throw Error(`Too big: that makes ${n.toLocaleString()} triangles (limit ${SCENE_LIMIT.toLocaleString()} for the whole scene).`); return out; }
  function insert(parts){ const o=make(parts); edit(()=>{ for(const x of o){ x.name=unique(x.name); list.push(x); } active=o[0].id; }); return o.length; }
  function replace(parts,index=0){ const o=make(parts,true); edit(()=>{ list=[]; for(const x of o){ x.name=unique(x.name); list.push(x); } active=list[Math.min(index,list.length-1)].id; }); }
  function bounds(){ const b=new THREE.Box3(),v=new THREE.Vector3(); stash(); for(const o of list){ const P=compact(o.data).P; for(let i=0;i<P.length;i+=3) b.expandByPoint(v.fromArray(P,i)); } return b; }
  // New shapes land half size to the right of everything, so they are never hidden inside.
  function addShape(m,name){ if(list.length){ const x=bounds().max.x; let mn=1e9; for(let i=0;i<m.P.length;i+=3) mn=Math.min(mn,m.P[i]*.5); m={...m,P:m.P.map((v,i)=>v*.5+(i%3?0:x-mn+.1))}; } insert([{...m,name}]); }
  function duplicate(){ const o=cur(); if(!o) return; if(total()+trisOf(o)>SCENE_LIMIT) throw Error('Not enough room: the scene limit is '+SCENE_LIMIT.toLocaleString()+' triangles.');
    stash(); const d=o.data, b=new THREE.Box3().setFromArray(compact(d).P), w=b.max.x-b.min.x+.1, pos=d.pos.slice(); for(let i=0;i<pos.length;i+=3) pos[i]+=w;   // paint layers are shared: snapshots never change
    const j=clone(o.joints); j.forEach(q=>q.p[0]+=w); edit(()=>{ const c={...o,id:nextId++,name:unique(o.name),data:{...d,pos},joints:j}; list.splice(list.indexOf(cur())+1,0,c); active=c.id; }); }
  function remove(){ const i=list.findIndex(o=>o.id===active); if(i<0) return; edit(()=>{ list.splice(i,1); active=list.length?list[Math.min(i,list.length-1)].id:null; }); }
  function rename(name){ const o=cur(); if(!o||!name.trim()||name.trim()===o.name) return; edit(()=>{ o.name=''; o.name=unique(name); }); }
  const saveList=()=>{ stash(); return {active:list.findIndex(o=>o.id===active),objects:list.map(o=>({name:o.name,visible:o.visible,...(compact(o.data)),joints:clone(o.joints)}))}; };
  // Opening a project: a clean slate with no undo. Throws before touching anything if it can't be used.
  function boot(s){ const l=s.objects.length?make(s.objects,true):[]; E.undoStack.length=E.redoStack.length=0; list=l; active=list.length?list[Math.min(Math.max(s.active||0,0),list.length-1)].id:null; loadActive(); }
  return {bounds,activate,pick,covering,insert,replace,addShape,duplicate,remove,rename,saveList,boot,total,trisOf,clear:()=>edit(()=>{ list=[]; active=null; }),
    beforeUndo(e){ if(e.obj!=='scene') activate(e.obj); }, setLook(n){ look=n; for(const s of shown.values()) s.mesh.material.wireframe=n===2; },
    get list(){return list}, get active(){return active}, get current(){return cur()}, group:grp};
}
