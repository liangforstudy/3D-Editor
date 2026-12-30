// The merged body that Mix shows: four halves that change into each other across a line, standing, sitting and on the way between (until 2026-12-30 this was in page.html). It stands in the room of ../stage.js; what is pressed is in page.html, `startSlide`.
// T: three.js. stage: the room. heavy: ../../open/heavy.js, one of its own for each pair, as `fold` needs what `halves` left there. files, fold: its models. P: the pair, from ../cast.js. soft, softp: the divide, its amount and its code.
// line: asks where the slider is, -100 to 100. changed: is called when the picture has to be drawn again.
const HALVESBODY=async({T,stage,heavy,files,fold,P,soft,softp,line,changed})=>{
/* ---------- the characters ----------
   Two files: both characters' right halves (they stand on the viewer's left) and both left halves, so a twin is the real other half and not a flipped copy.
   Each holds six sets of places: three poses, each on his own and next to a twin. Partners and normals are worked out here. */
const UNPACKED=await heavy('halves',files), HALVES=UNPACKED.map(x=>x.geo), [RIGHT,LEFT]=HALVES; for(const geo of HALVES) for(const k of ['Cat','Dog']){ const m=geo[k];
  const g=m.g=new T.BufferGeometry(); for(const k in m.fixed) g.setAttribute(k,new T.BufferAttribute(m.fixed[k],3)); g.setAttribute('way',new T.BufferAttribute(m.way,4)); g.setAttribute('limb',new T.BufferAttribute(m.limb,4)); g.setAttribute('leg',new T.BufferAttribute(m.leg,4)); g.setIndex(new T.BufferAttribute(m.F,1)); }
/* ---------- the arms and legs ----------
   The two hold their arms and legs differently. If each point went straight from one arm to the other, an arm halfway would be sheared. So the whole arm swings first,
   on its shoulder, elbow, wrist and knuckles, and both characters' arms are always in the same pose; near the line only the shape is left to change.
   For each pose: where the joints of both arms are (the middle of the ring of skin there) and how each piece has to turn from the cat's to the dog's. */
const RINGS=[[.02,.1],[.34,.42],[.69,.75],[.83,.87]], PIECE=[[.08,.32],[.44,.68],[.74,.84],[.87,1]], LRINGS=[[.02,.07],[.08,.16],[.27,.35],[.6,.68]], LPIECE=[[.01,.12],[.12,.29],[.36,.6],[.68,.98]];
const point=a=>new T.Vector3(...a), BENDS=UNPACKED.map(({bends})=>{ const o={}; for(const k in bends) o[k]=bends[k].map(x=>({A:x.A.map(point),B:x.B.map(point),R:x.R.map(q=>new T.Quaternion(...q))})); return o; }); /* worked out in open/heavy.js */ let NOW=0, FOLDING=null;   // FOLDING: what stands in for a pose while he folds or stretches his legs (see "the fold")
// Sitting, the two hold the leg from different sides, so on the way the hand lifts over it (`lift` in cast.js, metres for each pose) and the elbow bends to let it.
const lift=(M,turns,up)=>{ if(up<1e-5) return; const [S,E,H]=M.map(v=>v.clone()), l1=E.distanceTo(S), l2=H.distanceTo(E), h=H.clone(); h.y+=up; const n=h.clone().sub(S), far=Math.min(n.length(),(l1+l2)*.999); n.normalize(); h.copy(S).addScaledVector(n,far);
  const x=(l1*l1-l2*l2+far*far)/2/far, side=E.clone().sub(S); side.addScaledVector(n,-side.dot(n)).normalize(); const e=S.clone().addScaledVector(n,x).addScaledVector(side,Math.sqrt(Math.max(0,l1*l1-x*x)));
  [[S,E,S,e],[E,H,e,h]].forEach(([a,b,A,B],i)=>{ const q=new T.Quaternion().setFromUnitVectors(b.clone().sub(a).normalize(),B.clone().sub(A).normalize()); for(const R of turns) R[i].premultiply(q); }); M[1].copy(e); M[2].copy(h); M[3].add(h).sub(H); };
// Each piece as a matrix that lays both its joints exactly on those of the moment: a last small turn, and a stretch along the bone, as one forearm is longer than the other.
// Without it the end of the forearm and the start of the hand landed in different places, and the hand looked like a loose cuff.
const fitted=(R,P,M)=>R.map((q,k)=>{ const m=new T.Matrix4(), at=new T.Matrix4().makeTranslation(-P[k].x,-P[k].y,-P[k].z), to=new T.Matrix4().makeTranslation(M[k].x,M[k].y,M[k].z); if(k===3) return m.copy(to).multiply(m.clone().makeRotationFromQuaternion(q)).multiply(at);
  const v=P[k+1].clone().sub(P[k]).applyQuaternion(q), w=M[k+1].clone().sub(M[k]), r=new T.Quaternion().setFromUnitVectors(v.clone().normalize(),w.clone().normalize()).multiply(q), e=w.clone().normalize(), s=w.length()/v.length()-1, S=new T.Matrix4().set(1+s*e.x*e.x,s*e.x*e.y,s*e.x*e.z,0, s*e.x*e.y,1+s*e.y*e.y,s*e.y*e.z,0, s*e.x*e.z,s*e.y*e.z,1+s*e.z*e.z,0, 0,0,0,1);
  return m.copy(to).multiply(S).multiply(new T.Matrix4().makeRotationFromQuaternion(r)).multiply(at); });
// Both arms in the pose that is `t` of the way from the cat's to the dog's: turns and joints for the cat's own points and for the dog's.
const swing=(ARM,t,up0=P.lift[NOW])=>{ const I=new T.Quaternion(), RA=ARM.R.map(r=>I.clone().slerp(r,t)), RB=ARM.R.map((r,k)=>RA[k].clone().multiply(r.clone().invert())), M=[ARM.A[0].clone().lerp(ARM.B[0],t)]; for(let k=1;k<4;k++){ const a=ARM.A[k].clone().sub(ARM.A[k-1]).applyQuaternion(RA[k-1]), b=ARM.B[k].clone().sub(ARM.B[k-1]).applyQuaternion(RB[k-1]); M.push(M[k-1].clone().add(a.lerp(b,t))); } lift(M,[RA,RB],up0*Math.pow(Math.max(0,Math.sin(Math.PI*t)),.7)); return {Cat:fitted(RA,ARM.A,M),Dog:fitted(RB,ARM.B,M)}; };
// Both legs, the same way. Their joints go straight across, so the feet stay on the floor.
// The short piece at the hip goes with the thigh: on its own it turned by 99 degrees in "Sit, knees out", and the inside of the thigh crumpled.
const step=(LEG,t)=>{ const I=new T.Quaternion(), RA=LEG.R.map(r=>I.clone().slerp(r,t)), RB=LEG.R.map((r,k)=>RA[k].clone().multiply(r.clone().invert())), M=LEG.A.map((a,k)=>a.clone().lerp(LEG.B[k],t)), Z={Cat:fitted(RA,LEG.A,M),Dog:fitted(RB,LEG.B,M)}; for(const k in Z) Z[k][0]=Z[k][1]; return Z; };
const strike=q=>{ NOW=q; for(const geo of HALVES) for(const k in geo) for(const a in geo[k].sets[q]){ const g=geo[k].g, x=geo[k].sets[q][a], A=g.attributes[a]; if(A){ A.array=x; A.needsUpdate=true; } /* the same place on the graphics card: a new one for every pose would pile up there */ else g.setAttribute(a,new T.BufferAttribute(x,3)); } }; strike(0);
const {rd,sc,cam}=stage, root=stage.add(new T.Group());

/* ---------- the line ----------
   `way.x` is where along the sweep a point is, the same number for a point of the cat and its partner on the dog. OWN says how much of the point is still
   itself: 1 far on its own side of the line, 0 far on the other side. Every point moves towards its partner by that much, so at the line both skins are one
   and the same shape, and each is drawn only on its own side. Eyes and noses also mix their colours. way: along, head, kind (0 skin, 1 eyes and nose, 2 what the other hasn't got, 3 fur), chance.
   The soft divide only changes colours, and lets the cat's tufts carry on over the dog in the colour of his skin. */
const VERT=`#define DRAWN .05
#ifdef FOLD
attribute vec3 rest,rest2,stem,color2,from2,bind2; attribute vec4 sk,sk2,facing; uniform vec4 BN[FOLD],BN2[FOLD];
#else
attribute vec3 rest,rest2,apart,other,apart2,stem,normal2,color2;
#endif
 attribute vec4 way; attribute vec4 limb; attribute vec4 leg; uniform mat4 AQ[4],BQ[4],AL[4],BL[4]; uniform float LINE,HLINE,CLEAR,SGN,ME,APART,MID,uSoft; varying float vOwn,vY,vPast,vHead,vKind; varying vec3 vC2,vRest; float ss(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
// legs: how much a point is leg. The sweep runs down a leg from the hip to the toe paws, and gets there together with the fingertips.
float legs(){ return (leg.y+leg.w)*.5; }
float own(){ float x=way.x*SGN, b=.5+(LINE-x)*ME/mix(.2,.1,legs()), h=.5+(HLINE-x)*ME/.28; return mix(clamp(b,0.,1.),clamp(h,0.,1.),way.y); }
vec4 pieces(float l){ float a=ss((l-.33)/.1), b=ss((l-.69)/.06), c=ss((l-.83)/.04); return vec4(1.-a,a*(1.-b),b*(1.-c),c); }
vec3 armA(vec3 p){ if(limb.y<=0.) return p; vec4 w=pieces(limb.x); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(AQ[k]*vec4(p,1.)).xyz; return mix(p,r,limb.y); }
vec3 armB(vec3 p){ if(limb.w<=0.) return p; vec4 w=pieces(limb.z); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(BQ[k]*vec4(p,1.)).xyz; return mix(p,r,limb.w); }
vec3 turnA(vec3 n){ if(limb.y<=0.) return n; vec4 w=pieces(limb.x); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(mat3(AQ[k])*n); return mix(n,r,limb.y); }
vec3 turnB(vec3 n){ if(limb.w<=0.) return n; vec4 w=pieces(limb.z); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(mat3(BQ[k])*n); return mix(n,r,limb.w); }
vec4 shins(float l){ float a=ss((l-.06)/.08), b=ss((l-.25)/.12), c=ss((l-.59)/.1); return vec4(1.-a,a*(1.-b),b*(1.-c),c); }
vec3 legA(vec3 p){ if(leg.y<=0.) return p; vec4 w=shins(leg.x); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(AL[k]*vec4(p,1.)).xyz; return mix(p,r,leg.y); }
vec3 legB(vec3 p){ if(leg.w<=0.) return p; vec4 w=shins(leg.z); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(BL[k]*vec4(p,1.)).xyz; return mix(p,r,leg.w); }
vec3 tiltA(vec3 n){ n=turnA(n); if(leg.y<=0.) return n; vec4 w=shins(leg.x); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(mat3(AL[k])*n); return mix(n,r,leg.y); }
vec3 tiltB(vec3 n){ n=turnB(n); if(leg.w<=0.) return n; vec4 w=shins(leg.z); vec3 r=vec3(0.); for(int k=0;k<4;k++) r+=w[k]*(mat3(BL[k])*n); return mix(n,r,leg.w); }

#ifdef FOLD
// Four bones to a point, each as bone + its share in one number. The bones are rows, so a point goes on the left.
mat4 hang(vec4 s){ vec4 j=floor(s), w=(s-j)/.999; w/=w.x+w.y+w.z+w.w; mat4 r=mat4(0.); for(int k=0;k<4;k++){ int i=int(j[k])*3; r[0]+=w[k]*BN[i]; r[1]+=w[k]*BN[i+1]; r[2]+=w[k]*BN[i+2]; } r[3]=vec4(0.,0.,0.,1.); return r; }
mat4 hang2(vec4 s){ vec4 j=floor(s), w=(s-j)/.999; w/=w.x+w.y+w.z+w.w; mat4 r=mat4(0.); for(int k=0;k<4;k++){ int i=int(j[k])*3; r[0]+=w[k]*BN2[i]; r[1]+=w[k]*BN2[i+1]; r[2]+=w[k]*BN2[i+2]; } r[3]=vec4(0.,0.,0.,1.); return r; }
uniform float FAR; vec3 oct(vec2 e){ vec3 v=vec3(e,1.-abs(e.x)-abs(e.y)); if(v.z<0.) v.xy=(1.-abs(v.yx))*vec2(v.x<0.?-1.:1.,v.y<0.?-1.:1.); return normalize(v); }
// lit exactly as in the one pose at one end and the other at the other
vec3 unpack(float v){ float a=floor(v/4096.); return oct(vec2(a,v-a*4096.)/2047.-1.); }
vec3 lit(vec2 n,mat4 m){ return normalize((vec4(mix(unpack(n.x),unpack(n.y),FAR),0.)*m).xyz); }
#endif
// 1 head: the two heads, alike by now, slide together, and the shoulders draw in to one character's width. HEADAT: how far out his head is, how high, and how much it leans. Standing only
uniform float TOG,SMALL; uniform vec3 HEADAT; vec3 tog(vec3 p){ if(TOG<=0.) return p; float a=TOG*HEADAT.z, c=cos(a), s=sin(a); vec2 d=(p.xy-HEADAT.xy)*(1.-SMALL); vec3 h=vec3(HEADAT.x*(1.-TOG)+d.x*c-d.y*s,HEADAT.y+d.x*s+d.y*c,p.z-(p.z-.12)*SMALL); float b=max(ss((p.y-.95)/.35)*ss(p.x/.12),max(limb.y,limb.w)); p.x-=TOG*DRAWN*b; p=mix(p,h,way.y); float r=.09+.26*ss((1.45-p.y)/.13), o=abs(p.x); /* the neck no wider than one */ if(o>r*.8) p.x=sign(p.x)*mix(o,r*.8+r*.2*(1.-exp(-(o-r*.8)/(r*.2))),TOG*(1.-max(limb.y,limb.w))*(1.-ss((p.y-1.5)/.07))); return p; }
vec3 place(vec3 p){ float r=own(), k=ss(r), past=(way.x*SGN-LINE)*mix(1.,2.7,legs())-CLEAR; vOwn=way.z>1.5&&k>.5?1.:r; vPast=past; vHead=way.y; vKind=way.z; vC2=color2; vRest=way.z>2.5?rest:mix(rest2,rest,k); vRest.x*=SGN; vY=rest.y;
  
#ifdef FOLD
  mat4 S1=hang(sk), S2=hang2(sk2); vec3 q0=(vec4(p,1.)*S1).xyz, o0=from2+(vec4(bind2,1.)*S2).xyz; if(way.z>1.5) o0+=(vec4(stem,0.)*S1).xyz; vec3 q=legA(armA(q0)), o=legB(armB(o0));
#else
  vec3 q=legA(armA(p+apart*APART)), o=legB(armB(p+other+apart2*APART));
#endif
  q=mix(o,q,k); float g=way.z>1.5?ss((r-.5)*mix(8.,2.4,way.y)):1.;
  if(way.z>2.5&&uSoft>0.&&way.y<.4){ float beyond=past*ME; if(beyond<=0.) g=max(g,ss(uSoft*2.)); else { g=ss((uSoft*1.25*(1.-beyond/.21)-way.w)*5.)*(1.-beyond*2.2); vOwn=g>.02?1.:0.; } }
  if(way.z<.5) vOwn-=step(rest.x,-.008)*step(rest.y,1.5)*MID; return tog(q-tiltA(stem)*(1.-g)); }
`;
const FRAG=softp+`uniform vec3 CUT,CUTTOP; uniform float ME; varying float vOwn,vY,vPast,vHead,vKind; varying vec3 vC2,vRest;
`;
const MOST=40, FAR={value:0}; // the most bones one half has; how far the fold is
const POSES=['Standing','Sit, legs out','Sit, knees out'], one=(name,side)=>{ const cat=name==='Cat', half=side<0?RIGHT:LEFT, u={TOG:{value:0},SMALL:{value:0},HEADAT:{value:new T.Vector3()},uSoft:soft,LINE:{value:0},HLINE:{value:0},CLEAR:{value:0},AL:{value:[0,1,2,3].map(()=>new T.Matrix4())},BL:{value:[0,1,2,3].map(()=>new T.Matrix4())},AQ:{value:[0,1,2,3].map(()=>new T.Matrix4())},BQ:{value:[0,1,2,3].map(()=>new T.Matrix4())},SGN:{value:side},ME:{value:cat?1:-1},APART:{value:0},MID:{value:0},CUT:{value:new T.Color(P.cut[cat?0:1])},CUTTOP:{value:new T.Color(P.top[cat?0:1])}};
  const bones=[0,1].map(()=>({value:[...Array(MOST*3)].map(()=>new T.Vector4())}));
  const hook=(m,fold)=>{ if(fold) m.defines={...m.defines,FOLD:MOST*3}; /* pairs share the room's programs, but not one that was written for another divide */ m.customProgramCacheKey=()=>`halves ${fold} ${m.isMeshDepthMaterial?'shadow':''} ${softp.length}`; m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,fold?{BN:bones[0],BN2:bones[1],FAR}:{}); s.vertexShader=VERT+s.vertexShader.replace('#include <beginnormal_vertex>',fold?'vec3 objectNormal; { mat4 S1=hang(sk); vec3 n2=way.z>1.5?lit(facing.zw,S1):lit(facing.zw,hang2(sk2)); objectNormal=mix(way.z>1.5?tiltA(n2):tiltB(n2),tiltA(lit(facing.xy,S1)),ss(own())); } objectNormal.x*=1.-(1.-ss(abs(rest.x)/.03))*ss((1.56-rest.y)/.06); objectNormal=normalize(objectNormal);':'#include <beginnormal_vertex>\nobjectNormal=mix(way.z>1.5?tiltA(normal2):tiltB(normal2),tiltA(normal),ss(own())); objectNormal.x*=1.-(1.-ss(abs(rest.x)/.03))*ss((1.56-rest.y)/.06); objectNormal=normalize(objectNormal);').replace('#include <begin_vertex>','vec3 transformed=place(position);').replace('#include <color_vertex>','#include <color_vertex>\nif(way.z>.5&&way.z<1.5) vColor=mix(color2,color,ss(own()));');
    s.fragmentShader=FRAG+s.fragmentShader.replace('void main() {','void main() { if(vOwn<(uSoft>0.&&vHead<.5?.47:.5)) discard;'); if(!m.isMeshDepthMaterial) s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(uSoft>0.&&vHead<.99&&(vKind<.5||vKind>2.5)){ float a=uSoft*(1.-vHead); vec3 c=ME>0.?vColor:vC2, d=ME>0.?vC2:vColor; float t=softLine(vPast,vRest,a,.002); vec3 z=blendSkin(c,d,t,a); if(vKind<.5) z=mix(z,vec3(.012,.011,.012),strays(vPast,vRest,a)*(1.-t)); diffuseColor.rgb=mix(diffuseColor.rgb,z,smoothstep(0.,.12,a)); }`).replace('#include <opaque_fragment>','if(!gl_FrontFacing) outgoingLight=(vY>1.5?CUTTOP:CUT);\n#include <opaque_fragment>'); }; return m; };
  const skins=[false,true].map(f=>({material:hook(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),f),customDepthMaterial:hook(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),f)})), wear=f=>{ Object.assign(m,skins[+f]); m.geometry=f?half[name].fold:half[name].g; }; const m=new T.Mesh(half[name].g,skins[0].material); m.customDepthMaterial=skins[0].customDepthMaterial; m.scale.x=side; m.castShadow=m.receiveShadow=true; m.frustumCulled=false; root.add(m); return {m,u,bend:BENDS[side<0?0:1],bones,wear,skins,skin:skins[1].material,name,side:side<0?0:1}; };
// The cat stands on the -x side, the dog on +x; cat2 and dog2 are the twins, each with his real other half.
const W={cat:one('Cat',-1),dog:one('Dog',1),cat2:one('Cat',1),dog2:one('Dog',-1)};

/* ---------- 1 head (the user, 2026-12-29) ----------
   The line runs to the winner's end, as with the slider. While it goes down the arm, from the shoulder to the fingertips, the two matching heads slide together. `w`: 0 the cat wins, 1 the dog. `s`: 0 to 1, as the slider from its middle to its end. */
const faceOf=(geo,name)=>{ const m=geo[name], A=m.sets[0].position, B=m.sets[0].apart, e=[]; for(let i=0;i<m.n;i++) if(Math.abs(m.way[i*4+2]-1)<.4) e.push([0,1,2].map(k=>A[i*3+k]+B[i*3+k])); const top=e.reduce((s,p)=>Math.max(s,p[1]),0)-.05; for(let i=e.length;i--;) if(e[i][1]<top) e.splice(i,1); /* without the nose */ const cx=e.reduce((s,p)=>s+p[0],0)/e.length, eye=[-1,1].map(o=>{ const l=e.filter(p=>(p[0]-cx)*o>.01), r=[0,0,0]; for(const p of l) for(let k=0;k<3;k++) r[k]+=p[k]/l.length; return r; }), [a,b]=eye; return {mid:a.map((v,k)=>(v+b[k])/2),lean:Math.atan2(b[1]-a[1],b[0]-a[0]),gap:Math.hypot(...a.map((v,k)=>v-b[k]))}; };
// His glasses: a piece of their own, so that they needn't sink into the skin like the rest of what the other one hasn't got. They go from the dog's eyes to the cat's while the head under them changes.
let specs=null; const SPECS=[45,14,7], takeSpecs=()=>{ if(specs) return specs; const m=LEFT.Dog, A=m.sets[0], C=m.fixed.color, is=i=>m.way[i*4+2]>1.6&&m.way[i*4+2]<2.4&&SPECS.every((c,k)=>Math.abs(C[i*3+k]*255-c)<3), P=new Float32Array(m.n*3); for(let i=0;i<P.length;i++) P[i]=A.position[i]+A.apart[i]+A.normal[i]*.0018; /* a little thicker, to show on the fur */ const I=[], rest=[]; for(let t=0;t<m.F.length;t+=3) (is(m.F[t])?I:rest).push(m.F[t],m.F[t+1],m.F[t+2]);
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.BufferAttribute(P,3)); g.setAttribute('normal',new T.BufferAttribute(A.normal,3)); g.setIndex(I); const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:new T.Color(SPECS[0]/255,SPECS[1]/255,SPECS[2]/255),roughness:.5})); mesh.castShadow=true; mesh.visible=false; mesh.matrixAutoUpdate=false; mesh.frustumCulled=false; root.add(mesh); m.g.setIndex(new T.BufferAttribute(Uint32Array.from(rest.concat(I)),1)); return specs={mesh,plain:rest.length,all:m.F.length,dog:faceOf(LEFT,'Dog'),cat:faceOf(LEFT,'Cat'),n:I.length}; };
const FIT={size:.8,out:.014}, single=(w,s)=>{ const side=w?-1:1, L=END*s, S=x=>{ x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); }, tog=w===null?0:S((L-.27)/.26), win=w?'Dog':'Cat', G=w===null&&!specs?null:takeSpecs(); if(w!==null) set(100*side*s);
  for(const k in W){ const {u}=W[k], left=u.SGN.value>0; u.TOG.value=tog; if(w!==null){ const f=faceOf(left?LEFT:RIGHT,win); u.HEADAT.value.set(f.mid[0],f.mid[1],-f.lean); u.SMALL.value=left===(side>0)?.04*S((tog-.6)/.4):0; } }
  if(G){ const on=w===0; G.mesh.visible=on; LEFT.Dog.g.setDrawRange(0,on?G.plain:G.all); if(on){ const t=S((L-.05)/.16), a=G.dog, b=G.cat, x=b.mid[0]*(1-tog), to=[x,b.mid[1],b.mid[2]+FIT.out], k=1+(FIT.size-1)*t, at=a.mid.map((v,i)=>v+(to[i]-v)*t), lean=(b.lean*(1-tog)-a.lean)*t; G.mesh.matrix.makeTranslation(...at).multiply(new T.Matrix4().makeRotationZ(lean)).multiply(new T.Matrix4().makeScale(k,k,k)).multiply(new T.Matrix4().makeTranslation(...a.mid.map(v=>-v))); } } changed(); };
const smooth=x=>{ x=Math.max(0,Math.min(1,x)); return x*x*(3-2*x); }, END=.64, CLEAR=.3, HEAD=-.32, MEET=.075;
// CLEAR: the soft divide reaches this much further than the line, so at either end its fade, spots and tufts are pushed on past the fingertips and nothing of the other one is left.
// The body's line starts in the middle. The head's starts outside the head and has caught up by MEET, because at 0 both heads are whole.
const set=v=>{ const s=Math.abs(v)/100, side=v<0?-1:1, L=END*s, H=L<MEET?HEAD+(MEET-HEAD)*Math.pow(L/MEET,.7):L, room=smooth(s/.1);
  for(const k in W){ const {u,bend}=W[k], left=u.SGN.value>0, swept=left===(v>0)&&v!==0; u.LINE.value=L*side; u.CLEAR.value=side*CLEAR*smooth((s-.7)/.3); u.HLINE.value=swept?H*side:left?-9:9; u.MID.value=smooth(L/.06); u.APART.value=room;
    const cat=u.ME.value>0, [at,long,late]=FOLDING?FOLDING.when:P.when[NOW], f=swept?smooth(Math.pow(Math.max(0,(L-at)/long),late)):0, twin=k.endsWith('2'), mine=twin?1-f:f, me=cat?'Cat':'Dog', you=cat?'Dog':'Cat', t=cat?mine:1-mine, now=FOLDING?FOLDING.bends[bend===BENDS[0]?0:1]:{arm:bend.arm[NOW],leg:bend.leg[NOW]}, Z=swing(now.arm,t,FOLDING?FOLDING.lift[left?1:0]:P.lift[NOW]), Y=step(now.leg,t); for(let j=0;j<4;j++){ u.AQ.value[j].copy(Z[me][j]); u.BQ.value[j].copy(Z[you][j]); u.AL.value[j].copy(Y[me][j]); u.BL.value[j].copy(Y[you][j]); } }
  W.cat2.m.visible=v>0||(soft.value>0&&v>-100); W.dog2.m.visible=v<0||(!!P.furry&&soft.value>0&&v<100); W.dog.m.visible=v<100; W.cat.m.visible=v>-100; };

/* ---------- the fold ----------
   From "Sit, legs out" to "Sit, knees out" and back, on real bones: tools/catdog/fold/move.mjs made the move, this plays it. Its file comes after the page is ready; until then, or if it can't be downloaded, the poses just change.
   Each half has its own bones, the cat's and the dog's on one side move alike, and the line works all the way through. At both ends the skin is exactly where the pose has it. */
let F=null;
const rows=(D,at,joints,out,by,k)=>{ for(let i=0;i<joints.length;i++){ const o=at+i*7; let x=D[o],y=D[o+1],z=D[o+2],w=D[o+3]; const l=1/Math.hypot(x,y,z,w); x*=l; y*=l; z*=l; w*=l; const S=1/16000, [a,b,c]=joints[i], R=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]; for(let r=0;r<3;r++){ const e=k+i*12+r*4, u=R[r*3],v=R[r*3+1],q=R[r*3+2]; out[e]+=by*u; out[e+1]+=by*v; out[e+2]+=by*q; out[e+3]+=by*(D[o+4+r]*S-u*a-v*b-q*c); } } };
const loadFold=async()=>{ const raw=await heavy('fold',fold,MOST), H=raw.H;
 for(const [h,geo] of HALVES.entries()){ for(const k in geo){ const m=geo[k], x=H[h][k], g=m.fold=new T.BufferGeometry(), J=x.J; x.at=(c,f,beside)=>(c*raw.frames+f)*2*J*7+(beside?J*7:0); m.bind=x.bind; m.sk=x.sk;
     for(const k of ['rest','rest2','stem','color','color2','way','limb','leg']) g.setAttribute(k,m.g.attributes[k]); g.setIndex(m.g.index); for(const [k,a,s] of [['position','bind',3],['from2','from2',3],['bind2','bind2',3],['sk','sk',4],['sk2','sk2',4],['facing','facing',4]]) g.setAttribute(k,new T.BufferAttribute(x[a],s)); }
   // a few hundred points on each ring and piece of the arm and leg: from them, how the two hold theirs at any moment
   const m=geo.Cat, few=l=>l.filter((_,i)=>i%Math.ceil(l.length/160)===0), on=(limb,[s,e])=>{ const l=[]; for(let i=0;i<m.n;i++){ if(m.way[i*4+2]>.5||m[limb][i*4+1]+m[limb][i*4+3]<1.8) continue; const x=(m[limb][i*4]+m[limb][i*4+2])/2; if(x>=s&&x<=e) l.push(i); } return few(l); };
   H[h].limbs=[['arm','limb',RINGS,PIECE],['leg','leg',LRINGS,LPIECE]].map(([k,limb,R,Q])=>[k,R.map(r=>on(limb,r)),Q.map(r=>on(limb,r))]); }
  const all=new T.Scene(); for(const k in W){ const f=HALVES[W[k].side][W[k].name].fold, x=new T.Mesh(f,W[k].skin); x.receiveShadow=true; all.add(x); } await rd.compileAsync(all,cam,sc).catch(()=>{});
  F={H,frames:raw.frames,long:raw.long,down:raw.down,mats:HALVES.map(()=>({Cat:new Float32Array(MOST*12),Dog:new Float32Array(MOST*12)}))}; };
const spun=(A,B)=>{ const mid=l=>l.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(l.length), a=mid(A), b=mid(B), S=new Float64Array(9); A.forEach((p,i)=>{ const u=[p.x-a.x,p.y-a.y,p.z-a.z], v=[B[i].x-b.x,B[i].y-b.y,B[i].z-b.z]; for(let r=0;r<3;r++) for(let c=0;c<3;c++) S[r*3+c]+=u[r]*v[c]; }); const [xx,xy,xz,yx,yy,yz,zx,zy,zz]=S; let K=[[xx+yy+zz,yz-zy,zx-xz,xy-yx],[yz-zy,xx-yy-zz,xy+yx,zx+xz],[zx-xz,xy+yx,yy-xx-zz,yz+zy],[xy-yx,zx+xz,yz+zy,zz-xx-yy]]; const up=Math.max(...K.map(r=>r.reduce((s,v)=>s+Math.abs(v),0))); K.forEach((r,i)=>{ r[i]+=up; }); // as turnOf, but squaring the matrix instead of going round 4000 times
  for(let t=0;t<14;t++){ const M=K.map(r=>[0,1,2,3].map(c=>r[0]*K[0][c]+r[1]*K[1][c]+r[2]*K[2][c]+r[3]*K[3][c])), l=Math.max(...M.flat().map(Math.abs)); K=M.map(r=>r.map(v=>v/l)); } let q=K.map(r=>r[0]+r[1]*.01+r[2]*.02+r[3]*.03); const l=Math.hypot(...q)*(q[0]<0?-1:1); q=q.map(v=>v/l); return new T.Quaternion(q[1],q[2],q[3],q[0]); };
// Put everyone at second `t` of the fold (`dir` 0) or of stretching out again (1).
let bent=[0,0,0]; const bendAt=(dir,t,hand=0)=>{ bent=[dir,t,hand]; const clip=dir+2*hand; const x=Math.max(0,Math.min(1,t/F.long[dir]))*(F.frames-1), f0=Math.min(F.frames-2,Math.floor(x)), k=x-f0, far=dir?1-x/(F.frames-1):x/(F.frames-1), e=smooth(far), room=smooth(END*Math.abs(line())/100/.064); FAR.value=e;
  const bends=HALVES.map((geo,h)=>{ const alone={}; for(const c of ['Cat','Dog']){ const {joints,D,at}=F.H[h][c], M=F.mats[h][c], A=alone[c]=new Float32Array(MOST*12); M.fill(0); for(const [f,w] of [[f0,1-k],[f0+1,k]]){ rows(D,at(clip,f,false),joints,A,w,0); if(room>0) rows(D,at(clip,f,true),joints,M,w*room,0); } for(let i=0;i<M.length;i++) M[i]+=A[i]*(1-room); }
    const m=geo.Cat, g=m.fold.attributes, on=(A,P,S,i,add)=>{ let x=0,y=0,z=0,s=0; for(let k=0;k<4;k++){ const v=S[i*4+k], j=Math.floor(v), w=v-j; if(!w) continue; s+=w; const o=j*12, a=P[i*3],b=P[i*3+1],c=P[i*3+2]; x+=w*(A[o]*a+A[o+1]*b+A[o+2]*c+A[o+3]); y+=w*(A[o+4]*a+A[o+5]*b+A[o+6]*c+A[o+7]); z+=w*(A[o+8]*a+A[o+9]*b+A[o+10]*c+A[o+11]); } return new T.Vector3(x/s+(add?add[i*3]:0),y/s+(add?add[i*3+1]:0),z/s+(add?add[i*3+2]:0)); }, mine=i=>on(alone.Cat,g.position.array,g.sk.array,i), his=i=>on(alone.Dog,g.bind2.array,g.sk2.array,i,g.from2.array), mid=l=>l.reduce((s,p)=>s.add(p),new T.Vector3()).divideScalar(l.length);
    return Object.fromEntries(F.H[h].limbs.map(([n,R,Q])=>[n,{A:R.map(l=>mid(l.map(mine))),B:R.map(l=>mid(l.map(his))),R:Q.map(l=>spun(l.map(mine),l.map(his)))}])); });
  const up=P.lift[1]+(P.lift[2]-P.lift[1])*e, on=F.down[clip][f0]*(1-k)+F.down[clip][f0+1]*k;
  FOLDING={bends,lift:hand?[up*(1-on),up]:[up,up*(1-on)], // a hand on the floor stays there while the line runs down the arm
   when:P.when[1].map((v,i)=>v+(P.when[2][i]-v)*e)};
  for(const w of Object.values(W)) ['Cat','Dog'].forEach((c,i)=>{ const M=F.mats[w.side][c], V=w.bones[(c===w.name)?0:1].value; for(let r=0;r<MOST*3;r++) V[r].fromArray(M,r*4); }); };
const wear=f=>{ for(const w of Object.values(W)) w.wear(f); if(!f) FOLDING=null; };
// Sitting still, he stays on his bones: the old sets light a tilted head as if it were upright, so changing back to them at the end of the move flickered on the ears.
const settle=q=>{ strike(q); if(F&&q){ bendAt(0,q===2?F.long[0]:0); wear(true); } else wear(false); };

/* ---------- the picture ----------
   eye: the camera {a: round, t: tilt, d: away, y: height}. light: [from, to, how far], profiles of the room. table: 1 with the turntable, 0 without. box: where in the window the picture is and how sharp {x,y,w,h, W,H,ratio}.
   way: he is seen as in the merge, or on the way from there to here: see `aim` in ../stage.js. */
let mine=null; const draw=v=>{ const {box}=v; stage.size(box.W,box.H,box.ratio); if(v.way){ stage.region(null); stage.aim(SHOTS.merge,v.way,box.W/box.H); } else { const {eye}=v; stage.region(box); cam.clearViewOffset(); cam.aspect=box.w/box.h; cam.fov=26; cam.updateProjectionMatrix(); stage.light(...v.light,{az:eye.a,el:eye.t,reach:1.5}); stage.table(v.table,eye.t>-.01); stage.stand(eye.a,eye.t,eye.d*Math.max(1,.98/cam.aspect),eye.y); }
 stage.again=mine=()=>draw(v); stage.show(root); stage.draw(); };
const letgo=()=>{ if(stage.again===mine) stage.again=null; for(const w of Object.values(W)) for(const x of w.skins) for(const k in x) x[k].dispose(); for(const geo of HALVES) for(const k in geo){ geo[k].fold?.dispose(); geo[k].g.dispose(); } stage.free(root); for(const geo of HALVES) for(const k in geo) for(const x in geo[k]) delete geo[k][x]; if(F) F.H.length=0; };
return {draw,letgo,root,set,single,strike,bendAt,wear,settle,loadFold,HALVES,W,fold:()=>F,now:q=>{ if(q!==undefined) NOW=q; return NOW; },again:()=>{ if(FOLDING) bendAt(...bent); },folding:()=>!!FOLDING}; };
