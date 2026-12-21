// Reference images: see-through pictures to model over. Each one is placed square to the
// view it was added from (orbit to the front, add the front picture; orbit to the side, add
// the side picture), behind the scene and as tall as it. View only: never picked, sculpted
// or exported. Kept in this browser, apart from the project file.
import * as THREE from 'three';
const KEY='refs', FADES=[.25,.5,.8];

function store(mode,fn){ return new Promise((ok,no)=>{ const r=indexedDB.open('3d-editor',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv');
  r.onsuccess=()=>{ const d=r.result, t=d.transaction('kv',mode), q=fn(t.objectStore('kv')); t.oncomplete=()=>{ d.close(); ok(q?.result); }; t.onerror=()=>{ d.close(); no(t.error); }; }; r.onerror=()=>no(r.error); }); }

export function createRefs({scene,camera,target,bounds}){
  const grp=new THREE.Group(); grp.renderOrder=-1; scene.add(grp); let list=[], fade=1;
  const save=()=>store('readwrite',s=>s.put(list.map(r=>r.saved),KEY)).catch(e=>console.warn('refs',e));
  function show(saved){ return new Promise((ok,no)=>{ const im=new Image(); im.onload=()=>{ const tex=new THREE.Texture(im); tex.colorSpace=THREE.SRGBColorSpace; tex.needsUpdate=true;
      const m=new THREE.Mesh(new THREE.PlaneGeometry(saved.h*im.width/im.height,saved.h),new THREE.MeshBasicMaterial({map:tex,transparent:true,opacity:FADES[fade],depthWrite:false,side:THREE.DoubleSide}));
      m.position.fromArray(saved.p); m.quaternion.fromArray(saved.q); m.renderOrder=-1; grp.add(m); const r={saved,mesh:m}; list.push(r); ok(r); }; im.onerror=()=>no(Error("Couldn't read that image.")); im.src=saved.url; }); }
  // Shrink big photos so a few references don't fill the browser's storage.
  async function add(file){ const u=URL.createObjectURL(file); let url;
    try{ const im=new Image(); im.src=u; await im.decode(); const k=Math.min(1,1600/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.max(1,im.width*k|0); c.height=Math.max(1,im.height*k|0); c.getContext('2d').drawImage(im,0,0,c.width,c.height); url=c.toDataURL('image/jpeg',.88); }
    catch{ throw Error("Couldn't read that image."); } finally{ URL.revokeObjectURL(u); }
    const b=bounds(), sp=b.isEmpty()?new THREE.Sphere(new THREE.Vector3(),1):b.getBoundingSphere(new THREE.Sphere()), h=b.isEmpty()?2:Math.max(b.max.y-b.min.y,.2)*1.08;
    const back=new THREE.Vector3(); camera.getWorldDirection(back);                       // from the camera into the scene
    const p=target.clone().setY(b.isEmpty()?0:(b.min.y+b.max.y)/2).addScaledVector(back,sp.radius+.05);
    await show({url,h,p:p.toArray(),q:camera.quaternion.toArray()}); grp.visible=true; save(); return list.length; }
  function clear(){ for(const r of list){ grp.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.map.dispose(); r.mesh.material.dispose(); } list=[]; save(); }
  function cycleFade(){ fade=(fade+1)%FADES.length; for(const r of list) r.mesh.material.opacity=FADES[fade]; }
  (async()=>{ try{ for(const s of (await store('readonly',st=>st.get(KEY)))||[]) await show(s); }catch(e){ console.warn('refs',e); } })();
  return {add,clear,cycleFade,toggle(){ grp.visible=!grp.visible; },get visible(){return grp.visible},get count(){return list.length},get fade(){return Math.round(FADES[fade]*100)+'%'},group:grp};
}
