// Rig mode. Joints store a rest position, a parent index and a pose rotation.
// Intended behaviour:
//  - Add: tap the model; the joint lands mid-way through the volume and becomes a child
//    of the selected joint. Tapping a joint selects it instead
//  - Move: drag a joint's rest position
//  - Pose: drag a joint and its parent bone swings to follow; drag the root to move all
// Skin weights are recomputed from bone distance whenever posing starts, so sculpting
// after rigging never leaves stale weights.
import * as THREE from 'three';
export function weightsFor(P,joints){
  const n=P.length/3, si=new Uint16Array(n*4), sw=new Float32Array(n*4), seg=[];
  joints.forEach((j,i)=>{ const kids=joints.filter(k=>k.parent===i); if(kids.length) kids.forEach(k=>seg.push([i,j.p,k.p])); else seg.push([i,j.p,j.p]); });
  const best=new Float64Array(joints.length);
  for(let v=0;v<n;v++){ best.fill(Infinity); const x=P[v*3],y=P[v*3+1],z=P[v*3+2];
    for(const [i,a,b] of seg){ const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],l=ux*ux+uy*uy+uz*uz;
      const t=l?Math.max(0,Math.min(1,((x-a[0])*ux+(y-a[1])*uy+(z-a[2])*uz)/l)):0;
      const d=(x-a[0]-ux*t)**2+(y-a[1]-uy*t)**2+(z-a[2]-uz*t)**2; if(d<best[i]) best[i]=d; }
    const o=[...best.keys()].sort((a,b)=>best[a]-best[b]).slice(0,4); let s=0; const w=o.map(i=>{ const q=1/(best[i]**2+1e-6); s+=q; return q; });
    o.forEach((i,k)=>{ si[v*4+k]=i; sw[v*4+k]=w[k]/s; }); }
  return {si,sw};
}
export function buildSkinned(m,joints,posed){
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(m.P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(m.C,3)); g.setIndex(m.F); g.computeVertexNormals();
  const {si,sw}=weightsFor(m.P,joints); g.setAttribute('skinIndex',new THREE.BufferAttribute(si,4)); g.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
  const bones=joints.map((j,i)=>{ const b=new THREE.Bone(); b.name='joint_'+i; const p=j.parent>=0?joints[j.parent].p:[0,0,0]; b.position.set(j.p[0]-p[0],j.p[1]-p[1],j.p[2]-p[2]); return b; });
  const mesh=new THREE.SkinnedMesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.05,side:THREE.DoubleSide}));
  joints.forEach((j,i)=>(j.parent>=0?bones[j.parent]:mesh).add(bones[i])); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones)); mesh.frustumCulled=false;
  if(posed) joints.forEach((j,i)=>{ bones[i].quaternion.fromArray(j.q); if(j.o) bones[i].position.add(new THREE.Vector3(...j.o)); });
  return {mesh,bones};
}
export function createRig({E,scene,camera,toast,onChange}){
  let joints=[],sel=-1,skin=null,drag=null; const st={tool:'add'};
  const grp=new THREE.Group(); scene.add(grp); const ball=new THREE.SphereGeometry(1,16,12);
  const mats=[0xf3f5f7,0xffa63d].map(c=>new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true}));
  const line=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0xf3f5f7,depthTest:false,transparent:true,opacity:.8})); line.renderOrder=8; line.frustumCulled=false; grp.add(line);
  const balls=[];
  const at=i=>skin?skin.bones[i].getWorldPosition(new THREE.Vector3()):new THREE.Vector3(...joints[i].p);
  function draw(){
    while(balls.length>joints.length) grp.remove(balls.pop());
    while(balls.length<joints.length){ const b=new THREE.Mesh(ball,mats[0]); b.renderOrder=9; balls.push(b); grp.add(b); }
    if(skin) skin.mesh.updateMatrixWorld(true);
    const L=[]; joints.forEach((j,i)=>{ const p=at(i); balls[i].position.copy(p); balls[i].material=mats[i===sel?1:0]; if(j.parent>=0) L.push(...at(j.parent).toArray(),...p.toArray()); });
    line.geometry.dispose(); line.geometry=new THREE.BufferGeometry(); line.geometry.setAttribute('position',new THREE.Float32BufferAttribute(L,3));
  }
  // constant on-screen joint size at any zoom
  function tick(){ for(const b of balls) b.scale.setScalar(camera.position.distanceTo(b.position)*.011); }
  const get=()=>JSON.parse(JSON.stringify(joints));
  function set(j){ joints=j; if(sel>=joints.length) sel=joints.length-1; refresh(); }
  function push(before){ const after=get(); E.pushUndo({bytes:2000,apply(u){ set(JSON.parse(JSON.stringify(u?before:after))); }}); onChange(); }
  function dropSkin(){ if(!skin) return; scene.remove(skin.mesh); skin.mesh.geometry.dispose(); skin.mesh.material.dispose(); skin.mesh.skeleton.dispose(); skin=null; E.mesh.visible=true; }
  let active=false;
  function refresh(){ dropSkin(); if(active&&st.tool==='pose'&&joints.length){ skin=buildSkinned(E.getMesh(),joints,true); scene.add(skin.mesh); E.mesh.visible=false; } draw(); }
  function pick(x,y){ let b=-1,bd=30; joints.forEach((_,i)=>{ const p=at(i).project(camera), q=Math.hypot((p.x+1)/2*innerWidth-x,(1-p.y)/2*innerHeight-y); if(q<bd){bd=q;b=i;} }); return b; }
  const rc=new THREE.Raycaster(), pl=new THREE.Plane();
  function onPlane(x,y,through){ rc.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera); pl.setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),through); return rc.ray.intersectPlane(pl,new THREE.Vector3())||through; }
  function down(x,y){
    const i=pick(x,y);
    if(i>=0){ sel=i; drag={x,y,i,before:get(),moved:false}; draw(); onChange(); return true; }
    if(st.tool!=='add') return false;
    const r=E.rayAll(x,y); if(!r.dist.length) return false;
    const a=r.dist[0], b=r.dist.find(t=>t>a+1e-3)??a; drag={x,y,i:-1,spot:r.at((a+b)/2)}; return true;
  }
  function move(x,y){ if(!drag) return; if(Math.hypot(x-drag.x,y-drag.y)>=8) drag.moved=true; if(!drag.moved||drag.i<0||st.tool==='add') return;
    const i=drag.i,j=joints[i],t=onPlane(x,y,at(i));
    if(st.tool==='move') j.p=t.toArray();
    else if(skin){ if(j.parent<0){ j.o=t.sub(new THREE.Vector3(...j.p)).toArray(); skin.bones[i].position.fromArray(j.p).add(new THREE.Vector3(...j.o)); }
      else { const pb=skin.bones[j.parent],c=at(j.parent),u=at(i).sub(c).normalize(),w=t.sub(c); if(w.lengthSq()<1e-8) return; w.normalize();
        const R=new THREE.Quaternion().setFromUnitVectors(u,w), par=pb.parent.getWorldQuaternion(new THREE.Quaternion());
        pb.quaternion.premultiply(par).premultiply(R).premultiply(par.invert()).normalize(); joints[j.parent].q=pb.quaternion.toArray(); } }
    draw();
  }
  function up(){ if(!drag) return; const d=drag; drag=null;
    if(d.i<0){ if(d.moved) return; if(joints.length>=64) return toast('64 joints is the limit.'); const before=get(); joints.push({p:d.spot.toArray(),parent:joints.length?Math.max(sel,0):-1,q:[0,0,0,1]}); sel=joints.length-1; push(before); draw(); }
    else if(d.moved&&st.tool!=='add') push(d.before); }
  function cancel(){ if(!drag) return; const d=drag; drag=null; if(d.before&&d.moved) set(d.before); }
  // Delete the selected joint; its children move up to its parent (a root's first child becomes the root).
  function del(){ if(sel<0||!joints.length) return toast('Select a joint first.'); const before=get(), p=joints[sel].parent; let heir=p;
    joints.forEach((j,i)=>{ if(j.parent===sel){ if(heir<0){ heir=i; j.parent=-1; } else j.parent=heir; } });
    joints.splice(sel,1); joints.forEach(j=>{ if(j.parent>sel) j.parent--; }); sel=joints.length?Math.min(Math.max(p,0),joints.length-1):-1; push(before); refresh(); }
  function resetPose(){ const before=get(); joints.forEach(j=>{ j.q=[0,0,0,1]; delete j.o; }); push(before); refresh(); }
  return {st,get,set,down,move,up,cancel,del,resetPose,refresh,tick,get joints(){return joints},get sel(){return sel},get skin(){return skin},
    setTool(t){ if(t==='pose'&&joints.length<2) return toast('Add at least two joints first.'); st.tool=t; refresh(); },
    show(v){ active=v; grp.visible=v; refresh(); }};
}
