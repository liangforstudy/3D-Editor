// Spots that grow and shrink.
//  1. With a joint: an object may carry `spots`, a list of {a,b,r,soft,c,j,q,from,to}. Each is a ball stretched
//     from a to b (radius r) in the rest pose, coloured c. It is nothing until the joints j have turned
//     `from` of the way to the turn q, and full size at `to`. Skin that is bunched up in one pose and
//     stretched in another can so have the right number of spots in both.
//     They are drawn by the graphics chip for each pixel, on the posed model only, so painting and
//     sculpting (always in the rest pose) never meet them. GLB export bakes them in as they are.
//     With `paint` they are coloured point by point on the mesh instead, exactly as painted ones are, so the
//     two look like one brush: a little rough up close, and rougher where a pose stretches the skin.
//  2. In the pop-in: painted spots grow from their middles once the model is there (growPaint).
import * as THREE from 'three';
import {amount} from './morph.js';
import {chain} from './finish.js';
export const MAX_SPOTS=64;
const nums=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite), clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), ease=x=>{ x=clamp(x,0,1); return x*x*(3-2*x); };

export function cleanSpots(l){ if(!Array.isArray(l)) return null; const out=l.slice(0,MAX_SPOTS).filter(s=>nums(s?.a,3)&&nums(s.b,3)&&s.r>0&&Number.isFinite(s.r)&&nums(s.c,3)&&nums(s.q,4)&&Array.isArray(s.j)&&s.j.length&&s.j.every(Number.isInteger))
    .map(s=>{ const from=clamp(+s.from||0,0,.98); return {a:[...s.a],b:[...s.b],r:s.r,soft:clamp(+s.soft||0,0,s.r*20),c:[...s.c],...(s.paint?{paint:true}:{}),j:s.j.slice(0,4),q:[...s.q],from,to:clamp(Number.isFinite(s.to)?s.to:1,from+.01,1)}; }); return out.length?out:null; }
// The same spots somewhere else: point moves a place, k scales sizes.
export const moveSpots=(l,point,k=1)=>l.map(s=>({...s,a:point(s.a),b:point(s.b),r:s.r*k,soft:s.soft*k}));
// How big each spot is in this pose, 0 to 1. With several joints, their average.
export const sizes=(l,joints)=>l.map(s=>ease((s.j.reduce((n,joint)=>n+amount({joint,q:s.q},joints),0)/s.j.length-s.from)/(s.to-s.from)));

// How wide the edge fades: `soft`, but never so wide that a small or half-grown spot turns grey.
const fade=(s,k)=>Math.min(s.soft,s.r*k*1.2);
// The field of one spot: below 0 inside it.
export const inside=(s,k,x,y,z)=>{ const h=[0,1,2].map(i=>(s.b[i]-s.a[i])/2*k), p=[x-(s.a[0]+s.b[0])/2,y-(s.a[1]+s.b[1])/2,z-(s.a[2]+s.b[2])/2], hh=h[0]*h[0]+h[1]*h[1]+h[2]*h[2], t=hh>1e-12?clamp((p[0]*h[0]+p[1]*h[1]+p[2]*h[2])/hh,-1,1):0; return Math.hypot(p[0]-h[0]*t,p[1]-h[1]*t,p[2]-h[2]*t)-s.r*k; };
// Colours with the spots painted in, for export.
export function bake(l,joints,P,C){ const k=sizes(l,joints), out=Array.from(C); l.forEach((s,n)=>{ if(k[n]<.02) return; for(let v=0;v<P.length;v+=3){ const t=clamp(.5-inside(s,k[n],P[v],P[v+1],P[v+2])/Math.max(fade(s,k[n]),1e-6),0,1); if(t) for(let a=0;a<3;a++) out[v+a]+=(s.c[a]-out[v+a])*t; } }); return out; }

