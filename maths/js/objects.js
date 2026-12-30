// Scene objects. One object is active: it lives in the engine and every tool acts on it
// alone. The others are dimmed display meshes that cannot be edited.
// Intended behaviour:
//  - each object stores an engine snapshot (raw slots). Switching puts the active one back in
//    its slot and loads the other, so old undo steps stay valid
//  - every object belongs to a character (`ch`), and each character has one skeleton that all
//    its objects follow. The active character's joints live in the rig until it is stashed
//  - each object remembers its selected faces (`picked`) along with its snapshot
//  - undoing an edit made on another object switches to that object first
//  - add, import, rename, duplicate, delete are scene edits: one undo step restoring the
//    whole list. Snapshots are shared between steps, so never modify one in place
//  - positions are baked into the vertices; objects have no transform of their own
import * as THREE from 'three';
import {toCharacters,cleanSkin,cleanJoints} from './rig.js';
import {cleanGround,createFloor} from './floor.js';
import {cleanSpots,moveSpots} from './spots.js';
import {cleanMorph,cleanShapes,movesFor,packMorph,amount,MAX_SHAPES,MAX_POSES,cleanPoses,cleanAnims} from './morph.js';
import {cleanFinish,dress,seeThrough} from './finish.js';
import {cleanLabel,labelAttribute,tailed,wearLabel} from './label.js';
export const SCENE_LIMIT=480000;

// Live vertices only, as plain arrays. Cached, because snapshots never change.
const packed=new WeakMap();
// C is the colour as seen. Paint layers come too (D bundles + layer list) when there is more
// than a plain Base layer, so saving and duplicating keep them.
export function compact(d){ let m=packed.get(d); if(m) return m;
  const lay=d.layers&&d.pd&&(d.layers.length>1||!d.layers[0].visible||tailed(d.pk,d.layers.length)), pk=d.pk||3, map=new Int32Array(d.nV).fill(-1),P=[],C=[],F=[],D=[]; let n=0;
  for(let f=0;f<d.nF;f++){ if(!d.alive[f]) continue; for(let k=0;k<3;k++){ const v=d.idx[f*3+k]; if(map[v]<0){ map[v]=n++; for(let a=0;a<3;a++){ P.push(d.pos[v*3+a]); C.push(d.col[v*3+a]); } if(lay) for(let a=0;a<pk;a++) D.push(d.pd[v*pk+a]); } F.push(map[v]); } }
  m=lay?{P,C,F,D,layers:d.layers.map(l=>({...l})),activeLayer:d.activeL}:{P,C,F}; packed.set(d,m); return m; }

