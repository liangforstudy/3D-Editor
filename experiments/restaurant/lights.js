// The light on the two and their table. The lanterns' own glow is in room.js.
import * as THREE from 'three';
export function light(app){ const s=app.scene; s.background=new THREE.Color('#120c0c'); s.fog=new THREE.Fog('#1a100f',6,16);
  s.add(new THREE.HemisphereLight('#ffd9b8','#3a2020',.75));
  const k=new THREE.SpotLight('#ffd2a0',42,9,.62,.6,1.8); k.position.set(-1.1,3.3,2.1); k.target.position.set(0,.7,-.5); k.castShadow=true; k.shadow.mapSize.set(2048,2048); k.shadow.bias=-.0004; k.shadow.normalBias=.015; k.shadow.camera.near=.8; s.add(k,k.target);
  const r=new THREE.DirectionalLight('#9fb4e0',.7); r.position.set(4,2.6,-3); s.add(r); app.key=k; }
