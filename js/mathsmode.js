// Maths mode: sculpting the recipe a character was built from, not the finished mesh.
// Intended behaviour:
//  - the shapes show solid inside a see-through rough skin. While dragging, both move; when the
//    finger lifts, a new rough skin is made beside the page and takes the old one's place
//  - glass, brass and gloss show all the time, also while dragging: each part has its own material,
//    dressed the same way as the real objects (finish.js). Surface changes the recipe's finish
//  - Grab follows the finger. Inflate and Smooth keep working for as long as the finger is down.
//    Clay lays a new shape along the stroke. Handles changes one shape, by its dots or by numbers
//  - Area paints a spot of the skin, which Amount then swells or sinks (areas.js). It shows the skin alone
//    and solid. The quick skin comes with what each area does to it, so all of that is live
//  - the real objects are only hidden. Nothing about them changes until Done (main.js)
//  - every stroke is kept with the character as a draft, so leaving the mode, another project or
//    a closed page loses nothing
//  - its strokes are steps in the app's one undo history (maths: true), so leaving the mode or Done
//    keeps them. Such a step only changes the character's draft; main.js opens this mode to show it
import * as THREE from 'three';
import * as Maths from './maths.js';
import * as W from './warp.js';
import * as A from './areas.js';
import {cleanFinish,dress,seeThrough} from './finish.js';
const {solids,points,radii,pick}=W;
const GLOW=new THREE.Color(0x35c9b4).toArray(), PAINT=new THREE.Color(0xff3d9a).toArray(), CUT=new THREE.Color(0xe0574a).toArray();

/* ---- the shapes as one mesh ---- a template for each kind: how many points, and which triangles */
const SIDES=12, CAP=3, ball=new THREE.SphereGeometry(1,18,12), cube=new THREE.BoxGeometry(2,2,2);
// A tube is rings of points: CAP rings for each rounded end and one for every point along it.
function tubeFaces(n){ const rings=n+CAP*2, F=[]; for(let r=0;r+1<rings;r++) for(let k=0;k<SIDES;k++){ const a=r*SIDES+k, b=r*SIDES+(k+1)%SIDES; F.push(a,b,a+SIDES,b,b+SIDES,a+SIDES); } return F; }
const kindOf=s=>s.type==='box'?cube:points(s).length>1?null:ball;
const sizeOf=s=>{ const g=kindOf(s); return g?g.attributes.position.count:(points(s).length+CAP*2)*SIDES; };
const _a=new THREE.Vector3(), _b=new THREE.Vector3(), _t=new THREE.Vector3(), _u=new THREE.Vector3(), _v=new THREE.Vector3();
// Writes shape s into P and N from point `at` on; glow(k) is how strongly the brush holds its k-th point.
function draw(s,P,N,C,at,color,W){ const g=kindOf(s), tint=(v,w)=>{ for(let x=0;x<3;x++) C[v*3+x]=color[x]+(GLOW[x]-color[x])*w*.75; };
  if(g){ const p=g.attributes.position, m=g.attributes.normal, h=s.type==='sphere'?[s.r,s.r,s.r]:s.size, T=s.turn?Maths.turner(s.turn).out:v=>v, w=W?Math.max(...W[0]):0;
    for(let i=0;i<p.count;i++){ const o=T([p.getX(i)*h[0],p.getY(i)*h[1],p.getZ(i)*h[2]]), n=T([m.getX(i)/h[0],m.getY(i)/h[1],m.getZ(i)/h[2]]), l=Math.hypot(...n)||1; for(let x=0;x<3;x++){ P[(at+i)*3+x]=o[x]+s.at[x]; N[(at+i)*3+x]=n[x]/l; } tint(at+i,w); } return; }
  const Q=points(s), R=radii(s), last=Q.length-1; let v=at; _u.set(0,0,0);
  const ring=(k,along,wide)=>{ for(let i=0;i<SIDES;i++){ const a=i/SIDES*Math.PI*2, c=Math.cos(a)*wide, d=Math.sin(a)*wide; for(let x=0;x<3;x++){ const n=_u.getComponent(x)*c+_v.getComponent(x)*d+_t.getComponent(x)*along; N[v*3+x]=n; P[v*3+x]=Q[k][x]+n*R[k]; } tint(v++,W?Math.max(...W[k]):0); } };
  for(let k=0;k<=last;k++){ _a.fromArray(Q[Math.max(0,k-1)]); _b.fromArray(Q[Math.min(last,k+1)]); _t.copy(_b).sub(_a); if(_t.lengthSq()<1e-14) _t.set(0,1,0); _t.normalize();
    // Carry the ring's direction on from the last one, so the tube doesn't twist.
    _u.addScaledVector(_t,-_u.dot(_t)); if(_u.lengthSq()<1e-6){ _u.set(Math.abs(_t.x)<.8?1:0,Math.abs(_t.x)<.8?0:1,0); _u.addScaledVector(_t,-_u.dot(_t)); } _u.normalize(); _v.crossVectors(_t,_u);
    if(k===0) for(let c=0;c<CAP;c++){ const a=c/CAP*Math.PI/2; ring(0,-Math.cos(a),Math.sin(a)); } ring(k,0,1); if(k===last) for(let c=1;c<=CAP;c++){ const a=c/CAP*Math.PI/2; ring(last,Math.sin(a),Math.cos(a)); } } }