const HEAD=`varying vec3 vSpotP; varying vec4 vSpotK; uniform int uSpotN, uSpotSel; uniform vec4 uSpotA[${MAX_SPOTS}], uSpotH[${MAX_SPOTS}]; uniform vec3 uSpotC[${MAX_SPOTS}];\n`;
// Dresses a posed mesh's material in spots. Returns set(joints), to call when the pose changes.
// set.list(l,sel) swaps the spots; the one numbered sel gets a ring around it (-1: none).
export function wearSpots(m,l){ let sel=-1; const pad=()=>Array.from({length:MAX_SPOTS},()=>new THREE.Vector4()), U={uSpotN:{value:0},uSpotSel:{value:-1},uSpotA:{value:pad()},uSpotH:{value:pad()},uSpotC:{value:Array.from({length:MAX_SPOTS},()=>new THREE.Vector3())}};
  chain(m,'spots',s=>{ Object.assign(s.uniforms,U);
    s.vertexShader=HEAD+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vSpotP=position; vSpotK=vec4(0.);
for(int i=0;i<${MAX_SPOTS};i++){ if(i>=uSpotN) break; if(uSpotH[i].w>0.) continue; vec3 h=uSpotH[i].xyz, p=position-uSpotA[i].xyz; float t=clamp(dot(p,h)/max(dot(h,h),1e-12),-1.,1.), k=clamp(.5+(length(p-h*t)-uSpotA[i].w)/uSpotH[i].w,0.,1.); vSpotK=vSpotK*(1.-k)+vec4(uSpotC[i]*k,k); }`);
    s.fragmentShader=HEAD+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
{ float d=1e3, soft=0., ring=1e3; vec3 c=vec3(0.); for(int i=0;i<${MAX_SPOTS};i++){ if(i>=uSpotN) break; vec3 h=uSpotH[i].xyz, p=vSpotP-uSpotA[i].xyz; float t=clamp(dot(p,h)/max(dot(h,h),1e-12),-1.,1.), e=length(p-h*t)-uSpotA[i].w; if(i==uSpotSel) ring=e/uSpotA[i].w; if(uSpotH[i].w>0.&&e<d){ d=e; soft=uSpotH[i].w; c=uSpotC[i]; } }
  diffuseColor.rgb=diffuseColor.rgb*(1.-vSpotK.a)+vSpotK.rgb; float w=max(soft,fwidth(d)); if(d<1e2) diffuseColor.rgb=mix(diffuseColor.rgb,c,clamp(.5-d/max(w,1e-6),0.,1.));
  if(uSpotSel>=0) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.3,.02),1.-smoothstep(.12,.2,abs(ring-.55))); }`); });
  const set=joints=>{ let n=0; U.uSpotSel.value=-1; sizes(l,joints).forEach((k,i)=>{ if(k<.02) return; const s=l[i]; if(i===sel) U.uSpotSel.value=n; U.uSpotA.value[n].set(...[0,1,2].map(a=>(s.a[a]+s.b[a])/2),s.r*k); U.uSpotH.value[n].set(...[0,1,2].map(a=>(s.b[a]-s.a[a])/2*k),(s.paint?-1:1)*Math.max(fade(s,k),1e-6)); U.uSpotC.value[n].set(...s.c); n++; }); U.uSpotN.value=n; }; set.list=(list,k=-1)=>{ l=list; sel=k; }; return set; }

/* ---- painted spots in the pop-in ---- */
// A painted shape as numbers, for speed: rows of [middle, direction, half length + r, r, away, how near counts].
// An ellipsoid keeps its three sizes in place of the direction (marked by a half length of 0).
const ROW=10;
function rows(s,away,out){ const seg=(a,b,r)=>{ const h=a.map((x,i)=>(b[i]-x)/2), H=Math.hypot(...h); out.push(...a.map((x,i)=>(x+b[i])/2),...h.map(x=>H>1e-9?x/H:0),H+r,r,away,((H+r)*1.2)**2); };
  if(s.type==='sphere') seg(s.at,s.at,s.r); else if(s.type==='capsule') seg(s.from,s.to,Math.max(s.r,s.r2??0));
  else if(s.type==='tube') for(let i=1;i<s.points.length;i++) seg(s.points[i-1],s.points[i],Array.isArray(s.r)?Math.max(s.r[i-1],s.r[i]):s.r);
  else out.push(...s.at,...s.size,0,1,away,(Math.max(...s.size)*1.2)**2); }
