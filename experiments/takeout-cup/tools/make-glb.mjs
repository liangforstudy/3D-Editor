// Writes examples/soda-cup.glb and examples/coffee-cup.glb from cup.js and the labels:  node experiments/takeout-cup/tools/make-glb.mjs
import fs from 'fs'; import {open} from '../../../tools/lib.mjs';
const s=await open({width:300,height:300}); await s.page.goto(s.url+'experiments/takeout-cup/index.html?still=1'); await s.page.waitForFunction(()=>app.ready||app.error,null,{timeout:120000});
for(const kind of ['soda','coffee']){ const u=await s.page.evaluate(async kind=>{ const THREE=app.THREE, {makeCup,DEPTH}=await import('./cup.js'), {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js');
    const img=new Image(); img.src=`labels/${kind}.jpg`; await img.decode(); const map=new THREE.Texture(img); map.colorSpace=THREE.SRGBColorSpace; map.wrapS=THREE.RepeatWrapping; map.userData.mimeType='image/jpeg'; map.needsUpdate=true;
    const c=makeCup({map,kind}), g=c.flaps.geometry, seated=c.angles(0);
    // The flaps lie flat in the file, with two shapes on top: half-way and folded down against the straw. A straight blend from flat to folded would cut through the straw.
    c.setFlaps([3,3,3,3]); g.computeVertexNormals(); const flat=g.attributes.position.array.slice(), shape=k=>{ c.setFlaps(seated.map(a=>3+(a-3)*k)); g.computeVertexNormals(); const d=g.attributes.position.array.map((x,i)=>x-flat[i]); return new THREE.Float32BufferAttribute(d,3); };
    const half=shape(.5), down=shape(1); g.attributes.position.array.set(flat); g.computeVertexNormals(); half.name='Flaps half'; down.name='Flaps down'; g.morphAttributes.position=[half,down]; g.morphTargetsRelative=true; c.flaps.updateMorphTargets(); c.flaps.morphTargetInfluences[1]=1;
    const put=(o,times,poses)=>[new THREE.VectorKeyframeTrack(o.name.replace(/ /g,'_')+'.position',times,poses.flatMap(p=>p.toArray()))], N=48, len=1.2, out=DEPTH+12, times=[...Array(N+1)].map((_,i)=>i/N*len), at=times.map(t=>{ const k=t/len; return out*k*k*(3-2*k); });
    for(const o of [c.straw,c.lid,c.flaps]) o.name=o.name.replace(/ /g,'_');
    const w=at.flatMap(p=>{ const a=c.angles(p), k=a.reduce((m,x,i)=>Math.max(m,(x-3)/(seated[i]-3)),0); return k<.5?[k*2,0]:[2-2*Math.min(1,k),2*Math.min(1,k)-1]; });
    const strawOut=new THREE.AnimationClip('Straw out',len,[...put(c.straw,times,at.map(p=>c.inLid(p).pos)),new THREE.NumberKeyframeTrack('Lid_flaps.morphTargetInfluences',times,w)]);
    const lidOff=new THREE.AnimationClip('Lid off',.6,[...put(c.lid,[0,.6],[0,60].map(up=>c.lid.position.clone().add(new THREE.Vector3(0,up/1000,0)))),new THREE.NumberKeyframeTrack('Lid_flaps.morphTargetInfluences',[0,.6],[0,0,0,0])]);
    const b=await new GLTFExporter().parseAsync(c.group,{binary:true,animations:[strawOut,lidOff],maxTextureSize:4096}); const v=new Uint8Array(b); let t=''; for(let i=0;i<v.length;i+=32768) t+=String.fromCharCode(...v.subarray(i,i+32768)); return btoa(t); },kind);
  const b=Buffer.from(u,'base64'); fs.writeFileSync(new URL(`../../../examples/${kind}-cup.glb`,import.meta.url),b); console.log(kind,(b.length/1e6).toFixed(2)+' MB'); }
if(s.errors.length) console.error(s.errors); await s.close();
