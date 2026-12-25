// The live page's fast path: the same movement as frame() in film.mjs, worked out for each point by the graphics chip. Pattern A with STYLE=spring only.
// Change a movement in film.mjs and change it here too; the numbers for each moment still come from film.mjs.
export const gpu=(T,M)=>{ const V=()=>new T.Vector3(), W={uSlim:{value:0},uGl:{value:0},uSoft:globalThis.SOFTU||{value:0},uS:{value:0},uL:{value:0},uPL:{value:0},uK:{value:0},uSeat:{value:0},uQ:{value:V()},uSq:{value:0},uJoin:{value:0},uTug:{value:0},uBone:{value:0},uCut:{value:9},uOdd:{value:0}};
 M.forEach((m,i)=>{ const g=m.g, h=new Uint16Array(g.G.length); for(let k=0;k<h.length;k++) h[k]=T.DataUtils.toHalfFloat(g.G[k]); const t=new T.Data3DTexture(h,...g.n); t.format=T.RedFormat; t.type=T.HalfFloatType; t.minFilter=t.magFilter=T.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; W['uG'+i]={value:t}; W['uLo'+i]={value:new T.Vector3(...g.lo)}; W['uN'+i]={value:new T.Vector3(...g.n)}; W.uCell={value:g.h}; });
 const COMMON=`
uniform highp sampler3D uG0,uG1; uniform vec3 uNk,uLo0,uLo1,uN0,uN1,uQ,uHd,uH,uJw,uEL,uER,uRot,uFace; uniform float uSlim,uGl,uSoft,uCell,uS,uL,uPL,uK,uSeat,uSq,uJoin,uTug,uBone,uCut,uOdd,uSeatK,uHang,uSg,uShut,uJaw,uHsx,uEar;
attribute vec3 aM; attribute vec4 aK;
float s1(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float wide(float y){ return y<1.04?.3*clamp((y-.86)/.18,0.,1.):y<1.22?mix(.3,.85,(y-1.04)/.18):mix(.85,1.,clamp((y-1.22)/.16,0.,1.)); }
float offAt(float y){ return uS-(uL-uPL*1.5)*(y-.78)+uPL*.25-uSlim*(1.-wide(y)); }
float grid(highp sampler3D G,vec3 lo,vec3 n,vec3 p){ vec3 q=(p-lo)/uCell, c=clamp(q,vec3(0.),n-1.001); return texture(G,(c+.5)/n).r+length(q-c)*uCell; }
float dCat(vec3 p){ float c=p.x-uCut; p.x+=offAt(p.y)-uOdd; return max(grid(uG0,uLo0,uN0,p),c); }
float dDog(vec3 p){ float c=-p.x-uCut; p.x-=offAt(p.y)+uOdd; return max(grid(uG1,uLo1,uN1,p),c); }
float join2(float a,float b,float y){ float k=max(1e-4,uK*(1.+.5*uBone)*(1.-s1((y-1.4-.14*uBone)/.16))), h=clamp(.5+.5*(b-a)/k,0.,1.); return b+(a-b)*h-k*h*(1.-h); }
float melt(vec3 p){ return join2(dCat(p),dDog(p),p.y); }
vec3 slope(vec3 p,float e){ return vec3(melt(p+vec3(e,0.,0.))-melt(p-vec3(e,0.,0.)),melt(p+vec3(0.,e,0.))-melt(p-vec3(0.,e,0.)),melt(p+vec3(0.,0.,e))-melt(p-vec3(0.,0.,e))); }
vec3 jawT(vec3 p,float k){ float c=cos(uJaw),s=sin(uJaw); vec2 q=p.yz-uJw.yz; p.yz+=(vec2(q.x*c-q.y*s,q.x*s+q.y*c)-q)*k; return p; }
vec3 earT(vec3 p,float k){ if(k==0.) return p; float o=k>0.?1.:-1.; vec3 e=k>0.?uEL:uER; float a=o*(uHang>0.?.62:-.55)*uEar*(o!=uSg?.35:1.)*abs(k),c=cos(a),s=sin(a); vec2 q=p.xy-e.xy; return vec3(e.x+q.x*c-q.y*s,e.y+q.x*s+q.y*c,p.z-(uHang>0.?0.:.03*uEar*abs(k))); }
vec3 turn(vec3 q){ float cy=cos(uRot.x),sy=sin(uRot.x),cn=cos(uRot.y),sn=sin(uRot.y),cr=cos(uRot.z),sr=sin(uRot.z); float xa=q.x*cy+q.z*sy,za=-q.x*sy+q.z*cy,y1=q.y*cn-za*sn; return vec3(xa*cr-y1*sr,xa*sr+y1*cr,q.y*sn+za*cn); }
vec3 headT(vec3 p,float k){ vec3 q=p-uH; return p+(turn(q)-q)*k; }
float sway(float y){ return uSg<0.? (y<1.44?.08*clamp((y-1.38)/.06,0.,1.):y<1.52?mix(.08,.45,(y-1.44)/.08):y<1.6?mix(.45,.79,(y-1.52)/.08):mix(.79,1.,clamp((y-1.6)/.08,0.,1.))) : (y<1.44?.13*clamp((y-1.37)/.07,0.,1.):y<1.52?mix(.13,.76,(y-1.44)/.08):mix(.76,1.,clamp((y-1.52)/.08,0.,1.))); }
vec3 warp(vec3 p){ float px=(uSg*uS+uOdd)*(1.-uJoin), up=max(0.,p.y-.78), f=s1(up/.1); return vec3(px+(p.x-px)*(1.+(uQ.x-1.)*(.35+.65*f)),.78+up*uQ.y-.055*uSq*s1((.78+up*uQ.y-1.36)/.16),.02+(p.z-.02)*(1.+(uQ.z-1.)*f)); }
vec3 bend(vec3 p){ if(abs(uTug)<1e-4) return p; float B=uTug*.2,q=clamp((p.y-.78)/.72,0.,1.),t=B*q,e=p.y-.78-.72*q,c=cos(t),s=sin(t); return vec3(uTug*.028+B*.36*q*q+p.x*c+e*s,.78+.72*q*(1.-t*t/6.)-p.x*s+e*c,p.z); }
void frameOf(vec3 n,out vec3 a,out vec3 b){ a=abs(n.z)>.8?vec3(0.,n.z,-n.y):vec3(n.y,-n.x,0.); a=normalize(a); b=cross(n,a); }
vec3 placed(vec3 r,vec3 m,out float sq,out float y0){ vec3 p=headT(earT(jawT(r+m,aK.z),aK.w),aK.y); y0=p.y; float kn=s1((aK.x-.1)/.8),w=sway(r.y); if(uBone>0.){ vec2 u=uH.yz-uNk.yz; float b=max(0.,(abs(uNk.x)-.05)/(uSeatK*.1)); w=kn*mix(b,1.,clamp(dot(r.yz-uNk.yz,u)/dot(u,u),0.,1.)); } sq=w+(1.-w)*aK.y; float kq=mix(kn,sq,min(1.,uSeat*20.)); p.x+=uSg*((offAt(min(p.y,1.5))+uSg*uOdd)*(1.-kq)+uHsx*kq-uSeat*uSeatK*sq); return p; }
// a point of the body: where it is before the squash (p), how deep it is inside the other one (sink)
void body(vec3 r,vec3 n0,bool wantN,out vec3 p,out vec3 n,out float ot,out float sink,out float plain){
  float sq,y,z1,z2; vec3 m=aM*uShut; p=placed(r,m,sq,y); n=n0; ot=1.; sink=0.; plain=0.;
  if(wantN){ vec3 a,b; frameOf(n0,a,b); n=normalize(cross(placed(r+a*.002,m,z1,z2)-p,placed(r+b*.002,m,z1,z2)-p)); }
  float we=(1.-aK.y)*(1.-s1((y-1.4-.14*uBone)/.15))*(1.-s1((sq-.08)*3.)*min(1.,uSeat*20.));
  if(we>.01&&uK>0.&&(uSg>0.?dCat(p):dDog(p))<.34){ vec3 g=vec3(0.); for(int i=0;i<3;i++){ float d=melt(p); g=normalize(slope(p,.004)+1e-9); p-=g*clamp(d,-.05,.05+.06*uBone)*we*(d<0.?s1(1.-(-d-.05)/.05):1.); }
    float a=dCat(p),b=dDog(p),own=uSg>0.?b:a; ot=uSg>0.?a:b; sink=clamp((own-ot-.004)/.014,0.,1.); if(wantN) n=normalize(mix(n,normalize(slope(p,.011)+1e-9),we*s1((.24-ot)/.1))); p-=g*.006*sink*we; }
  float w=s1((r.y-1.3)/.07)*(1.-s1((aK.y-.5)/.4)); if(w>0.){ float u=uSg*p.x; plain=w*s1((.012-u)/.014); if(u<.05) p.x=uSg*(u+(.5*(u+sqrt(u*u+6.4e-5))-.004-u)*w*(1.-s1((u-.03)/.02))); }
  p.y=max(p.y,.779); }
vec3 last(vec3 p,float k){ return bend(mix(warp(p),p+uHd,k)); }
`, BODY=`varying vec3 vP0; varying float vL0,vPlain,vHd;
void deform(out vec3 P,out vec3 N){ vec3 p,n; float ot,sink,pl; body(position,normal,true,p,n,ot,sink,pl); vP0=p; vPlain=pl*(1.-uBone); vHd=aK.y*uBone; p-=normalize(n)*.005*s1(-uSg*p.x/.03)*s1((1.52-position.y)/.06)*s1(uGl*1.5-.4); float l=uSg*.2; if(position.y<1.54&&abs(p.x)<.32) l=mix(l,p.x,max(s1((1.49-position.y)/.13),s1((.07-ot)/.05))*(1.-vHd)); vL0=l;
  if(WANTN){ vec3 a,b,q=warp(p); frameOf(n,a,b); n=normalize(mix(normalize(cross(warp(p+a*.004)-q,warp(p+b*.004)-q)),n,aK.y)); } P=last(p,aK.y); N=n; }
`, FUR=`attribute vec3 aA,aR;
void deform(out vec3 P,out vec3 N){ vec3 p,n; float ot,sink,pl; body(aA,normal,false,p,n,ot,sink,pl); vec3 l=position-aR; if(aK.y>.02){ l+=(turn(l)-l)*aK.y; n+=(turn(n)-n)*aK.y; } float s=aK.y>.5?1.:s1(1.-1.6*sink)*s1((uSg*p.x-.002)/.03); vec3 o=p+(aR-aA)*s+l*s; if(aK.y<.5) o.x=uSg*max(uSg*o.x,.0015); P=last(o,aK.y); N=normalize(n); }
`, TUFT=`attribute vec3 aA,cc,dd; attribute float aSeed; varying vec3 vP0,vCc,vDd; varying float vL0;
void deform(out vec3 P,out vec3 N){ vec3 p,n; float ot,sink,pl; body(aA,normal,false,p,n,ot,sink,pl); float g=s1((uSoft*1.6-aSeed)/.6)*s1((uGl*1.5-aSeed*.75)/.5)*s1(1.-1.6*sink); vP0=p; vL0=p.x; vCc=cc; vDd=dd; P=last(p+position*g-n*.004*(1.-g),aK.y); N=n; }
`, PART=`uniform vec3 uC0,uC1;
void deform(out vec3 P,out vec3 N){ vec3 p=earT(jawT(position+aM*uShut,aK.z),aK.w); vec3 n=normal; bool R=p.x>uH.x; vec3 c=R?uC1:uC0;
  if(uFace.z==1.){ p=c+(p-c)*(1.+(uSg>0.?.1:.05)*max(0.,uFace.x)); if(uFace.x<0.) p.y=c.y+(p.y-c.y)*(1.+uFace.x*.75)+.006*uFace.x; }
  if(uFace.z==2.){ float a=(R?1.:-1.)*uFace.y*.32; vec2 q=p.xy-c.xy; p.x=c.x+q.x*cos(a)+q.y*sin(a); p.y=c.y-q.x*sin(a)+q.y*cos(a)+.021*uFace.y; p.z-=.004*max(0.,uFace.y); }
  p=headT(p,1.); p.x+=uSg*(uHsx-uSeat*uSeatK); P=bend(p+uHd); N=normalize(turn(n)); }
`;
 const patch=(mat,kind,U,depth)=>{ const was=mat.onBeforeCompile; mat.customProgramCacheKey=()=>'squish '+kind+depth; mat.onBeforeCompile=(s,r)=>{ if(!depth) was.call(mat,s,r); Object.assign(s.uniforms,W,U); let v=s.vertexShader;
   if(kind==='body'&&!depth) v=v.replace('attribute vec3 fp;','').replace('attribute float ln;','').replace(/vFp=fp; vCc=cc; vDd=dd; vLn=ln;/,'');
   v=v.replace('#include <common>','#include <common>\n'+COMMON+(kind==='body'?BODY.replaceAll('WANTN',depth?'false':'true'):kind==='fur'?FUR:kind==='tuft'?TUFT:PART)).replace('#include <beginnormal_vertex>',depth?'':'vec3 dP,objectNormal; deform(dP,objectNormal);').replace('#include <begin_vertex>',depth?'vec3 dP,dN; deform(dP,dN); vec3 transformed=dP;':'vec3 transformed=dP;'+(kind==='body'?' vFp=vP0; vLn=vL0; vCc=cc; vDd=mix(dd,vec3(.863,.839,.807),vPlain);':''));
   s.vertexShader=v; if(!depth&&(kind==='body'||kind==='tuft')&&globalThis.SOFTG){ let f=s.fragmentShader; if(kind==='body') f=globalThis.SOFTG+'uniform float uGl; varying float vHd;\n'+f.replace('mix(vCc,vDd,smoothstep(-lw,lw,vLn));','blendSkin(vCc,vDd,softLine(vLn,vFp,uSoft*uGl*(1.-vHd),lw),uSoft*uGl*(1.-vHd)); { float so=strays(vLn,vFp,uSoft*uGl*(1.-vHd))*(1.-softLine(vLn,vFp,uSoft*uGl*(1.-vHd),lw)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.011,.012),so); }');
     else f=globalThis.SOFTG+'uniform float uGl; varying vec3 vP0,vCc,vDd; varying float vL0;\n'+f.replace('#include <color_fragment>','diffuseColor.rgb*=vColor*blendSkin(vCc,vDd,softLine(vL0,vP0,uSoft*uGl,.002),uSoft*uGl);'); s.fragmentShader=f; } }; };
 for(const m of M){ const v=a=>({value:new T.Vector3(...a)}), n=x=>({value:x}), U=m.U={uSg:n(m.sgn),uSeatK:n(m.byBone?m.apart/.1:1),uHang:n((m.byBone?m.hangs:m.sgn>0)?1:0),uShut:n(0),uJaw:n(0),uHsx:n(0),uEar:n(0),uRot:v([0,0,0]),uHd:v([0,0,0]),uH:v(m.head),uNk:v(m.neck),uJw:v(m.jaw),uEL:v(m.earL),uER:v(m.earR)}; m.faces=[];
  const fit=(mesh,kind,at,X={})=>{ const g=mesh.geometry; for(const k in at) g.setAttribute(k,new T.BufferAttribute(at[k],at[k].length/(g.attributes.position.count))); g.computeVertexNormals(); patch(mesh.material,kind,{...U,...X},''); if(mesh.castShadow){ mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}); patch(mesh.customDepthMaterial,kind,{...U,...X},' depth'); } };
  const B=m.B,c=B.kH.length,K=new Float32Array(c*4); for(let i=0;i<c;i++) K.set([B.kN[i],B.kH[i],B.kJ[i],B.kE[i]],i*4); m.mesh.geometry.deleteAttribute('fp'); m.mesh.geometry.deleteAttribute('ln'); fit(m.mesh,'body',{aM:B.M,aK:K});
  for(const p of m.fur){ const q=p.A.length,A=new Float32Array(q*3),R=new Float32Array(q*3),D=new Float32Array(q*3),L=new Float32Array(q*4); for(let i=0;i<q;i++){ const a=p.A[i],r=p.R[i]; for(let k=0;k<3;k++){ A[i*3+k]=B.P[a*3+k]; R[i*3+k]=p.P[r*3+k]; D[i*3+k]=B.M[a*3+k]; } for(let k=0;k<4;k++) L[i*4+k]=K[a*4+k]; } fit(p.mesh,'fur',{aM:D,aK:L,aA:A,aR:R}); }
  for(const p of m.parts){ const q=p.kJ.length,L=new Float32Array(q*4); for(let i=0;i<q;i++){ L[i*4+2]=p.kJ[i]; L[i*4+3]=p.kE[i]; } const f=v([0,0,p.eye?1:p.brow?2:0]), z=p.cen||[[0,0,0],[0,0,0]]; m.faces.push(f.value); fit(p.mesh,'part',{aM:p.M,aK:L},{uFace:f,uC0:v(z[0]),uC1:v(z[1])}); }
  // the soft divide's tufts: each grows out of one point of the body and takes the colour of the skin there
  if(!m.tuft?.length||!globalThis.SOFTG) m.tm.visible=false; else { const Tt=m.tuft,nt=Tt.length/16,c2=nt*17,O=new Float32Array(c2*3),Co=new Float32Array(c2*3),A=new Float32Array(c2*3),D=new Float32Array(c2*3),L=new Float32Array(c2*4),Cc=new Float32Array(c2*3),Dd=new Float32Array(c2*3),Se=new Float32Array(c2),Nn=new Float32Array(c2*3),cat=m.sgn<0, ring=[[-.12,.45,-.004],[.2,1,.002],[.45,.9,.006],[.72,.55,.0085]]; let k=0;
   for(let j=0;j<nt;j++){ const e=j*16,v=Tt[e],pt=(u,ww,tt,sh)=>{ const l=u*Tt[e+10],s=(Tt[e+12]+Tt[e+13]*u)*l+ww; for(let a=0;a<3;a++){ O[k*3+a]=Tt[e+1+a]*l+Tt[e+4+a]*s+Tt[e+7+a]*tt; Co[k*3+a]=Tt[e+14]*sh; A[k*3+a]=B.P[v*3+a]; D[k*3+a]=B.M[v*3+a]; Nn[k*3+a]=Tt[e+7+a]; Cc[k*3+a]=(cat?B.C:B.co)[v*3+a]; Dd[k*3+a]=(cat?B.co:B.C)[v*3+a]; } for(let a=0;a<4;a++) L[k*4+a]=K[v*4+a]; Se[k]=Math.min(1,Tt[e+15]); k++; };
    ring.forEach(([u,ww,tt],g)=>{ const W0=Tt[e+11], sh=g===0?.72:g===1?.9:1; pt(u,-W0*ww,tt,sh); pt(u,0,tt+.0045*ww,sh); pt(u,W0*ww,tt,sh); pt(u,0,tt-.003*ww,sh); }); pt(1,0,.0085,1); }
   const g=m.tm.geometry; g.setAttribute('position',new T.BufferAttribute(O,3)); g.setAttribute('color',new T.BufferAttribute(Co,3)); fit(m.tm,'tuft',{aM:D,aK:L,aA:A,aSeed:Se,cc:Cc,dd:Dd}); g.setAttribute('normal',new T.BufferAttribute(Nn,3)); } }
 return {W,char(m,o){ const U=m.U; U.uShut.value=o.shut; U.uJaw.value=o.ja; U.uHsx.value=o.hsx; U.uEar.value=o.earA; U.uRot.value.set(o.yw,o.no,o.ro); for(const f of m.faces){ f.x=o.eyeA; f.y=o.brow; } }}; };
