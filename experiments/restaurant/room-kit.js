// Tools for the restaurant room: a collector that merges parts by material, the drawn textures,
// and the lanterns' warm light, worked out per corner (cheap) instead of with a real light for each lantern.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const TAU=Math.PI*2;
export function rng(s){ return ()=>{ s=(s+0x6D2B79F5)>>>0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const rnd=rng(11), V=(x,y,z)=>new THREE.Vector3(x,y,z);

// ---- merged geometry ----
function geo(P,N,U){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return g; }
// A timber with bevelled long edges, its grain along the longest side. Long ones are cut into lengths so that the lantern light can vary along them.
// The ends are left open unless caps is set: nearly all of them run into something.
export function timber(w,h,d,b=0,caps=false){ const s=[w,h,d], a=w>=h&&w>=d?0:h>=d?1:2, u=(a+1)%3, v=(a+2)%3, X=s[u]/2,Y=s[v]/2,L=s[a], n=Math.max(1,Math.ceil(L/1.15-.2)), P=[],N=[],U=[], ou=rnd()*3,ov=rnd()*3;
  b=Math.min(b,X*.8,Y*.8); const o=b?[[X-b,-Y],[X,-Y+b],[X,Y-b],[X-b,Y],[-X+b,Y],[-X,Y-b],[-X,-Y+b],[-X+b,-Y]].slice(1).concat([[X-b,-Y]]):[[X,-Y],[X,Y],[-X,Y],[-X,-Y]];
  const put=(p,q,t,nn,uu)=>{ const c=[0,0,0]; c[u]=p; c[v]=q; c[a]=t; P.push(...c); N.push(...nn); U.push(uu+ou,t*.5+ov); }; let run=0;
  for(let i=0;i<o.length;i++){ const A=o[i],B=o[(i+1)%o.length],l=Math.hypot(B[0]-A[0],B[1]-A[1]),nn=[0,0,0]; nn[u]=(B[1]-A[1])/l; nn[v]=-(B[0]-A[0])/l;
    for(let k=0;k<n;k++){ const t0=(k/n-.5)*L,t1=((k+1)/n-.5)*L; for(const [Q,t,e] of [[A,t0,0],[B,t0,l],[B,t1,l],[A,t0,0],[B,t1,l],[A,t1,0]]) put(Q[0],Q[1],t,nn,run+e); } run+=l; }
  if(caps) for(const e of [-1,1]){ const nn=[0,0,0]; nn[a]=e; for(let i=1;i<o.length-1;i++) for(const Q of e>0?[o[0],o[i],o[i+1]]:[o[0],o[i+1],o[i]]) put(Q[0],Q[1],e*L/2,nn,Q[0]); }
  return geo(P,N,U); }
// A flat field facing +z, cut into pieces of about `cell`. uv: 0..1 over the field, or metres/size when size is given.
export function field(w,h,cell=.45,size=0){ const g=new THREE.PlaneGeometry(w,h,Math.ceil(w/cell),Math.ceil(h/cell)); if(size){ const u=g.attributes.uv,o=rnd(),q=rnd(); for(let i=0;i<u.count;i++) u.setXY(i,u.getX(i)*w/size+o,u.getY(i)*h/size+q); } return g; }
export class Bins{ constructor(){ this.all={}; this.m=new THREE.Matrix4(); }
  add(name,g,x=0,y=0,z=0,{rx=0,ry=0,rz=0,tint=1,s=1}={}){ g=g.index?g.toNonIndexed():g; for(const k of Object.keys(g.attributes)) if(!['position','normal','uv'].includes(k)) g.deleteAttribute(k);
    const n=g.attributes.position.count, c=new Float32Array(n*3), t=typeof tint==='number'?[tint,tint,tint]:Array.isArray(tint)?tint:new THREE.Color(tint).toArray(); for(let i=0;i<n;i++) c.set(t,i*3); g.setAttribute('color',new THREE.BufferAttribute(c,3));
    g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),typeof s==='number'?V(s,s,s):V(...s))); g.applyMatrix4(this.m); (this.all[name]??=[]).push(g); return g; }
  wood(w,h,d,x,y,z,b=.008,o={}){ if(Math.min(w,h,d)<.03) b=0; return this.add(o.bin||'wood',timber(w,h,d,b,o.caps),x,y,z,{tint:.82+rnd()*.36,...o}); }
  // keep(x,y,z,nx,ny,nz) can drop triangles nobody can see, given their middle and normal
  geometry(name,keep){ const g=mergeGeometries(this.all[name]); if(!keep) return g; const p=g.attributes.position,n=g.attributes.normal,ix=[]; for(let i=0;i<p.count;i+=3) if(keep((p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,n.getX(i),n.getY(i),n.getZ(i))) ix.push(i,i+1,i+2);
    const o=new THREE.BufferGeometry(); for(const [k,a] of Object.entries(g.attributes)){ const s=a.itemSize,b=new Float32Array(ix.length*s); ix.forEach((v,j)=>{ for(let q=0;q<s;q++) b[j*s+q]=a.array[v*s+q]; }); o.setAttribute(k,new THREE.BufferAttribute(b,s)); } return o; }
  mesh(name,mat,{cast=false,receive=true,keep}={}){ const m=new THREE.Mesh(this.geometry(name,keep),mat); m.name='room-'+name; m.castShadow=cast; m.receiveShadow=receive; return m; } }