// The finish written on a part of a recipe, and back.
const finishOf=p=>cleanFinish(['opacity','shine','metal'].some(k=>p[k]!==undefined)?p:null);
function setFinishOf(p,f){ for(const k of ['opacity','shine','metal']) if(f) p[k]=Math.round(f[k]*1e3)/1e3; else delete p[k]; }
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function createMathsMode({scene,camera,S,O,toast,pushUndo,onChange}){
  const TOOLS=['Grab','Inflate','Clay','Smooth','Area','Handles']; let m=null, tool='Grab', invert=false, version=0;
  const root=new THREE.Group(); root.visible=false; scene.add(root);
  /* How strongly the shapes and the skin show, 0 to 1. A tap hides one and shows the other in full, or
     brings both back as they were. Never nothing at all. Area paints on the skin, so it shows only that. */
  const FAINT=.05, show={shapes:1,skin:.36}; let both={...show};
  const seen=()=>tool==='Area'?{shapes:0,skin:1}:show, otherOf=k=>k==='skin'?'shapes':'skin';
  function setShow(k,v){ show[k]=v<FAINT?(show[otherOf(k)]?0:FAINT):Math.min(1,v); if(show.shapes&&show.skin) both={...show}; dressAll(); showLook(); }
  function tapShow(k){ const o=otherOf(k); if(show[k]){ show[k]=0; show[o]=1; } else Object.assign(show,both); dressAll(); showLook(); }
  const allSolid=()=>O.solid||tool==='Area';
  const text=()=>JSON.stringify(m.recipe), tidy=t=>JSON.stringify(JSON.parse(t));
  // What kinds of shapes there are, in order. A skin's points only make sense for shapes with the same list.
  const listOf=S=>S.map(o=>o.part+(o.a.cut?'c':'')+points(o.s).length+(o.b?'m':'')).join();

  /* ---- materials ---- one for the shapes and one for the skin of every part. Both can
     be faded by their sliders, whatever the finish, and a finish keeps its shine then. */
  function fade(k,o){ if(o>.998) return; if(!k.transparent) k.needsUpdate=true; k.transparent=k.forceSinglePass=true; k.depthWrite=true; k.opacity=o; }
  const unfade=k=>{ if(k.transparent){ k.transparent=k.forceSinglePass=false; k.opacity=1; k.needsUpdate=true; } };
  const plain=o=>new THREE.MeshStandardMaterial({vertexColors:true,...o});
  // Nothing but depth, drawn just before see-through shapes: only the nearest of them shows, not every
  // wall of every shape inside each other. What is behind the glass was drawn before and stays visible.
  const depthOnly=new THREE.MeshBasicMaterial({colorWrite:false,transparent:true}), cutMat=new THREE.MeshBasicMaterial({color:new THREE.Color().fromArray(CUT),transparent:true,opacity:.4,depthWrite:false,depthTest:false});
  function dressAll(){ if(!m) return; m.mats||=[]; m.recipe.parts.forEach((p,i)=>{ const f=finishOf(p), solid=allSolid(); let q=m.mats[i]; const sig=JSON.stringify([f,solid,seen()]); if(q?.sig===sig) return;
      if(!q||!f!==!q.f){ q?.shape.dispose(); q?.skin.dispose(); q=m.mats[i]={shape:plain({roughness:.7}),skin:plain({roughness:.65,side:THREE.DoubleSide})}; } q.sig=sig; q.f=f; const k=q.skin;
      if(f){ dress(q.shape,f,{solid}); dress(k,f,{solid}); } else { unfade(q.shape); unfade(k); }
      const v=seen(); if(v.shapes) fade(q.shape,q.shape.opacity*v.shapes); if(k.opacity>v.skin&&v.skin) fade(k,v.skin); });
    if(m.shapes) wearShapes(); if(m.skin) m.skin.mesh.material=m.skin.parts.map(i=>m.mats[i].skin); }
  // Parts in the shapes' mesh are groups. A see-through one is drawn twice: depth, then colour.
  function wearShapes(){ const g=m.shapes.geometry, mats=[]; g.clearGroups(); for(const [part,a,n] of m.runs){ const q=m.mats[part].shape; if(q.transparent){ g.addGroup(a,n,mats.length); mats.push(depthOnly); } g.addGroup(a,n,mats.length); mats.push(q); } m.shapes.material=mats; }

  /* ---- shapes ---- */
  // Cuts can be seen and picked, except the huge ones that stand in for a flat plane. Those are never tubes.
  const offered=(o,i)=>{ if(points(o.s).length>1) return true; const h=W.extent(m.S).h*.18; return m.sel?.i===i||[0,1,2].every(a=>o.a.hi[a]-o.a.lo[a]<h); };
  function buildShapes(){ m.S=solids(m.recipe); m.list=listOf(m.S); m.at=[]; m.runs=[]; m.colour=[]; const F=[], X=[]; let n=0;
    // `at`: where each shape starts, and its mirrored copy, whose triangles turn the other way.
    m.S.forEach((o,i)=>{ if(o.a.cut&&!offered(o,i)) return; const T=o.a.cut?X:F, a=T.length, g=kindOf(o.s), f=g?g.index.array:tubeFaces(points(o.s).length), size=sizeOf(o.s), e={a:n,b:-1,size}; for(const x of f) T.push(n+x); n+=size; if(o.b){ e.b=n; for(let k=0;k<f.length;k+=3) T.push(n+f[k],n+f[k+2],n+f[k+1]); n+=size; } m.at[i]=e;
      if(!o.a.cut){ const r=m.runs.at(-1); if(r?.[0]===o.part) r[2]=F.length-r[1]; else m.runs.push([o.part,a,F.length-a]); } });
    const old=m.shapes, g=new THREE.BufferGeometry(); for(const k of ['position','normal','color']) g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(F);
    const c=new THREE.BufferGeometry(); for(const k in g.attributes) c.setAttribute(k,g.attributes[k]); c.setIndex(X);
    m.shapes=new THREE.Mesh(g,[]); m.cuts=new THREE.Mesh(c,cutMat); m.cuts.renderOrder=2; for(const q of [m.shapes,m.cuts]){ q.frustumCulled=false; root.add(q); } dropShapes(old); m.S.forEach((o,i)=>put(i)); dressAll(); showLook(); }
  function dropShapes(q){ if(!q) return; for(const k of [...root.children]) if(k!==m?.shapes&&k!==m?.cuts&&k!==m?.skin?.mesh&&k!==dots){ root.remove(k); k.geometry.dispose(); } }
  const CHOSEN=[[.6]];
  function put(i,w){ const e=m.at[i], o=m.S[i]; if(!e) return; if(!w&&tool==='Handles'&&m.sel?.i===i) w=points(o.s).map(()=>CHOSEN[0]); const A=m.shapes.geometry.attributes, P=A.position.array, N=A.normal.array, C=A.color.array; m.colour[o.part]||=Maths.colour(m.recipe.parts[o.part].color); draw(o.s,P,N,C,e.a,m.colour[o.part],w);
    if(e.b>=0) for(let v=0;v<e.size*3;v++){ const k=v%3?1:-1; P[e.b*3+v]=P[e.a*3+v]*k; N[e.b*3+v]=N[e.a*3+v]*k; C[e.b*3+v]=C[e.a*3+v]; }
    for(const a of [A.position,A.normal,A.color]) a.needsUpdate=true; }

  /* ---- rough skin ---- one at a time: while one is being made only the newest wish waits. A skin
     that arrives after the shapes moved on is dropped, as the next one is already on its way. Clay and
     Smooth can't bend the old skin, so during those strokes each new one is shown as it comes. Handles do
     both: the skin bends at once, and new ones keep replacing it, so cuts and joins follow the finger too. */
  let worker=null, busy=false, wish=null, inline=null;
  /* Skins already made, by the exact recipe they were made from, newest last. Undo and redo go back to
     a recipe that had a skin a moment ago, so it shows at once instead of after a new one is made. Kept
     to about 40 MB, which on a phone is a few steps of a big character and many of a small one. */
  const kept=new Map(), KEEP=40e6; let keptBytes=0;
  const bytesOf=parts=>parts.reduce((n,p)=>n+p.P.byteLength+p.C.byteLength+p.F.byteLength+p.who.byteLength+p.t.byteLength+p.w.byteLength+(p.areas||[]).reduce((s,r)=>s+(r?r.w.length*21:0),0),0);
  function keepSkin(key,parts,list){ if(kept.has(key)){ keptBytes-=kept.get(key).bytes; kept.delete(key); } const bytes=bytesOf(parts); if(bytes>KEEP) return; kept.set(key,{parts,list,bytes}); keptBytes+=bytes;
    for(const [k,v] of kept){ if(keptBytes<=KEEP) break; kept.delete(k); keptBytes-=v.bytes; } }
  // Shows a kept skin for the recipe as it is now. False if there is none.
  function keptSkin(){ const t=text(), k=kept.get(t); if(!k||k.list!==m.list) return false; kept.delete(t); kept.set(t,k); version++; wish=null; setSkin(k.parts,k.list); m.fresh=version; return true; }
  function ask(){ if(!m) return; const key=text(); wish={id:++version,shot:m.stroke?.g?.shot?.(),list:listOf(solids(m.recipe)),ch:m.ch,key,recipe:JSON.parse(key)}; next(); }
  function next(){ if(busy||!wish) return; const w=wish; wish=null; busy=true;
    const here=async()=>{ worker?.terminate(); worker=null; try{ inline||=(await import('./rough.js')).createRough(); setTimeout(()=>{ let d; try{ d={id:w.id,parts:inline(w.recipe)}; }catch(e){ d={id:w.id,error:e.message}; } got(d,w); },30); }catch(e){ got({id:w.id,error:e.message},w); } };
    if(inline) return here();
    try{ worker||=new Worker(new URL('./rough-worker.js',import.meta.url),{type:'module'}); }catch{ return here(); }
    worker.onerror=e=>{ e.preventDefault(); console.warn('rough worker',e.message); here(); }; worker.onmessage=({data})=>got(data,w); worker.postMessage({id:w.id,recipe:w.recipe}); }
  function got(d,w){ busy=false; next(); if(!m||w.ch!==m.ch||(m.stroke?!m.stroke.live:d.id!==version)) return; if(d.error){ console.warn('rough skin',d.error); return; } if(!m.stroke) keepSkin(w.key,d.parts,w.list); setSkin(d.parts,w.list); m.fresh=d.id;
    // It was made from where the shapes were a moment ago: bend it on from there.
    const st=m.stroke; if(st?.shot&&w.list===m.list){ st.skin=m.skin.mesh.geometry.attributes.position.array.slice(); st.since=w.shot; bend(st); } }
  function dropSkin(){ if(m.skin){ root.remove(m.skin.mesh); m.skin.mesh.geometry.dispose(); m.skin=null; } }
  function setSkin(parts,list){ dropSkin(); parts=parts.filter(p=>p.part<m.recipe.parts.length);
    // See-through parts go last, over what is inside them.
    const glass=p=>seeThrough(finishOf(m.recipe.parts[p.part])); parts=[...parts.filter(p=>!glass(p)),...parts.filter(glass)];
    const n=parts.reduce((s,p)=>s+p.P.length/3,0), P=new Float32Array(n*3), C=new Float32Array(n*3), who=new Int16Array(n*4), t=new Float32Array(n*4), w=new Float32Array(n*4), F=[], g=new THREE.BufferGeometry(); let o=0; parts.forEach((p,i)=>{ P.set(p.P,o*3); C.set(p.C,o*3); who.set(p.who,o*4); t.set(p.t,o*4); w.set(p.w,o*4); g.addGroup(F.length,p.F.length,i); for(const f of p.F) F.push(f+o); o+=p.P.length/3; });
    g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setIndex(F); g.computeVertexNormals(); const mesh=new THREE.Mesh(g,[]); mesh.frustumCulled=false; mesh.renderOrder=1; root.add(mesh); m.skin={mesh,who,t,w,list,parts:parts.map(p=>p.part),rest:P.slice(),plain:C.slice(),from:[]}; { let a=0; for(const p of parts){ m.skin.from.push(a); a+=p.P.length/3; } }
    m.skin.areas=(parts[0]?.areas||[]).map((_,i)=>{ const R=noArea(n); parts.forEach((p,k)=>{ const r=p.areas[i], a=m.skin.from[k]; if(r){ R.on.set(r.on,a); R.w.set(r.w,a); R.N.set(r.N,a*3); R.room.set(r.room,a); } }); return R; });
    wearAreas(); dressAll(); showLook(); }
  const noArea=n=>({on:new Uint8Array(n),w:new Float32Array(n),N:new Float32Array(n*3),room:new Float32Array(n)});
  // Puts the painted areas on the skin, and with Area the paint of the chosen one.
  function wearAreas(){ const k=m?.skin; if(!k) return; const g=k.mesh.geometry, P=g.attributes.position, C=g.attributes.color, L=m.recipe.areas||[]; P.array.set(k.rest); C.array.set(k.plain); L.forEach((a,i)=>{ if(k.areas[i]&&a.amount) A.push(a,k.areas[i],P.array); });
    // While parts are being added, the ones in the area are tinted whole.
    if(tool==='Area'&&joining&&L[chosenArea()]){ const on=A.partsOf(m.recipe,L[chosenArea()]); k.parts.forEach((p,i)=>{ const q=m.recipe.parts[p]; if(on.includes(q.layerOf===undefined?p:m.recipe.parts.findIndex(x=>x.name===q.layerOf))) for(let v=k.from[i];v<(k.from[i+1]??k.rest.length/3);v++) for(let x=0;x<3;x++) C.array[v*3+x]+=(GLOW[x]-C.array[v*3+x])*.85; }); }
    const R=tool==='Area'&&k.areas[chosenArea()]; if(R) for(let v=0;v<R.w.length;v++) if(R.on[v]&&R.w[v]) for(let x=0;x<3;x++) C.array[v*3+x]+=(PAINT[x]-C.array[v*3+x])*R.w[v]*.85; P.needsUpdate=C.needsUpdate=true; g.computeVertexNormals(); }
  // The skin as it is when a stroke starts. added: a shape got a new point, so it is counted differently
  // along its length from there on.
  function holdSkin(added,list){ const k=m.skin; if(!k||k.list!==list) return null; if(added){ for(let c=0;c<k.who.length;c++) if(Math.abs(k.who[c])-1===added.i){ const s=Math.floor(added.at), f=added.at-s, x=k.t[c]; if(x>s) k.t[c]=x>=s+1?x+1:x-s<=f?s+(x-s)/(f||1):s+1+(x-s-f)/(1-f||1); } k.list=m.list; }
    return k.mesh.geometry.attributes.position.array.slice(); }
  // Bends the skin to where the changed shapes are now.
  function bend(st){ if(!st.skin||!m.skin) return; const k=m.skin, g=k.mesh.geometry, P=g.attributes.position.array, B=st.skin, on=st.g.on, o=[0,0,0], q=[0,0,0];
    for(let v=0;v<P.length/3;v++){ let f=null; for(let c=v*4;c<v*4+4;c++) if(k.who[c]&&on[Math.abs(k.who[c])-1]){ f=[]; break; } if(!f) continue; for(let c=v*4;c<v*4+4;c++) if(k.who[c]) f.push([Math.abs(k.who[c])-1,Math.sign(k.who[c]),k.t[c],k.w[c]]); for(let x=0;x<3;x++) q[x]=B[v*3+x]; st.g.carry(f,q,o,st.since); for(let x=0;x<3;x++) P[v*3+x]=q[x]+o[x]; }
    g.attributes.position.needsUpdate=true; g.computeVertexNormals(); }
  function showLook(){ if(!m) return; const l=seen(); if(m.shapes) m.shapes.visible=l.shapes>0; if(m.cuts) m.cuts.visible=l.shapes>0&&(tool==='Handles'||tool==='Clay'&&invert); if(m.skin) m.skin.mesh.visible=l.skin>0; }

  /* ---- open and close ---- */
  // The character being edited if it came from maths, else the first one that did.
  const from=()=>O.popOf(O.character)?O.character:O.characters.find(c=>O.popOf(c));
  // A surface changed outside Maths (Texture > Surface) goes into the recipe, so it shows here and Done keeps it.
  function wear(c,pop){ const now=O.finishes(c.id), r=JSON.parse(pop.json), d=pop.draft?JSON.parse(pop.draft):null; let any=false; for(const p of r.parts){ const f=now.get(p.name), was=finishOf(p); if(f===undefined||same(f,was)) continue; any=true; for(const q of d?.parts||[]) if(q.name===p.name&&same(finishOf(q),was)) setFinishOf(q,f); setFinishOf(p,f); }
    if(any){ pop.json=JSON.stringify(r); if(d) pop.draft=JSON.stringify(d); } }
  function open(ch){ const c=O.characters.find(c=>c.id===ch&&O.popOf(c))||from(); if(!c){ toast(O.characters.length?"This model wasn't built from maths. Open one from File > Examples, or use Build from maths.":'Open a model from File > Examples first.'); return false; }
    const pop=O.popOf(c), read=t=>{ const r=JSON.parse(t); if(!Maths.isRecipe(r)||!Array.isArray(r.parts)) throw Error('not a recipe'); solids(r); return r; }; let recipe;
    try{ recipe=read(pop.json); wear(c,pop); recipe=read(pop.json); }catch(e){ console.warn('maths mode',e); toast("This model's maths can't be read."); return false; } if(pop.draft) try{ recipe=read(pop.draft); }catch(e){ console.warn('draft',e); }
    if(!solids(recipe).some(o=>!o.a.cut)){ toast('This model has no solid shapes to sculpt.'); return false; }
    const kinds=S=>S.map(o=>o.part+(o.a.cut?'c':'')+(o.b?'m':'')).join(), list=m?.S&&kinds(m.S), sel=m?.ch===c.id?m.sel:null; if(m) m.stroke=null; else m={}; Object.assign(m,{ch:c.id,name:c.name,pop,built:tidy(pop.json),recipe,part:Math.min(m.part||0,recipe.parts.length-1),sel:null}); m.now=text(); if(sel&&kinds(solids(recipe))===list) m.sel=sel;
    root.scale.setScalar(pop.k); root.position.fromArray(pop.c).multiplyScalar(-pop.k); root.updateMatrixWorld(true); root.visible=true; buildShapes(); if(!keptSkin()) ask(); return true; }
  // An undo step changed the character or its draft: show what is there now.
  const sync=ch=>{ if(!m) return false; cancel(); return open(ch??m.ch); };
  function close(){ if(!m) return; cancel(); version++; wish=null; dropSkin(); for(const q of [m.shapes,m.cuts]){ root.remove(q); q.geometry.dispose(); } for(const q of m.mats||[]){ q.shape.dispose(); q.skin.dispose(); } root.visible=dots.visible=false; m=null; showTags(); }

  /* ---- strokes ---- */
  const ray=new THREE.Raycaster(), plane=new THREE.Plane(), V=()=>new THREE.Vector3();
  const aim=(x,y)=>ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  // The shape under a spot on the screen, among shapes S.
  function under(x,y,S,cuts){ aim(x,y); return pick(S,root.worldToLocal(ray.ray.origin.clone()).toArray(),ray.ray.direction.toArray(),cuts); }
  // How far the finger has gone since down(), in the recipe's units, flat to the screen.
  function drag(s,x,y){ aim(x,y); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()),s.at); const p=ray.ray.intersectPlane(plane,V()); return p?p.sub(s.at).divideScalar(m.pop.k).toArray():null; }
  const paint=(s,all)=>s.g.on.forEach((v,i)=>{ if(v||all) put(i,s.g.W[i]); });
  function begin(o){ m.stroke={far:0,t:performance.now(),was:m.list,...o}; return true; }
  function down(x,y,finger){ if(!m||m.stroke) return false; if(tool==='Handles') return grip(x,y,finger); if(tool==='Area') return joining&&chosenArea()>=0?tapPart(x,y):brushArea(x,y); const hit=under(x,y,m.S); if(!hit) return false; m.part=m.S[hit.i].part;
    const at=root.localToWorld(V().fromArray(hit.p)), R=S.radius/m.pop.k, list=m.list, turned=()=>{ const g=m.stroke.g; if(g.added){ buildShapes(); } m.stroke.skin=holdSkin(g.added,list); };
    if(tool==='Grab'){ begin({kind:tool,at,g:W.grab(m.recipe,hit,R)}); turned(); paint(m.stroke); }
    else if(tool==='Inflate'){ begin({kind:tool,hit,g:W.inflate(m.recipe,hit,R)}); turned(); work(.12); }
    else if(tool==='Smooth'){ begin({kind:tool,hit,live:true,g:W.smooth(m.recipe,hit,R)}); work(.12); }
    else { begin({kind:tool,live:true,S:m.S,far:1,side:hit.side,g:W.clay(m.recipe,hit,R,S.intensity,invert)}); buildShapes(); ask(); } return true; }
  // Inflate and Smooth: dt seconds of work where the finger is.
  function work(dt){ const s=m.stroke; if(!s.hit) return; const n=dt*S.intensity*(s.kind==='Inflate'?.55:1.6)*(invert?-1:1), before=s.g.on.slice(), glow=s.lit||[]; s.g.step(s.hit,n); s.far=1; s.lit=s.g.W.map(w=>w.some(x=>x[0]>0)); s.g.on.forEach((v,i)=>{ if(v||before[i]||glow[i]) put(i,s.g.W[i]); }); if(s.live){ if(!busy&&!wish) ask(); } else bend(s); }
  function move(x,y){ const s=m?.stroke; if(!s) return; if(s.dot||s.kind==='Handles') return pull(s,x,y); if(s.kind==='Area') return s.g.add(onSkin(x,y)); if(s.kind==='Join'){ if(Math.hypot(x-s.x,y-s.y)>12) s.off=true; return; } if(s.kind==='Panel') return;
    if(s.kind==='Grab'){ const d=drag(s,x,y); if(!d) return; s.far=Math.max(s.far,Math.hypot(...d)); s.g.to(d); paint(s); bend(s); }
    else if(s.kind==='Clay'){ const h=under(x,y,s.S); if(h&&s.g.add(h)){ buildShapes(); if(!busy&&!wish) ask(); } }
    else s.hit=under(x,y,m.S)||null; }
  function tick(now){ if(!m) return; const s=m.stroke; if(s&&(s.kind==='Inflate'||s.kind==='Smooth')){ const dt=Math.min(.05,(now-s.t)/1000); if(dt>0){ s.t=now; work(dt); } } showDots(); }
  function up(){ const s=m?.stroke; if(!s) return; if(s.kind==='Join'){ m.stroke=null; if(!s.off) joinPart(s.part); return; } if(!s.far){ if(s.kind!=='Handles') return cancel(); m.stroke=null; if(s.pile!==null&&s.pile!==undefined) m.sel.k=s.pile; const h=s.loose&&shapeAt(s.x,s.y); if(h&&h.i!==m.sel.i) take(h); else buildShapes(); return; }
    // A drawn tube gets a dot about every finger's width, more where it bends.
    if(s.kind==='Clay'&&s.g.s.points){ const Q=s.g.s.points.map(onScreen); s.g.thin(Math.max(3,Math.min(12,Math.round(Q.reduce((n,q,i)=>i?n+Math.hypot(q[0]-Q[i-1][0],q[1]-Q[i-1][1]):0,0)/GAP)+1))); }
    s.g.end(); m.stroke=null; buildShapes();
    // The shape just laid is the chosen one, so Handles starts with its dots.
    if(s.kind==='Clay'){ const i=m.S.findIndex(o=>o.s===s.g.s); m.sel=i<0?null:{i,side:s.side,k:0}; }
    keep(); ask(); }
  // Back to how it was before the finger went down.
  function cancel(){ const s=m?.stroke; if(!s) return; m.stroke=null; m.recipe=JSON.parse(m.now); if(s.skin&&!s.since&&m.skin&&m.skin.list===s.was&&!s.g.added){ const a=m.skin.mesh.geometry.attributes.position; a.array.set(s.skin); a.needsUpdate=true; m.skin.mesh.geometry.computeVertexNormals(); }
    if(s.area){ m.area=s.before; if(m.skin){ m.skin.areas=s.kept; wearAreas(); } } buildShapes(); if(s.live||s.g?.added||m.fresh!==version) ask(); }
  // One undo step: the whole recipe as text, before and after. It names the character, not its recipe
  // object, as Done and its undo change which recipe the character has.
  const step=(ch,was,now)=>({obj:'scene',maths:true,ch,was,now,bytes:was.length+now.length,apply(u){ setDraft(ch,u?was:now); }});
  function setDraft(ch,t){ const p=O.popOf(O.characters.find(c=>c.id===ch)); if(!p) return; if(t===tidy(p.json)) delete p.draft; else p.draft=t; }
  function keep(){ const t=text(); if(t===m.now) return; const was=m.now; m.now=t; setDraft(m.ch,t); pushUndo(step(m.ch,was,t)); }
  function startOver(){ if(!m||m.now===m.built) return; m.recipe=JSON.parse(m.built); m.sel=null; buildShapes(); keep(); ask(); }

  /* ---- painted areas ---- m.area: the chosen one, or null for a new one at the next stroke. */
  const chosenArea=()=>{ const n=m?.recipe.areas?.length||0; if(!n) return -1; if(m.area===null) return -1; return Math.min(m.area??n-1,n-1); };
  // The spot of the skin under the finger, where it is without any area: {p, part}. Areas move the skin away from its shapes, so those can't be asked.
  function onSkin(x,y){ const k=m.skin; if(!k) return null; aim(x,y); k.mesh.geometry.computeBoundingSphere(); for(const h of ray.intersectObject(k.mesh)){ let i=k.parts.length-1; while(i&&k.from[i]>h.face.a) i--; const q=m.recipe.parts[k.parts[i]], part=q.layerOf===undefined?k.parts[i]:m.recipe.parts.findIndex(p=>p.name===q.layerOf); if(!m.S.some(o=>o.part===part&&!o.a.cut)) continue;      // feathers: paint what is under them
      const at=k.mesh.geometry.attributes.position, V3=v=>V().fromBufferAttribute(at,v), R=v=>V().fromArray(k.rest,v*3), f=h.face, b=THREE.Triangle.getBarycoord(root.worldToLocal(h.point.clone()),V3(f.a),V3(f.b),V3(f.c),V()); if(!b) continue; return {part,p:R(f.a).multiplyScalar(b.x).addScaledVector(R(f.b),b.y).addScaledVector(R(f.c),b.z).toArray()}; } return null; }
  function areaStroke(o){ const s={area:true,before:m.area,kept:(m.skin?.areas||[]).map(r=>({...r,w:r.w.slice(),on:r.on.slice()})),...o}; return begin(s); }
  function brushArea(x,y){ const h=onSkin(x,y); if(!h) return false; const has=i=>i>=0&&A.partsOf(m.recipe,m.recipe.areas[i]).includes(h.part), before=m.area; let i=chosenArea();
    // Painting on another part goes on with that part's last area, or starts one there.
    if(m.area!==null&&!has(i)) i=(m.recipe.areas||[]).findLastIndex((_,k)=>has(k)); if(m.area===null&&!erasing) i=-1; if(i<0&&erasing){ toast('Nothing is painted here yet. Turn Eraser off to paint.'); return false; }
    areaStroke({kind:'Area',far:1,before}); m.part=h.part; const L=m.recipe.areas||=[]; if(i<0){ L.push(A.newArea(m.recipe,h.part)); i=L.length-1; m.skin.areas[i]=noArea(m.skin.rest.length/3); } m.area=i;
    const a=L[i], parts=A.partsOf(m.recipe,a), R=m.skin.areas[i]||=noArea(m.skin.rest.length/3), r=S.radius/m.pop.k, st={points:[],r,strength:Math.round(S.intensity*100)/100,...(erasing?{erase:true}:{})}, was=R.w.slice(), c=new Float32Array(was.length), rest=m.skin.rest, G=A.gate(m.recipe,a), faces=[]; a.strokes.push(st);
    // The skin of this part: only there can the paint land.
    const mine=[]; m.skin.parts.forEach((p,k)=>{ const q=m.recipe.parts[p], on=q.layerOf===undefined?p:m.recipe.parts.findIndex(x=>x.name===q.layerOf); if(parts.includes(on)&&q.shapes) for(let v=m.skin.from[k];v<(m.skin.from[k+1]??was.length);v++) mine.push(v); });
    const add=h=>{ if(!h||!parts.includes(h.part)) return; const l=st.points.at(-1); if(l&&Math.hypot(...h.p.map((v,x)=>v-l[x]))<r*.2) return; st.points.push(h.p); const n=st.points.length-1; for(const v of mine){ R.on[v]=1; const k=A.cover(st,a.soft,rest[v*3],rest[v*3+1],rest[v*3+2],()=>faces[v]||=G.normal(rest[v*3],rest[v*3+1],rest[v*3+2]),G,Math.max(0,n-1)); if(k>c[v]){ c[v]=k; R.w[v]=A.add(was[v],st,k); } } wearAreas(); };
    m.stroke.g={on:[],W:[],add,end(){ const P=st.points; while(P.length>60) for(let k=P.length-2;k>0;k-=2) P.splice(k,1); for(const p of P) for(let x=0;x<3;x++) p[x]=Math.round(p[x]*1e4)/1e4; st.r=Math.round(r*1e4)/1e4; }}; add(h); onChange(); return true; }
  // Add parts: a tap takes a part into the chosen area or out of it.
  let joining=false, erasing=false;
  function tapPart(x,y){ const h=onSkin(x,y); return h?begin({kind:'Join',x,y,part:h.part,area:true,before:m.area,kept:m.skin.areas}):false; }
  function joinPart(i){ const a=m.recipe.areas[chosenArea()], had=A.partsOf(m.recipe,a).includes(i), n=m.recipe.parts[i].name||'Part'; if(!A.togglePart(m.recipe,a,i)) return toast('An area needs at least one part.'); m.part=i; wearAreas(); keep(); ask(); toast(had?n+' left out.':n+' added. Where the paint reaches it, it changes too.'); onChange(); }
  const most=()=>W.extent(m.S).h*A.MOST;
  const areaInfo=()=>{ const i=chosenArea(), a=m?.recipe.areas?.[i]; if(!a) return null; const n=A.partsOf(m.recipe,a).map(p=>m.recipe.parts[p].name||'Part'); return {id:m.ch+':'+i,n:i+1,of:m.recipe.areas.length,part:n[0]+(n.length>1?` + ${n.length-1} more`:''),amount:a.amount/most(),soft:a.soft??A.SOFT,flip:!!a.flip,extrude:!!a.extrude}; };
  // The sliders: one undo step each, made by done().
  function tuneArea(k,v){ const i=chosenArea(); if(i<0||m.stroke&&!(m.stroke.area&&m.stroke.kind==='Panel')) return; if(!m.stroke) areaStroke({kind:'Panel',far:1,g:{on:[],W:[],end(){}}}); const a=m.recipe.areas[i]; a[k]=k==='amount'?Math.round(v*most()*1e4)/1e4:v;
    if(k==='soft'&&m.skin?.areas[i]){ const R=m.skin.areas[i], P=m.skin.rest, st=m.stroke, G=st.gate||=A.gate(m.recipe,a), F=st.faces||=[]; for(let q=0;q<R.w.length;q++) if(R.on[q]) R.w[q]=A.painted(a,P[q*3],P[q*3+1],P[q*3+2],G,()=>F[q]||=G.normal(P[q*3],P[q*3+1],P[q*3+2])); } wearAreas(); }
  function switchArea(k){ const i=chosenArea(); if(i<0||m.stroke) return; const a=m.recipe.areas[i]; if(a[k]) delete a[k]; else a[k]=true; wearAreas(); keep(); ask(); }
  function dropArea(){ const i=chosenArea(); if(i<0||m.stroke) return; m.recipe.areas.splice(i,1); m.skin?.areas.splice(i,1); if(!m.recipe.areas.length) delete m.recipe.areas; m.area=undefined; wearAreas(); keep(); ask(); }
  function newArea(){ if(m.stroke) return; m.area=null; joining=erasing=false; wearAreas(); }
  function nextArea(){ const n=m.recipe.areas?.length; if(!n||m.stroke) return; m.area=(chosenArea()+1)%n; wearAreas(); }
  const area={get info(){return m?areaInfo():null},get count(){return m?.recipe.areas?.length||0},tune:tuneArea,flip:()=>switchArea('flip'),extrude:()=>switchArea('extrude'),drop:dropArea,get erasing(){return erasing},erase(){ erasing=!erasing; joining=false; wearAreas(); },get joining(){return joining},join(){ joining=!joining; erasing=false; wearAreas(); },fresh:newArea,next:nextArea};

  /* ---- handles ---- dots on the chosen shape, always the same size on screen and on top of everything.
     White: moves a point of the shape. Teal: its size. Gold: turns it, the way it looks from here.
     Violet: moves a whole tube, as its own dots cover most of it. */
  const disc=document.createElement('canvas'); disc.width=disc.height=64; { const c=disc.getContext('2d'); c.arc(32,32,29,0,7); c.fillStyle='#12181c'; c.fill(); c.beginPath(); c.arc(32,32,22,0,7); c.fillStyle='#fff'; c.fill(); }
  const DOTS=40, dots=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:20*Math.min(devicePixelRatio||1,2),sizeAttenuation:false,map:new THREE.CanvasTexture(disc),vertexColors:true,transparent:true,depthTest:false,depthWrite:false})); for(const k of ['position','color']) dots.geometry.setAttribute(k,new THREE.BufferAttribute(new Float32Array(DOTS*3),3)); dots.frustumCulled=false; dots.renderOrder=9; dots.visible=false; root.add(dots);
  const WHITE=[1,1,1], TEAL=GLOW, GOLD=new THREE.Color(0xf0b429).toArray(), VIOLET=new THREE.Color(0xb48cff).toArray(), HERE=new THREE.Color(0x8fd0ff).toArray();
  const mir=p=>[-p[0],p[1],p[2]], onScreen=p=>{ const v=root.localToWorld(V().fromArray(p)).project(camera); return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]; };
  // How long one screen pixel is at p, in the recipe's units.
  const pixel=p=>{ const v=root.localToWorld(V().fromArray(p)), z=v.sub(camera.position).dot(camera.getWorldDirection(V())); return 2*z*Math.tan(camera.fov*Math.PI/360)/innerHeight/m.pop.k; };
  function dotList(){ const e=m.sel, o=e&&m.S[e.i]; if(!o) return []; const s=o.s, P=points(s), put=p=>e.side<0?mir(p):p, l=[], px=pixel(put(P[0]));
    if(P.length<2){ const z=s.size||[s.r,s.r,s.r], T=s.turn?Maths.turner(s.turn).out:v=>v, face=camera.getWorldDirection(V()).toArray(); let far=0; [[1,0,0],[0,1,0],[0,0,1]].forEach((a,k)=>{ const d=put(T(a)); const c=d[0]*face[0]+d[1]*face[1]+d[2]*face[2]; if(Math.abs(c)>.9) return; const r=Math.max(z[k],px*42/Math.sqrt(1-c*c)); far=Math.max(far,r); l.push({kind:'size',k,p:put(P[0].map((x,i)=>x+T(a)[i]*r)),c:TEAL}); });
      // The turning dot sits out to the side of the others, as seen from here.
      const c=onScreen(put(P[0])), up=camera.matrixWorld.elements, u=[0,1,2].map(i=>(up[i]+up[4+i])*Math.SQRT1_2); l.push({kind:'turn',p:put(P[0]).map((x,i)=>x+u[i]*(far+px*34)),c:GOLD}); l.unshift({kind:'move',k:0,p:put(P[0]),c:WHITE}); return l; }
    // Every point has its dot, except on built-in tubes with a great many.
    const Q=P.map(p=>onScreen(put(p))), n=P.length>16?12:P.length; e.k=Math.min(e.k??0,P.length-1); const at=Array.from({length:n},(_,i)=>Math.round(i*(P.length-1)/(n-1))); if(!at.includes(e.k)){ let b=0; at.forEach((x,i)=>{ if(Math.abs(x-e.k)<Math.abs(at[b]-e.k)) b=i; }); at[b]=e.k; } const R=radii(s);
    at.forEach((k,i)=>l.push({kind:'move',k,from:at[i-1]??k,to:at[i+1]??k,p:put(P[k]),c:k===e.k&&P.length>1?HERE:WHITE}));
    // The chosen point's thickness, across the shape as seen from here.
    const k=e.k, a=onScreen(put(P[Math.max(0,k-1)])), b=onScreen(put(P[Math.min(P.length-1,k+1)])), h=Math.hypot(b[0]-a[0],b[1]-a[1])||1, x=-(b[1]-a[1])/h, y=(b[0]-a[0])/h, E=camera.matrixWorld.elements, r=Math.max(R[k],px*38), d=h<2?[1,0]:[x,-y]; l.push({kind:'thick',k,p:put(P[k]).map((v,i)=>v+(E[i]*d[0]+E[4+i]*d[1])*r),c:TEAL});
    // Out to the other side of the middle.
    { const m0=P.length>>1, u=Q[Math.max(0,m0-1)], v=Q[Math.min(P.length-1,m0+1)], g=Math.hypot(v[0]-u[0],v[1]-u[1]), d=g<2?[-1,0]:[(v[1]-u[1])/g,(v[0]-u[0])/g], out=(R[m0]+px*52); l.push({kind:'all',p:P.length%2?put(P[m0]).map((q,i)=>q+(E[i]*d[0]+E[4+i]*d[1])*out):put(P[m0].map((q,i)=>(q+P[m0-1][i])/2)).map((q,i)=>q+(E[i]*d[0]+E[4+i]*d[1])*out),c:VIOLET}); }
    return l; }
  // Dots on top of each other hide: a number inside the top one, in the colour of its outline, says how many are there.
  // Not where another dot covers it.
  const RIM=new THREE.Color(), rimOf=c=>RIM.setRGB(18/255*c[0],24/255*c[1],28/255*c[2]).getStyle();      // as the disc's rim comes out, tinted
  const STACK=14, tags=document.createElement('div'); tags.id='stacks'; tags.setAttribute('aria-hidden','true'); document.body.append(tags); let tagged='';
  const stackOf=(l,d)=>l.filter(q=>Math.hypot(q.at[0]-d.at[0],q.at[1]-d.at[1])<STACK), placed=()=>dotList().map(d=>({...d,at:onScreen(d.p)})), isChosen=d=>d.kind==='move'&&d.k===m.sel.k;
  function showTags(l){ const left=[...(l||[])], out=[]; while(left.length){ const d=left.at(-1), g=stackOf(left,d); for(const q of g) left.splice(left.indexOf(q),1); if(g.length>1&&!l.slice(l.indexOf(d)+1).some(q=>Math.hypot(q.at[0]-d.at[0],q.at[1]-d.at[1])<26)) out.push([g.length,Math.round(d.at[0]*2)/2,Math.round(d.at[1]*2)/2,rimOf(d.c)]); } const sig=out.join('|'); if(sig===tagged) return; tagged=sig;
    tags.replaceChildren(...out.map(([n,x,y,c])=>{ const b=document.createElement('b'); b.textContent=n; b.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`; b.style.color=c; return b; })); }
  function showDots(){ const on=tool==='Handles'&&!!m.sel&&!!m.S[m.sel.i]; dots.visible=on; if(!on) return showTags(); const l=placed().slice(0,DOTS); { const c=l.findIndex(isChosen); if(c>=0) l.push(...l.splice(c,1)); } showTags(l); const A=dots.geometry.attributes; l.forEach((d,i)=>{ A.position.setXYZ(i,...d.p); A.color.setXYZ(i,...d.c); }); A.position.needsUpdate=A.color.needsUpdate=true; dots.geometry.setDrawRange(0,l.length); }
  function choose(i,side,k){ m.sel=i===null?null:{i,side,k}; if(i!==null) m.part=m.S[i].part; buildShapes(); }
  // A finger down with Handles: on a dot, else on a shape, which becomes the chosen one and can be dragged at once.
  // For a finger a dot wins from further away than for a mouse. A tap that far out, without a drag, still
  // picks the shape under it.
  const GAP=56, NEAR=26, FINGER=44;
  const shapeAt=(x,y)=>under(x,y,m.S.map((o,i)=>o.a.cut&&(!m.cuts.visible||!offered(o,i))?{...o,skip:true}:o),true);
  const take=h=>choose(h.i,h.side,Math.round(W.along(m.S[h.i].s,h.side<0?mir(h.p):h.p)));
  function grip(x,y,finger){ let dot=null, best=finger?FINGER:NEAR, all=m.sel?placed():[], pile=null; for(const d of all){ const p=d.at, q=Math.hypot(p[0]-x,p[1]-y)-(d.kind==='move'?0:d.kind==='all'?-6:4); if(q<best){ best=q; dot=d; } }
    // In a stack the chosen dot is the one that moves. A tap, without a drag, goes on to the next.
    if(dot){ const g=stackOf(all,dot), c=g.find(isChosen); if(g.length>1){ if(c) dot=c; const w=g.filter(d=>d.kind==='move'); if(c&&w.length>1) pile=w[(w.indexOf(c)+1)%w.length].k; } }
    if(!dot){ const h=shapeAt(x,y); if(!h) return false; take(h); begin({kind:'Handles',at:root.localToWorld(V().fromArray(h.p)),x,y}); onChange(); return true; }
    if(dot.kind==='move'||dot.kind==='thick') m.sel.k=dot.k; // The drag counts from where the finger is, not from the dot, so taking one from beside it doesn't make it jump.
    const from=root.localToWorld(V().fromArray(dot.p)); aim(x,y); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()),from); begin({kind:'Handles',dot,from,pile,loose:best>NEAR,at:ray.ray.intersectPlane(plane,V())||from,x,y}); return true; }
  // Changing the chosen shape starts at the first real movement, so a tap never leaves a mark.
  function startEdit(s){ const i=m.sel.i; s.g=W.edit(m.recipe,i); m.S=s.g.S; s.skin=holdSkin(null,m.list); s.live=s.shot=true; }
  const shown=s=>{ paint(s); bend(s); if(!busy&&!wish) ask(); };
  function pull(s,x,y){ if(!s.g){ if(Math.hypot(x-s.x,y-s.y)<6) return; startEdit(s); } const e=m.sel, g=s.g, w=drag(s,x,y); if(!w) return; s.far=1; const d=e.side<0?mir(w):w, dot=s.dot;
    // On the middle line and not mirrored: it stays there, or the body would lose its two equal sides.
    const own=g.s, mid=!own.mirror&&g.was.P.every(p=>Math.abs(p[0])<1e-4); if(mid&&dot?.kind!=='size'&&dot?.kind!=='thick') d[0]=0;
    if(!dot||dot.kind==='all') g.move(d); else if(dot.kind==='move') g.move(d,g.was.P.map((_,k)=>k===dot.k?1:k>dot.k&&k<dot.to?(dot.to-k)/(dot.to-dot.k):k<dot.k&&k>dot.from?(k-dot.from)/(dot.k-dot.from):0));
    else if(dot.kind==='size'){ const a=[0,0,0]; a[dot.k]=1; const ax=g.was.turn?Maths.turner(g.was.turn).out(a):a, f=camera.getWorldDirection(V()).toArray(); if(e.side<0) f[0]*=-1; const c=ax[0]*f[0]+ax[1]*f[1]+ax[2]*f[2], along=(d[0]*ax[0]+d[1]*ax[1]+d[2]*ax[2])/Math.max(.15,1-c*c); g.size(g.was.size.map((v,k)=>k===dot.k?v+along:v)); }
    else if(dot.kind==='thick'){ const P=g.was.P[dot.k], o=e.side<0?mir(P):P, q=root.worldToLocal(s.from.clone()).toArray(), u=q.map((v,i)=>v-o[i]), l=Math.hypot(...u)||1, add=(w[0]*u[0]+w[1]*u[1]+w[2]*u[2])/l; g.thick((r,k)=>k===dot.k?r+add:r); }
    else { const c=onScreen(e.side<0?mir(g.was.P[0]):g.was.P[0]), a=Math.atan2(y-c[1],x-c[0])-Math.atan2(s.y-c[1],s.x-c[0]), n=camera.getWorldDirection(V()), Q=new THREE.Quaternion().setFromAxisAngle(n,a), old=g.was.turn?Maths.turner(g.was.turn).out:v=>v; let out=v=>{ const r=V().fromArray(e.side<0?mir(old(v)):old(v)).applyQuaternion(Q).toArray(); return e.side<0?mir(r):r; }; let t=W.degrees(out); if(mid) t=[t[0],0,0]; g.turn(t); }
    shown(s); }

  /* ---- one shape by numbers ---- for the Shape panel. Each slider is one undo step, made by done(). */
  const info=()=>{ const o=m?.sel&&m.S[m.sel.i]; if(!o) return null; const s=o.s, p=m.recipe.parts[o.part]; return {id:m.ch+':'+m.sel.i+':'+m.list,part:p.name||'Part',type:s.type,cut:!!s.cut,mirror:!!s.mirror,ball:points(s).length<2,size:s.size?[...s.size]:s.type==='sphere'?[s.r,s.r,s.r]:null,turn:s.turn||[0,0,0],r:radii(s)[0],R:[...radii(s)],blend:s.blend??p.blend??.03,thin:W.thin(s)}; };
  function tune(kind,v){ if(!m?.sel) return; let s=m.stroke; if(s&&s.kind!=='Panel') return; if(!s){ begin({kind:'Panel',far:1}); s=m.stroke; startEdit(s); } s.g[kind](v); shown(s); }
  function act(fn){ if(!m?.sel||m.stroke) return; const why=fn(m.recipe,m.sel.i); if(why){ m.recipe=JSON.parse(m.now); toast(why); return false; } return true; }
  const after=(i,k=0)=>{ buildShapes(); keep(); ask(); if(i!==undefined) choose(i,m.sel?.side||1,k); else choose(null); };
  // The chosen white dot: one more beside it, one past the end, or away with it.
  function dotAct(fn){ const e=m?.sel; if(!e) return; let k; if(act((r,i)=>{ k=fn(r,i,e.k??0); return typeof k==='string'?k:''; })) after(e.i,k); }
  const addDot=()=>dotAct(W.addPoint), extend=()=>dotAct(W.extendTube), dropDot=()=>dotAct(W.dropPoint);
  const line=()=>{ const o=m?.sel&&m.S[m.sel.i], n=o?points(o.s).length:0, k=m?.sel?.k??0; return {n:n>1?n:0,end:n>1&&(k<=0||k>=n-1)}; };
  function copy(){ const e=m?.sel, s=e&&m.S[e.i].s; if(e&&act(W.copyShape)){ after(solids(m.recipe).findIndex(o=>o.s===s)+1); toast('Copied. Drag the new shape into place.'); } }
  function drop(){ if(act(W.dropShape)) after(); }
  function cut(){ const e=m?.sel; if(e&&act(W.cutShape)) after(e.i); }

  /* ---- surface ---- opacity, shine and metal of the part last touched */
  const surface={get id(){return 'maths'+m.ch+':'+m.part},get name(){return m.recipe.parts[m.part].name||'Part'},get finish(){return finishOf(m.recipe.parts[m.part])},set(f){ setFinishOf(m.recipe.parts[m.part],cleanFinish(f)); dressAll(); },push(){ keep(); }};
  function setTool(t){ if(m) cancel(); tool=t; joining=erasing=false; if(m){ m.S.forEach((o,i)=>put(i)); dressAll(); wearAreas(); showLook(); } }
  // How far away the shape in the middle of the screen is, for the size circle. Clay rolls a thinner tube than the brush.
  const depth=()=>{ const h=m&&under(innerWidth/2,innerHeight/2,m.S); return h?root.localToWorld(V().fromArray(h.p)).distanceTo(camera.position):0; };
  return {area,depth,get wide(){return tool==='Clay'?W.CLAY:1},open,close,down,move,up,cancel,tick,step,sync,startOver,seen,setShow,tapShow,TOOLS,setTool,tune,info,copy,drop,cut,addDot,extend,dropDot,get line(){return line()},done:up,surface,get tool(){return tool},get invert(){return invert},set invert(v){ invert=v; showLook(); },get chosen(){return !!m?.sel},get glassy(){return !!m&&m.recipe.parts.some(p=>seeThrough(finishOf(p)))},redress:dressAll,get ch(){return m?.ch},get on(){return !!m},get edited(){return !!m&&m.now!==m.built},get recipe(){return m&&JSON.parse(m.now)},get name(){return m?.name||''},get count(){return m?m.S.length:0},
    get state(){return m&&{now:m.now,skin:m.skin?.mesh.geometry.attributes.position.count||0,settled:!busy&&!wish&&m.fresh===version,stroke:!!m.stroke,k:m.pop.k,c:m.pop.c,shapes:m.shapes,cuts:m.cuts,skinMesh:m.skin?.mesh,skinParts:m.skin?.parts,area:m.area,areaSkins:m.skin?.areas,rest:m.skin?.rest,sel:m.sel,dots:m.sel?dotList().map(d=>({kind:d.kind,k:d.k,p:d.p,at:onScreen(d.p)})):[]}}};
}
