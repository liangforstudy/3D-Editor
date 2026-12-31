// The Merge playground's engine: any characters, any direction, any number of joins (the user, 2026-12-31). Notes: ../README.md, "The Merge playground".
// Every character is whole and on his own (shape.mjs), has a place, an angle and a pose, and knows nothing of the others.
// A join is between two sides, each one character or an earlier join. It has a direction, a distance and a plane; everybody is drawn on his own side of it only. The slider is the distance: the plane does the rest.
// The rule is that of ../join/join.js: what is inside the other one is gone, near the plane both skins go to one surface, the colour changes there.
// All numbers of a picture (bones, parts, planes) go to the graphics card in one small texture (`state`), a row for each character, so more characters need no other program.
const ANY=({T,models,MOVES,PARTS,partOf,BONES,MAX=3})=>{
 const NP=PARTS.length, NB=BONES.length, NX=32,NY=48,NZ=32, AX=5, AZ=Math.ceil(NP/AX), BASE=NB*3, STEP=8, WIDE=BASE+NP*STEP, JMAX=MAX-1, HC=.95, part=BONES.map(b=>PARTS.indexOf(partOf(b))), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), sm=x=>{ x=clamp(x); return x*x*(3-2*x); }, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), P=n=>PARTS.indexOf(n);
 const ROUND=PARTS.map(p=>/^(hips|chest)$/.test(p)?.11:/^(neck|leg)/.test(p)?.07:/^arm/.test(p)?.05:/^(fore|shin|head)/.test(p)?.035:.018), THICK=PARTS.map(p=>/^(hips|chest)$/.test(p)?.16:p==='neck'?.07:/^(leg|head)/.test(p)?.075:/^(arm|shin)/.test(p)?.045:/^fore/.test(p)?.035:.025);
 const state=new Float32Array(WIDE*(MAX+1)*4), tex=new T.DataTexture(state,WIDE,MAX+1,T.RGBAFormat,T.FloatType); tex.needsUpdate=true;
 const f=x=>x.toFixed(6), empty=(()=>{ const t=new T.Data3DTexture(new Uint16Array(1),1,1,1); t.format=T.RedFormat; t.type=T.HalfFloatType; t.needsUpdate=true; return t; })(), blocks=Array.from({length:MAX},()=>({value:empty}));
 const GLSL=`uniform highp sampler2D aS; uniform highp sampler3D ${blocks.map((_,i)=>'aB'+i).join(',')}; uniform int aMe,aN; attribute vec4 skinIndex,skinWeight; attribute float kind; varying float aOver,aLine,aShiny; const int PB[${NB}]=int[${NB}](${part.join(',')});
vec4 at(int c,int x){ return texelFetch(aS,ivec2(x,c),0); }
vec4 pt(int c,int i,int k){ return at(c,${BASE}+i*${STEP}+k); }
// join k: its plane (points from the first side to the second), and on which side everybody is: 1, -1, or 0 not in it
vec4 plane(int k){ return at(${MAX},k*2); } float sideOf(int k,int c){ return at(${MAX},k*2+1)[c]; }
float past(int k,int c,vec3 p){ vec4 g=plane(k); return (dot(g.xyz,p)-g.w)*sideOf(k,c); }
float cell(int c,vec3 g){ ${blocks.map((_,i)=>`if(c==${i}) return texture(aB${i},g).r;`).join(' ')} return 1.; }
// how much of part i of character c is gone at p, for all joins but \`not\`, which counts only if whole is false
float less(int c,int i,vec3 p,int but){ vec4 x=pt(c,i,5); float r=0.; for(int k=0;k<${JMAX};k++) if(k!=but&&sideOf(k,c)!=0.){ float d=past(k,c,p); r=max(r,2.5*max(x[k]*max(0.,d),max(0.,d-x[k+2]))); } return r; }
// how far the skin of the other side of join k is from p. s: of the nearest part: joined at the plane or not, how round a join is
float his(int k,vec3 p,bool whole,out vec2 s){ float best=.3, mine=sideOf(k,aMe); s=vec2(0.,.03); for(int c=0;c<aN;c++){ if(c==aMe||sideOf(k,c)*mine>=0.) continue; for(int i=0;i<${NP};i++){ vec4 b=pt(c,i,6); if(distance(b.xyz,p)>b.w+.13) continue; vec4 v=vec4(p,1.); vec3 q=vec3(dot(pt(c,i,0),v),dot(pt(c,i,1),v),dot(pt(c,i,2),v)), lo=pt(c,i,3).xyz, hi=pt(c,i,4).xyz, e=clamp(q,lo,hi); float o=length(q-e); if(o>.13) continue; e=(e-lo)/(hi-lo); int ax=i%${AX}, az=i/${AX}; float d=cell(c,vec3((float(ax*${NX})+.5+e.x*${f(NX-1)})/${f(NX*AX)},(.5+e.y*${f(NY-1)})/${f(NY)},(float(az*${NZ})+.5+e.z*${f(NZ-1)})/${f(NZ*AZ)}))+o+less(c,i,p,whole?k:-1), h=clamp(.5+.5*(best-d)/.012,0.,1.); s=mix(s,vec2(pt(c,i,5)[k],pt(c,i,3).w),h); best=mix(best,d,h)-.012*h*(1.-h); } } return best; }
vec3 up(int k,vec3 p,bool whole,float r){ const vec2 e=vec2(1.,-1.); vec2 x; return (e.xyy*his(k,p+e.xyy*r,whole,x)+e.yyx*his(k,p+e.yyx*r,whole,x)+e.yxy*his(k,p+e.yxy*r,whole,x)+e.xxx*his(k,p+e.xxx*r,whole,x))/(4.*r); }
void anyWork(inout vec3 p,inout vec3 n){ vec4 v=vec4(p,1.); vec3 P=vec3(0.),N=vec3(0.); for(int t=0;t<4;t++){ float w=skinWeight[t]; if(w<=0.) continue; int b=int(skinIndex[t]+.5)*3; vec4 r0=at(aMe,b),r1=at(aMe,b+1),r2=at(aMe,b+2); P+=w*vec3(dot(r0,v),dot(r1,v),dot(r2,v)); N+=w*vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n)); }
 p=P; n=normalize(N+1e-9); aOver=-1.; aLine=-1.; aShiny=mod(kind,2.);
 for(int k=0;k<${JMAX};k++){ float mySide=sideOf(k,aMe); if(mySide==0.) continue; float mine=0.,kA=0.,thick=0.,off=0.; for(int t=0;t<4;t++){ float w=skinWeight[t]; if(w<=0.) continue; int i=PB[int(skinIndex[t]+.5)]; vec4 x=pt(aMe,i,5); mine+=w*x[k]; off+=w*x[k+2]; kA+=w*pt(aMe,i,3).w; thick+=w*pt(aMe,i,4).w; }
  vec3 g0=plane(k).xyz; float d0=past(k,aMe,p); aLine=max(aLine,max(mix(-.05,d0,mine),d0-off)); if(aLine>.12) return; if(plane(k).w>90.) continue;
  #ifdef DEPTH
  if(mine>.5&&d0>0.) p-=g0*mySide*d0; continue;
  #else
  float wide=.02+.9*kA; vec2 s; vec3 m=vec3(0.);
  if(mine>.5&&d0>-wide&&d0<.06){ float b=his(k,p,true,s); if(b<.12){ vec3 gB=up(k,p,true,.004+.14*kA); float c=dot(n,normalize(gB+1e-6)), near=1.-smoothstep(0.,1.,-d0/wide), r=min(kA,s.y)*max(0.,1.-c*c), same=smoothstep(0.,1.,(c+.1)/.6)*(1.-smoothstep(0.,1.,(abs(b)-.4*wide)/(.6*wide))), e=exp(-b*b/(r*r+1e-6)), h=.5*b*same-.25*r*e; vec3 g=.5*(n+gB); m=-g*h/max(.2,dot(g,g)); m-=g0*dot(g0,m); float l=length(m), most=.012+.5*kA; if(l>most) m*=most/l; m*=near; n=normalize(mix(n,g,near*max(same,e))+1e-6); } }
  else { float b=his(k,p,false,s); if(b<.12){ vec3 gB=up(k,p,false,.004+.1*kA); float c=dot(n,normalize(gB+1e-6)), on=1.-mine*s.x, r=max(.004,min(kA,s.y)*max(1.-c*c,c>0.?.2:0.))*on, h=clamp(.5+.5*b/max(r,.002),0.,1.), q=b*(1.-h)-r*h*(1.-h); vec3 g=n*h+gB*(1.-h); m=-g*q/max(.25,dot(g,g)); float l=length(m), most=.02+.4*r; if(l>most) m*=most/l; m*=on; n=normalize(mix(n,g,smoothstep(0.,.35,1.-h)*on)+1e-6); aOver=max(aOver,mix(-b,-1.,mine*s.x)); } }
  p+=m; aLine=max(aLine,mix(-.05,past(k,aMe,p),mine));
  #endif
 } }
`;
 const chars=models.map((m,ci)=>{ const g=new T.BufferGeometry(); g.setIndex(new T.BufferAttribute(m.F,1)); g.setAttribute('position',new T.BufferAttribute(m.P,3)); g.setAttribute('normal',new T.BufferAttribute(m.N,3,true)); g.setAttribute('color',new T.BufferAttribute(m.C,3,true)); g.setAttribute('kind',new T.BufferAttribute(m.S,1)); g.setAttribute('skinIndex',new T.BufferAttribute(m.J,4)); g.setAttribute('skinWeight',new T.BufferAttribute(m.W,4,true));
  const half=T.DataUtils.toHalfFloat, W=NX*AX, D=NZ*AZ, a=new Uint16Array(W*NY*D); for(let p=0;p<NP;p++) for(let z=0;z<NZ;z++) for(let y=0;y<NY;y++) for(let x=0;x<NX;x++) a[(p%AX)*NX+x+W*(y+NY*((p/AX|0)*NZ+z))]=half(m.D[p*NX*NY*NZ+x+NX*(y+NY*z)]/20000); const t=new T.Data3DTexture(a,W,NY,D); t.format=T.RedFormat; t.type=T.HalfFloatType; t.minFilter=t.magFilter=T.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; blocks[ci].value=t;
  const own={aMe:{value:ci}}, all={aS:{value:tex},aN:{value:models.length},...Object.fromEntries(blocks.map((b,i)=>['aB'+i,b]))}, hook=(mat,depth)=>{ mat.customProgramCacheKey=()=>'any '+depth; mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,all,own); s.vertexShader=(depth?'#define DEPTH\n':'')+s.vertexShader.replace('#include <common>','#include <common>\n'+GLSL).replace('#include <beginnormal_vertex>',depth?'':'vec3 aP=position,objectNormal=normal; anyWork(aP,objectNormal);').replace('#include <begin_vertex>',depth?'vec3 aP=position,aNo=vec3(0.,1.,0.); anyWork(aP,aNo); vec3 transformed=aP;':'vec3 transformed=aP;');
   s.fragmentShader='varying float aOver,aLine,aShiny;\n'+s.fragmentShader.replace('void main() {','void main() { if(aOver>.0035||aLine>'+(depth?'.03':'.0006')+') discard;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.35,aShiny);'); }; return mat; };
  // lift: a matrix instead of his place and angle, while he is in the drawer or in the air
  const mesh=new T.Mesh(g,hook(new T.MeshStandardMaterial({vertexColors:true,roughness:.8,side:T.DoubleSide}),false)); mesh.customDepthMaterial=hook(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide}),true); mesh.castShadow=mesh.receiveShadow=true; mesh.frustumCulled=false;
  // at: where he stands (the middle of his body, HC above his feet), yaw: how far he has turned
  return {ci,who:m.who,name:m.name,mesh,at:V(0,HC,0),yaw:0,face:0,sway:0,on:false,lift:null,C:MOVES.character(m.j),J:m.j,box:m.box,far:m.far,mats:new Float32Array(NB*16),world:BONES.map(()=>new T.Matrix4()),T:ci*7.3,arms:{L:0,R:0}}; });

 /* ---------- joins: a tree. {a,b: a character's number, or {j: number of an earlier join}, n: from a to b, c: the middle, d: how far apart, reveal: -1 all of a ... 1 all of b} ---------- */
 const joins=[], members=x=>typeof x==='number'?[x]:[...members(joins[x.j].a),...members(joins[x.j].b)], centre=(x,out=V())=>typeof x==='number'?out.copy(chars[x].at):joins[x.j].above?out.copy(joins[x.j].c).setY(HC):out.copy(joins[x.j].c), /* of two above each other: of the lower one, who stands on the floor */ put=(x,p)=>{ if(typeof x==='number'){ chars[x].at.copy(p); return; } const j=joins[x.j]; j.c.copy(p); if(j.above) j.c.y+=Math.max(0,dist(j))/2; place(j); };
 // half and half: how far apart the two then are. From above they are in one place, cut at the waist. Reveal brings them together, so that one line can run through both
 // row: three in one line. The third stays a little further off, or there is nothing left of the one in the middle
 const row=j=>Math.max(0,...[j.a,j.b].filter(x=>typeof x==='object').map(x=>{ const i=joins[x.j]; return i.above?0:sm((Math.abs(i.n.dot(j.n))-.6)/.3)*sm((.5-Math.abs(i.d))/.3); }));
 // (side by side closer than front and back: there the inner legs have to be gone, here the feet have to stay whole)
 const mid=j=>(1-Math.abs(j.n.y))*(.12-.04*(j.live.beside??1)+.16*row(j)), dist=j=>j.d<mid(j)+.001&&j.d>=0?j.d*(1-Math.abs(j.reveal)):j.d;
 const place=j=>{ const d=dist(j)/2; put(j.a,j.c.clone().addScaledVector(j.n,-d)); put(j.b,j.c.clone().addScaledVector(j.n,d)); };
 // where they stand now decides the direction
 const aim=j=>{ const a=centre(j.a), b=centre(j.b), n=b.sub(a), d=n.length(); if(d>1e-3) j.n.copy(n.divideScalar(d)); j.d=d; j.c.copy(a).addScaledVector(j.n,d/2); };
 const join=(a,b)=>{ const j={a,b,n:V(1),c:V(),d:2,reveal:0,on:true,live:{}}; joins.push(j); aim(j); return j; };
 const local=(c,n)=>{ const s=Math.sin(-c.face), k=Math.cos(-c.face); return V(n.x*k+n.z*s,n.y,-n.x*s+n.z*k); };
 // how far he reaches in direction n from his middle. which: which parts count
 const q=V(), reach=(c,n,which)=>{ let m=-9; c.far.forEach((l,p)=>{ if(!which(PARTS[p])) return; for(const [b,x,y,z] of l) m=Math.max(m,q.set(x,y,z).applyMatrix4(c.world[b]).sub(c.at).dot(n)); }); return m; };

 /* ---------- one picture ---------- */
 const pose=(c,still)=>{ const p=still?(()=>{ const r=MOVES.pose(); r.all.set(c.C.rest.all); return r; })():MOVES.breathe(c.C,c.T); if(c.sway){ const k=c.sway; p.head[2]-=26*k; p.neck[2]-=14*k; p.chest[2]-=5*k; p.tail[2]+=60*k; for(const [q,s] of [['L',1],['R',-1]]){ p['arm'+q][0]+=.55*k*s; p['ear'][q==='L'?1:3]+=30*k*s; } } /* sway: loose in the drawer, -1 to 1 */ return p; };
 const hold=(c,p,k,to,flat,w,n0)=>{ // n0: towards the other one. However close they are he never points backwards: what is past the line is gone anyway
  // the arm on side k points at `to`, all the way out; its hand is flat against the other's, fingers up (flat 1), or in line with the arm
  if(w<=0) return; const s=k==='L'?1:-1, A=c.C.arm[k], t=to.clone().sub(c.at).add(q.set(0,HC,0)), l=local(c,t), m=local(c,n0), raw=V(l.x-A.S[0],l.y-A.S[1],l.z-A.S[2]), go=raw.dot(m), dir=raw.addScaledVector(m,-go).multiplyScalar(clamp(go/.25)).addScaledVector(m,Math.max(go,.25)), far=dir.length(); dir.divideScalar(far); const out=clamp(far/A.L-.04,.72,.995), n=dir.clone(), up=V(0,1,0).addScaledVector(n,-n.y).normalize(), fing=dir.clone().lerp(up,flat).normalize(), palm=V(0,-1,0).lerp(n,flat).addScaledVector(fing,0).normalize(), v=[dir.x*s*out,dir.y*out,dir.z*out, .15,-1,-.35, fing.x*s,fing.y,fing.z, palm.x*s,palm.y,palm.z, 0], a=p['arm'+k]; for(let i=0;i<13;i++) a[i]+=(v[i]-a[i])*w; };
 const update=(dt=0,{still=false}={})=>{ for(const c of chars) if(!still) c.T+=dt; const act=joins.filter(j=>j.on); for(const j of act) if(!members(j.a).length) continue;
  // the last join places its two sides, and they place theirs
  const inner=new Set(joins.flatMap(j=>[j.a,j.b]).filter(x=>typeof x==='object').map(x=>x.j)); joins.forEach((j,i)=>{ if(!inner.has(i)) place(j); });
  // As they come together each turns to the nearest of his four sides (face: yaw and that turn), so that the cut runs along him or across him and leaves no slice of a leg
  for(const c of chars) c.face=c.yaw; const done=new Set(); for(const j of joins){ const w=sm((.95-dist(j))/.55)*(1-Math.abs(j.n.y)); for(const [g,s] of [[j.a,1],[j.b,-1]]) for(const i of members(g)) if(!done.has(i)){ const c=chars[i]; if(w>0){ const a=Math.atan2(j.n.x*s,j.n.z*s)-c.yaw, off=a-Math.round(a/(Math.PI/2))*Math.PI/2; c.face=c.yaw+off*w; } if(typeof g==='number'&&joins.length) done.add(i); } }
  // breathing goes together for those who are one
  const poses=chars.map(c=>pose(c,still)), solve=c=>{ MOVES.solve(c.C,poses[c.ci],c.mats); const w=c.lift||new T.Matrix4().makeRotationY(c.face).setPosition(c.at.x,c.at.y-HC,c.at.z); for(let b=0;b<NB;b++) c.world[b].fromArray(c.mats,b*16).premultiply(w); };
  for(const c of chars) c.hold=[]; const noArms=p=>!/^(arm|fore|hand|tail)/.test(p);
  joins.forEach((j,ji)=>{ const A=members(j.a).map(i=>chars[i]), B=members(j.b).map(i=>chars[i]), n=j.n, back=n.clone().negate(), L=j.live, flat=1-Math.abs(n.y), d=dist(j); L.pairs=[]; L.d=d; L.beside=Math.min(...[...A,...B].map(c=>sm((Math.abs(local(c,n).x)-.4)/.4)));
   const lean=c=>{ const l=local(c,A.includes(c)?n:back); return {l,front:l.z,side:l.x}; };
   // standing side by side they lean apart a little once they are one, so that there is room for two heads
   for(const c of [...A,...B]){ const {side}=lean(c), w=sm((.55-Math.abs(d))/.35)*(1-Math.abs(j.reveal))*flat*sm((Math.abs(side)-.5)/.4)*(d<0?sm(1+d/.3):1), s=Math.sign(side), p=poses[c.ci], r=4.2*w*s; p.spine[2]+=r; p.chest[2]+=r; p.neck[2]+=r; p.head[2]-=r*2.4; c.lean=w; }
   // arms: whoever has the other one at his side or in front holds out that arm, if there is one to meet
   if(flat>.6){ const arms=g=>g.flatMap(c=>{ const {l}=lean(c), y=c.face, S=k=>{ const s=c.C.arm[k].S; return V(s[0]*Math.cos(y)+s[2]*Math.sin(y),s[1]-HC,-s[0]*Math.sin(y)+s[2]*Math.cos(y)).add(c.at); }; return ['L','R'].filter(k=>l.z>.55||(k==='L'?1:-1)*l.x>.5).map(k=>({c,k,S:S(k)})); }), a=arms(A), b=arms(B), all=[]; for(const x of a) for(const y of b){ const g=y.S.clone().sub(x.S); g.addScaledVector(n,-g.dot(n)); all.push([g.length(),x,y]); } all.sort((x,y)=>x[0]-y[0]); const used=new Set(); for(const [g,x,y] of all) if(g<.4&&!used.has(x.c.ci+x.k)&&!used.has(y.c.ci+y.k)){ used.add(x.c.ci+x.k); used.add(y.c.ci+y.k); L.pairs.push([x,y]); } } });
  chars.forEach(solve);
  joins.forEach((j,ji)=>{ const A=members(j.a).map(i=>chars[i]), B=members(j.b).map(i=>chars[i]), n=j.n, back=n.clone().negate(), L=j.live, d=L.d, side=(g,m,which)=>Math.max(...g.map(c=>reach(c,m,which)+c.at.clone().sub(j.c).dot(m)+d/2)), bA=side(A,n,noArms), bB=side(B,back,noArms), sum=bA+bB;
   let rA=bA, rB=bB, w=0; if(L.pairs.length){ const len=(x,m)=>{ const c=x.c.C.arm[x.k]; return x.S.clone().sub(j.c).dot(m)+d/2+c.L+.05; }, hA=Math.max(...L.pairs.map(p=>len(p[0],n))), hB=Math.max(...L.pairs.map(p=>len(p[1],back))), all=hA+hB; if(all>sum+.1){ const early=sm((d-sum)/.2); rA+=(hA-bA)*early; rB+=(hB-bB)*early; } w=sm((all+.45-d)/.35)*sm((d+.35)/.3); L.hands=all; }
   const total=rA+rB; let s=(rA-rB)/2*clamp(d/Math.max(.05,total-(L.pairs.length?.12*sm((d-sum)/.2):0))); L.sum=sum; L.total=total;
   // the line: in the middle, or as far to one side as it takes to show all of one of them
   if(j.reveal){ const R=Math.max(side(A,n,()=>true),side(B,back,()=>true),side(A,back,()=>true),side(B,n,()=>true))+.06; s+=j.reveal*-R; }
   L.w=j.c.dot(n)+s; L.gone=-2*Math.max(side(A,back,()=>true),side(B,n,()=>true))-.08;
   for(const [x,y] of L.pairs){ const Q=x.S.clone().add(y.S).multiplyScalar(.5); Q.addScaledVector(n,L.w-Q.dot(n)); const f=sm((d-L.hands+.24)/.12); hold(x.c,poses[x.c.ci],x.k,Q,f,w,n); hold(y.c,poses[y.c.ci],y.k,Q,f,w,back); } });
  chars.forEach(solve);
  // to the graphics card
  state.fill(0,MAX*WIDE*4); const inv=new T.Matrix4(), mid3=V(), box=V(); for(const c of chars){ const row=c.ci*WIDE*4; for(let b=0;b<NB;b++){ const e=c.world[b].elements; for(let r=0;r<3;r++) state.set([e[r],e[4+r],e[8+r],e[12+r]],row+(b*3+r)*4); }
   PARTS.forEach((name,i)=>{ const o=row+(BASE+i*STEP)*4, b=c.box[i], main=c.main??=PARTS.map(p=>BONES.indexOf(p==='tail2'?'tail4':p)), m=c.world[main[i]]; inv.copy(m).invert(); const e=inv.elements; for(let r=0;r<3;r++) state.set([e[r],e[4+r],e[8+r],e[12+r]],o+r*4); state.set([b[0],b[1],b[2],ROUND[i]],o+12); state.set([b[3],b[4],b[5],THICK[i]],o+16); mid3.set((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2).applyMatrix4(m); state.set([mid3.x,mid3.y,mid3.z,box.set(b[3]-b[0],b[4]-b[1],b[5]-b[2]).length()/2],o+24); }); }
  joins.forEach((j,k)=>{ const A=members(j.a), B=members(j.b), L=j.live, d=L.d, o=MAX*WIDE*4+k*8, far=d>L.total+.12&&!j.reveal, up=Math.abs(j.n.y)>.5; state.set([j.n.x,j.n.y,j.n.z,far?99:L.w],o); for(let c=0;c<4;c++) state[o+4+c]=far?0:A.includes(c)?1:B.includes(c)?-1:0;
   for(const ci of [...A,...B]){ const c=chars[ci], mine=A.includes(ci), l=local(c,mine?j.n:j.n.clone().negate()), facing=l.z>.7, sideways=Math.abs(l.x)>.7, all=up||j.reveal?1:sideways?sm((.24-d)/.12):sm((.36-d)/.14), pair=L.pairs.flat().filter(x=>x.c===c).map(x=>x.k), others=(mine?B:A).map(i=>chars[i]), end=Math.max(...others.map(x=>(x.at.dot(j.n)-L.w)*(mine?1:-1)));
    PARTS.forEach((p,i)=>{ const arm=/^(arm|fore|hand)([LR])/.exec(p), x=arm?Math.max(+pair.includes(arm[2]),all):p==='head'?Math.max(+(facing&&d<=L.sum),all):/^tail/.test(p)?all:1, t=ci*WIDE*4+(BASE+i*STEP+5)*4; state[t+k]=x; state[t+2+k]=x>.99?0:Math.max(0,end)*(1-x)+.001; }); } });
  tex.needsUpdate=true; };
 return {chars,joins,join,aim,place,members,centre,mid,dist,update,state,HC,local}; };
