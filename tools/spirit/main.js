const $=i=>document.getElementById(i), clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); };
const KEY='spirit-paws-extras', saved=(()=>{ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch{ return {}; } })();
const S={look:'fire',move:'float',view:'all',qual:'mid',tune:'light',coat:'snow',fog:false,mood:'',...saved.S,on:true}, TEST=window.__TEST, LOOKS=['ghost','gold','fire'];
// Every setting belongs to one look, except those with `all`. def: blue, gold, fire
const TUNE={light:{name:'Light',long:'Light on her and the floor',max:400,def:[100,100,250]},energy:{name:'Energy',min:20,max:180,def:[100,100,100]},smoke:{name:'Smoke',long:'Smoke and mist',max:250,def:[100,100,100]},shape:{name:'Shape',long:'Shape, clear to wild',max:100,def:[0,0,25]},
  body:{name:'Body',long:'Glow in her body and eyes',max:250,def:[100,100,100]},glow:{name:'Glow',long:'Soft glow',max:250,def:[100,100,100]},prints:{name:'Prints',long:'Paw prints, how long they last',max:250,def:[100,100,100]},speed:{name:'Speed',min:10,max:150,def:[100,100,100]},room:{name:'Room',long:'Room, hidden to lit (all looks)',max:100,all:15}};
const V=Object.fromEntries([...LOOKS,'all'].map((l,i)=>[l,Object.fromEntries(Object.entries(TUNE).filter(([,t])=>l==='all'?t.all!==undefined:t.def).map(([k,t])=>{ const s=saved.V?.[l]?.[k], d=l==='all'?t.all:t.def[i]; return [k,Number.isFinite(s)?clamp(s,t.min||0,t.max):d]; }))]));
let blend=()=>LOOKS.map(l=>+(l===S.look));                                  // how much of each look shows now
const val=k=>{ if(TUNE[k].all!==undefined) return V.all[k]/100; const w=blend(), n=w[0]+w[1]+w[2]||1; return LOOKS.reduce((s,l,i)=>s+V[l][k]*w[i],0)/n/100*(feel[k]??1); };
// Moods sit on top of the looks: each picks a look, then turns its settings up or down.
// sink: mist falls. sparks: how many. coal: glowing coals in place of flames. eyes: glint
const CALM={energy:1,light:1,smoke:1,speed:1,body:1,sink:0,sparks:1,coal:0,eyes:1,wild:0,low:0,bounce:0,shake:0},
 MOODS={calm:{look:'ghost',speed:.75,energy:.95},sad:{look:'ghost',energy:.55,light:.45,smoke:1.8,speed:.6,body:.5,eyes:.45,sink:1,low:1},happy:{look:'gold',energy:1.2,light:1.35,sparks:2.6,speed:1.15,body:1.2,eyes:1.3,bounce:1},
  annoyed:{look:'fire',energy:.7,light:.4,smoke:1.5,body:.6,eyes:.8,coal:1},furious:{look:'fire',energy:1.5,light:1.3,smoke:1.2,speed:1.2,body:1.6,eyes:2,wild:.35,shake:1}}; const feel={...CALM,...MOODS[S.mood]};
const keep=()=>{ const {on,...s}=S; try{ localStorage.setItem(KEY,JSON.stringify({S:s,V,split:saved.split})); }catch{} };

/* ---------- controls ---------- */
let api={};
const COATS=[['snow','Leopard'],['panther','Panther']], MOVES=[['float','Float'],['swipe','Swipe'],['run','Run'],['slither','Slither']], VIEWS=[['all','All of her'],['hand','A hand'],['paw','A paw']], home=k=>TUNE[k].all!==undefined?'all':S.look, defOf=k=>TUNE[k].all??TUNE[k].def[LOOKS.indexOf(S.look)];
$('tunes').innerHTML=[...Object.entries(TUNE).map(([k,t])=>[k,t.name]),['quality','Quality']].map(([k,n])=>`<button data-v="${k}">${n}</button>`).join('');
function press(row,key,then){ for(const b of $(row).children) b.onclick=()=>{ S[key]=b.dataset.v; mark(); keep(); then?.(); }; }
function mark(){ for(const [r,k] of [['looks','look'],['moods','mood'],['tunes','tune'],['quals','qual']]) for(const b of $(r).children) b.setAttribute('aria-pressed',b.dataset.v===S[k]);
  document.documentElement.dataset.look=S.look; $('show').textContent=S.on?'Vanish':'Appear'; $('move').textContent=MOVES.find(m=>m[0]===S.move)[1]; $('fog').setAttribute('aria-pressed',S.fog); $('coat').textContent=COATS.find(m=>m[0]===S.coat)[1]; $('view').textContent=VIEWS.find(m=>m[0]===S.view)[1];
  for(const b of $('tunes').children){ const k=b.dataset.v; b.classList.toggle('changed',!!TUNE[k]&&V[home(k)][k]!==defOf(k)); }
  const k=S.tune, t=TUNE[k]; $('one').hidden=!t; $('quals').hidden=!!t; if(t){ const r=$('slide'), v=V[home(k)][k]; r.min=t.min||0; r.max=t.max; r.value=v; $('name').textContent=t.long||t.name; $('num').textContent=v+'%'; $('one').classList.toggle('changed',v!==defOf(k)); $('reset').title='Reset to default ('+defOf(k)+'%)'; $('reset').setAttribute('aria-label','Reset '+t.name); } }
const wake=()=>{ if(!S.on) api.show?.(true); }; press('looks','look',()=>{ S.mood=''; mark(); keep(); wake(); }); press('moods','mood',()=>{ S.look=MOODS[S.mood].look; mark(); keep(); wake(); }); press('tunes','tune'); press('quals','qual',()=>api.quality?.());
const next=(list,key,then)=>()=>{ S[key]=list[(list.findIndex(m=>m[0]===S[key])+1)%list.length][0]; mark(); keep(); then(); };
$('fog').onclick=()=>{ S.fog=!S.fog; mark(); keep(); api.fog?.(); }; $('coat').onclick=next(COATS,'coat',()=>api.coat?.()); $('move').onclick=next(MOVES,'move',()=>api.move?.()); $('view').onclick=next(VIEWS,'view',()=>api.view?.()); $('show').onclick=()=>api.show?.(!S.on);
$('slide').oninput=e=>{ V[home(S.tune)][S.tune]=+e.target.value; mark(); }; $('slide').onchange=keep; $('reset').onclick=()=>{ const k=S.tune; if(V[home(k)][k]===defOf(k)) return; V[home(k)][k]=defOf(k); mark(); keep(); };
mark();
{ const h=$('split'), top=$('top'), app=$('app'), set=p=>{ top.style.height=p+'%'; top.style.flex='none'; }; if(saved.split>=15&&saved.split<=85) set(saved.split); let id=null;
  h.onpointerdown=e=>{ if(id!==null) return; id=e.pointerId; h.setPointerCapture(id); h.classList.add('dragging'); };
  h.onpointermove=e=>{ if(e.pointerId!==id) return; const r=app.getBoundingClientRect(); saved.split=clamp((e.clientY-r.top)/r.height*100,15,85); set(saved.split); };
  h.onpointerup=h.onpointercancel=e=>{ if(e.pointerId!==id) return; id=null; h.classList.remove('dragging'); keep(); }; }

