// Red silk lanterns. Each is an empty group hung at its hook (turn it to sway the lantern); sync() copies the groups into the shared meshes.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {canvas,texture,light,LANTERNS,TAU} from './room-kit.js';
const RIBS=14;
function silk(){ return texture(canvas(1024,256,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#8e1408'); g.addColorStop(.25,'#d63314'); g.addColorStop(.55,'#ff6a26'); g.addColorStop(.8,'#e03d16'); g.addColorStop(1,'#96180a'); x.fillStyle=g; x.fillRect(0,0,w,h);
  x.globalAlpha=.07; for(let i=0;i<500;i++){ x.fillStyle=i%2?'#ffd090':'#5a0a04'; x.fillRect(0,Math.random()*h,w,1); x.fillRect(Math.random()*w,0,1,h); } x.globalAlpha=1;
  for(let i=0;i<=RIBS;i++){ const X=i/RIBS*w; const q=x.createLinearGradient(X-15,0,X+15,0); q.addColorStop(0,'rgba(90,8,4,0)'); q.addColorStop(.5,'rgba(90,8,4,.65)'); q.addColorStop(1,'rgba(90,8,4,0)'); x.fillStyle=q; x.fillRect(X-15,0,30,h); x.fillStyle='#4d0a05'; x.fillRect(X-1.6,0,3.2,h); }
  x.strokeStyle='rgba(255,196,96,.75)'; x.lineWidth=2.2; for(let i=0;i<RIBS;i++){ const X=(i+.5)/RIBS*w; for(const [y,s] of [[h*.085,1],[h*.915,-1]]){ x.beginPath(); x.moveTo(X-32,y-6*s); x.quadraticCurveTo(X-12,y+16*s,X,y+22*s); x.quadraticCurveTo(X+12,y+16*s,X+32,y-6*s); x.stroke(); x.beginPath(); x.arc(X,y+7*s,5,0,TAU); x.stroke(); } } }),{repeat:true}); }
const strands=()=>texture(canvas(128,64,(x,w,h)=>{ x.fillStyle='#fff'; x.fillRect(0,0,w,h); for(let i=0;i<64;i+=4){ x.fillStyle=`rgba(20,8,2,${.35+.3*((i*7)%5)/5})`; x.fillRect(i,0,1.6,h); } }),{repeat:true});
// The body: a wide egg whose silk swells a little between the ribs
function body(R,Y){ const n=RIBS*2,m=8,P=[],N=[],T=[],I=[]; for(let j=0;j<=m;j++){ const a=.36+(Math.PI-.72)*j/m; for(let i=0;i<=n;i++){ const b=i/n*TAU,s=R*Math.pow(Math.sin(a),.86)*(i%2?1.022:.982),x=Math.sin(b),z=Math.cos(b); P.push(x*s,Math.cos(a)*Y,z*s); const l=new THREE.Vector3(x*Math.sin(a)/R,Math.cos(a)/Y,z*Math.sin(a)/R).normalize(); N.push(l.x,l.y,l.z); T.push(i/n,1-j/m); } }
  for(let j=0;j<m;j++) for(let i=0;i<n;i++){ const a=j*(n+1)+i,c=a+n+1; I.push(a,c,a+1,a+1,c,c+1); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(T,2)); g.setIndex(I); return g; }
const paint=(g,c,u=0)=>{ g=g.index?g.toNonIndexed():g; const n=g.attributes.position.count,q=new THREE.Color(c),a=new Float32Array(n*3); for(let i=0;i<n;i++){ q.toArray(a,i*3); const t=g.attributes.uv; t.setXY(i,u?t.getX(i)*u*.5:.75,t.getY(i)); } g.setAttribute('color',new THREE.BufferAttribute(a,3)); return g; };
const lathe=(p,n=12)=>new THREE.LatheGeometry(p.map(([x,y])=>new THREE.Vector2(x,y)),n);
function fittings(R,Y,drop){ const y=Y*.94, a=R*.42, gold='#c8923a', list=[
  paint(lathe([[a*.98,-y-.012],[a*1.12,-y-.004],[a*1.12,-y+.012],[a*.95,-y+.024]]),gold), paint(lathe([[a*.92,-y-.05],[a,-y-.045],[a,-y-.012]]),'#9a6a24'),
  paint(lathe([[a*1.02,-y-.115],[a*.98,-y-.048]],14),'#d9a044',8),
  paint(lathe([[a*.95,y-.024],[a*1.12,y-.012],[a*1.12,y+.004],[a*.98,y+.012],[a*.9,y+.04],[a*.35,y+.052],[.012,y+.075]]),gold),
  paint(lathe([[.001,-y-.125],[.013,-y-.137],[.017,-y-.15],[.011,-y-.165],[.004,-y-.17]],8),gold),
  paint(new THREE.CylinderGeometry(.0022,.0022,.12,4,1,true).translate(0,-y-.07,0),'#a01c12'),
  paint(lathe([[.017,-y-.36],[.011,-y-.2],[.012,-y-.17]],9),'#b3241a',4), paint(new THREE.CylinderGeometry(.0045,.0045,drop-y,5,1,true).translate(0,(drop+y)/2,0),'#2a1410')];
  // little gilded leaves standing round the lower ring
  for(let i=0;i<RIBS;i++){ const b=i/RIBS*TAU, s=new THREE.Shape(); s.moveTo(-.024,0); s.quadraticCurveTo(-.02,.026,0,.042); s.quadraticCurveTo(.02,.026,.024,0); const g=new THREE.ShapeGeometry(s,3); g.rotateX(.62); g.translate(0,-y+.008,a*1.1); g.rotateY(b); list.push(paint(g,'#e0a848')); }
  return mergeGeometries(list); }
