// Maths mode: sculpting the recipe a character was built from, not the finished mesh.
// Intended behaviour:
//  - the shapes show solid inside a see-through rough skin. While dragging, both move; when the
//    finger lifts, a new rough skin is made beside the page and takes the old one's place
//  - the real objects are only hidden. Nothing about them changes until Done (main.js)
//  - every stroke is kept with the character as a draft, so leaving the mode, another project or
//    a closed page loses nothing
//  - its strokes are steps in the app's one undo history (maths: true), so leaving the mode or Done
//    keeps them. Such a step only changes the character's draft; main.js opens this mode to show it
import * as THREE from 'three';
import * as Maths from './maths.js';
import {solids,points,radii,pick,grab,carried} from './warp.js';
const GLOW=new THREE.Color(0x35c9b4).toArray();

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

export function createMathsMode({scene,camera,S,O,toast,pushUndo}){
  const LOOK=['Both','Shapes','Skin']; let m=null, look='Both', version=0;
  const root=new THREE.Group(); root.visible=false; scene.add(root);
  const shapeMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}), skinMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,side:THREE.DoubleSide});
  const text=()=>JSON.stringify(m.recipe), tidy=t=>JSON.stringify(JSON.parse(t));

  /* ---- shapes ---- */
  function buildShapes(){ m.shapes?.geometry.dispose(); if(m.shapes) root.remove(m.shapes); m.S=solids(m.recipe); m.at=[]; const F=[]; let n=0;
    // `at`: where each shape starts, and its mirrored copy, whose triangles turn the other way.
    m.S.forEach((o,i)=>{ if(o.a.cut) return; const g=kindOf(o.s), f=g?g.index.array:tubeFaces(points(o.s).length), size=sizeOf(o.s), e={a:n,b:-1,size}; for(const x of f) F.push(n+x); n+=size; if(o.b){ e.b=n; for(let k=0;k<f.length;k+=3) F.push(n+f[k],n+f[k+2],n+f[k+1]); n+=size; } m.at[i]=e; });
    const g=new THREE.BufferGeometry(); for(const k of ['position','normal','color']) g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(F);
    m.shapes=new THREE.Mesh(g,shapeMat); m.shapes.frustumCulled=false; root.add(m.shapes); m.S.forEach((o,i)=>put(i)); setLook(look); }
  function put(i,W){ const e=m.at[i]; if(!e) return; const A=m.shapes.geometry.attributes, P=A.position.array, N=A.normal.array, C=A.color.array; m.colour[m.S[i].part]||=Maths.colour(m.recipe.parts[m.S[i].part].color); draw(m.S[i].s,P,N,C,e.a,m.colour[m.S[i].part],W);
    if(e.b>=0) for(let v=0;v<e.size*3;v++){ const k=v%3?1:-1; P[e.b*3+v]=P[e.a*3+v]*k; N[e.b*3+v]=N[e.a*3+v]*k; C[e.b*3+v]=C[e.a*3+v]; }
    for(const a of [A.position,A.normal,A.color]) a.needsUpdate=true; }

  /* ---- rough skin ---- one at a time: while one is being made only the newest wish waits. A skin
     that arrives after the shapes moved on is dropped, as the next one is already on its way. */
  let worker=null, busy=false, wish=null, inline=null;
  function ask(){ if(!m) return; wish={id:++version,recipe:JSON.parse(text())}; next(); }
  function next(){ if(busy||!wish) return; const w=wish; wish=null; busy=true;
    const here=async()=>{ worker?.terminate(); worker=null; try{ inline||=(await import('./rough.js')).createRough(); setTimeout(()=>{ let d; try{ d={id:w.id,parts:inline(w.recipe)}; }catch(e){ d={id:w.id,error:e.message}; } got(d); },30); }catch(e){ got({id:w.id,error:e.message}); } };
    if(inline) return here();
    try{ worker||=new Worker(new URL('./rough-worker.js',import.meta.url),{type:'module'}); }catch{ return here(); }
    worker.onerror=e=>{ e.preventDefault(); console.warn('rough worker',e.message); here(); }; worker.onmessage=({data})=>got(data); worker.postMessage(w); }
  function got(d){ busy=false; next(); if(!m||d.id!==version||m.stroke) return; if(d.error){ console.warn('rough skin',d.error); return; } setSkin(d.parts); m.fresh=version; }
  function dropSkin(){ if(m.skin){ root.remove(m.skin.mesh); m.skin.mesh.geometry.dispose(); m.skin=null; } }
  function setSkin(parts){ dropSkin(); const n=parts.reduce((s,p)=>s+p.P.length/3,0), P=new Float32Array(n*3), C=new Float32Array(n*3), who=new Int16Array(n*4), t=new Float32Array(n*4), w=new Float32Array(n*4), F=[]; let o=0; for(const p of parts){ P.set(p.P,o*3); C.set(p.C,o*3); who.set(p.who,o*4); t.set(p.t,o*4); w.set(p.w,o*4); for(const f of p.F) F.push(f+o); o+=p.P.length/3; }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color',new THREE.BufferAttribute(C,3)); g.setIndex(F); g.computeVertexNormals(); const mesh=new THREE.Mesh(g,skinMat); mesh.frustumCulled=false; mesh.renderOrder=1; root.add(mesh); m.skin={mesh,who,t,w}; setLook(look); }
  // The skin's points that the stroke moves, and where they were.
  function holdSkin(g){ const k=m.skin; if(!k) return null; const P=k.mesh.geometry.attributes.position.array, l=[];
    // A shape that just got a new point is counted differently along its length from there on.
    if(g.added) for(let c=0;c<k.who.length;c++) if(Math.abs(k.who[c])-1===g.added.i){ const s=Math.floor(g.added.at), f=g.added.at-s, x=k.t[c]; if(x>s) k.t[c]=x>=s+1?x+1:x-s<=f?s+(x-s)/(f||1):s+1+(x-s-f)/(1-f||1); }
    for(let v=0;v<P.length/3;v++){ const f=[]; let on=false; for(let c=v*4;c<v*4+4;c++) if(k.who[c]){ const i=Math.abs(k.who[c])-1; f.push([i,Math.sign(k.who[c]),k.t[c],k.w[c]]); on||=!!g.on[i]; } if(on) l.push([v,f,P[v*3],P[v*3+1],P[v*3+2]]); } return l; }
  function setLook(n){ look=n; if(!m) return; if(m.shapes) m.shapes.visible=look!=='Skin'; if(m.skin) m.skin.mesh.visible=look!=='Shapes'; const glass=look==='Both'; if(skinMat.transparent!==glass){ skinMat.transparent=glass; skinMat.needsUpdate=true; } skinMat.opacity=glass?.36:1; }

  /* ---- open and close ---- */
  // The character being edited if it came from maths, else the first one that did.
  const from=()=>O.popOf(O.character)?O.character:O.characters.find(c=>O.popOf(c));
  function open(ch){ const c=O.characters.find(c=>c.id===ch&&O.popOf(c))||from(); if(!c){ toast(O.characters.length?"This model wasn't built from maths. Open one from File > Examples, or use Build from maths.":'Open a model from File > Examples first.'); return false; }
    const pop=O.popOf(c), read=t=>{ const r=JSON.parse(t); if(!Maths.isRecipe(r)||!Array.isArray(r.parts)) throw Error('not a recipe'); solids(r); return r; }; let recipe;
    try{ recipe=read(pop.json); }catch(e){ console.warn('maths mode',e); toast("This model's maths can't be read."); return false; } if(pop.draft) try{ recipe=read(pop.draft); }catch(e){ console.warn('draft',e); }
    if(!solids(recipe).some(o=>!o.a.cut)){ toast('This model has no solid shapes to sculpt.'); return false; }
    if(m){ m.stroke=null; m.colour=[]; } else m={colour:[]}; Object.assign(m,{ch:c.id,name:c.name,pop,built:tidy(pop.json),recipe}); m.now=text(); root.scale.setScalar(pop.k); root.position.fromArray(pop.c).multiplyScalar(-pop.k); root.updateMatrixWorld(true); root.visible=true; buildShapes(); ask(); return true; }
  // An undo step changed the character or its draft: show what is there now.
  const sync=ch=>{ if(!m) return false; cancel(); return open(ch??m.ch); };
  function close(){ if(!m) return; cancel(); version++; wish=null; dropSkin(); m.shapes.geometry.dispose(); root.remove(m.shapes); root.visible=false; m=null; }

  /* ---- strokes ---- */
  const ray=new THREE.Raycaster(), plane=new THREE.Plane();
  const aim=(x,y)=>ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
  function down(x,y){ if(!m||m.stroke) return false; aim(x,y); const o=root.worldToLocal(ray.ray.origin.clone()).toArray(), d=ray.ray.direction.toArray(), hit=pick(m.S,o,d); if(!hit) return false;
    const at=root.localToWorld(new THREE.Vector3(...hit.p)), g=grab(m.recipe,hit,S.radius/m.pop.k); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),at); if(g.added) buildShapes();
    m.stroke={g,at,far:0,skin:holdSkin(g)}; g.on.forEach((v,i)=>{ if(v) put(i,g.W[i]); }); return true; }
  function move(x,y){ const s=m?.stroke; if(!s) return; aim(x,y); const p=ray.ray.intersectPlane(plane,new THREE.Vector3()); if(!p) return; p.sub(s.at).divideScalar(m.pop.k); s.far=Math.max(s.far,p.length()); s.g.to(p.toArray()); s.g.on.forEach((v,i)=>{ if(v) put(i,s.g.W[i]); });
    if(s.skin){ const g=m.skin.mesh.geometry, P=g.attributes.position.array, o=[0,0,0]; for(const [v,f,a,b,c] of s.skin){ carried(f,s.g.D,o); P[v*3]=a+o[0]; P[v*3+1]=b+o[1]; P[v*3+2]=c+o[2]; } g.attributes.position.needsUpdate=true; g.computeVertexNormals(); } }
  function up(){ const s=m?.stroke; if(!s) return; if(!s.far) return cancel(); s.g.end(); m.stroke=null; m.S=solids(m.recipe); m.S.forEach((o,i)=>{ if(s.g.on[i]) put(i); }); keep(); ask(); }
  // Back to how it was before the finger went down.
  function cancel(){ const s=m?.stroke; if(!s) return; const added=s.g.added; if(s.skin&&!added){ const a=m.skin.mesh.geometry.attributes.position; for(const [v,,x,y,z] of s.skin) a.setXYZ(v,x,y,z); a.needsUpdate=true; m.skin.mesh.geometry.computeVertexNormals(); }
    m.stroke=null; m.recipe=JSON.parse(m.now); buildShapes(); if(added||m.fresh!==version) ask(); }
  // One undo step: the whole recipe as text, before and after. It names the character, not its recipe
  // object, as Done and its undo change which recipe the character has.
  const step=(ch,was,now)=>({obj:'scene',maths:true,ch,was,now,bytes:was.length+now.length,apply(u){ setDraft(ch,u?was:now); }});
  function setDraft(ch,t){ const p=O.popOf(O.characters.find(c=>c.id===ch)); if(!p) return; if(t===tidy(p.json)) delete p.draft; else p.draft=t; }
  function keep(){ const t=text(); if(t===m.now) return; const was=m.now; m.now=t; setDraft(m.ch,t); pushUndo(step(m.ch,was,t)); }
  function startOver(){ if(!m||m.now===m.built) return; m.recipe=JSON.parse(m.built); buildShapes(); keep(); ask(); }
  return {open,close,down,move,up,cancel,step,sync,startOver,setLook,LOOK,get ch(){return m?.ch},get look(){return look},get on(){return !!m},get edited(){return !!m&&m.now!==m.built},get recipe(){return m&&JSON.parse(m.now)},get name(){return m?.name||''},get count(){return m?m.S.length:0},
    get state(){return m&&{now:m.now,skin:m.skin?.mesh.geometry.attributes.position.count||0,settled:!busy&&!wish&&m.fresh===version,stroke:!!m.stroke,k:m.pop.k,c:m.pop.c,shapes:m.shapes,skinMesh:m.skin?.mesh}}};
}