let T; try{ T=await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'); }catch{ const m=$('msg'); m.textContent="Can't connect to download the 3D part. Check your internet, then try again."; const b=document.createElement('button'); b.textContent='Try again'; b.style.paddingInline='20px'; b.onclick=()=>location.reload(); m.append(b); }
if(T) try{ start(T); }catch(e){ $('msg').hidden=false; $('msg').textContent='This device could not start the simulation: '+e.message; console.error(e); }

function start(T){
const D=JSON.parse($('data').textContent), bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rd=new T.WebGLRenderer({canvas:$('cv'),antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!TEST}); rd.autoClear=false; rd.toneMapping=T.NoToneMapping;
rd.debug.onShaderError=(gl,p,v,f)=>{ const m=(gl.getShaderInfoLog(v)||'')+(gl.getShaderInfoLog(f)||'')+(gl.getProgramInfoLog(p)||''); console.error(m); $('msg').hidden=false; $('msg').textContent='This device could not build the fire effect. Please send Claude this text: '+m.slice(0,300); };
if(!rd.extensions.has('EXT_color_buffer_float')&&!rd.extensions.has('EXT_color_buffer_half_float')) throw Error('its graphics chip is missing a feature (half-float textures).');

/* ---------- her ---------- */
function geo(d){ const q=new Uint16Array(bytes(d.p).buffer), P=new Float32Array(q.length), g=new T.BufferGeometry(); for(let i=0;i<q.length;i++) P[i]=d.lo[i%3]+q[i]/65535*d.s[i%3]; g.setAttribute('position',new T.BufferAttribute(P,3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bytes(d.i).buffer),1));
  if(typeof d.c==='string') g.setAttribute('color',new T.BufferAttribute(Float32Array.from(bytes(d.c),x=>(x/255)**2),3)); g.computeVertexNormals(); return g; }
const scene=new T.Scene(), cam=new T.PerspectiveCamera(32,1,.05,30), her=new T.Group(); scene.add(her);
// Her slither: where every bone is at 48 moments, taken from the app. Bones are only written here, never worked out.
const SL=D.slither, slide=new Float32Array(bytes(SL.m).buffer), bones=Array.from({length:SL.bones},()=>new T.Bone()), rig=new T.Skeleton(bones,bones.map(()=>new T.Matrix4())); rig.computeBoneTexture(); rig.update=()=>{};
const spine=[[0,1.3,-.05],[0,.95,-.05],[0,.62,-.12],[0,.6,-.5],[0,.6,-.85],[0,.62,-1.15]].map(p=>({p:new T.Vector3(...p),x:new T.Vector3()}));
function bend(at,f){ const M=rig.boneMatrices, x=((at%1)+1)%1*SL.frames, i=Math.floor(x)%SL.frames, j=(i+1)%SL.frames, u=x-Math.floor(x), n=SL.bones*12; for(let b=0;b<SL.bones;b++) for(let r=0;r<3;r++) for(let c=0;c<4;c++){ const k=b*12+r*4+c, id=r===c?1:0; M[b*16+c*4+r]=id+(mix(slide[i*n+k],slide[j*n+k],u)-id)*f; } if(rig.boneTexture) rig.boneTexture.needsUpdate=true; }
bend(0,0);
const inner={tint:{value:new T.Color()},core:{value:0},flow:{value:0},run:{value:0},eye:{value:0},time:{value:0}}, CORES=[[.17,1.2,-.056],[.12,.5,-.09],[.12,.5,-.80]];
const skin=D.body.map(b=>{ const g=geo(b), n=g.attributes.position.count, mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1-b.shine*.75,fog:false,side:b.name==='Whiskers'?T.DoubleSide:T.FrontSide}), seen={value:1}, snow=g.attributes.color.array.slice(), pale=new Float32Array(n);
  for(let i=0;i<n;i++) pale[i]=smooth(.03,.24,snow[i*3]*.3+snow[i*3+1]*.59+snow[i*3+2]*.11); g.setAttribute('pale',new T.BufferAttribute(pale,1)); g.setAttribute('skinIndex',new T.BufferAttribute(bytes(b.si),4)); const w=bytes(b.sw); g.setAttribute('skinWeight',new T.BufferAttribute(w,4,true));
  // inner: light under the skin where her arms and legs went in, blocked by her spots. flow: while she slithers it runs down the spots instead
  mat.onBeforeCompile=s=>{ Object.assign(s.uniforms,{seen,...inner}); s.vertexShader='attribute float pale; varying float vPale; varying vec3 vRest;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPale=pale; vRest=position;');
    s.fragmentShader='uniform float seen,core,flow,run,eye,time; uniform vec3 tint; varying float vPale; varying vec3 vRest;\n'+s.fragmentShader.replace('#include <opaque_fragment>',b.name==='Eyes'?'outgoingLight*=seen; outgoingLight+=tint*eye*(.5+5.*vPale);\n#include <opaque_fragment>':`outgoingLight*=seen; { vec3 q=vec3(abs(vRest.x),vRest.yz); float a=0.; ${CORES.map((c,i)=>`{ vec3 e=q-vec3(${c.map(x=>x.toFixed(3))}); a+=exp(-dot(e,e)/${i?'.020':'.013'})*(.82+.18*sin(time*1.7+${i}.)); }`).join(' ')}
      float face=abs(dot(normalize(vViewPosition),normal)), s=max(0.,1.75-vRest.y)*.75*smoothstep(-.45,-.02,vRest.z)-vRest.z*1.05, wave=pow(.5+.5*cos(6.2832*(s*1.05-run)),4.);
      outgoingLight+=tint*(core*a*(.10+.9*vPale)*(.35+.65*face)+${b.name==='Body'?'flow*(1.-vPale)*(.05+1.25*wave)+flow*vPale*wave*.035':'0.'}); }
#include <opaque_fragment>`); };
  mat.customProgramCacheKey=()=>b.name; const mesh=new T.SkinnedMesh(g,mat); mesh.frustumCulled=false; mesh.bind(rig,new T.Matrix4()); her.add(mesh); return {name:b.name,seen,g,mat,rough:mat.roughness,snow}; });
// The black panther is her own coat repainted: near black, with her spots still faintly there, as on a real one
function coat(){ const p=S.coat==='panther'; for(const {name,g,mat,rough,snow} of skin){ if(name==='Eyes') continue; const C=g.attributes.color.array; for(let i=0;i<C.length;i+=3){ const l=snow[i]*.3+snow[i+1]*.59+snow[i+2]*.11, fur=name==='Body'?mix(.0035,.020,smooth(.05,.4,l)):name==='Whiskers'?.12:.009; C[i]=p?fur:snow[i]; C[i+1]=p?fur*.94:snow[i+1]; C[i+2]=p?fur*1.08:snow[i+2]; } g.attributes.color.needsUpdate=true; mat.roughness=p&&name==='Body'?.52:rough; } }
coat();
// Fog: she fades into the night the further the camera is, as in the first version. Without it only the floor fades.
function fogOn(){ for(const s of skin) if(s.mat.fog!==S.fog){ s.mat.fog=S.fog; s.mat.needsUpdate=true; } }
fogOn();
const FLOOR=-.05, floor=new T.Mesh(new T.CircleGeometry(12,96).rotateX(-Math.PI/2),new T.MeshStandardMaterial({color:0x5d6470,roughness:.72})); floor.position.set(0,FLOOR,-.45); scene.add(floor); scene.fog=new T.Fog(0x05070b,2.6,6.5);
const sky=new T.HemisphereLight(0x9db8e8,0x1a1d28,1), moon=new T.DirectionalLight(0xa8c4ff,1); moon.position.set(-2,3.2,-1.6); const front=new T.DirectionalLight(0xffffff,1); front.position.set(1.5,2,3); scene.add(sky,moon,front);

/* ---------- the six paws: 0,1 hands; 2,3 front paws; 4,5 back paws. Odd ones are mirrored ---------- */
const BOT=[-.19,-.157,-.157], WRIST=[.03,-.03,-.03];              // in each paw's own space: its lowest point, and where it stops being a paw
const limbs=[0,1,2,3,4,5].map(i=>{ const k=i>>1, d=D.limbs[k], sx=i&1?-1:1, home=new T.Vector3(d.c[0]*sx,d.c[1]+(k?.03:0),d.c[2]);
  return {i,k,sx,d,home,x:home.clone(),was:home.clone(),v:new T.Vector3(),lag:new T.Vector3(),lv:new T.Vector3(),tilt:new T.Vector2(),R:new T.Matrix3(),q:new T.Quaternion(),ig:0,bo:0,a:0,wait:0,fl:1,ph:i*1.7}; });
const U={X:{value:limbs.map(l=>l.x)},R:{value:limbs.map(l=>l.R)},lag:{value:limbs.map(l=>l.lag)},vel:{value:limbs.map(l=>l.v)},shift:{value:limbs.map(()=>new T.Vector3())},drift:{value:limbs.map(()=>new T.Vector3())},H:{value:D.limbs.map(l=>new T.Vector3(...l.h))},bw:{value:[0,1,2].map(k=>new T.Vector2(BOT[k],WRIST[k]))},
  life:{value:limbs.map(()=>new T.Vector4())},more:{value:limbs.map(()=>new T.Vector4())},sink:{value:0},coal:{value:0},w:{value:new T.Vector3()},t:{value:0},dt:{value:0},wild:{value:.25},energy:{value:1},smoke:{value:1},N:{value:new T.Vector3()},cell:{value:.01},sdf:{value:null},crease:{value:null},amb:{value:.02},noise:{value:null},V:{value:null},S:{value:null},P:{value:null},C:{value:null}};
{ const t=new T.Data3DTexture(bytes(D.sdf),D.N[0],D.N[1],D.N[2]*3); t.format=T.RGFormat; t.type=T.UnsignedByteType; t.minFilter=t.magFilter=T.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; U.sdf.value=t;
  const c=new T.Data3DTexture(bytes(D.crease),D.N[0],D.N[1],D.N[2]*3); c.format=T.RedFormat; c.type=T.UnsignedByteType; c.minFilter=c.magFilter=T.LinearFilter; c.unpackAlignment=1; c.needsUpdate=true; U.crease.value=c; }
{ // tiling noise: a swirl direction in rgb, soft lumps in a
  const n=48, G=(seed,p)=>{ let s=seed; const r=()=>{ s=(s*1664525+1013904223)>>>0; return s/2**32; }, g=new Float32Array(p*p*p*3); for(let i=0;i<g.length;i+=3){ const z=r()*2-1, a=r()*6.2832, q=Math.sqrt(1-z*z); g[i]=q*Math.cos(a); g[i+1]=q*Math.sin(a); g[i+2]=z; } return g; };
  const perlin=(seed,p)=>{ const g=G(seed,p), out=new Float32Array(n**3), f=t=>t*t*t*(t*(t*6-15)+10), I=[], F=[]; for(let i=0;i<n;i++){ const x=i/n*p; I.push(Math.floor(x)); F.push(x-Math.floor(x)); }
    for(let z=0,o=0;z<n;z++) for(let y=0;y<n;y++) for(let x=0;x<n;x++,o++){ let s=0; for(let c=0;c<8;c++){ const a=c&1,b=c>>1&1,d=c>>2, k=(((I[z]+d)%p*p+(I[y]+b)%p)*p+(I[x]+a)%p)*3, X=F[x]-a,Y=F[y]-b,Z=F[z]-d; s+=(g[k]*X+g[k+1]*Y+g[k+2]*Z)*(a?f(F[x]):1-f(F[x]))*(b?f(F[y]):1-f(F[y]))*(d?f(F[z]):1-f(F[z])); } out[o]=s; } return out; };
  const a=perlin(1,4),b=perlin(2,8),c=perlin(3,14), A=[4,5,6].map(s=>perlin(s,4)), B=[7,8,9].map(s=>perlin(s,8)), at=(x,y,z)=>((z+n)%n*n+(y+n)%n)*n+(x+n)%n, out=new Uint8Array(n**3*4), pot=(k,i)=>A[k][i]+B[k][i]*.4, d=(k,x,y,z,e)=>pot(k,at(x+(e===0),y+(e===1),z+(e===2)))-pot(k,at(x-(e===0),y-(e===1),z-(e===2)));
  for(let z=0,o=0;z<n;z++) for(let y=0;y<n;y++) for(let x=0;x<n;x++,o++){ const v=[d(2,x,y,z,1)-d(1,x,y,z,2),d(0,x,y,z,2)-d(2,x,y,z,0),d(1,x,y,z,0)-d(0,x,y,z,1)]; for(let e=0;e<3;e++) out[o*4+e]=clamp(128+v[e]*230,0,255); out[o*4+3]=clamp(128+(a[o]+b[o]*.55+c[o]*.3)*190,0,255); }
  const t=new T.Data3DTexture(out,n,n,n); t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping; t.minFilter=t.magFilter=T.LinearFilter; t.needsUpdate=true; U.noise.value=t; }