export function createObjects({E,R,scene,camera,toast,onChange,onSwitch,picked=()=>null}){
  let list=[{id:1,name:'Sphere',visible:true,data:null,ch:1,follow:'auto'}], chars=[{id:1,name:'Character 1',joints:[],shapes:[],poses:[]}], held=null, active=1, nextId=2, look=0, veiled=null, lit=false, solid=false;
  const grp=new THREE.Group(), shown=new Map(); scene.add(grp);
  const find=id=>list.find(o=>o.id===id), cur=()=>find(active), chOf=o=>o&&chars.find(c=>c.id===o.ch);
  const clone=j=>JSON.parse(JSON.stringify(j));
  // Pop-ins (see popin.js): a character's `pop` is a number that finds its recipe here, so undo
  // steps copy the number and not a big recipe. Entries last until another project opens.
  const pops=new Map(); let nextPop=1; const keepPop=p=>{ if(!p) return {}; pops.set(nextPop,p); return {pop:nextPop++}; };
  function stash(){ const o=held?null:cur(); if(o){ o.data=E.snapshot(); o.picked=picked(); chOf(o).joints=R.get(); } }
  const EMPTY={nV:0,nF:0,pos:[],col:[],idx:[],alive:[],pd:[],pk:3,layers:[{name:'Base',visible:true,opacity:1}],activeL:0};
  function loadActive(){ const o=cur(); E.restore(o?o.data:EMPTY); onSwitch(); sync(); R.set(o?clone(chOf(o).joints):[],o?o.ch:null); onChange(); }
  function activate(id,quiet){ if(id===active||!find(id)) return; stash(); active=id; loadActive(); if(!quiet) toast('Editing '+cur().name); }
  const DIM=0xa3abb1, own=o=>o.ch===cur()?.ch, tint=o=>lit&&own(o)?0xffffff:DIM;
  // Keep display meshes in step with the list. In Rig mode the active character is not dimmed.
  function sync(){
    for(const [id,s] of shown){ const o=find(id); if(!o||id===active||!o.visible||s.data!==o.data){ grp.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); shown.delete(id); } }
    for(const o of list){ if(o.id===active||!o.visible||shown.has(o.id)) continue; const m=compact(o.data), g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(m.P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(m.C,3)); g.setIndex(m.F); g.computeVertexNormals(); const lb=o.label&&labelAttribute(m); if(lb) g.setAttribute('label',lb);
      const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,color:DIM,roughness:.8,side:THREE.DoubleSide,flatShading:m.F.length<1200,wireframe:look===2,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}));   // the active mesh is pushed back as much, for its edges (main.js): else a thin wall behind it shows through
       mesh.userData.id=o.id; grp.add(mesh); shown.set(o.id,{mesh,data:o.data}); }
    for(const [id,s] of shown){ s.mesh.material.color.setHex(tint(find(id))); s.mesh.visible=!veiled?.has(id); }
  }
  // Nearest inactive object under a screen point, or null.
  const rc=new THREE.Raycaster();
  // Taps go through glass: a see-through object only counts when nothing solid is behind it.
  const clear=o=>!solid&&seeThrough(o?.finish);
  function pick(x,y){ rc.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera); grp.updateMatrixWorld(true); const all=rc.intersectObjects(grp.children,false), h=all.find(h=>!clear(find(h.object.userData.id)))||all[0]; return h?{id:h.object.userData.id,t:h.distance}:null; }
  // The inactive object in front of the active one at this point, or null. A drag there orbits.
  // wholeCh: the rest of the active character counts as active too (Rig mode).
  function covering(x,y,wholeCh){ if(!grp.children.length) return null; const p=pick(x,y); if(!p||wholeCh&&own(find(p.id))) return null; return E.raycastMesh(x,y)&&(E.hit.t<=p.t||clear(find(p.id)))?null:p.id; }

  const capture=()=>{ stash(); return {active,list:list.map(o=>({...o})),chars:clone(chars)}; };
  function load(s){ list=s.list.map(o=>({...o})); chars=clone(s.chars); active=s.active; loadActive(); }
  // A character lasts as long as it has objects.
  function edit(fn){ const b=capture(); fn(); chars=chars.filter(c=>list.some(o=>o.ch===c.id)); loadActive(); const a=capture(); let bytes=0; for(const d of new Set([...b.list,...a.list].map(o=>o.data))) bytes+=d.nV*24+d.nF*13;
    E.pushUndo({obj:'scene',bytes,apply(u){ load(u?b:a); }}); onChange(); }
  function unique(n){ n=(n||'Object').trim().slice(0,40)||'Object'; const has=x=>list.some(o=>o.name===x); if(!has(n)) return n; const base=n.replace(/ \d+$/,''); let i=2; while(has(base+' '+i)) i++; return base+' '+i; }
  const trisOf=o=>o.id===active?E.tris:o.data.alive.reduce((a,b)=>a+b,0);
  const total=()=>list.reduce((n,o)=>n+trisOf(o),0);
  function newChar(name){ const has=x=>chars.some(c=>c.name===x); let n=String(name||'').trim().slice(0,40), k=1; if(!n) do n='Character '+k++; while(has(n)); else if(has(n)){ const b=n.replace(/ \d+$/,''); k=2; while(has(b+' '+k)) k++; n=b+' '+k; }
    const c={id:1+Math.max(0,...chars.map(c=>c.id)),name:n,joints:[],shapes:[],poses:[]}; chars.push(c); return c.id; }
  // parts: [{name,P,C,F}]. Returns usable parts as objects; throws if none fit.
  // less: triangles about to be taken out to make room.
  function make(parts,replace,less=0){ const out=[]; let n=replace?0:total()-less;
    for(const p of parts){ const d=E.prepare(p); if(typeof d==='string'){ if(parts.length===1) throw Error(d); continue; } n+=d.nF; out.push({id:nextId++,name:p.name,visible:p.visible!==false,data:d,ch:0,follow:p.follow??'auto',skin:cleanSkin(p.skin),morph:cleanMorph(p.morph),finish:cleanFinish(p.finish),label:cleanLabel(p.label),spots:cleanSpots(p.spots),at:p.character||0}); }
    if(!out.length) throw Error('Nothing in there can be edited.'); if(n>SCENE_LIMIT) throw Error(`Too big: that makes ${n.toLocaleString()} triangles (limit ${SCENE_LIMIT.toLocaleString()} for the whole scene).`); return out; }
  // Imports and maths builds are a new character, called `as`. Shapes join the active one.
  function insert(parts,as,pop){ const o=make(parts); edit(()=>{ const ch=as===undefined&&cur()?.ch||newChar(as); if(parts.joints) Object.assign(chars.find(c=>c.id===ch),{joints:cleanJoints(parts.joints),shapes:cleanShapes(parts.shapes),poses:cleanPoses(parts.poses),...(parts.anims?{anims:cleanAnims(parts.anims)}:{}),...(parts.ground?{ground:cleanGround(parts.ground,parts.joints)||undefined}:{})}); if(pop) Object.assign(chars.find(c=>c.id===ch),keepPop(pop)); for(const x of o){ x.name=unique(x.name); x.ch=ch; list.push(x); } active=o[0].id; }); E.undoStack.at(-1).adds=o[0].ch; if(pop) setMark(o[0].ch); return o.length; }
  /* ---- worked on since the build? ---- what a character's objects are like, as a few sums. Kept with
     its recipe, so Maths mode (main.js) knows if a rebuild would throw sculpting or painting away.
     Compared loosely: saving rounds the numbers a little. Anything unsure counts as worked on. */
  function mark(ch){ stash(); const c=chars.find(c=>c.id===ch), J=c.joints; return JSON.stringify([[c.shapes.map(s=>s.name),(c.poses||[]).map(p=>p.name),J.map(j=>j.name)],[1,J.reduce((s,j)=>s+j.p.reduce((a,x,i)=>a+x*(i+1),0),0)],
    ...list.filter(o=>o.ch===ch).flatMap(o=>{ const m=compact(o.data), sum=(a,q)=>{ let s=0; for(let i=0;i<a.length;i++) s+=a[i]*(1+i%q); return s; }; return [[o.name,o.follow,null,m.P.length,m.F.length,(m.layers||[]).map(l=>[l.name,l.visible,l.opacity]),...(o.spots?.length?[o.spots.length]:[])],...(o.spots?.length?[[1,o.spots.reduce((s,q)=>s+sum(q.a,3)+sum(q.b,3)+q.r+sum(q.c,3),0)]]:[]),[1,sum(m.P,97)],[10,sum(m.C,89)],[1,(o.morph?.keys||[]).reduce((s,k)=>s+k.d.reduce((a,x)=>a+Math.abs(x),0),0)]]; })]); }
  function untouched(ch){ const was=pops.get(chars.find(c=>c.id===ch)?.pop)?.was; if(!was) return false; let a,b; try{ a=JSON.parse(was); b=JSON.parse(mark(ch)); }catch{ return false; }
    return a.length===b.length&&a.every((x,i)=>x.length===2&&x.every(Number.isFinite)?Math.abs(x[1]-b[i][1])<=x[0]:JSON.stringify(x)===JSON.stringify(b[i])); }
  // Surfaces aren't part of that: Maths mode takes them along (wear in mathsmode.js).
  const finishes=ch=>new Map(list.filter(o=>o.ch===ch).map(o=>[o.name,o.finish||null]));
  const setMark=ch=>{ const p=pops.get(chars.find(c=>c.id===ch)?.pop); if(p) p.was=mark(ch); };
  // A character's objects make way for new ones, as one undo step.
  function swap(ch,parts,pop){ const old=list.filter(o=>o.ch===ch), o=make(parts,false,old.reduce((n,x)=>n+trisOf(x),0)), was=old.find(x=>x.id===active)?.name;
    edit(()=>{ const c=chars.find(c=>c.id===ch), at=list.findIndex(x=>x.ch===ch); list=list.filter(x=>x.ch!==ch); for(const x of o){ x.name=unique(x.name); x.ch=ch; } list.splice(at,0,...o); active=(o.find(x=>x.name===was)||o[0]).id;
      delete c.ground; delete c.anims; Object.assign(c,{joints:cleanJoints(parts.joints||[]),shapes:cleanShapes(parts.shapes||[]),poses:cleanPoses(parts.poses||[]),...(parts.anims?{anims:cleanAnims(parts.anims)}:{}),...(parts.ground?{ground:cleanGround(parts.ground,parts.joints)||undefined}:{})},keepPop(pop)); }); E.undoStack.at(-1).built=ch; setMark(ch); return o.length; }
  function bounds(){ const b=new THREE.Box3(),v=new THREE.Vector3(); stash(); for(const o of list){ const P=compact(o.data).P; for(let i=0;i<P.length;i+=3) b.expandByPoint(v.fromArray(P,i)); } return b; }
  // New shapes land half size to the right of everything, so they are never hidden inside.
  function addShape(m,name){ if(list.length){ const x=bounds().max.x; let mn=1e9; for(let i=0;i<m.P.length;i+=3) mn=Math.min(mn,m.P[i]*.5); m={...m,P:m.P.map((v,i)=>v*.5+(i%3?0:x-mn+.1))}; } insert([{...m,name}]); }
  function duplicate(){ const o=cur(); if(!o) return; if(total()+trisOf(o)>SCENE_LIMIT) throw Error('Not enough room: the scene limit is '+SCENE_LIMIT.toLocaleString()+' triangles.');
    stash(); const d=o.data, b=new THREE.Box3().setFromArray(compact(d).P), w=b.max.x-b.min.x+.1, pos=d.pos.slice(); for(let i=0;i<pos.length;i+=3) pos[i]+=w;   // paint layers are shared: snapshots never change
    edit(()=>{ const c={...o,id:nextId++,name:unique(o.name),data:{...d,pos},picked:null,skin:o.skin&&{...o.skin,P:o.skin.P.map((x,i)=>i%3?x:x+w)},morph:o.morph&&{...o.morph,P:o.morph.P.map((x,i)=>i%3?x:x+w)},spots:o.spots&&moveSpots(o.spots,p=>[p[0]+w,p[1],p[2]])}; list.splice(list.indexOf(cur())+1,0,c); active=c.id; }); }
  function remove(){ const i=list.findIndex(o=>o.id===active); if(i<0) return; edit(()=>{ list.splice(i,1); active=list.length?list[Math.min(i,list.length-1)].id:null; }); }
  function rename(name){ const o=cur(); if(!o||!name.trim()||name.trim()===o.name) return; edit(()=>{ o.name=''; o.name=unique(name); }); }
  const saveList=()=>{ stash(); return {active:list.findIndex(o=>o.id===active),objects:list.map(o=>({name:o.name,visible:o.visible,...(compact(o.data)),character:chars.findIndex(c=>c.id===o.ch),follow:o.follow,...(o.skin?{skin:o.skin}:{}),...(o.morph?{morph:o.morph}:{}),...(o.finish?{finish:o.finish}:{}),...(o.label?{label:o.label}:{}),...(o.spots?{spots:o.spots}:{})})),characters:chars.map(c=>({name:c.name,joints:clone(c.joints),shapes:clone(c.shapes),poses:clone(c.poses||[]),...(c.anims?.length?{anims:clone(c.anims)}:{}),...(c.ground?{ground:clone(c.ground)}:{}),...(pops.has(c.pop)?{pop:pops.get(c.pop)}:{})}))}; };
  // Opening a project: a clean slate with no undo. Throws before touching anything if it can't be used.
  function boot(s){ held=null; s=toCharacters(s); const l=s.objects.length?make(s.objects,true):[]; E.undoStack.length=E.redoStack.length=0; list=l; pops.clear(); chars=s.characters.map((c,i)=>({id:nextId+i,name:c.name,joints:clone(c.joints),shapes:clone(c.shapes||[]),poses:clone(c.poses||[]),...(c.anims?.length?{anims:clone(c.anims)}:{}),...(c.ground?{ground:clone(c.ground)}:{}),...keepPop(c.pop)})); nextId+=chars.length; for(const o of l) o.ch=chars[o.at].id; chars=chars.filter(c=>l.some(o=>o.ch===c.id)); active=list.length?list[Math.min(Math.max(s.active||0,0),list.length-1)].id:null; loadActive(); }
  /* ---- characters ---- */
  // ch: a character's id, or 0 for a new one.
  function setCharacter(ch){ const o=cur(); if(!o||o.ch===ch) return; edit(()=>{ o.ch=ch||newChar(o.name); o.follow='auto'; }); }
  function setFollow(f){ const o=cur(); if(o&&o.follow!==f) edit(()=>{ o.follow=f; }); }
  function renameCharacter(id,name){ name=String(name||'').trim().slice(0,40); const c=chars.find(c=>c.id===id); if(!c||!name||name===c.name) return; edit(()=>{ const q=chars.find(c=>c.id===id); q.name=''; const k=newChar(name); q.name=chars.find(c=>c.id===k).name; chars=chars.filter(c=>c.id!==k); }); }
  // What the rig needs to know about the active character (see createRig).
  const mates=()=>list.filter(o=>o.visible&&own(o));
  // The active mesh is only copied again after it changed: every change bumps a GPU buffer's version.
  let live={}; function mesh(){ const g=E.mesh.geometry, v=[active,g.index.version,g.attributes.position.version,g.attributes.color.version].join(); if(live.v!==v) live={v,m:E.getMesh()}; return live.m; }
  function parts(){ return mates().map(o=>({id:o.id,name:o.name,follow:o.follow,skin:o.skin,morph:o.morph,finish:o.finish,label:o.label,spots:o.spots,m:o.id===active?mesh():compact(o.data)})); }
  function veil(ids){ veiled=ids; E.mesh.visible=!ids?.has(active); for(const [id,s] of shown) s.mesh.visible=!ids?.has(id); }
  function light(on){ lit=on; for(const [id,s] of shown) s.mesh.material.color.setHex(tint(find(id))); }
  /* ---- surface ---- see finish.js. Read every frame, so every way a mesh can be rebuilt ends
     up in the right finish. real: ignore the Solid glass switch (pictures of the model). */
  const worn=new WeakMap();
  function dressAll(real){ const s=solid&&!real, put=(m,o,rough)=>{ const w=worn.get(m), f=o?.finish||null, l=o?.label||null; if(w&&w.f===f&&w.s===s&&w.l===l) return; worn.set(m,{f,s,l}); wearLabel(m,l); dress(m,f,{rough,solid:s}); };
    put(E.mesh.material,cur(),.65); for(const [id,q] of shown) put(q.mesh.material,find(id),.8); for(const k of R.skin?.parts||[]) put(k.mesh.material,find(k.id),.65); }
  // A slider being dragged: no undo step until pushFinish.
  function setFinish(f){ const o=cur(); if(o) o.finish=cleanFinish(f); }
  function pushFinish(from){ const id=active, to=cur()?.finish||null; from=from||null; if(!cur()||JSON.stringify(from)===JSON.stringify(to)) return; const put=f=>{ const o=find(id); if(o) o.finish=f; }; E.pushUndo({bytes:200,apply(u){ put(u?from:to); }}); onChange(); }
  // A character's meshes as shown at rest, with their paint, for the pop-in.
  const painted=ch=>list.filter(o=>o.ch===ch&&o.visible).map(o=>{ if(o.id===active) return {mesh:E.mesh,d:E.snapshot()}; const m=compact(o.data), mesh=shown.get(o.id)?.mesh; return {mesh,d:m.D?{pos:m.P,nV:m.P.length/3,pd:m.D,pk:m.D.length/(m.P.length/3),layers:m.layers}:null}; }).filter(o=>o.mesh);
  function middle(){ let a=1e9,b=-1e9; for(const {m} of parts()) for(let i=0;i<m.P.length;i+=3){ a=Math.min(a,m.P[i]); b=Math.max(b,m.P[i]); } return b>a?{x:(a+b)/2,w:b-a}:{x:0,w:1}; }
  // Mid-way through the thickest part at a screen point, so a joint tapped through feathers
  // lands in the arm. Parts well behind the nearest one don't count.
  const BEHIND=.2;
  function through(x,y){ const spans=[], add=t=>{ if(t.length) spans.push([t[0],t.find(d=>d>t[0]+1e-3)??t[0]]); }, r=E.rayAll(x,y); add(r.dist); rc.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera); grp.updateMatrixWorld(true);
    for(const o of mates()){ const s=shown.get(o.id); if(s) add(rc.intersectObject(s.mesh,false).map(h=>h.distance)); } if(!spans.length) return null;
    const near=Math.min(...spans.map(s=>s[0])), [a,b]=spans.filter(s=>s[0]<=near+BEHIND).reduce((p,q)=>q[1]-q[0]>p[1]-p[0]?q:p); return r.at((a+b)/2); }
  /* ---- shapes ---- (see morph.js) ----
     Sculpting a shape: the active object is swapped for a copy in its pose with the shape at
     full, and `held` until it ends. Then the difference is taken back through the bones and
     kept as the shape. The object itself never changes, and saving meanwhile stays safe. */
  const shapes=()=>chOf(cur())?.shapes||[];
  function addShapeKey(name,auto){ const c=chOf(cur()); if(c.shapes.length>=MAX_SHAPES) throw Error('Up to '+MAX_SHAPES+' shapes for each character.'); const id=1+Math.max(0,...c.shapes.map(s=>s.id)); let n=String(name||'').trim().slice(0,40)||'Shape '+id, k=2; const b=n; while(c.shapes.some(s=>s.name===n)) n=b+' '+k++;
    edit(()=>{ chOf(cur()).shapes.push({id,name:n,value:0,...auto}); }); return id; }
  function changeShape(id,fn){ edit(()=>{ fn(shapes().find(s=>s.id===id)); }); }
  function removeShape(id){ edit(()=>{ const c=chOf(cur()); const gone=c.shapes.filter(s=>s.id===id||s.of===id).map(s=>s.id); c.shapes=c.shapes.filter(s=>!gone.includes(s.id)); for(const o of list) if(o.ch===c.id&&o.morph){ const keys=o.morph.keys.filter(k=>!gone.includes(k.id)); o.morph=keys.length?{...o.morph,keys}:null; } }); }
  // A slider being dragged: no undo step until it is let go.
  // Whatever he stands on stays on the floor (floor.js). The starting pose is kept for as long as
  // nothing else moves him, so a slider dragged there and back again ends exactly where it began.
  let stand=null, dragged=null; const stance=()=>JSON.stringify([R.joints.map(j=>[j.q,j.o]),shapes().map(s=>s.value)]);
  function setShape(id,v){ const c=chOf(cur()), s=shapes().find(s=>s.id===id); if(!s) return R.blend(); if(dragged?.id!==id||dragged.ch!==c.id) dragged={id,ch:c.id,joints:R.get()};
    if(s.face||!c.ground||!R.skin||!shapes().some(s=>s.joints)){ s.value=v; return R.blend(); }
    if(stand?.skin!==R.skin||stand.now!==stance()) stand={skin:R.skin,floor:createFloor(R.skin,R.get(),clone(shapes()),c.ground)};
    s.value=v; if(stand.floor) R.put(stand.floor.pose(shapes())); else R.blend(); stand.now=stance(); }
  function pushShape(id,from){ const ch=cur().ch, to=shapes().find(s=>s.id===id).value, was=dragged?.id===id&&dragged.ch===ch?dragged.joints:R.get(), now=R.get(); dragged=null; if(to===from) return;
    const put=(v,j)=>{ const c=chars.find(c=>c.id===ch), s=c?.shapes.find(s=>s.id===id); if(s) s.value=v; if(cur()?.ch===ch) R.put(clone(j)); else if(c) c.joints=clone(j); }; E.pushUndo({bytes:9000,apply(u){ put(u?from:to,u?was:now); }}); onChange(); }
  // For the slider player: everything it moves is one undo step.
  const markShapes=()=>({ch:cur().ch,v:shapes().map(s=>[s.id,s.value]),j:R.get()});
  function backTo(a){ for(const [id,v] of a.v){ const s=shapes().find(s=>s.id===id); if(s) s.value=v; } R.put(clone(a.j)); }
  function pushShapes(a){ const c=chars.find(c=>c.id===a.ch); dragged=null; if(!c||cur()?.ch!==a.ch) return; const b=markShapes(); if(JSON.stringify([a.v,a.j])===JSON.stringify([b.v,b.j])) return;
    E.pushUndo({bytes:9000,apply(u){ const t=u?a:b, c=chars.find(c=>c.id===a.ch); if(!c) return; for(const [id,v] of t.v){ const s=c.shapes.find(s=>s.id===id); if(s) s.value=v; } if(cur()?.ch===a.ch) R.put(clone(t.j)); else c.joints=clone(t.j); }}); onChange(); }
  function startShape(id){ const o=cur(), s=shapes().find(s=>s.id===id); if(!o||!s||held) return;
    let was=null; if(s.joint!==undefined){ was=R.get(); const j=R.get(), k=j.find(q=>q.id===s.joint||q.was?.includes(s.joint)); if(!k) throw Error('The joint this shape follows is gone. Delete the shape, or make it a slider.'); k.q=[...s.q]; R.set(j); }
    stash(); const d=o.data, P=d.pos, pose=R.poseFor(o,P,id), M=movesFor(P,o.morph), old=M.get(id)||new Float32Array(P.length), J=R.joints, at=P.slice(), out=[0,0,0];
    for(const q of shapes()){ const m=M.get(q.id), a=q.id===id?1:amount(q,J,shapes()); if(m&&a) for(let i=0;i<at.length;i++) at[i]+=m[i]*a; }
    const pos=new Float32Array(P.length); for(let v=0;v<d.nV;v++){ pose.point(at,v,out); pos.set(out,v*3); }
    held={id,o:o.id,was,fix:R.get(),d,start:pos,pose,M,old,undo:[...E.undoStack],redo:[...E.redoStack]}; E.undoStack.length=E.redoStack.length=0; E.restore({...d,pos}); onSwitch(); R.hold(o.id); onChange(); }
  /* ---- saved poses ---- a pose sets every joint and slider of its character, as one undo step.
     An expression (`face`) is a pose for the face only. A character that has some keeps the two apart: an
     expression never moves the body, and a body pose leaves the face as it is, so any face goes with any pose.
     The face is every `face` slider and every joint that one of the expressions turns. */
  const poses=()=>chOf(cur())?.poses||[], anims=()=>chOf(cur())?.anims||[];
  const faceJoints=c=>new Set((c?.poses||[]).filter(p=>p.face).flatMap(p=>Object.keys(p.q).map(Number)));
  function addPose(name,face=false){ if(poses().length>=MAX_POSES) throw Error('Up to '+MAX_POSES+' poses for each character.'); let n=String(name||'').trim().slice(0,40)||'Pose', k=2; const b=n; while(poses().some(p=>p.name===n)) n=b+' '+k++;
    edit(()=>{ const c=chOf(cur()), F=faceJoints(c), J=c.joints.filter(j=>F.has(j.id)===face), o=face?null:J.find(j=>j.parent<0)?.o, split=c.poses?.some(p=>p.face); c.poses=[...c.poses||[],{name:n,q:Object.fromEntries(J.filter(j=>Math.abs(j.q[3])<1-1e-9).map(j=>[j.id,[...j.q]])),...(o?{o:[...o]}:{}),shapes:Object.fromEntries(c.shapes.filter(s=>s.joint===undefined&&(!split||!!s.face===face)).map(s=>[s.id,s.value])),...(face?{face:true}:{})}]; }); return n; }
  // all: the face and the body together, for Reset pose.
  function strike(p,all){ edit(()=>{ const c=chOf(cur()), F=faceJoints(c); c.joints.forEach(j=>{ if(!all&&F.has(j.id)&&!p.q[j.id]) return; j.q=[...p.q[j.id]||[0,0,0,1]]; delete j.o; if(j.parent<0&&p.o) j.o=[...p.o]; }); for(const s of c.shapes) if(s.joint===undefined&&p.shapes[s.id]!==undefined) s.value=p.shapes[s.id]; else if(s.face&&all) s.value=0; }); }
  function usePose(name){ const p=poses().find(p=>p.name===name); if(p) p.face?wearFace(p):strike(p); }
  // An expression moves what is there, without building the posed model again, so it can ease in smoothly.
  function wearFace(p){ const c=chOf(cur()), F=faceJoints(c), was=markShapes(), J=R.get(); for(const j of J) if(F.has(j.id)) j.q=[...p.q[j.id]||[0,0,0,1]]; for(const s of c.shapes) if(s.face||p.shapes[s.id]!==undefined) s.value=p.shapes[s.id]??0; R.put(J); pushShapes(was); }
  // The pose he was built in. Sliders that a pose sets go back to 0 too; one that no pose uses is left alone.
  function restPose(){ if(chOf(cur())) strike({q:{},shapes:Object.fromEntries(poses().flatMap(p=>Object.keys(p.shapes)).map(id=>[id,0]))},true); }
  function changePose(name,to){ edit(()=>{ const c=chOf(cur()); if(to===null) c.poses=c.poses.filter(p=>p.name!==name); else if(!c.poses.some(p=>p.name===to)) c.poses.find(p=>p.name===name).name=to; }); }
  // The object's shapes with what has been sculpted so far.
  function sculpted(){ const {d,start,pose,M,old,id}=held, n=E.snapshot(); if(n.nV!==d.nV||n.nF!==d.nF) throw Error('The mesh itself changed, so this shape can\'t be kept.');
    const m=old.slice(), live=new Set(); for(let v=0;v<d.nV;v++){ const e=[0,1,2].map(a=>n.pos[v*3+a]-start[v*3+a]); if(e[0]||e[1]||e[2]){ const b=pose.back(v,e); for(let a=0;a<3;a++) m[v*3+a]+=b[a]; } }
    for(let f=0;f<d.nF;f++) if(d.alive[f]) for(let k=0;k<3;k++) live.add(d.idx[f*3+k]); const vs=[...live], take=x=>{ const r=new Float32Array(vs.length*3); vs.forEach((v,i)=>{ for(let a=0;a<3;a++) r[i*3+a]=x[v*3+a]; }); return r; };
    const all=new Map([...M].map(([k,x])=>[k,take(x)])); all.set(id,take(m)); return packMorph(take(d.pos),all); }
  function endShape(keep){ const h=held; if(!h) return; let morph; if(keep) morph=sculpted(); held=null; E.undoStack.length=E.redoStack.length=0; E.undoStack.push(...h.undo); E.redoStack.push(...h.redo); E.restore(h.d); onSwitch(); if(h.was) R.set(h.was); R.hold(null);   // back to the pose from before a pose fix was opened
    if(keep) edit(()=>{ if(h.was) chOf(cur()).joints=h.fix; find(h.o).morph=morph; const s=shapes().find(s=>s.id===h.id); if(s.joint===undefined) s.value=1; }); else onChange(); }
  // Saving halfway through keeps the work.
  function saveNow(){ const s=saveList(); if(held) try{ s.objects[s.active].morph=sculpted(); if(!s.objects[s.active].morph) delete s.objects[s.active].morph; }catch{} return s; }
  return {painted,dressAll,setFinish,pushFinish,get solid(){return solid},set solid(v){ solid=v; },get glassy(){return list.some(o=>seeThrough(o.finish))},shapes,poses,anims,addPose,usePose,restPose,changePose,addShapeKey,changeShape,removeShape,setShape,pushShape,markShapes,backTo,pushShapes,startShape,endShape,saveNow,get shaping(){return held&&shapes().find(s=>s.id===held.id)},setCharacter,setFollow,renameCharacter,parts,veil,light,middle,through,get characters(){return chars},get character(){return chOf(cur())||null},
    popOf:c=>pops.get(c?.pop)||null, setPopStart(c,v){ const p=pops.get(c?.pop); if(p) p.start=v; },
    untouched,finishes,swap,bounds,activate,pick,covering,insert,addShape,duplicate,remove,rename,saveList,boot,total,trisOf,clear:()=>edit(()=>{ list=[]; active=null; }),
    beforeUndo(e){ if(e.obj!=='scene') activate(e.obj); }, setLook(n){ look=n; for(const s of shown.values()) s.mesh.material.wireframe=n===2; },
    get list(){return list}, get active(){return active}, get current(){return cur()}, group:grp};
}
