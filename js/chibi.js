// Chibi twin: a big-headed, short-bodied copy standing beside the model.
// It has no mesh of its own. The same meshes are drawn a second time with a vertex shader
// that moves each point, so every stroke, colour, object and pose shows on it at once.
// The warp, for a point p with neck height N and ground G:
//   body: height above the ground is scaled by `body`, width by WIDE
//   head: scaled by `head` about the neck, which itself drops with the body
//   t blends the two over a short band at the neck. Objects that belong to the head (hair,
//   hats) use t = 1 throughout, so long hair doesn't shrink with the body.
// The neck is found once (fit) and then stays put, so editing never makes the twin jump.
import * as THREE from 'three';
import {moveSpots} from './spots.js';
import {chain} from './finish.js';
const WIDE=.95, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const GLSL=`uniform float uOn,uHead; uniform vec4 uA,uB; uniform vec2 uC; // uA: cx, ground, cz, neck; uB: head, body, wide, band; uC: offset x, unused
float chT(float y){ return uHead>.5?1.:smoothstep(uA.w-uB.w,uA.w+uB.w,y); }
vec3 chBody(vec3 p){ return vec3(uA.x+(p.x-uA.x)*uB.z,uA.y+(p.y-uA.y)*uB.y,uA.z+(p.z-uA.z)*uB.z); }
vec3 chHead(vec3 p){ return vec3(uA.x,uA.y+(uA.w-uA.y)*uB.y,uA.z)+(p-vec3(uA.x,uA.w,uA.z))*uB.x; }
vec3 chibi(vec3 p){ return mix(chBody(p),chHead(p),chT(p.y))+vec3(uC.x,0.,0.); }
vec3 chibiN(vec3 p,vec3 n){ float t=chT(p.y), e=uB.w*.1, d=(chT(p.y+e)-chT(p.y-e))/(2.*e); vec3 v=(chHead(p)-chBody(p))*d, s=mix(uB.zyz,vec3(uB.x),t);
  vec3 X=vec3(s.x,0.,0.), Y=v+vec3(0.,s.y,0.), Z=vec3(0.,0.,s.z); return normalize(n.x*cross(Y,Z)+n.y*cross(Z,X)+n.z*cross(X,Y)); }
`;
export function createChibi({E,R,O,scene,camera,renderer,wire,onChange}){
  const START={on:false,head:1.9,body:.55,neck:null}, LIMIT={head:[1,3],body:[.3,1],neck:[.2,.95]}, st={...START}, save=onChange;   // saved with the project
  const U={uOn:{value:0},uA:{value:new THREE.Vector4()},uB:{value:new THREE.Vector4()},uC:{value:new THREE.Vector2()}};
  let F=null, ids='', pts=[]; const heads=new Map();       // F: {cx,cz,ground,top}; pts: sampled points for framing

  function warp(p,isHead){ const N=neckY(), b=band(), u=clamp((p[1]-N+b)/(2*b),0,1), t=isHead?1:u*u*(3-2*u), w=[WIDE,st.body,WIDE], c=[F.cx,F.ground,F.cz], h=[F.cx,N,F.cz], drop=F.ground+(N-F.ground)*st.body;
    return p.map((x,i)=>{ const a=c[i]+(x-c[i])*w[i], q=(i===1?drop:h[i])+(x-h[i])*st.head; return a+(q-a)*t; }); }
  const neckY=()=>F.ground+(F.top-F.ground)*st.neck, band=()=>(F.top-F.ground)*.035;
  function push(){ if(!F) return; U.uA.value.set(F.cx,F.ground,F.cz,neckY()); U.uB.value.set(st.head,st.body,WIDE,band());
    let mn=1e9; for(const [p,h] of pts) mn=Math.min(mn,warp(p,h)[0]); U.uC.value.x=F.right+(F.top-F.ground)*.07-mn; }
  // The neck: the narrowest slice of the tallest object, if it clearly widens again above.
  function findNeck(objs){ let big=null,h0=0; for(const o of objs){ let a=1e9,b=-1e9; for(let i=1;i<o.P.length;i+=3){ a=Math.min(a,o.P[i]); b=Math.max(b,o.P[i]); } if(b-a>h0){ h0=b-a; big=o; } }
    const n=48, H=F.top-F.ground, w=new Array(n).fill(0); for(let i=0;i<big.P.length;i+=3){ const k=clamp((big.P[i+1]-F.ground)/H*n|0,0,n-1); w[k]=Math.max(w[k],Math.abs(big.P[i]-F.cx)); }
    let best=-1; for(let k=Math.round(n*.45);k<n*.92;k++) if(w[k]&&(best<0||w[k]<w[best])&&Math.max(...w.slice(k+1))>w[k]*1.08) best=k; return best<0?.6:(best+.5)/n; }
  function fit(reset){ const s=O.saveList().objects, list=O.list; if(!s.some(o=>o.P.length)){ F=null; pts=[]; return; }
    const b=O.bounds(); F={cx:(b.min.x+b.max.x)/2,cz:0,ground:b.min.y,top:b.max.y,right:b.max.x}; if(reset||st.neck===null) st.neck=findNeck(s);
    const N=neckY(), H=F.top-F.ground; let z=0,c=0; s.forEach(o=>{ for(let i=0;i<o.P.length;i+=3) if(Math.abs(o.P[i+1]-N)<H*.03&&Math.abs(o.P[i]-F.cx)<H*.12){ z+=o.P[i+2]; c++; } }); F.cz=c?z/c:(b.min.z+b.max.z)/2;
    classify(s,list); sample(s,list); push(); }
  // Belongs to the head: reaches above the neck, and its middle is not far below it.
  function classify(s,list){ const N=neckY(), H=F.top-F.ground; s.forEach((o,k)=>{ let a=1e9,b=-1e9; for(let i=1;i<o.P.length;i+=3){ a=Math.min(a,o.P[i]); b=Math.max(b,o.P[i]); } heads.set(list[k].id,b>N+H*.04&&(a+b)/2>N-H*.06); }); }
  function sample(s,list){ pts=[]; const n=s.reduce((q,o)=>q+o.P.length/3,0), step=Math.max(1,n/4000|0)*3; s.forEach((o,k)=>{ for(let i=0;i<o.P.length;i+=step) pts.push([o.P.slice(i,i+3),heads.get(list[k].id)]); }); }

  // Objects came or went: make room for new ones, but keep the neck unless it's a new model.
  function follow(){ const now=O.list.map(o=>o.id), key=now.join(); if(key===ids) return; const old=ids.split(',').map(Number), fresh=ids!==''&&!now.some(i=>old.includes(i)); ids=key; if(!now.length){ F=null; return; }
    if(!F||fresh){ fit(fresh); return; }
    const s=O.saveList().objects, b=O.bounds(), add=O.list.map((o,i)=>i).filter(i=>!heads.has(O.list[i].id)); classify(add.map(i=>s[i]),add.map(i=>O.list[i])); F.right=b.max.x; sample(s,O.list); push(); }

  const patched=new WeakMap();
  function patch(m,isHead){ let h=patched.get(m); if(!h){ h={value:0}; patched.set(m,h);
      chain(m,'chibi',s=>{ Object.assign(s.uniforms,U,{uHead:h}); s.vertexShader=s.vertexShader.replace('void main() {',GLSL+'void main() {')
        .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nif(uOn>.5) objectNormal=chibiN(position,objectNormal);').replace('#include <project_vertex>','if(uOn>.5) transformed=chibi(transformed);\n#include <project_vertex>'); }); }
    h.value=isHead?1:0; }
  const white=new THREE.Color(1,1,1);
  // Second pass over the frame just drawn, sharing its depth.
  function render(){ if(!st.on) return; follow(); if(!F) return;
    const act=!!heads.get(O.active), keep=new Set([E.mesh,wire,O.group,R.skin?.root]), hid=[], dim=[];
    for(const m of [E.mesh,wire]){ patch(m.material,act); m.frustumCulled=false; } for(const p of R.skin?.parts||[]) p.mesh.traverse(o=>{ if(o.material) patch(o.material,heads.get(p.id)); });
    for(const m of O.group.children){ patch(m.material,heads.get(m.userData.id)); m.frustumCulled=false; dim.push([m.material,m.material.color.getHex()]); m.material.color.copy(white); }
    for(const o of scene.children) if(!o.isLight&&o!==camera&&!keep.has(o)&&o.visible){ hid.push(o); o.visible=false; }
    const bg=scene.background, ac=renderer.autoClear; scene.background=null; renderer.autoClear=false; U.uOn.value=1;
    renderer.render(scene,camera);
    U.uOn.value=0; scene.background=bg; renderer.autoClear=ac; for(const o of hid) o.visible=true; for(const [m,c] of dim) m.color.setHex(c); }

  function box(){ const b=new THREE.Box3(); if(st.on&&F) for(const [p,h] of pts){ const q=warp(p,h); q[0]+=U.uC.value.x; b.expandByPoint(new THREE.Vector3(...q)); } return b; }
  // The twin as ordinary parts, for export. Joints move with it.
  function parts(){ if(!F||!st.on) fit(); if(!F) return []; follow(); const s=O.saveList().objects; return s.map((o,k)=>{ const h=heads.get(O.list[k].id), P=[]; for(let i=0;i<o.P.length;i+=3) P.push(...warp(o.P.slice(i,i+3),h)); const S=o.skin&&[]; if(S) for(let i=0;i<o.skin.P.length;i+=3) S.push(...warp(Array.from(o.skin.P.slice(i,i+3)),h)); const {morph,...rest}=o; return {...rest,P,...(S?{skin:{...o.skin,P:S}}:{}),...(o.spots?{spots:o.spots.map(s=>{ const go=p=>warp(p,h), a=go(s.a), b=go([s.a[0],s.a[1]+s.r,s.a[2]]); return moveSpots([s],go,Math.hypot(...a.map((x,i)=>x-b[i]))/s.r)[0]; })}:{})}; }); }
  const characters=()=>O.saveList().characters.map(c=>({...c,shapes:[],joints:c.joints.map(j=>({...j,p:warp(j.p,false)}))}));
  return {st,render,box,parts,characters,warp:(p,h)=>warp(p,h),headObject:id=>!!heads.get(id),
    toggle(){ st.on=!st.on; if(st.on){ ids=O.list.map(o=>o.id).join(); heads.clear(); fit(true); } save(); },
    // A project opened: take its settings, or the starting ones.
    load(v){ Object.assign(st,START); if(v){ st.on=v.on===true; for(const k in LIMIT) if(Number.isFinite(v[k])) st[k]=clamp(v[k],...LIMIT[k]); } F=null; pts=[]; heads.clear(); ids=O.list.map(o=>o.id).join(); if(st.on) fit(false); },
    set(k,v){ st[k]=v; if(F){ if(k==='neck'){ const s=O.saveList().objects; classify(s,O.list); sample(s,O.list); } push(); } save(); }};
}