/* ---------- the simulation: six little boxes of air, laid out as slices on one flat picture ---------- */
const BOX=new T.Vector3(.26,.39,.26), UP=.18;                     // half size, and how far each box sits above its paw
const COMMON=`precision highp float; precision highp sampler3D;
uniform vec3 X[6],lag[6],vel[6],shift[6],drift[6],H[3]; uniform mat3 R[6]; uniform vec2 bw[3]; uniform vec4 life[6],more[6]; uniform vec3 w,N; uniform float t,dt,wild,energy,smoke,cell,sink,coal; uniform sampler3D sdf,noise,crease; uniform sampler2D V,S,P,C;
const vec3 BOX=vec3(${BOX.x},${BOX.y},${BOX.z}); const float UP=${UP};
vec4 at(sampler2D q,vec3 c,int L){ c.xy=clamp(c.xy,vec2(.5),N.xy-.5); float z=clamp(c.z-.5,0.,N.z-1.),a=floor(z),b=min(a+1.,N.z-1.); vec2 A=1./vec2(N.x*N.z,N.y*6.); float y=(float(L)*N.y+c.y)*A.y; return mix(textureLod(q,vec2((a*N.x+c.x)*A.x,y),0.),textureLod(q,vec2((b*N.x+c.x)*A.x,y),0.),z-a); }
vec4 cel(sampler2D q,ivec3 c,int L){ ivec3 n=ivec3(N); if(any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,n))) return vec4(0); return texelFetch(q,ivec2(c.z*n.x+c.x,L*n.y+c.y),0); }
vec4 edge(sampler2D q,ivec3 c,int L){ ivec3 n=ivec3(N); c=clamp(c,ivec3(0),n-1); return texelFetch(q,ivec2(c.z*n.x+c.x,L*n.y+c.y),0); }
// a point beside paw L (room directions) in the paw's own space: turned, and leaning over the way its flames are dragged
vec3 own(vec3 q,int L){ int k=L/2; float u=clamp((q.y-bw[k].x)/(bw[k].y-bw[k].x),0.,3.); q-=lag[L]*u*u*.5; q=q*R[L]; if((L&1)==1) q.x=-q.x; return q; }
float up(vec3 p,int L){ int k=L/2; return (p.y-bw[k].x)/(bw[k].y-bw[k].x); }        // 0 under the pads, 1 at the wrist
// x: distance to the paw's surface (inside is below 0). y: distance to its pads
vec2 dist(vec3 p,int L){ int k=L/2; vec3 h=H[k], o=max(abs(p)-h,0.), u=clamp(p/h*.5+.5,vec3(.5)/vec3(48,80,48),1.-vec3(.5)/vec3(48,80,48)); vec2 r=textureLod(sdf,vec3(u.xy,(u.z+float(k))/3.),0.).xy; return (r-.5)*vec2(.1,.06)+vec2(0,.03)+length(o); }
`;
const head=COMMON+`out vec4 o; 
#define CELL ivec2 g=ivec2(gl_FragCoord.xy); ivec3 sz=ivec3(N); ivec3 c=ivec3(g.x%sz.x,g.y%sz.y,g.x/sz.x); int L=g.y/sz.y; vec3 f=vec3(c)+.5;
`;
const quad=new T.BufferGeometry(); quad.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3)); quad.boundingSphere=new T.Sphere(new T.Vector3(),9);
const flat=new T.Scene(), flatMesh=new T.Mesh(quad); flatMesh.frustumCulled=false; flat.add(flatMesh); const flatCam=new T.Camera();
const pass=(frag,more={})=>new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...U,...more},vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:frag,depthTest:false,depthWrite:false,blending:T.NoBlending});
const run=(m,to)=>{ flatMesh.material=m; rd.setRenderTarget(to); rd.render(flat,flatCam); };
const M={
 advV:pass(head+`void main(){ CELL vec3 v=edge(V,c,L).xyz; vec3 b=f+shift[L]-v*dt/cell; vec3 r=at(V,b,L).xyz; bool out_=any(lessThan(b,vec3(0)))||any(greaterThan(b,N)); o=vec4(out_?vec3(0):r*exp(-dt*.9),0); }`),
 // S: x heat, y smoke, z mist
 advS:pass(head+`void main(){ CELL vec3 v=edge(V,c,L).xyz; vec3 b=f+shift[L]-v*dt/cell; vec4 s=at(S,b,L); if(any(lessThan(b,vec3(0)))||any(greaterThan(b,N))) s=vec4(0);
   vec3 q=f*cell-BOX+vec3(0,UP,0), p=own(q,L); float d=dist(p,L).x, h=up(p,L), n=textureLod(noise,p*6.-vec3(0,t*1.1,0),0.).a, on=1.-smoothstep(life[L].x-.1,life[L].x,h), in_=smoothstep(cell*.8,-cell*.4,d), burn=life[L].y;
   s.x=max(0.,s.x*exp(-dt*1.5)-dt*mix(2.7,1.7,min(energy,1.5)-.5));
   float top=smoothstep(.55,1.05,h), src=in_*on*(1.-burn)*w.z*mix(1.,.8,top)*smoothstep(.25,.62,n+.12*energy)*(h>1.?smoothstep(2.1,1.,h):1.)*(1.-.62*coal);
   s.x=max(s.x,src*(.75+.35*energy));
   s.y+=dt*smoke*(60.*smoothstep(.03,.14,s.x)*smoothstep(.6,.25,s.x)*smoothstep(.95,1.3,h)+(burn>0.&&burn<1.?in_*w.z*40.*burn*n:0.)+coal*w.z*on*(1.-burn)*in_*smoothstep(.75,1.15,h)*smoothstep(2.,1.3,h)*n*9.); s.y*=exp(-dt*(.55+5.*(1.-smoothstep(.8,1.2,h))*smoothstep(.05,.01,d)*(1.-step(.01,burn))));
   float shell=smoothstep(cell*1.6,0.,abs(d+.004)); s.z+=dt*life[L].z*smoke*shell*(w.x*3.4+w.y*.7)*smoothstep(.45,.75,n)*(.35+h);
   s.z+=dt*smoke*w.x*abs(more[L].x)*(more[L].x>0.?smoothstep(.02,.05,d)*smoothstep(.15,.07,d+.10*(n-.5))*3.:shell*4.)*smoothstep(.55,.8,n);      // gathering out of the air, or let go again
   s.z*=exp(-dt*(.9+.6*w.y));
   vec3 e=min(f,N-f)/(N*.12); s*=mix(.8,1.,smoothstep(0.,1.,min(e.x,min(e.y,e.z)))); o=min(s,vec4(2)); }`),
 curl:pass(head+`void main(){ CELL vec3 a=edge(V,c-ivec3(1,0,0),L).xyz,b=edge(V,c+ivec3(1,0,0),L).xyz,d=edge(V,c-ivec3(0,1,0),L).xyz,e=edge(V,c+ivec3(0,1,0),L).xyz,i=edge(V,c-ivec3(0,0,1),L).xyz,j=edge(V,c+ivec3(0,0,1),L).xyz; vec3 k=vec3((e.z-d.z)-(j.y-i.y),(j.x-i.x)-(b.z-a.z),(b.y-a.y)-(e.x-d.x))/(2.*cell); o=vec4(k,length(k)); }`),
 push:pass(head+`#define W(a,b,d) edge(C,c+ivec3(a,b,d),L).w
 void main(){ CELL vec3 v=edge(V,c,L).xyz; vec4 s=edge(S,c,L); vec3 k=edge(C,c,L).xyz, g2=vec3(W(1,0,0)-W(-1,0,0),W(0,1,0)-W(0,-1,0),W(0,0,1)-W(0,0,-1)); g2/=length(g2)+1e-3; float any_=min(1.,s.x*1.5+s.y+s.z);
   vec3 q=f*cell-BOX+vec3(0,UP,0), p=own(q,L), z=X[L]+q; float d=dist(p,L).x;
   v+=dt*cross(g2,k)*cell*mix(6.,3.,w.x)*any_;                                              // keeps small swirls alive
   v+=dt*(textureLod(noise,z*2.7+vec3(0,-t*.45,t*.13),0.).rgb-.5)*(s.x*17.*energy+s.y*5.+s.z*2.6);   // gusts
   v.y+=dt*(s.x*9.5*energy+s.y*1.1+s.z*(w.x*mix(.42,-.62,sink)+w.y*.2));
   v-=dt*w.x*more[L].x*vec3(q.x,q.y*.4,q.z)*(more[L].x>0.?55.:22.)*min(1.,s.z*4.+.15);      // blue: drawn into the paw, or blown out of it                                    // heat rises
   float in_=smoothstep(cell,-cell,d); v=mix(v,vel[L]*.85+vec3(0,.35*w.z*energy+.05,0),in_*(1.-exp(-dt*14.)));   // the paw stirs the air
   float m=length(v); o=vec4(v*min(1.,3.2/max(m,1e-4)),0); }`),
 div:pass(head+`void main(){ CELL float a=cel(V,c+ivec3(1,0,0),L).x-cel(V,c-ivec3(1,0,0),L).x+cel(V,c+ivec3(0,1,0),L).y-cel(V,c-ivec3(0,1,0),L).y+cel(V,c+ivec3(0,0,1),L).z-cel(V,c-ivec3(0,0,1),L).z; o=vec4(edge(P,c,L).x*.8,a*.5,0,0); }`),
 jac:pass(head+`void main(){ CELL vec2 m=edge(P,c,L).xy; float a=cel(P,c+ivec3(1,0,0),L).x+cel(P,c-ivec3(1,0,0),L).x+cel(P,c+ivec3(0,1,0),L).x+cel(P,c-ivec3(0,1,0),L).x+cel(P,c+ivec3(0,0,1),L).x+cel(P,c-ivec3(0,0,1),L).x; o=vec4((a-m.y)/6.,m.y,0,0); }`),
 grad:pass(head+`void main(){ CELL vec3 v=edge(V,c,L).xyz; o=vec4(v-.5*vec3(cel(P,c+ivec3(1,0,0),L).x-cel(P,c-ivec3(1,0,0),L).x,cel(P,c+ivec3(0,1,0),L).x-cel(P,c-ivec3(0,1,0),L).x,cel(P,c+ivec3(0,0,1),L).x-cel(P,c-ivec3(0,0,1),L).x),0); }`)};
const rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false,...o});
let G=null; const QUAL={low:{n:[28,42,28],it:7,steps:36,px:1.25,vol:.46},mid:{n:[36,54,36],it:9,steps:48,px:1.75,vol:.46},high:{n:[52,78,52],it:16,steps:80,px:2,vol:.66}};
function grid(){ if(G) for(const p of [G.v,G.s,G.p,[G.c]]) p.forEach(x=>x.dispose()); const n=QUAL[S.qual].n, A=()=>rt(n[0]*n[2],n[1]*6); G={v:[A(),A()],s:[A(),A()],p:[A(),A()],c:A()}; U.N.value.set(...n); U.cell.value=BOX.x*2/n[0]; rd.setClearColor(0,0); for(const x of [...G.v,...G.s,...G.p,G.c]){ rd.setRenderTarget(x); rd.clear(); } bind(); }
const bind=()=>{ U.V.value=G.v[0].texture; U.S.value=G.s[0].texture; U.P.value=G.p[0].texture; U.C.value=G.c.texture; };
const go=(m,k)=>{ run(M[m],G[k][1]); G[k].reverse(); bind(); };
let owed=0; function simulate(){ go('advS','s'); go('advV','v'); run(M.curl,G.c); go('push','v'); go('div','p'); for(let i=0;i<QUAL[S.qual].it;i++) go('jac','p'); go('grad','v'); }

/* ---------- drawing the flames, smoke and mist ---------- */
const cube=new T.BoxGeometry(BOX.x*2,BOX.y*2,BOX.z*2), volScene=new T.Scene(), far={value:null}, res={value:new T.Vector2()}, steps={value:56}, frame={value:0};
const VOL=COMMON+`uniform int L; uniform float steps,frame,amb; uniform vec2 res; uniform sampler2D far; in vec3 W; out vec4 o;
vec3 hot(float x){ x=clamp(x,0.,1.25); return x<.45?mix(vec3(.10,.004,.0),vec3(.95,.055,.004),smoothstep(.05,.45,x)):x<.8?mix(vec3(.95,.055,.004),vec3(1.9,.46,.045),(x-.45)/.35):mix(vec3(1.9,.46,.045),vec3(3.1,1.45,.36),min(1.,(x-.8)/.35)); }
float sq(float x){ return x*x; }
void main(){ vec3 rd=normalize(W-cameraPosition), c=X[L]+vec3(0,UP,0), iv=1./rd, a=(c-BOX-cameraPosition)*iv, b=(c+BOX-cameraPosition)*iv, lo=min(a,b), hi=max(a,b); float t0=max(max(lo.x,max(lo.y,lo.z)),.02), t1=min(min(hi.x,min(hi.y,hi.z)),texture(far,gl_FragCoord.xy/res).x); if(t1<=t0) discard;
  float up0=life[L].x, burn=life[L].y, vis=life[L].z, flick=life[L].w, fire=w.z, tmin=1e9, dmin=1e9, hmin=9.;
  // find the paw along this line of sight first, so smoke in front of it can be thinned out
  if(fire>.01) for(int i=0;i<12;i++){ float s=mix(t0,t1,(float(i)+.5)/12.); vec3 q=cameraPosition+rd*s-X[L]; vec3 pp=own(q,L); float d=dist(pp,L).x; if(d<dmin){ dmin=d; tmin=s; hmin=up(pp,L); } }
  float cover=smoothstep(.06,.0,dmin)*.92*(1.-smoothstep(.75,1.35,hmin));
  float s=t0, big=(t1-t0)/(steps*.55), j=fract(52.9829189*fract(dot(gl_FragCoord.xy+frame*5.588,vec2(.06711056,.00583715)))); s+=big*j*.5; vec3 col=vec3(0); float tr=1.;
  for(float i=0.;i<steps;i++){ if(s>t1||tr<.03) break; vec3 q=cameraPosition+rd*s-X[L], p=own(q,L); vec2 dd=dist(p,L); float d=dd.x, h=up(p,L), st=clamp(abs(d)*.7,.0045,big); if(d>.04) st=big; st=min(st,t1-s+.001);
    vec3 air=q+drift[L]-vec3(0,UP,0)+BOX; if(d>.05){ vec4 z=at(S,air/cell,L); if(z.x+z.y+z.z<.012){ s+=big; continue; } }
    vec3 fine=(textureLod(noise,(X[L]+q)*5.5-vec3(0,t*1.5,0),0.).rgb-.5)*.05*smoothstep(.7,1.5,h); vec4 S_=at(S,(air+fine)/cell,L); vec3 e=vec3(0), wall=1.-abs(q-vec3(0,UP,0))/BOX; float ext=0.; S_*=smoothstep(0.,.3,min(wall.x,wall.z))*(q.y>UP?smoothstep(0.,.6,wall.y):1.);
    vec3 np=p*7.-vec3(0,t*2.5*mix(.8,1.2,energy*.5),0); float n=textureLod(noise,np+.13*float(L),0.).a, m=textureLod(noise,np*2.1+vec3(.3,-t*1.1,.1)+(n-.5)*.35,0.).a, r=n*2.-1., sheet=pow(1.-abs(m*2.-1.),4.);
    if(fire>.01){
      vec3 uu=clamp(p/H[L/2]*.5+.5,.01,.99); float gap=smoothstep(-.03,.15,(textureLod(crease,vec3(uu.xy,(uu.z+float(L/2))/3.),0.).x-.5)*2.);
      vec3 tp=vec3(p.x*11.,p.y*4.2-t*2.3,p.z*11.); float big_=textureLod(noise,tp+.31*float(L)+(n-.5)*.22,0.).a, tongue=smoothstep(.36,.66,big_);      // tall licks climbing the paw
      float g=d+r*(mix(.002,.024,wild)+.012*smoothstep(.7,1.6,h))+(.5-big_)*(.012+.03*wild)*smoothstep(.35,1.4,h), skin=exp(-sq((g+.0025)/.0036)), in_=smoothstep(.0,-.02,g), pad=smoothstep(.010,-.004,dd.y)*smoothstep(.006,-.002,d); st=min(st,max(abs(g)*.6,.0032));
      float heat=mix(.84,.36,smoothstep(0.,1.,h))+r*.10+.16*(tongue-.5)+.22*pad-.10*in_-.5*gap;
      float crk=textureLod(noise,p*13.+vec3(0,t*.03,.4),0.).a, ember=pow(1.-abs(crk*2.-1.),3.)*(.7+.3*sin(t*1.6+float(L)*1.3+p.y*20.)); heat=mix(heat,.03+.62*ember+.22*pad-.2*gap-.12*smoothstep(.5,1.2,h),coal); float amt=skin*(.10+.55*tongue+1.5*sheet*(.35+tongue))+in_*(.015+.10*sheet)+pad*.42; amt=mix(amt,skin*(.10+.95*ember)+pad*.25*ember,coal); amt*=1.-.88*gap; amt*=smoothstep(1.95,.95,h+r*.55);
      float on=1.-smoothstep(up0-.07,up0,h+r*.1), lip=exp(-sq((h-up0+.05)/.07))*step(up0,1.9); amt*=on*(1.+2.2*lip); heat+=lip*.3;
      amt*=smoothstep(burn*1.5-.5,burn*1.5,n+.02)*(1.-smoothstep(.75,1.,burn)); heat-=burn*.45;
      float near=smoothstep(.045,.012,d)*(1.-smoothstep(.8,1.2,h)), T_=S_.x*(1.+(m-.5)*1.1)+r*.07, loose=smoothstep(.16,.42,T_)*(.16+1.1*sheet)*(1.-.93*near);
      e+=fire*(hot(heat)*amt*27.+hot(mix(.26,.72,smoothstep(.2,1.,T_)))*loose*17.)*flick; ext+=fire*(amt*5.+loose*1.5);
      float k=S_.y*2.6*smoothstep(.12,.85,n*.75+S_.y*.5)*(1.-cover*smoothstep(tmin+.04,tmin-.03,s)); e+=fire*k*(vec3(.95,.2,.035)*exp(-max(h-1.,0.)*.95)*.8*(1.-burn*.8)*vis+vec3(.75,.85,1.)*amb); ext+=fire*k*13.; }
    if(w.x>.01){ float k=S_.z*(.25+1.6*sheet)*smoothstep(.02,.22,S_.z*(.6+n)); float hf=smoothstep(more[L].y,more[L].y-.35,h+r*.2); vec3 em=mix(vec3(1.7,.42,.05),vec3(.85,.07,.008),clamp(h,0.,1.)), c1=mix(mix(vec3(.13,.62,1.),vec3(.46,.24,1.),clamp(h*.42-.1+r*.3,0.,1.)),em,hf); e+=w.x*(c1*k*7.*energy+mix(vec3(.08,.45,.9),em*.8,hf)*exp(-max(d,0.)/.012)*vis*(.5+n)*.75*smoothstep(1.9,.8,h))*flick; ext+=w.x*k*.8; }
    if(w.y>.01){ vec3 c2=mix(vec3(1.,.51,.13),vec3(1.,.2,.02),smoothstep(more[L].y,more[L].y-.35,h+r*.2)); float a2=exp(-max(d,0.)/.017), k=S_.z*(.4+sheet); e+=w.y*(c2*a2*vis*(.55+.5*n)*energy*smoothstep(2.1,.7,h)+vec3(1.,.8,.45)*k*1.6)*flick; ext+=w.y*a2*.6; }
    float al=1.-exp(-ext*st); col+=tr*e*st*(ext>0.?al/max(ext*st,1e-4):1.); tr*=1.-al; s+=st; }
  o=vec4(col,1.-tr); }`;