// spots: [x, height of the middle, z, size]; ceiling: height of the hooks
export function lanterns(spots,ceiling,env){ const R=.3,Y=.235,DROP=1, n=spots.length, group=new THREE.Group(), hooks=[];
  const skin=new THREE.MeshStandardMaterial({map:silk(),roughness:.62,emissive:'#ffffff',side:THREE.DoubleSide,color:'#8a5a50'}); skin.emissiveMap=skin.map;
  // the flame shows through where the silk faces you, and dies away to deep red at the sides
  skin.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    { float f=abs(dot(normal,normalize(vViewPosition))); float low=smoothstep(0.,.45,vMapUv.y)*smoothstep(1.,.5,vMapUv.y); totalEmissiveRadiance*=.16+.95*pow(f,1.8); totalEmissiveRadiance+=vec3(1.15,.5,.13)*pow(f,5.)*low; }`); };
  const trim=new THREE.MeshStandardMaterial({vertexColors:true,map:strands(),roughness:.38,metalness:.75,envMap:env,envMapIntensity:1.6,emissive:'#6a2a08',emissiveIntensity:.25,side:THREE.DoubleSide});
  const a=new THREE.InstancedMesh(body(R,Y),skin,n), b=new THREE.InstancedMesh(fittings(R,Y,.3),trim,n), cord=new THREE.InstancedMesh(new THREE.CylinderGeometry(.0045,.0045,1,5,1,true).translate(0,.5,0),new THREE.MeshStandardMaterial({color:'#2a1410',roughness:.8}),n);
  const halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color('#ff7a30')}},
    vertexShader:'varying vec2 q; varying float d; void main(){ q=position.xy*2.; vec4 m=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float s=length(instanceMatrix[0].xyz); m.xyz-=normalize(m.xyz)*.32*s; m.xy+=position.xy*2.3*s; d=-m.z; gl_Position=projectionMatrix*m; }',
    fragmentShader:'varying vec2 q; varying float d; uniform vec3 c; void main(){ float r=length(q), f=max(0.,1.-r); gl_FragColor=vec4(c*(f*f*.2+f*f*f*f*.3)*smoothstep(.5,1.6,d),1.); }'}),n);
  a.name='lantern-silk'; b.name='lantern-gold'; cord.name='lantern-cord'; halo.name='lantern-glow'; halo.renderOrder=5; for(const m of [a,b,cord,halo]){ m.frustumCulled=false; group.add(m); }
  spots.forEach(([x,y,z,s],i)=>{ const h=new THREE.Group(); h.name='lantern-'+(i+1); h.position.set(x,ceiling,z); h.userData={drop:ceiling-y,size:s,power:s*s}; group.add(h); hooks.push(h); });
  const m=new THREE.Matrix4(),o=new THREE.Matrix4(),v=new THREE.Vector3(),last=hooks.map(()=>'');
  const sync=()=>{ let any=false; hooks.forEach((h,i)=>{ h.updateMatrix(); const {drop,size,power}=h.userData,k=h.matrix.elements.join()+[drop,size,power]; if(k===last[i]) return; last[i]=k; any=true;
      o.makeScale(size,size,size).setPosition(0,-drop,0); m.multiplyMatrices(h.matrix,o); a.setMatrixAt(i,m); b.setMatrixAt(i,m); halo.setMatrixAt(i,m); v.setFromMatrixPosition(m); if(i<LANTERNS) light.uL.value[i].set(v.x,v.y,v.z,power);
      o.makeScale(1,Math.max(.01,drop-.27*size),1).setPosition(0,-(drop-.27*size),0); m.multiplyMatrices(h.matrix,o); cord.setMatrixAt(i,m); });
    if(any) for(const q of [a,b,cord,halo]) q.instanceMatrix.needsUpdate=true; };
  sync(); return {group,hooks,sync,silk:skin,glow:halo.material}; }