const middle=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from.map((x,i)=>(x+s.to[i])/2));
const worn=new WeakMap();
// meshes: [{mesh, d}] with d the mesh's points and paint {pos,nV,pd,pk,layers}. marks: [{layer, shapes}] from
// Maths.growing, in the recipe's own size; fit puts the recipe where the model is. roots: where the growth starts.
// Returns null if none of them has such paint, else {at(k), dispose()}: k 0 no spots, 1 all of them.
export function growPaint(meshes,marks,fit,roots){ const on=[]; let far=1e-6; const list=marks.map(m=>({layer:m.layer,shapes:m.shapes.map(s=>{ const c=middle(s), away=Math.min(...roots.map(r=>Math.hypot(...c.map((x,i)=>x-r[i])))); far=Math.max(far,away); return {s,away}; })})).map(m=>{ const T=[]; for(const h of m.shapes) rows(h.s,h.away,T); return {layer:m.layer,T:Float64Array.from(T)}; });
  for(const {mesh,d} of meshes){ if(!d?.layers||!d.pd) continue; const pk=d.pk, under=new Float32Array(d.nV*3), edge=new Float32Array(d.nV*2).fill(1.2); let any=false;
    const C=mesh.geometry.attributes.color; for(let i=0;i<under.length;i++) under[i]=C.array[i];
    const cx=fit.c.x, cy=fit.c.y, cz=fit.c.z, ik=1/fit.k; for(const {layer,T} of list){ const li=d.layers.findIndex((l,i)=>i>0&&l.name===layer&&l.visible); if(li<0) continue; const q=3+4*(li-1), others=d.layers.map((l,i)=>i).filter(i=>i&&i!==li&&d.layers[i].visible);
      for(let v=0;v<d.nV;v++){ if(!(d.pd[v*pk+q+3]>0)) continue; any=true; const px=d.pos[v*3]*ik+cx, py=d.pos[v*3+1]*ik+cy, pz=d.pos[v*3+2]*ik+cz; let e=1.44, w=0;
        for(let i=0;i<T.length;i+=ROW){ const x=px-T[i], y=py-T[i+1], z=pz-T[i+2], l=x*x+y*y+z*z; if(l>T[i+9]) continue; let k;      // k: how far out, squared. 1 is the edge
          if(T[i+6]){ const t=x*T[i+3]+y*T[i+4]+z*T[i+5]; k=t*t/(T[i+6]*T[i+6])+(l-t*t)/(T[i+7]*T[i+7]); } else k=(x/T[i+3])**2+(y/T[i+4])**2+(z/T[i+5])**2; if(k<e){ e=k; w=T[i+8]; } } edge[v*2]=Math.sqrt(Math.max(0,e)); edge[v*2+1]=w/far;
        for(let a=0;a<3;a++){ let c=d.pd[v*pk+a]; for(const i of others){ const o=v*pk+3+4*(i-1); c+=(d.pd[o+a]-c)*d.pd[o+3]*d.layers[i].opacity; } under[v*3+a]=c; } } }
    if(any) on.push({mesh,under,edge}); }
  if(!on.length) return null;
  for(const o of on){ let U=worn.get(o.mesh.material); if(!U){ worn.set(o.mesh.material,U={uPop:{value:2}}); chain(o.mesh.material,'popspots',s=>{ Object.assign(s.uniforms,U);
        s.vertexShader='attribute vec3 aUnder; attribute vec2 aEdge; varying vec3 vUnder; varying vec2 vEdge;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUnder=aUnder; vEdge=aEdge;');
        s.fragmentShader='uniform float uPop; varying vec3 vUnder; varying vec2 vEdge;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
#ifdef USE_COLOR
if(uPop<1.){ float g=clamp((uPop*1.5-vEdge.y)/.5,0.,1.); g=g*(2.-g)*1.2; diffuseColor.rgb=diffuse*mix(vUnder,vColor.rgb,1.-smoothstep(g-.12,g,vEdge.x)); }
#endif`); }); } o.U=U; const g=o.mesh.geometry; g.setAttribute('aUnder',new THREE.BufferAttribute(o.under,3)); g.setAttribute('aEdge',new THREE.BufferAttribute(o.edge,2)); }
  return {at(k){ for(const o of on) o.U.uPop.value=k>=1?2:k; },dispose(){ for(const o of on){ o.U.uPop.value=2; o.mesh.geometry.deleteAttribute('aUnder'); o.mesh.geometry.deleteAttribute('aEdge'); } }}; }