// ---- drawn textures ----
export function canvas(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d',{willReadFrequently:true}),w,h); return c; }
export function texture(c,{srgb=true,repeat=false}={}){ const t=new THREE.CanvasTexture(c); if(srgb) t.colorSpace=THREE.SRGBColorSpace; if(repeat) t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; }
// Smooth noise that repeats: cells per side n
function noise(n,seed){ const r=rng(seed), g=Float32Array.from({length:n*n},r), s=t=>t*t*(3-2*t); return (x,y)=>{ x=(x%1+1)%1*n; y=(y%1+1)%1*n; const i=x|0,j=y|0,a=s(x-i),b=s(y-j),i1=(i+1)%n,j1=(j+1)%n; return (g[j*n+i]*(1-a)+g[j*n+i1]*a)*(1-b)+(g[j1*n+i]*(1-a)+g[j1*n+i1]*a)*b; }; }
const pixels=(w,h,f)=>canvas(w,h,x=>{ const d=x.createImageData(w,h),p=d.data; for(let j=0,k=0;j<h;j++) for(let i=0;i<w;i++,k+=4){ const c=f(i/w,j/h,i,j); p[k]=c[0]; p[k+1]=c[1]; p[k+2]=c[2]; p[k+3]=c[3]??255; } x.putImageData(d,0,0); });
export function woodCanvas(){ const a=noise(4,1),b=noise(24,2),c=noise(128,3),e=noise(9,5); return pixels(512,512,(u,v)=>{ const warp=a(u,v)*.9+e(u,v*.5)*.25, ring=.5+.5*Math.sin((u*9+warp*3)*TAU), fine=c(u*3,v*.12), pore=b(u*8,v*.35);
  const l=.62+.2*ring+.26*(fine-.5)+.24*(pore-.5), t=Math.max(.2,l)*200; return [t*1.06,t*.96,t*.92]; }); }
export function plasterCanvas(){ const a=noise(3,21),b=noise(11,22),c=noise(90,23); return pixels(512,512,(u,v)=>{ const l=205+26*(a(u,v)-.5)+22*(b(u,v)-.5)+14*(c(u,v)-.5); return [l,l*.975,l*.94]; }); }
// 4 x 4 polished tiles: black and white marble in turn
export function floorCanvas(){ const N=4,a=noise(5,31),b=noise(13,32),c=noise(37,33),d=noise(200,34), o=Array.from({length:16},()=>[rnd(),rnd(),rnd()<.5]); return pixels(1024,1024,(u,v)=>{ const i=u*N|0,j=v*N|0,k=o[j*N+i],fu=u*N-i,fv=v*N-j,dark=(i+j)&1, e=Math.min(fu,1-fu,fv,1-fv)*256;
  let x=(k[2]?fv:fu)*.3+k[0],y=(k[2]?fu:fv)*.3+k[1]; const w=a(x,y)*.5+b(x,y)*.18+c(x,y)*.06, vein=Math.pow(1-Math.abs(Math.sin((x*1.4+y*.9+w*1.7)*TAU)),9), cloud=b(y,x)*.6+a(x,y)*.4, g=d(u,v)-.5;
  let l=dark?[24+vein*34+cloud*9,23+vein*32+cloud*8,25+vein*32+cloud*8]:[206-vein*36+(cloud-.5)*22,199-vein*37+(cloud-.5)*22,192-vein*36+(cloud-.5)*22]; const s=e<1.6?.35:e<3?.8:1; return l.map(q=>q*s+g*4); }); }
// A carving seen from the front: `draw(ctx, width)` strokes it at several widths, wide and low to thin and high. Gives colour (cut out by alpha) and a normal map.
export function carving(w,h,widths,draw,low,high,depth=3){ const H=canvas(w,h,x=>{ x.lineCap=x.lineJoin='round'; x.globalCompositeOperation='lighten'; widths.forEach((q,i)=>{ const l=Math.round(255*(i+1)/widths.length); x.strokeStyle=x.fillStyle=`rgb(${l},${l},${l})`; x.lineWidth=q; draw(x,q,i); }); }), S=canvas(w,h,x=>{ x.filter='blur(1.2px)'; x.drawImage(H,0,0); }),
  raw=H.getContext('2d').getImageData(0,0,w,h).data, d=S.getContext('2d').getImageData(0,0,w,h).data, at=(i,j)=>d[(Math.min(h-1,Math.max(0,j))*w+Math.min(w-1,Math.max(0,i)))*4]/255, A=new THREE.Color(low).convertLinearToSRGB().toArray(), B=new THREE.Color(high).convertLinearToSRGB().toArray();
  const col=pixels(w,h,(u,v,i,j)=>{ const t=at(i,j),k=t*t*(3-2*t); return [0,1,2].map(q=>255*(A[q]+(B[q]-A[q])*k)).concat(raw[(j*w+i)*4]?255:0); });
  const nor=pixels(w,h,(u,v,i,j)=>{ const x=(at(i-1,j)-at(i+1,j))*depth,y=(at(i,j+1)-at(i,j-1))*depth,l=Math.hypot(x,y,1); return [127.5+127.5*x/l,127.5+127.5*y/l,127.5+127.5/l]; });
  return {map:texture(col),normalMap:texture(nor,{srgb:false})}; }

// What polished gold and lacquer mirror: a dark brown room, warm spots for lanterns, a cool band for the windows.
export function roomEnv(renderer){ const c=canvas(512,256,(x,w,h)=>{ let g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#1a0e0b'); g.addColorStop(.45,'#54301f'); g.addColorStop(.6,'#3a2018'); g.addColorStop(1,'#1c1212'); x.fillStyle=g; x.fillRect(0,0,w,h);
    for(let i=0;i<9;i++){ const X=(i+.5)/9*w,Y=h*(.33+.07*(i%3)),r=26; for(const o of [-w,0,w]){ g=x.createRadialGradient(X+o,Y,2,X+o,Y,r); g.addColorStop(0,'#fff0c8'); g.addColorStop(.35,'#ffa850'); g.addColorStop(1,'rgba(160,50,15,0)'); x.fillStyle=g; x.fillRect(X+o-r,Y-r,r*2,r*2); } }
    x.fillStyle='rgba(120,150,205,.55)'; for(let i=0;i<4;i++) x.fillRect(w*.5-52+i*28,h*.38,19,h*.18); });
  const t=texture(c); t.mapping=THREE.EquirectangularReflectionMapping; const p=new THREE.PMREMGenerator(renderer), e=p.fromEquirectangular(t).texture; p.dispose(); t.dispose(); return e; }

// ---- lantern light ----
// uL: each lantern's centre and strength. warm(material) makes any standard material receive it.
export const LANTERNS=12, light={uL:{value:Array.from({length:LANTERNS},()=>new THREE.Vector4(0,-50,0,0))},uWarm:{value:new THREE.Color('#ff9550').multiplyScalar(1)}};
export function warm(mat,k=1){ const old=mat.onBeforeCompile; mat.onBeforeCompile=(s,r)=>{ old?.call(mat,s,r); s.uniforms.uL=light.uL; s.uniforms.uWarm=light.uWarm;
    s.vertexShader=`uniform vec4 uL[${LANTERNS}]; varying float vWarm;\n`+s.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
  { vec4 wq=vec4(transformed,1.); vec3 wn=objectNormal;
  #ifdef USE_INSTANCING
    wq=instanceMatrix*wq; wn=mat3(instanceMatrix)*wn;
  #endif
  wq=modelMatrix*wq; wn=normalize(mat3(modelMatrix)*wn); vWarm=0.;
  for(int i=0;i<${LANTERNS};i++){ vec3 d=uL[i].xyz-wq.xyz; float q=dot(d,d); vWarm+=uL[i].w*max(0.,dot(wn,d)/sqrt(q)*.85+.15)/(q+.3); } }`);
    s.fragmentShader='uniform vec3 uWarm; varying float vWarm;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*uWarm*vWarm*${k.toFixed(3)};`); };
  mat.customProgramCacheKey=()=>'warm'+k+(old?.toString().length||0); return mat; }