const boxes=limbs.map(l=>{ const m=new T.Mesh(cube,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...U,L:{value:l.i},far,res,steps,frame},vertexShader:'out vec3 W; void main(){ vec4 p=modelMatrix*vec4(position,1.); W=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:VOL,side:T.BackSide,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor})); m.frustumCulled=false; volScene.add(m); return m; });
const farMat=new T.ShaderMaterial({vertexShader:'#include <skinning_pars_vertex>\nvarying vec3 v; void main(){ vec3 transformed=position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\nvec4 p=modelViewMatrix*vec4(transformed,1.); v=p.xyz; gl_Position=projectionMatrix*p; }',fragmentShader:'varying vec3 v; void main(){ gl_FragColor=vec4(length(v),0.,0.,1.); }',side:T.DoubleSide});

/* ---------- the see-through skins of the blue and gold looks ---------- */
const skins=limbs.map(l=>{ const g=geo(l.d); if(l.sx<0){ const p=g.attributes.position.array, i=g.index.array; for(let k=0;k<p.length;k+=3) p[k]*=-1; for(let k=0;k<i.length;k+=3){ const a=i[k]; i[k]=i[k+1]; i[k+1]=a; } g.computeVertexNormals(); }
  const m=new T.Mesh(g,new T.ShaderMaterial({glslVersion:T.GLSL3,uniforms:{...U,L:{value:l.i}},vertexShader:`precision highp sampler3D; uniform vec3 X[6],lag[6]; uniform mat3 R[6]; uniform vec2 bw[3]; uniform vec4 life[6]; uniform float t,wild; uniform sampler3D noise; uniform int L; out vec3 vN,vP,vW; out float h;
   void main(){ int k=L/2; vec3 p=position; h=(p.y-bw[k].x)/(bw[k].y-bw[k].x); float top=smoothstep(.9,2.,h); p.xz+=(textureLod(noise,vec3(float(L)*.37,p.y*1.6-t*.22,t*.05),0.).rb-.5)*.09*top; float wob=textureLod(noise,p*3.2-vec3(0,t*.35,float(L)*.3),0.).a*1.6+textureLod(noise,p*7.-vec3(0,t*.7,0),0.).a*.6-1.1; p+=normal*wob*wild*.034*smoothstep(-.4,.9,h); vP=position; vec3 q=R[L]*p; float u=clamp(h,0.,3.); q+=lag[L]*u*u*.5; q+=X[L]; vW=q; vN=R[L]*normal; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
   fragmentShader:`precision highp sampler3D; uniform vec4 life[6],more[6]; uniform vec3 w; uniform float t,energy; uniform sampler3D noise; uniform int L; in vec3 vN,vP,vW; in float h; out vec4 o;
   void main(){ vec3 e=normalize(cameraPosition-vW), n=normalize(vN); float f=1.-abs(dot(n,e)), rim=pow(f,2.4), a=textureLod(noise,vP*5.-vec3(0,t*.32,0),0.).a, b=textureLod(noise,vP*9.-vec3(0,t*.5,t*.1)+a*.4,0.).a, vein=pow(1.-abs(b*2.-1.),6.), end=1.-smoothstep(1.,2.05,h+(a-.5)*.5), sh=pow(max(dot(reflect(-e,n),normalize(vec3(-.3,.9,.4))),0.),30.);
     vec3 blue=mix(vec3(.10,.55,.95),vec3(.42,.26,1.),smoothstep(.7,1.6,h+(a-.5)*.7)), g=vec3(1.,.55,.15), c=vec3(0), em=mix(vec3(1.6,.42,.05),vec3(.9,.07,.01),clamp(h,0.,1.)); float al=0., hf=smoothstep(more[L].y,more[L].y-.35,h+(a-.5)*.45), come=smoothstep(a-.05,a+.22,life[L].z*1.3-.05); blue=mix(blue,em,hf); g=mix(g,em,hf);
     c+=w.x*(blue*(.10+1.35*rim+.38*vein*(.4+f))+vec3(.7,.95,1.)*sh*.5)*energy; al+=w.x*(.14+.42*rim);
     c+=w.y*(g*(.13+.20*(1.-f)*(1.-f)+.85*rim+.30*vein)+vec3(1.,.82,.45)*(rim*.35+sh*.35))*energy; al+=w.y*(.32+.4*rim);
     float v=come*life[L].w*end; o=vec4(c*v*(1.+1.5*come*(1.-come)*4.*step(life[L].z,.98)),min(1.,al*come*end)); }`,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}));
  m.frustumCulled=false; m.renderOrder=2; scene.add(m); return m; });

/* ---------- embers and sparks ---------- */
const DOTS=620, dots=Array.from({length:DOTS},()=>({p:new T.Vector3(0,-9,0),v:new T.Vector3(),life:0,len:1,s:1,kind:0,l:null,a:0,r:0})), dg=new T.BufferGeometry(); dg.setAttribute('position',new T.BufferAttribute(new Float32Array(DOTS*3),3)); dg.setAttribute('look',new T.BufferAttribute(new Float32Array(DOTS*4),4));
const dotM=new T.Points(dg,new T.ShaderMaterial({uniforms:{px:{value:1}},vertexShader:'attribute vec4 look; uniform float px; varying vec4 c; void main(){ c=look; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float s=length(look.rgb)>0.?look.a*px/-p.z:0.; gl_PointSize=max(s,1.5); c.a=s<1.5?s/1.5:1.; }',fragmentShader:'varying vec4 c; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=exp(-r*r*5.)-.0067; if(a<=0.) discard; gl_FragColor=vec4(c.rgb*a*c.a,0.); }',transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor})); dotM.frustumCulled=false; dotM.renderOrder=3; scene.add(dotM);
let nextDot=0; let seed=7; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; };
function spawn(l,kind){ const d=dots[nextDot++%DOTS], k=l.k; d.kind=kind; d.l=l; d.life=0; d.s=.4+rnd()*rnd()*1.1; d.a=rnd()*6.283;
  if(kind===0){ d.len=.5+rnd()*.9; d.p.copy(l.x); d.p.x+=(rnd()-.5)*.09; d.p.z+=(rnd()-.5)*.1; d.p.y+=mix(BOT[k],WRIST[k],.3+rnd()*.9); d.v.set((rnd()-.5)*.25,.5+rnd()*.7,(rnd()-.5)*.25).addScaledVector(l.v,.5); }
  else if(kind===2){ d.len=.25+rnd()*.3; d.p.copy(l.x); d.p.x+=(rnd()-.5)*.1; d.p.z+=(rnd()-.5)*.12; d.p.y+=BOT[k]; const a=rnd()*6.283; d.v.set(Math.cos(a)*.5,.15+rnd()*.7,Math.sin(a)*.5); }   // the strike that lights the fire
  else if(kind>=3){ const P=skins[l.i].geometry.attributes.position.array, i=Math.floor(rnd()*P.length/3)*3; d.to=new T.Vector3(P[i],P[i+1],P[i+2]); const a=rnd()*6.283, z=rnd()*1.7-.7, q=Math.sqrt(Math.max(0,1-z*z)), f=.22+rnd()*.38; d.from=new T.Vector3(Math.cos(a)*q,z,Math.sin(a)*q).multiplyScalar(f).add(d.to); d.len=.55+rnd()*.6; d.w=rnd()<.5?-1:1; }      // 3 flies in and joins the paw, 4 flies off it
  else { d.len=2+rnd()*2.5; d.r=.07+rnd()*.09; d.y=mix(BOT[k],WRIST[k]+.1,rnd()); d.w=(.4+rnd()*.7)*(rnd()<.5?-1:1); } }
const l0=d=>d.l.x;
function moveDots(dt){ const fire=U.w.value.z, gold=U.w.value.y, e=val('energy'); for(const l of limbs){ const live=l.ig>=1?1-l.bo:0; if(rnd()<dt*fire*live*7*e*(1+l.v.length()*2)) spawn(l,0); for(let k=0;k<3;k++) if(rnd()<dt*gold*l.a*5*e*feel.sparks/3) spawn(l,1); const here=on(); if(gold>.25&&l.wait<=0&&(here?l.a<.8:l.a>.12)) for(let k=0;k<4;k++) if(rnd()<dt*20) spawn(l,here?3:4); if(l.strike>0){ l.strike-=dt; for(let k=0;k<3;k++) if(rnd()<dt*60) spawn(l,2); } }
  const P=dg.attributes.position.array, C=dg.attributes.look.array; dots.forEach((d,i)=>{ d.life+=dt; const u=d.life/d.len, o=i*4; if(u>=1||!d.l){ C[o]=C[o+1]=C[o+2]=C[o+3]=0; return; }
    if(d.kind>=3){ const f=d.kind===3?1-(1-u)**2:1-u*u, s=Math.sin(f*Math.PI)*.10*d.w; v3.lerpVectors(d.from,d.to,d.kind===3?u*u*(3-2*u):f); d.p.copy(l0(d)).add(v3); d.p.x+=s*Math.cos(d.a+u*4); d.p.z+=s*Math.sin(d.a+u*4); const b=(d.kind===3?.35+.9*u*u:1.1*(1-u))*Math.min(1,u*8)*gold; C[o]=4.4*b; C[o+1]=2.5*b; C[o+2]=.7*b; C[o+3]=.007+d.s*.009; }
    else if(d.kind===1){ d.a+=d.w*dt; d.y+=dt*.035; const l=d.l, q=1+.25*Math.sin(d.a*2.3+i); d.p.set(l.x.x+Math.cos(d.a)*d.r*q,l.x.y+d.y,l.x.z+Math.sin(d.a)*d.r*q); const b=Math.sin(u*Math.PI)*(.65+.35*Math.sin(d.life*5+i))*d.l.a*gold; C[o]=3.4*b; C[o+1]=2*b; C[o+2]=.55*b; C[o+3]=d.s*.016; }
    else { d.a+=dt*7; d.v.x+=Math.sin(d.a+i)*dt*1.6; d.v.z+=Math.cos(d.a*.8+i*2)*dt*1.6; d.v.multiplyScalar(Math.exp(-dt*(d.kind?3.5:1.1))); if(d.kind) d.v.y-=dt*1.4; d.p.addScaledVector(d.v,dt); const b=(1-u)**1.4*(d.kind?1:fire); C[o]=(d.kind?7:4.5)*b; C[o+1]=mix(d.kind?3.4:1.6,.25,u)*b; C[o+2]=.25*b*(1-u); C[o+3]=d.s*(d.kind?.012:.0095); }
    P[i*3]=d.p.x; P[i*3+1]=d.p.y; P[i*3+2]=d.p.z; }); dg.attributes.position.needsUpdate=dg.attributes.look.needsUpdate=true; }

/* ---------- light from each paw ---------- */
const lamps=limbs.map(()=>{ const p=new T.PointLight(0xffffff,0,2.4,2); scene.add(p); return p; }), COL={x:new T.Color(.16,.6,1),y:new T.Color(1,.54,.17),z:new T.Color(1,.27,.045)};
function shine(){ const w=U.w.value, k=val('light'), e=val('energy'); limbs.forEach((l,i)=>{ const p=lamps[i], live=Math.min(1,l.ig)*(1-l.bo), a=w.x*l.a*(l.k?.2:.11),b=w.y*l.a*(l.k?.24:.12),c=w.z*live*(l.k?.33:.18), s=(a+b+c)||1e-6; p.color.setRGB((COL.x.r*a+COL.y.r*b+COL.z.r*c)/s,(COL.x.g*a+COL.y.g*b+COL.z.g*c)/s,(COL.x.b*a+COL.y.b*b+COL.z.b*c)/s,T.LinearSRGBColorSpace); p.intensity=(s<1e-5?0:s)*k*e*l.fl; p.position.copy(l.x); p.position.y+=.05+.05*w.z; });
  const f=glide; if(f>.002) spine.forEach((q,i)=>{ const p=lamps[i], b=Math.pow(.5+.5*Math.cos(6.2832*((Math.max(0,1.75-q.p.y)*.75*smooth(-.45,-.02,q.p.z)-q.p.z*1.05)*1.05-inner.run.value)),2); p.color.copy(inner.tint.value); p.intensity=mix(p.intensity,(.03+.16*b)*k*e/(w.z>.5?1.8:1),f); p.position.lerp(q.x,f); });
  const r=val('room'), seen=(S.fog?smooth(0,.15,r):smooth(-.04,.32,r))*(r>.005?1:0); for(const s of skin) s.seen.value=s.name==='Eyes'?Math.max(.35,seen):seen; sky.intensity=.12+r*1.7; moon.intensity=.25+r*1.6; front.intensity=r*1.5; U.amb.value=.11+r*.25; }

/* ---------- moving the paws ---------- */
let clock=0, moveT=0; const v3=new T.Vector3(), want=new T.Vector3(), eul=new T.Euler(), m4=new T.Matrix4();
const keys=(u,K)=>{ for(let i=1;i<K.length;i++) if(u<=K[i][0]){ const a=K[i-1], b=K[i], f=smooth(a[0],b[0],u); return [1,2,3].map(j=>mix(a[j],b[j],f)); } return K.at(-1).slice(1); };
const SWIPE=[[0,0,0,0],[.22,.10,.17,-.12],[.32,.12,.19,-.13],[.44,-.24,-.09,.34],[.56,-.27,-.12,.30],[.86,0,0,0],[1,0,0,0]];   // out and back, slash across, recover
function target(l,out){ const s=clock+l.ph; out.copy(l.home); if(l.grab){ out.copy(l.grab); return; } out.x+=Math.sin(s*.9)*.012; out.y+=Math.sin(s*1.25)*.016; out.z+=Math.cos(s*.75)*.012;
  if(S.move==='swipe'){ if(l.k===0){ const u=((moveT/2.3+(l.i?.5:0))%1+1)%1, k=keys(u,SWIPE); out.x+=k[0]*l.sx; out.y+=k[1]; out.z+=k[2]; } }
  else if(S.move==='run'){ if(l.k===0){ const a=moveT*7.5+(l.i?Math.PI:0); out.z+=.08+Math.sin(a)*.13; out.y+=.05-Math.cos(a)*.05; } else { const a=moveT*7.5+((l.i===2||l.i===5)?0:Math.PI)+(l.k===2?-.5:0); out.z+=Math.cos(a)*.17; out.y=FLOOR-BOT[l.k]+.004+Math.max(0,-Math.sin(a))*.15; } } }
function moveLimbs(dt){ for(const l of limbs){ target(l,want); if(!l.grab){ want.y+=-.022*feel.low+.035*feel.bounce*Math.abs(Math.sin(clock*4.2+(l.i%2)*.5)); if(feel.shake>.01){ want.x+=.006*feel.shake*Math.sin(clock*47+l.ph*5); want.y+=.005*feel.shake*Math.sin(clock*53+l.ph*3); } } const n=Math.max(1,Math.ceil(dt/.008)), h=dt/n; for(let i=0;i<n;i++){ v3.subVectors(want,l.x).multiplyScalar(260).addScaledVector(l.v,-21); l.v.addScaledVector(v3,h); l.x.addScaledVector(l.v,h);
      v3.copy(l.v).multiplyScalar(-.075).clampLength(0,.11).sub(l.lag).multiplyScalar(150).addScaledVector(l.lv,-8); l.lv.addScaledVector(v3,h); l.lag.addScaledVector(l.lv,h); }
    l.x.y=Math.max(l.x.y,FLOOR-BOT[l.k]+.01); const g=1-Math.exp(-dt*12); l.tilt.x+=(clamp(l.v.z*.32,-.7,.7)-l.tilt.x)*g; l.tilt.y+=(clamp(-l.v.x*.32,-.6,.6)-l.tilt.y)*g; eul.set(l.tilt.x,0,l.tilt.y); l.R.setFromMatrix4(m4.makeRotationFromEuler(eul));
    U.drift.value[l.i].subVectors(l.x,l.was); } }
/* ---------- appear, vanish, and changing look ----------
   ig: how far up the fire has climbed (0 pads, 1 wrist, 2.4 all of it). bo: burning out. a: how much of the blue or gold paw has come together.
   turn: a change of look under way. To fire: a heat climbs the old paw from the pads, then it catches. From fire: it burns out to smoke first. */
const on=()=>S.on&&S.move!=='slither'; let turn=null, shown=S.look, glide=0;
function renew(){ limbs.forEach((l,i)=>{ l.wait=[.25,.38,0,.12,.5,.62][i]; if(l.bo>0||l.ig===0){ l.ig=0; l.bo=0; l.lit=false; } if(l.a<.05) l.lit=false; }); }
function show(v){ S.on=v; mark(); if(v) renew(); else limbs.forEach((l,i)=>l.wait=[.12,.19,0,.06,.25,.31][i]); }
const catchFire=()=>limbs.forEach((l,i)=>{ l.ig=0; l.bo=0; l.lit=false; l.wait=i*.06; });
function changeLook(dt){ if(S.look!==shown&&!turn){ const to=S.look, from=shown; if(!on()||from!=='fire'&&to!=='fire'){ shown=to; if(to==='fire') catchFire(); else if(from==='fire') limbs.forEach(l=>{ if(!on()) l.a=0; }); } else turn={to,from,t:0}; }
  if(!turn) return; turn.t+=dt; if(turn.to==='fire'){ if(turn.t>1.15&&shown!=='fire'){ shown='fire'; catchFire(); } if(turn.t>2.3) turn=null; } else if(turn.t>.8&&shown==='fire'){ shown=turn.to; limbs.forEach((l,i)=>{ l.a=0; l.lit=false; l.wait=i*.07; }); } else if(turn.t>1.9) turn=null; }
function lives(dt){ const w=U.w.value, here=on(), cooling=turn&&turn.to!=='fire'; for(const l of limbs){ if((l.wait-=dt)<=0){ if(here){ if(!l.lit){ l.lit=true; l.strike=w.z>.3||shown==='fire'?.4:0; l.hold=l.strike?.28:0; } if((l.hold-=dt)<=0) l.ig=Math.min(2.4,l.ig+dt*(.55+l.ig*1.1)); else l.ig=.06; l.a=Math.min(1,l.a+dt*.62); } else { l.a=Math.max(0,l.a-dt*.85); if(l.ig>0) l.bo=Math.min(1,l.bo+dt*.85); } }
    if(cooling&&w.z>.02&&shown==='fire'||cooling&&l.bo>0) l.bo=Math.min(1,l.bo+dt*1.05);
    const s=clock+l.ph*9, f=Math.sin(s*11)*.4+Math.sin(s*17.3+1)*.35+Math.sin(s*29.1+2)*.25; l.fl=w.x*(1+.14*Math.sin(clock*1.6+l.ph))+w.y+w.z*(1+.2*f)*(1-.25*feel.coal); const g=smooth(.38,1,l.a)*w.x+smooth(.1,1,l.a)*w.y+w.z*Math.min(1,l.a*2);
    U.life.value[l.i].set(l.ig,l.bo,g,l.fl); const mid=l.wait<=0?(here?smooth(1,.55,l.a):l.a>0?-smooth(0,.5,l.a):0):0; U.more.value[l.i].set(mid,turn?.to==='fire'?turn.t*1.25-.35+(l.i%3)*.04:-1,0,0); } }

/* ---------- paw prints ---------- */
const PR=44, pg=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(.30,.30).rotateX(-Math.PI/2)), prints=Array.from({length:PR},()=>({x:0,z:0,age:9,kind:new T.Vector3(),s:1})), pa=new T.InstancedBufferAttribute(new Float32Array(PR*4),4), pk=new T.InstancedBufferAttribute(new Float32Array(PR*3),3); pg.instanceCount=PR; pg.setAttribute('at',pa); pg.setAttribute('kind',pk); let nextPrint=0;
const printM=new T.Mesh(pg,new T.ShaderMaterial({uniforms:{noise:U.noise,t:U.t,far:{value:new T.Vector2(3,7)}},glslVersion:T.GLSL3,vertexShader:'in vec4 at; in vec3 kind; out vec4 A; out vec3 K,W; out vec2 q; void main(){ A=at; K=kind; q=vec2(position.x*sign(at.w),position.z)/.15; W=position*vec3(abs(at.w),1.,abs(at.w))+vec3(at.x,'+(FLOOR+.003).toFixed(4)+',at.y); gl_Position=at.z>=1.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(W,1.); }',
  fragmentShader:`precision highp sampler3D; uniform sampler3D noise; uniform float t; uniform vec2 far; in vec4 A; in vec3 K,W; in vec2 q; out vec4 o;
  float el(vec2 p,vec2 c,vec2 r,float a){ p-=c; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; return (length(p/r)-1.)*min(r.x,r.y); }
  void main(){ vec2 p=vec2(q.x,q.y); float d=min(el(p,vec2(0.,-.16),vec2(.36,.27),0.),min(el(p,vec2(-.38,.20),vec2(.13,.18),-.35),min(el(p,vec2(-.14,.42),vec2(.135,.19),-.1),min(el(p,vec2(.14,.42),vec2(.135,.19),.1),el(p,vec2(.38,.20),vec2(.13,.18),.35)))));
    float n=texture(noise,vec3(W.xz*5.,.3)).a, m=texture(noise,vec3(W.xz*14.,t*.12)).a, u=A.z, in_=smoothstep(.02,-.03,d+(m-.5)*.10*K.z), rim=exp(-d*d*700.), halo=exp(-max(d,0.)*7.), fade=pow(1.-u,1.6)*smoothstep(0.,.03,u+.012);
    vec3 fire=mix(vec3(.55,.03,.002),vec3(3.,.95,.12),smoothstep(.35,.8,m+.35-u*1.3))*in_*(.25+1.5*smoothstep(.42,.72,m))*step(u*.75,n+.15)+vec3(.35,.05,.005)*halo*.35;
    float frost=pow(1.-abs(texture(noise,vec3(W.xz*22.,.7)).a*2.-1.),5.); vec3 ice=vec3(.16,.62,1.)*(in_*(.28+.9*frost)+rim*.9+halo*(.12+.5*frost)*.5); vec3 gold=vec3(1.,.56,.16)*(in_*.75+halo*.35)+vec3(1.,.85,.5)*rim*.35;
    vec3 c=(fire*K.z+ice*K.x+gold*K.y)*fade*(1.-smoothstep(far.x,far.y,distance(W,cameraPosition))); o=vec4(c*smoothstep(1.,.8,max(abs(q.x),abs(q.y))),0.); }`,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor})); printM.frustumCulled=false; printM.renderOrder=1; scene.add(printM);
let pace=0;
function stamp(dt){ const w=U.w.value, last=val('prints')*3.6, run=S.move==='run'&&!turn; pace+=((run?.80*val('speed')/Math.max(.1,val('speed')):0)-pace)*(1-Math.exp(-dt*6)); for(const l of limbs){ const y=l.x.y-(FLOOR-BOT[l.k]), there=on()&&(w.z>.5?l.ig>.9&&l.bo<.1:l.a>.7); if(l.down&&y>.05) l.down=false; else if(!l.down&&y<.02){ l.down=true; if(there&&last>.05){ const p=prints[nextPrint++%PR]; p.x=l.x.x; p.z=l.x.z+(l.k?.035:0); p.age=0; p.kind.copy(w); p.s=l.k===0?-.72*l.sx:l.k===1?l.sx:.9*l.sx; } } }
  prints.forEach((p,i)=>{ p.age+=dt/Math.max(.05,last); p.z-=pace*dt; pa.setXYZW(i,p.x,p.z,p.age,p.s); pk.setXYZ(i,p.kind.x,p.kind.y,p.kind.z); }); pa.needsUpdate=pk.needsUpdate=true; printM.material.uniforms.far.value.set(scene.fog.near,scene.fog.far); }

/* ---------- the light inside her, and her slither ---------- */
let near_=1, slideT=0;
function inside(dt){ const w=U.w.value, c=inner.tint.value, g=1-Math.exp(-dt*2.2), go=S.move==='slither'?1:0; glide=clamp(glide+(go?dt/1.1:-dt/.9),0,1); const f=smooth(0,1,glide); near_+=((on()?1:.4)-near_)*g; slideT+=dt/2.4*f; bend(slideT,f); her.position.y=.012*Math.sin(clock*.8)*(1-f)-.055*f;
  for(const s of spine){ s.x.set(0,0,0); const b=nearBone(s), e=rig.boneMatrices, k=b*16; s.x.set(e[k]*s.p.x+e[k+4]*s.p.y+e[k+8]*s.p.z+e[k+12],e[k+1]*s.p.x+e[k+5]*s.p.y+e[k+9]*s.p.z+e[k+13],e[k+2]*s.p.x+e[k+6]*s.p.y+e[k+10]*s.p.z+e[k+14]); s.x.y=Math.max(.12,s.x.y+her.position.y); }
  const heat=turn?.to==='fire'?smooth(.2,1.2,turn.t):0, cz=Math.min(1,w.z+heat*(1-w.z)); c.setRGB(mix(w.x*.10+w.y,1,cz),mix(w.x*.5+w.y*.55,.2,cz),mix(w.x*1+w.y*.15,.02,cz),T.LinearSRGBColorSpace); const b=val('body'); inner.core.value=b*near_*(1-.75*f)*.85*val('energy')**.5; inner.flow.value=b*f*1.5; inner.run.value=slideT; inner.eye.value=b*feel.eyes*.8; inner.time.value=clock%600; }
function nearBone(s){ if(s.b===undefined){ let best=9; const P=skin[0].g.attributes.position.array, I=skin[0].g.attributes.skinIndex.array, W=skin[0].g.attributes.skinWeight.array; for(let i=0;i<P.length/3;i+=5){ const d=Math.hypot(P[i*3]-s.p.x,P[i*3+1]-s.p.y,P[i*3+2]-s.p.z); if(d<best){ best=d; let k=0; for(let j=1;j<4;j++) if(W[i*4+j]>W[i*4+k]) k=j; s.b=I[i*4+k]; } } } return s.b; }

/* ---------- camera ---------- */
const view={th:.62,ph:.13,r:4,c:new T.Vector3(0,.8,-.5)}, goal={...view,c:view.c.clone()};
function setView(now){ const a=cam.aspect, wide=x=>x/Math.min(1,a*1.02); if(S.view==='all'||S.move==='slither') Object.assign(goal,{th:.66,ph:.12,r:wide(4.4)}), goal.c.set(0,S.move==='slither'?.45:.64,-.5); else { const l=limbs[S.view==='hand'?0:2]; goal.follow=l; Object.assign(goal,{th:S.view==='hand'?.22:.5,ph:S.view==='hand'?.06:.24,r:wide(1.35)}); goal.c.copy(l.home); goal.c.y+=.06; } if(now){ Object.assign(view,{th:goal.th,ph:goal.ph,r:goal.r}); view.c.copy(goal.c); } }
function camera(dt){ const g=1-Math.exp(-dt*9); for(const k of ['th','ph','r']) view[k]+=(goal[k]-view[k])*g; view.c.lerp(goal.c,g); cam.position.set(view.c.x+Math.sin(view.th)*Math.cos(view.ph)*view.r,Math.max(FLOOR+.04,view.c.y+Math.sin(view.ph)*view.r),view.c.z+Math.cos(view.th)*Math.cos(view.ph)*view.r); cam.lookAt(view.c); cam.updateMatrixWorld(); scene.fog.near=S.fog?2.74:Math.max(.5,view.r-1); scene.fog.far=S.fog?6.85:view.r+3; }
{ const cv=$('cv'), F=new Map(); let held=null, pinch=null; const plane=new T.Plane(), ray=new T.Raycaster(), nd=new T.Vector2(), off=new T.Vector3();
  const aim=e=>{ const r=cv.getBoundingClientRect(); nd.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2); ray.setFromCamera(nd,cam); return r; };
  cv.onpointerdown=e=>{ if(F.size>=2) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); $('hint').style.opacity=0; const r=aim(e); F.set(e.pointerId,{x:e.clientX,y:e.clientY});      // a third finger is ignored, so it can't steal a pinch
    if(F.size===2){ if(held){ held.l.grab=null; held=null; } const [a,b]=F.values(); pinch={d:Math.hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}; return; }
    if(!on()) return; let best=null, near=1e9; for(const l of limbs){ v3.copy(l.x); v3.y-=l.k?.07:.05; const z=cam.position.distanceTo(v3); v3.project(cam); const px=Math.hypot((v3.x-nd.x)*r.width/2,(v3.y-nd.y)*r.height/2), size=Math.max(26,.13/z*r.height/(2*Math.tan(cam.fov*Math.PI/360))); if(px<size&&px/size+z*.05<near){ near=px/size+z*.05; best=l; } }
    if(best){ cam.getWorldDirection(v3); plane.setFromNormalAndCoplanarPoint(v3,best.x); const hit=ray.ray.intersectPlane(plane,new T.Vector3()); if(hit){ off.subVectors(best.x,hit); best.grab=best.x.clone(); held={l:best,id:e.pointerId}; } } };
  cv.onpointermove=e=>{ const f=F.get(e.pointerId); if(!f) return; const dx=e.clientX-f.x, dy=e.clientY-f.y; f.x=e.clientX; f.y=e.clientY; const r=aim(e);
    if(held){ if(held.id===e.pointerId){ const hit=ray.ray.intersectPlane(plane,v3); if(hit){ hit.add(off).sub(held.l.home).clampLength(0,.9).add(held.l.home); held.l.grab.copy(hit); } } return; }
    if(F.size===2&&pinch){ const [a,b]=F.values(), d=Math.hypot(a.x-b.x,a.y-b.y), x=(a.x+b.x)/2, y=(a.y+b.y)/2, s=goal.r*2*Math.tan(cam.fov*Math.PI/360)/r.height; goal.r=clamp(goal.r*pinch.d/Math.max(d,1),.5,9); v3.setFromMatrixColumn(cam.matrixWorld,0); goal.c.addScaledVector(v3,-(x-pinch.x)*s); v3.setFromMatrixColumn(cam.matrixWorld,1); goal.c.addScaledVector(v3,(y-pinch.y)*s); goal.c.clamp(new T.Vector3(-1,0,-2),new T.Vector3(1,2,1)); pinch={d,x,y}; }
    else if(F.size===1){ goal.th-=dx*.008; goal.ph=clamp(goal.ph+dy*.006,-.12,1.45); } };
  cv.onpointerup=cv.onpointercancel=e=>{ if(!F.delete(e.pointerId)) return; if(held?.id===e.pointerId){ held.l.grab=null; held=null; } pinch=null; };
  cv.addEventListener('wheel',e=>{ e.preventDefault(); goal.r=clamp(goal.r*Math.exp(e.deltaY*.0012),.5,9); },{passive:false}); for(const t of ['gesturestart','gesturechange']) document.addEventListener(t,e=>e.preventDefault()); }

/* ---------- putting the picture together ---------- */
let B=null, drs=1; const tex={value:null}, volT={value:null}, blur={value:null}, px={value:new T.Vector2()}, glow={value:1}, FS=`precision highp float; uniform sampler2D tex,volT,blur; uniform highp sampler3D noise; uniform vec4 hotS[6]; uniform float t; uniform vec2 px,res; uniform float glow,frame; out vec4 o;\n`, hotS={value:limbs.map(()=>new T.Vector4())}, fu={tex,volT,blur,px,res,glow,frame,hotS};
const join=pass(FS+'void main(){ vec2 u=gl_FragCoord.xy*px, off=vec2(0); float asp=px.y/px.x, hz=0.; for(int i=0;i<6;i++){ vec4 q=hotS[i]; if(q.w<=0.) continue; vec2 d=(u-q.xy)*vec2(asp,1.)/q.z; hz+=q.w*exp(-d.x*d.x*2.2-(d.y>0.?d.y*d.y*.55:d.y*d.y*5.)); } if(hz>.02){ vec3 s=vec3(u.x*asp*7.,u.y*7.-t*1.15,t*.35); off=(texture(noise,s).rg-.5+(texture(noise,s*2.3).rg-.5)*.5)*min(hz,1.3)*hotS[0].z*.045; } vec2 k=px*1.1; vec4 v=texture(volT,u)*.36+(texture(volT,u+k)+texture(volT,u-k)+texture(volT,u+vec2(k.x,-k.y))+texture(volT,u+vec2(-k.x,k.y)))*.16; o=vec4(min(texture(tex,u+off).rgb*(1.-v.a)+v.rgb,vec3(40)),1.); }',fu),
 down=pass(FS+'void main(){ vec2 u=gl_FragCoord.xy*px, d=px*.5; o=(texture(tex,u)*4.+texture(tex,u+d)+texture(tex,u-d)+texture(tex,u+vec2(d.x,-d.y))+texture(tex,u+vec2(-d.x,d.y)))/8.; }',fu),
 upM=pass(FS+'void main(){ vec2 u=gl_FragCoord.xy*px, d=px; vec4 s=texture(blur,u)*4.+(texture(blur,u+vec2(d.x,0))+texture(blur,u-vec2(d.x,0))+texture(blur,u+vec2(0,d.y))+texture(blur,u-vec2(0,d.y)))*2.+texture(blur,u+d)+texture(blur,u-d)+texture(blur,u+vec2(d.x,-d.y))+texture(blur,u+vec2(-d.x,d.y)); o=texture(tex,u)*.55+s/16.*.75; }',fu),
 last=pass(FS+`vec3 film(vec3 x){ return clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.); }
 void main(){ vec2 u=gl_FragCoord.xy*px; vec3 c=texture(tex,u).rgb+texture(blur,u).rgb*.11*glow; float l=max(c.r,max(c.g,c.b)); c=mix(c,vec3(l),smoothstep(6.,24.,l)*.2); c*=1.-.35*dot(u-.5,u-.5)*1.6; c=film(c*.95); c=mix(12.92*c,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.; o=vec4(c,1.); }`,fu);
function size(){ const r=$('top').getBoundingClientRect(), Q=QUAL[S.qual], p=TEST?.px||Math.min(devicePixelRatio||1,Q.px), W=Math.max(2,Math.round(r.width*p)), Hh=Math.max(2,Math.round(r.height*p)); if(B&&B.W===W&&B.H===Hh&&B.q===S.qual&&B.drs===drs) return false; if(B) [B.scene,B.hdr,B.far,B.vol,...B.d,...B.u].forEach(x=>x.dispose());
  rd.setPixelRatio(1); rd.setSize(W,Hh,false); cam.aspect=W/Hh; cam.updateProjectionMatrix(); const v=[Math.max(1,Math.round(W*Q.vol*drs)),Math.max(1,Math.round(Hh*Q.vol*drs))], lv=[1,2,3,4,5].map(k=>[Math.max(1,W>>k),Math.max(1,Hh>>k)]);
  B={W,H:Hh,q:S.qual,drs,scene:rt(W,Hh,{depthBuffer:true,samples:4}),hdr:rt(W,Hh),far:rt(...v,{depthBuffer:true,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),vol:rt(...v),d:lv.map(q=>rt(...q)),u:lv.slice(0,-1).map(q=>rt(...q))}; steps.value=Math.round(Q.steps*(.55+.45*drs)); dotM.material.uniforms.px.value=Hh/(2*Math.tan(cam.fov*Math.PI/360)); return true; }
const draw1=(m,to,W,H)=>{ px.value.set(1/W,1/H); run(m,to); };
function draw(){ glow.value=val('glow'); const solid=U.w.value.x+U.w.value.y>.004; skins.forEach(m=>m.visible=solid); rd.setRenderTarget(B.scene); rd.setClearColor(0x05070b,1); rd.clear(); rd.render(scene,cam);
  scene.overrideMaterial=farMat; skins.forEach(m=>m.visible=false); dotM.visible=printM.visible=false; const fog=scene.fog; rd.setRenderTarget(B.far); rd.setClearColor(new T.Color(99,0,0),1); rd.clear(); rd.render(scene,cam); scene.overrideMaterial=null; skins.forEach(m=>m.visible=solid); dotM.visible=printM.visible=true;
  far.value=B.far.texture; res.value.set(B.vol.width,B.vol.height); limbs.forEach((l,i)=>{ boxes[i].position.copy(l.x); boxes[i].position.y+=UP; boxes[i].renderOrder=-cam.position.distanceTo(l.x); }); rd.setRenderTarget(B.vol); rd.setClearColor(0,0); rd.clear(); rd.render(volScene,cam);
  limbs.forEach((l,i)=>{ const live=U.w.value.z*Math.min(1,l.ig)*(1-l.bo)*(1-.5*feel.coal)*Math.min(1.4,val('energy')); v3.copy(l.x); v3.y+=.22; const z=cam.position.distanceTo(v3); v3.project(cam); hotS.value[i].set(v3.x*.5+.5,v3.y*.5+.5,.16/(z*2*Math.tan(cam.fov*Math.PI/360)),live); });
  tex.value=B.scene.texture; volT.value=B.vol.texture; draw1(join,B.hdr,B.W,B.H); let src=B.hdr; for(const q of B.d){ tex.value=src.texture; draw1(down,q,q.width,q.height); src=q; } for(let k=B.u.length-1;k>=0;k--){ tex.value=B.d[k].texture; blur.value=src.texture; draw1(upM,B.u[k],B.u[k].width,B.u[k].height); src=B.u[k]; }
  tex.value=B.hdr.texture; blur.value=src.texture; draw1(last,null,B.W,B.H); }

/* ---------- the clock ---------- */
const AIM={ghost:[1,0,0],gold:[0,1,0],fire:[0,0,1]}; U.w.value.set(...AIM[S.look]); blend=()=>U.w.value.toArray();
function step(real){ const dt=real*val('speed'); clock+=dt; moveT+=dt; U.t.value=clock%480; changeLook(dt); { const to={...CALM,...MOODS[S.mood]}, q=1-Math.exp(-dt*2.4); for(const k in CALM) feel[k]+=(to[k]-feel[k])*q; } const a=AIM[shown], w=U.w.value, g=dt/(turn?.75:1.1); w.x+=clamp(a[0]-w.x,-g,g); w.y+=clamp(a[1]-w.y,-g,g); w.z+=clamp(a[2]-w.z,-g,g);
  U.wild.value=Math.min(1,val('shape')+feel.wild); U.sink.value=feel.sink; U.coal.value=feel.coal; U.energy.value=val('energy'); U.smoke.value=val('smoke'); lives(dt); moveLimbs(dt); inside(dt); stamp(dt); moveDots(dt); owed+=dt; if(owed>=1/31){ U.dt.value=Math.min(owed,1/20); owed=0; for(const l of limbs){ U.shift.value[l.i].subVectors(l.x,l.was).divideScalar(U.cell.value); l.was.copy(l.x); U.drift.value[l.i].set(0,0,0); } simulate(); } frame.value=(frame.value+1)%64; camera(real); shine(); }
let slid=S.move==='slither'; api={show,coat,fog:fogOn,move(){ moveT=0; const v=S.move==='slither'; if(v!==slid){ slid=v; if(v) limbs.forEach((l,i)=>l.wait=i*.05); else if(S.on) renew(); setView(); } },view(){ setView(); },quality(){ drs=1; size(); grid(); }};
setTimeout(()=>$('hint').style.opacity=0,6000); size(); grid(); setView(true); show(true); $('msg').hidden=true;
addEventListener('resize',()=>{ if(size()&&S.view==='all') setView(); }); new ResizeObserver(()=>{ size(); }).observe($('top'));
if(TEST){ window.__fx={S,V,MOODS,step,draw,limbs,view,goal,setView,show,api,mark,rd,U}; return; }
let then=0, busy=0, count=0, sum=0, good=0, low=0; $('cv').addEventListener('webglcontextlost',e=>{ e.preventDefault(); busy=1; $('msg').hidden=false; $('msg').textContent='The graphics were reset. Reload the page to carry on.'; });
rd.setAnimationLoop(now=>{ if(busy||document.hidden){ then=0; return; } const dt=then?Math.min((now-then)/1000,.1):1/60; then=now; size(); step(Math.min(dt,1/30)); draw(); count++; sum+=dt; if(sum>=1){ const f=Math.round(count/sum); $('fps').textContent=f+' fps'; low=f<36?low+1:0; good=f>=48?good+1:0; if(low>=2&&drs>.6){ drs=Math.max(.6,drs-.14); low=0; } if(good>=6&&drs<1){ drs=Math.min(1,drs+.07); good=0; } count=sum=0; } });
}
