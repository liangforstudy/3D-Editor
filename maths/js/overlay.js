// Overlay: a see-through copy of another model laid over this one, to compare or sculpt to.
// View only: never picked, sculpted, saved or exported, and it doesn't count as triangles.
// It is lined up with the character being worked on: same height, standing on the same floor.
import * as THREE from 'three';
export function createOverlay({scene}){
  let grp=null, name='', opacity=.45, on=true;
  const st={get name(){return name},get opacity(){return opacity},get on(){return !!grp&&on},get has(){return !!grp}};
  function clear(){ if(!grp) return; scene.remove(grp); grp.traverse(o=>{ o.geometry?.dispose(); o.material?.dispose(); }); grp=null; name=''; }
  const boxOf=parts=>{ const b=new THREE.Box3(), v=new THREE.Vector3(); for(const p of parts) for(let i=0;i<p.P.length;i+=3) b.expandByPoint(v.fromArray(p.P,i)); return b; };
  // parts: [{P,C,F}]; onto: the box of the model it covers.
  function show(parts,title,onto){ clear(); parts=parts.filter(p=>p.F.length); if(!parts.length) throw Error('There is nothing to show in that one.'); grp=new THREE.Group(); name=title; on=true;
    for(const p of parts){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p.P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(p.C,3)); g.setIndex(Array.from(p.F)); g.computeVertexNormals();
      // Depth first, colour second: only its outer surface shows, not the parts inside it.
      const a=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide})), b=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,color:0x8fd0ff,roughness:.8,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false}));
      a.renderOrder=5; b.renderOrder=6; a.material.transparent=true; grp.add(a,b); }
    const b=boxOf(parts); if(onto&&!onto.isEmpty()){ const h=b.max.y-b.min.y, H=onto.max.y-onto.min.y, k=h>1e-6&&Math.abs(H/h-1)>.03?H/h:1; grp.scale.setScalar(k);
      grp.position.set((onto.min.x+onto.max.x-(b.min.x+b.max.x)*k)/2,onto.min.y-b.min.y*k,(onto.min.z+onto.max.z-(b.min.z+b.max.z)*k)/2); }
    scene.add(grp); }
  return {st,show,clear,setOpacity(v){ opacity=v; grp?.traverse(o=>{ if(o.material?.vertexColors) o.material.opacity=v; }); },toggle(){ if(grp){ on=!on; grp.visible=on; } },get group(){return grp}};
}
