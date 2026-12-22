// Reference images: see-through pictures to model over. Each one is placed square to the
// view it was added from (orbit to the front, add the front picture; orbit to the side, add
// the side picture), behind the scene and as tall as it. View only: never picked, sculpted
// or exported as a model. Saved with the project.
import * as THREE from 'three';
const FADES=[.25,.5,.8];

export function createRefs({scene,camera,target,bounds,onChange}){
  const grp=new THREE.Group(); grp.renderOrder=-1; scene.add(grp); let list=[], fade=1, sel=-1;   // sel: the picked reference, drawn solid so you can see which one Delete removes
  // `list` holds each reference from the start, so a save made while pictures decode keeps them all.
  function show(saved){ const r={saved,mesh:null}; list.push(r); return new Promise((ok,no)=>{ const im=new Image(); im.onload=()=>{ if(!list.includes(r)) return ok(r);      // removed, or another project opened
      const tex=new THREE.Texture(im); tex.colorSpace=THREE.SRGBColorSpace; tex.needsUpdate=true;
      const m=r.mesh=new THREE.Mesh(new THREE.PlaneGeometry(saved.h*im.width/im.height,saved.h),new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:FADES[fade],depthWrite:false,side:THREE.DoubleSide}));
      m.position.fromArray(saved.p); m.quaternion.fromArray(saved.q); m.renderOrder=-1; grp.add(m); paint(); ok(r); }; im.onerror=()=>{ list=list.filter(x=>x!==r); no(Error("Couldn't read that image.")); }; im.src=saved.url; }); }
  // Shrink big photos so a few references don't fill the browser's storage.
  async function add(file){ const u=URL.createObjectURL(file); let url;
    try{ const im=new Image(); im.src=u; await im.decode(); const k=Math.min(1,1600/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.max(1,im.width*k|0); c.height=Math.max(1,im.height*k|0); c.getContext('2d').drawImage(im,0,0,c.width,c.height); url=c.toDataURL('image/jpeg',.88); }
    catch{ throw Error("Couldn't read that image."); } finally{ URL.revokeObjectURL(u); }
    const b=bounds(), sp=b.isEmpty()?new THREE.Sphere(new THREE.Vector3(),1):b.getBoundingSphere(new THREE.Sphere()), h=b.isEmpty()?2:Math.max(b.max.y-b.min.y,.2)*1.08;
    const back=new THREE.Vector3(); camera.getWorldDirection(back);                       // from the camera into the scene
    const p=target.clone().setY(b.isEmpty()?0:(b.min.y+b.max.y)/2).addScaledVector(back,sp.radius+.05);
    await show({url,h,p:p.toArray(),q:camera.quaternion.toArray()}); grp.visible=true; onChange(); return list.length; }
  function empty(){ for(const r of list) if(r.mesh){ grp.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.map.dispose(); r.mesh.material.dispose(); } list=[]; sel=-1; }
  function clear(){ empty(); onChange(); }
  function paint(){ list.forEach((r,i)=>{ if(r.mesh) r.mesh.material.opacity=i===sel?Math.max(.9,FADES[fade]):FADES[fade]; }); }
  function cycleFade(){ fade=(fade+1)%FADES.length; paint(); }
  // Step through the references one at a time; past the last one, none is picked.
  function pick(){ sel=sel+1>=list.length?-1:sel+1; if(sel>=0) grp.visible=true; paint(); }
  function unpick(){ sel=-1; paint(); }
  function removeOne(){ if(sel<0||sel>=list.length) return; const r=list[sel]; if(r.mesh){ grp.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.map.dispose(); r.mesh.material.dispose(); } list.splice(sel,1); sel=-1; paint(); onChange(); }
  function load(a){ empty(); grp.visible=true; for(const s of a||[]) show(s).catch(e=>console.warn('refs',e)); }
    // Put back an earlier list (undo/redo of adding or removing references).
  function set(a){ load(a); onChange(); }
  return {add,clear,set,pick,unpick,removeOne,get picked(){return sel},cycleFade,load,get:()=>list.map(r=>r.saved),toggle(){ grp.visible=!grp.visible; },get visible(){return grp.visible},get count(){return list.length},get fade(){return Math.round(FADES[fade]*100)+'%'},group:grp};
}
