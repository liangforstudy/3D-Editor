// Red velvet curtains: tied-back pairs at the windows on the +x wall, and a grand pair with a swagged valance framing the back of the room.
// Every curtain is a sheet of fixed cloth: when it is squeezed into less width its pleats get deeper, so it gathers into the tie and fans out below by itself.
import * as THREE from 'three';
import {ROOM,COLOUR} from './layout.js';
const {PI,sin,cos,min,max,abs,sqrt,hypot}=Math, lerp=(a,b,t)=>a+(b-a)*t, sat=t=>min(1,max(0,t)), ease=(a,b,t)=>{ t=sat((t-a)/(b-a)); return t*t*(3-2*t); }, bell=(t,c,w)=>Math.exp(-(((t-c)/w)**2));
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
// The gold sheet: v .52-.98 is the woven border, .42-.48 plain, .02-.38 the fringe. It repeats along u.
const V={band:[.53,.97],plain:[.45,.45],fringe:[.37,.03]}, BAND=.075;

// Collects one mesh. place(x,y,z) turns a pair's own space (x across, y up, z into the room) into the room's.
class Sheet{ constructor(){ this.p=[]; this.n=[]; this.uv=[]; this.c=[]; this.s=[]; this.i=[]; }
  get count(){ return this.p.length/3; }
  v(m,p,n,u,v,c,s=0){ const e=m.elements; this.p.push(e[0]*p[0]+e[8]*p[2]+e[12],p[1]+e[13],e[2]*p[0]+e[10]*p[2]+e[14]); this.n.push(e[0]*n[0]+e[8]*n[2],n[1],e[2]*n[0]+e[10]*n[2]); this.uv.push(u,v); this.c.push(...(c.length?c:[c,c,c])); this.s.push(e[8]*s,0,e[10]*s); }
  quads(o,cols,rows,flip){ const w=cols+1; for(let j=0;j<rows;j++) for(let i=0;i<cols;i++){ const a=o+j*w+i,b=a+1,c=a+w,d=c+1; flip?this.i.push(a,b,c,b,d,c):this.i.push(a,c,b,b,c,d); } }
  // Any geometry of three's, painted one colour.
  add(m,g,colour=[1,1,1],v=V.plain[0]){ const o=this.count,P=g.attributes.position,N=g.attributes.normal; for(let k=0;k<P.count;k++) this.v(m,[P.getX(k),P.getY(k),P.getZ(k)],[N.getX(k),N.getY(k),N.getZ(k)],.5,v,colour); const I=g.index; for(let k=0;k<(I?I.count:P.count);k++) this.i.push(o+(I?I.getX(k):k)); g.dispose(); }
  geometry(){ const g=new THREE.BufferGeometry(), f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); f('position',this.p,3); f('normal',this.n,3); f('uv',this.uv,2); f('color',this.c,3); f('aSway',this.s,3); g.setIndex(this.i); return g; }
}
// A sheet of cloth. f(i,j) -> {p:[x,y,z], ao, u, v, s}. hem/lead: how many rows/columns at the last row/column carry the gold border; fringe: its length.
function cloth(m,red,gold,cols,rows,f,{hem=0,lead=0,fringe=0,out=.02}={}){
  const w=cols+1,G=[]; for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) G.push(f(i,j));
  const at=(i,j)=>G[min(rows,max(0,j))*w+min(cols,max(0,i))].p, flip=at(cols,rows>>1)[0]<at(0,rows>>1)[0];
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){ const a=at(i-1,j),b=at(i+1,j),c=at(i,j-1),d=at(i,j+1), s=flip?-1:1;
    const x=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],y=[c[0]-d[0],c[1]-d[1],c[2]-d[2]]; let n=[(x[1]*y[2]-x[2]*y[1])*s,(x[2]*y[0]-x[0]*y[2])*s,(x[0]*y[1]-x[1]*y[0])*s]; const l=hypot(...n)||1; G[j*w+i].n=n.map(q=>q/l); }
  const o=red.count; for(const g of G) red.v(m,g.p,g.n,g.u,g.v,g.ao,g.s); red.quads(o,cols,rows,flip);
  const lift=(g,k)=>g.p.map((q,a)=>q+g.n[a]*k), strip=(i0,i1,j0,j1,along)=>{ const o=gold.count; let run=[]; // the border follows the cloth's own points, a hair in front of it
    if(along==='u'){ let r=0; for(let i=i0;i<=i1;i++){ if(i>i0){ const a=at(i-1,j1),b=at(i,j1); r+=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]); } run[i]=r; } } else { let r=0; for(let j=j0;j<=j1;j++){ if(j>j0){ const a=at(i1,j-1),b=at(i1,j); r+=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]); } run[j]=r; } }
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){ const g=G[j*w+i], t=along==='u'?(j-j0)/(j1-j0):(i-i0)/(i1-i0), r=along==='u'?run[i]:run[j]; gold.v(m,lift(g,.004),g.n,r/(BAND*4),lerp(V.band[0],V.band[1],t),.25+.75*g.ao,g.s); }
    gold.quads(o,i1-i0,j1-j0,flip); };
  if(hem) strip(0,cols,rows-hem,rows,'u');
  if(lead) strip(cols-lead,cols,0,rows-hem,'v');
  if(fringe){ const o=gold.count; let r=0; for(let k=0;k<2;k++){ r=0; for(let i=0;i<=cols;i++){ const g=G[rows*w+i]; if(i){ const a=at(i-1,rows),b=g.p; r+=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]); } const q=lift(g,.003+k*out); q[1]=max(.004,q[1]-k*fringe+(1-k)*.006); gold.v(m,q,g.n,r/(BAND*4),V.fringe[k],(.35+.65*g.ao)*(k?.8:1),g.s); } } gold.quads(o,cols,1,flip); }
  return G; }
// Twisted cord along points; the strands are ridges and dark grooves running round it.
function rope(m,gold,P,r,sides=6){ const n=P.length-1,o=gold.count, up=new THREE.Vector3(.13,1,.21).normalize(),T=new THREE.Vector3(),A=new THREE.Vector3(),B=new THREE.Vector3(); let run=0;
  for(let j=0;j<=n;j++){ T.subVectors(P[min(n,j+1)],P[max(0,j-1)]).normalize(); if(j) run+=P[j].distanceTo(P[j-1]); if(!j) A.crossVectors(abs(T.y)>.9?new THREE.Vector3(1,0,0):up,T).normalize(); else A.addScaledVector(T,-A.dot(T)).normalize(); B.crossVectors(T,A);
    for(let i=0;i<=sides;i++){ const a=i/sides*2*PI, k=.5+.5*cos(3*a-run/r*1.1), R=r*(.86+.2*k), d=new THREE.Vector3().addScaledVector(A,cos(a)).addScaledVector(B,sin(a)); gold.v(m,[P[j].x+d.x*R,P[j].y+d.y*R,P[j].z+d.z*R],[d.x,d.y,d.z],.5,V.plain[0],.42+.65*k); } }
  gold.quads(o,sides,n,true); }
// A tassel hanging from a point: cord, turned head, collar and a skirt of threads.
function tassel(m,gold,at,s,drop,n=12){ const x=at.x,y=at.y-drop,z=at.z; rope(m,gold,[0,.33,.66,1].map(t=>new THREE.Vector3(x,at.y-drop*t,z)),s*.05,5);
  const rings=[[.03,0,1],[.13,-.05,1],[.17,-.15,.9],[.12,-.25,.55],[.15,-.29,1],[.15,-.34,.7],[.17,-.4,.85],[.21,-.7,.95],[.24,-1,.7]], o=gold.count;
  rings.forEach(([r,h,c],j)=>{ for(let i=0;i<=n;i++){ const a=i/n*2*PI, k=j>5?(i%2?.62:1):1, R=r*s*(j>5?(i%2?.93:1.04):1); gold.v(m,[x+cos(a)*R,y+h*s,z+sin(a)*R],[cos(a),j<2?.6:.05,sin(a)],.5,V.plain[0],c*k); } }); gold.quads(o,n,rings.length-1,true); }

// One hanging curtain. d: which way it closes (+1 = towards +x). xo: its outer edge. open: 1 tied back, 0 closed.
function panel(m,red,gold,S,open){
  const {d,xo,top,tie,wOpen,wShut,wTie,N,seg,rowsUp,rowsDown,full,zc,seed,fringe,shade}=S, R=rnd(seed), T=ease(.5,1,open), Wh=lerp(wShut,wOpen,open), L=wShut*full, cols=N*seg;
  const big=Array.from({length:N+2},()=>.84+.32*R()), ph=[R(),R(),R()].map(a=>a*2*PI), hemY=fringe*.9;
  const ys=[]; for(let j=0;j<=rowsUp;j++){ const t=j/rowsUp; ys.push(top-(top-tie)*(t<.12?t*.7:lerp(.084,1,1-(1-(t-.12)/.88)**1.45))); }
  const down=rowsDown-(S.hem===1?3:4), yb=.22; for(let j=1;j<=down;j++) ys.push(tie-(tie-yb)*(j/down)**1.25); ys.push(.17,hemY+BAND,...(S.hem===1?[]:[hemY+BAND*.5]),hemY);
  const width=y=>{ let w; if(y>=tie){ const s=min(1,(top-y)/(top-tie-.035)); w=wTie+(wOpen-wTie)*(1-s**2.5)**.8; } else { const q=max(0,1-y/(tie-.035)); w=wTie+(wOpen*.66-wTie)*(1-(1-q)**2.1); } return lerp(Wh,w,T); };
  const deep=(y,w)=>{ const p=w/N,l=L/N, near=bell(y,tie,.13)*T; return sqrt(max(.0004,l*l-p*p))/4*lerp(1,.62,near)*lerp(.38,1,ease(0,.4,top-y)); };
  const f=(i,j)=>{ const y0=ys[j], w=width(y0), u0=i/cols, u=u0+.012*sin(u0*2*PI*1.5+ph[0])*sin(u0*PI), phi=u*(N+.19)*2*PI, gather=1-w/Wh, c=2*u0-1;
    const k=u*N, a=min(N,Math.floor(k)), am=lerp(big[a],big[a+1],ease(0,1,k-a)), low=sat((top-y0)/top), A=deep(y0,w)*am*(1-.35*gather*c*c);
    const e=min(1,(1-abs(c))*N*.9), round=T*gather*.075*sqrt(max(0,1-c*c)); // the bundle is round, not flat
    let z=zc+round+A*cos(phi)+A*.24*low*cos(phi/2+ph[1])*e+.03*T*bell(y0,tie+.1,.09)*(1-c*c);
    let x=u0*w+w/N*.1*sin(2*phi)*e; x+=low*.016*sin(phi*.5+ph[2])*e;
    const br=.75+.45*sin(phi*.5+ph[1]*1.7); z+=br*(.05*bell(y0,.125,.05)+.022*ease(.12,.04,y0)); // the soft break where it meets the floor
    const packed=sat(A/(w/N)*.75), fold=.5+.5*cos(phi), ao=lerp(1,.1+.9*fold**.85,packed)*(1-.45*bell(y0,tie-.02,.07)*T)*lerp(.62,1,ease(.0,.3,y0))*(shade?lerp(.42,1,ease(.25,1.1,top-y0)):lerp(.8,1,ease(0,.12,top-y0)));
    const s=lerp(ease(0,top,top-y0)**1.5, y0<tie?(1-y0/tie)**1.4:.12*sin(PI*(top-y0)/(top-tie)),T);
    return {p:[xo+d*x,y0,z],ao,u:u0*L,v:y0,s}; };
  cloth(m,red,gold,cols,rowsUp+rowsDown,f,{hem:S.hem??2,lead:S.lead,fringe});
  // the cord: twice round the bundle and up to its hook, or hanging from the hook when the curtain is let go
  const rx=wTie/2+.005+S.cord, rz=deep(tie,wTie)*T+.075*T*(1-wTie/wOpen)+.02, hook=new THREE.Vector3(xo-d*.05,tie+.07,zc-.02), q=S.cord;
  const ring=(a,k)=>{ const c=cos(a),s=sin(a), b=[xo+d*(wTie/2-c*rx*(c<0&&S.turns<2?.94:1.03)),tie+.035*c-k*q*2.1-.02*(1-c*c),zc+.02+s*rz*1.12], l=[hook.x+c*.02,hook.y-.17+.17*c-k*.01,hook.z+s*.03+k*q]; return new THREE.Vector3(...b.map((v,i)=>lerp(l[i],v,T))); };
  for(let k=0;k<S.turns;k++) rope(m,gold,Array.from({length:S.cordSeg+1},(_,i)=>ring(i/S.cordSeg*2*PI,k-.5)),q,S.hem===1?5:6);
  const side=ring(.0,0); rope(m,gold,[side,side.clone().lerp(hook,.5),hook],q);
  const knob=new THREE.SphereGeometry(q*2.4,8,6); knob.translate(hook.x,hook.y,hook.z); gold.add(m,knob,[.9,.85,.7]);
  const pt=ring(1.35,S.turns>1?.3:-.5); pt.z+=q; for(let k=0;k<S.tassels;k++) tassel(m,gold,new THREE.Vector3(pt.x+d*k*S.tassel*.36,pt.y,pt.z+k*.012),S.tassel,S.tassel*(.45+k*.5),S.hem===1?8:12);
}
// One swag: folds that hang as catenaries from two points, close together at the ends and spread at the middle.
function swag(m,red,gold,x0,x1,y,z,drop,flip){ const cols=14,rows=20,hw=(x1-x0)/2,xc=(x0+x1)/2,n=5,C=Math.cosh(1.35)-1;
  cloth(m,red,gold,cols,rows,(i,j)=>{ const c=2*i/cols-1, t=j/rows, sag=1-(Math.cosh(1.35*c)-1)/C, phi=2*PI*n*t+.35*sin(c*2.1+flip), A=(.014+.026*sag)*(j===rows?.6:1), D=.02+(drop-.12)*t**.92;
    const X=xc+hw*c*(1-.07*t*sag), Y=y-.12*t-D*sag+.012*sin(2*phi)*sag, Z=z+.012+.085*sin(PI*min(1,t*.62+.05))*sag+A*cos(phi);
    return {p:[X,Y,Z],ao:lerp(1,.16+.84*(.5+.5*cos(phi)),.92)*lerp(.72,1,sag)*lerp(.6,1,ease(0,.25,t)),u:X,v:t*drop*2,s:.3*sag*t}; },{hem:2,fringe:.06,out:.006}); }
// A pleated tail. len(u): how far it hangs at each point across; the pleats fold back on themselves so the hem falls in steps.
function tail(m,red,gold,x0,w0,w1,y,z,len,N,A0,seg=6,rows=7){ const cols=N*seg;
  cloth(m,red,gold,cols,rows,(i,j)=>{ const u=i/cols,t=j===rows?1:j===rows-1?.94:j===rows-2?.89:j/(rows-2)*.89, phi=u*N*2*PI, w=lerp(w0,w1,t), A=A0*lerp(.55,1,t), X=x0+(u-.5)*w+w/N*.2*sin(2*phi);
    return {p:[X,y-len(u)*t,z+A+.03*t*sin(PI*u)+A*cos(phi)],ao:lerp(1,.14+.86*(.5+.5*cos(phi)),.9)*lerp(.75,1,t),u:u*w1*2.5,v:t*len(u),s:.4*t}; },{hem:2,fringe:.06,out:.006}); }

const canvas=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; };
// Gold thread: a key border woven on dark red, a plain patch, and a bullion fringe with gaps between its cords.
const goldMap=()=>canvas(1024,512,(g,w,h)=>{ const R=rnd(7), y=v=>h*(1-v); g.fillStyle='#e6b85c'; g.fillRect(0,y(.5),w,h*.12); g.clearRect(0,y(.39),w,h);
  const b0=y(.985),bh=h*.47; g.fillStyle='#c4933f'; g.fillRect(0,b0-6,w,bh+8); g.fillStyle='#5a0d14'; g.fillRect(0,b0+bh*.15,w,bh*.7); g.fillStyle='#f0ca74'; for(const a of [.03,.115,.86,.95]) g.fillRect(0,b0+bh*a,w,bh*.028);
  const k=w/8, s=bh*.62, top=b0+bh*.19; g.strokeStyle='#edc066'; g.lineWidth=13; g.lineJoin='miter'; for(let i=0;i<8;i++){ const X=q=>i*k+q*k,Y=q=>top+q*s; g.beginPath(); [[0,.95],[.1,.95],[.1,.06],[.9,.06],[.9,.74],[.36,.74],[.36,.38],[.64,.38]].forEach(([a,b],n)=>n?g.lineTo(X(a),Y(b)):g.moveTo(X(a),Y(b))); g.stroke(); g.beginPath(); g.moveTo(X(.9),Y(.95)); g.lineTo(X(1),Y(.95)); g.stroke(); g.fillStyle='#edc066'; }
  g.globalAlpha=.16; for(let x=0;x<w;x+=4){ g.fillStyle=x%8?'#000':'#fff'; g.fillRect(x,b0,1.6,bh); } g.globalAlpha=1;
  const f0=y(.385),fh=h*.36; g.fillStyle='#d9a94e'; g.fillRect(0,f0-4,w,fh*.16); for(let i=0;i<64;i++){ const x=i*16,l=fh*(.93+.06*R()); const q=g.createLinearGradient(x,0,x+14,0); q.addColorStop(0,'#6e4714'); q.addColorStop(.45,'#ffdc8a'); q.addColorStop(1,'#7d5218'); g.fillStyle=q; g.fillRect(x+1,f0,13.5,l); g.fillStyle='rgba(70,38,6,.35)'; for(let y=f0+4;y<f0+l;y+=9) g.fillRect(x+1,y,13.5,3); } });
// Velvet nap: brushed lighter and darker in soft vertical patches.
const napMap=()=>canvas(256,512,(g,w,h)=>{ const R=rnd(3); g.fillStyle='#e9e9e9'; g.fillRect(0,0,w,h); for(let i=0;i<150;i++){ const x=R()*w,y=R()*h,a=8+R()*22,b=40+R()*120,l=R()>.5; for(const [dx,dy] of [[0,0],[w,0],[-w,0],[0,h],[0,-h]]){ g.save(); g.translate(x+dx,y+dy); g.scale(1,b/a); const q=g.createRadialGradient(0,0,0,0,0,a); q.addColorStop(0,l?'rgba(255,255,255,.16)':'rgba(120,120,120,.13)'); q.addColorStop(1,'rgba(200,200,200,0)'); g.fillStyle=q; g.fillRect(-a,-a,2*a,2*a); g.restore(); } } });

// The carved pelmet.
function pelmet(x0,x1,y){ const w=new Sheet(), M=new THREE.Matrix4(), wood=new THREE.Color(COLOUR.wood), light=new THREE.Color(COLOUR.woodLight), gilt=new THREE.Color(COLOUR.brass), box=(cx,cy,cz,a,b,c,col=wood)=>{ const g=new THREE.BoxGeometry(a,b,c); g.translate(cx,cy,cz); w.add(M,g,[col.r,col.g,col.b]); };
  const prof=[[-.13,0],[.15,0],[.165,.012],[.165,.03],[.15,.042],[.15,.19],[.162,.2],[.175,.215],[.18,.235],[.215,.262],[.23,.27],[.23,.3],[.215,.31],[-.13,.31]], shape=new THREE.Shape(prof.map(([z,h])=>new THREE.Vector2(-z,h))); // moulding, seen from its end
  const g=new THREE.ExtrudeGeometry(shape,{depth:x1-x0,bevelEnabled:false}); g.rotateY(PI/2); g.translate(x0,y,0); w.add(M,g,[light.r*.75,light.g*.75,light.b*.75]);
  box((x0+x1)/2,y+.021,.168,x1-x0,.007,.006,gilt); box((x0+x1)/2,y+.205,.176,x1-x0,.007,.006,gilt);
  const n=5,s=(x1-x0-.1)/n, zf=.153; for(let i=0;i<n;i++){ const cx=x0+.05+s*(i+.5), cy=y+.117, a=s*.46,b=.055,t=.009, H=(x,yy,l)=>box(cx+x,cy+yy,zf,l,t,.014,gilt), U=(x,yy,l)=>box(cx+x,cy+yy,zf,t,l,.014,gilt); // Chinese lattice in relief
    H(0,b,2*a); H(0,-b,2*a); for(const q of [-1,1]){ U(q*a,0,2*b); H(q*(a-.055),b-.03,.11); U(q*(a-.11),0,2*b-.055); H(q*(a-.085),-(b-.03),.055); H(q*(a-.01)/2,0,a-.21); U(q*.1,0,2*b-.05); } H(0,b-.026,.2); H(0,-(b-.026),.2); const r=new THREE.TorusGeometry(.021,.0045,3,12); r.translate(cx,cy,zf+.004); w.add(M,r,[gilt.r,gilt.g,gilt.b]); }
  return w; }

export async function make(app){
  const time={value:0}, amount={value:0}, group=new THREE.Group(); group.name='curtains';
  // The cloth sways in the shader, so the points stay put and a phone has nothing to work out.
  const swaying=(m,velvet)=>{ m.onBeforeCompile=s=>{ s.uniforms.uTime=time; s.uniforms.uSway=amount; s.vertexShader='attribute vec3 aSway;uniform float uTime,uSway;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    transformed+=aSway*uSway*(sin(uTime*1.1+position.x*1.7+position.z*2.3)+.35*sin(uTime*2.3+position.y*2.+position.z*5.+position.x*4.));`);
    // folds that are dark must not shine either, nor get the little glow that stands in for light bounced round the room
    if(velvet) s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.sheenColor*=vColor.r*vColor.r*vColor.r*(gl_FrontFacing?1.:.1); if(!gl_FrontFacing) material.diffuseColor*=.4; totalEmissiveRadiance*=vColor.r;'); }; return m; };
  const nap=napMap(), sheet=goldMap(); nap.repeat.set(1.1,.7);
  const velvet=swaying(new THREE.MeshPhysicalMaterial({name:'velvet',color:new THREE.Color(COLOUR.curtain).multiplyScalar(1.12),emissive:'#5a0a10',emissiveIntensity:.16,map:nap,vertexColors:true,side:THREE.DoubleSide,roughness:.82,sheen:.85,sheenColor:new THREE.Color('#e0483c'),sheenRoughness:.42}),true);
  const gilt=swaying(new THREE.MeshStandardMaterial({name:'curtain gold',color:'#ffe2ae',map:sheet,vertexColors:true,side:THREE.DoubleSide,roughness:.42,metalness:.3,alphaTest:.45}));
  const wood=new THREE.MeshStandardMaterial({name:'pelmet wood',vertexColors:true,roughness:.45,metalness:.15});
  let W=app.parts?.room?.windows; if(!Array.isArray(W)) try{ W=(await import('./room-windows.js')).WINDOWS; }catch(e){ W=null; }
  W??=[-6,-3.4,-.8].map(z=>({x:ROOM.x1-.02,y:1.55,z,w:1.5,h:1.9,turn:-PI/2}));

  const curtains=[], put=(name,mat,s)=>{ const m=new THREE.Mesh(s.geometry(),mat); m.name=name; m.receiveShadow=true; group.add(m); return m; };
  // Builds a family of pairs into two meshes; each pair remembers its stretch of points so setOpen can redo only that.
  const family=(name,pairs,extra)=>{ const red=new Sheet(),gold=new Sheet(), spans=pairs.map(p=>{ const a=[red.count,gold.count]; p.build(red,gold,p.open??1); return a; }); extra?.(red,gold); const mr=put(name+' velvet',velvet,red), mg=put(name+' gold',gilt,gold);
    pairs.forEach((p,k)=>curtains.push({name:p.name,open:p.open??1,setOpen(o){ o=sat(o); if(o===this.open) return; this.open=o; const r=new Sheet(),g=new Sheet(); p.build(r,g,o); [[mr,r],[mg,g]].forEach(([m,s],q)=>{ for(const [key,arr,n] of [['position',s.p,3],['normal',s.n,3],['color',s.c,3],['uv',s.uv,2],['aSway',s.s,3]]){ const at=m.geometry.attributes[key]; at.array.set(arr,spans[k][q]*n); at.addUpdateRange(spans[k][q]*n,arr.length); at.needsUpdate=true; } m.geometry.computeBoundingSphere(); }); }})); return [mr,mg]; };

  // The grand pair at the back: between the room's two columns (x = +-2.72, z = -5), its pelmet on the front of the beam they carry
  const G=new THREE.Matrix4().makeTranslation(0,0,-4.74), X=2.46, Y=2.98;
  family('grand',[{name:'grand',build(red,gold,o){ for(const d of [1,-1]) panel(G,red,gold,{d,xo:-d*X,top:Y+.05,tie:1.12,wOpen:1.18,wShut:X+.02,wTie:.25,N:11,seg:7,rowsUp:15,rowsDown:12,full:1.68,zc:-.01,seed:d>0?11:29,fringe:.055,shade:true,lead:3,cord:.013,cordSeg:26,turns:2,tassels:2,tassel:.24},o); }}],(red,gold)=>{
    const n=5,s=2*X/n; for(let i=0;i<n;i++) swag(G,red,gold,-X+s*i-.03,-X+s*(i+1)+.03,Y+.01,.175+(i%2)*.012,.5,i*1.7);
    for(let i=1;i<n;i++) tail(G,red,gold,-X+s*i,.11,.21,Y+.015,.2,u=>.42-.17*abs(2*u-1),3,.022);
    for(const d of [1,-1]) tail(G,red,gold,d*(X-.12),.24,.32,Y+.015,.2,u=>lerp(d>0?.5:.95,d>0?.95:.5,u),4,.026); });
  const pm=new THREE.Mesh(pelmet(-X-.04,X+.04,Y).geometry().applyMatrix4(G),wood); pm.name='pelmet'; pm.receiveShadow=true; group.add(pm);

  // The windows
  const pairs=W.map((w,k)=>{ const M=new THREE.Matrix4().makeRotationY(w.turn??-PI/2).setPosition(w.x,0,w.z), top=min(ROOM.h-.2,w.y+w.h/2+.2), half=w.w/2+.16, z=.17;
    return {name:'window '+(k+1),build(red,gold,o){ for(const d of [1,-1]) panel(M,red,gold,{d,xo:-d*half,top,tie:min(1.05,top*.4),wOpen:half*.62,wShut:half+.01,wTie:.15,N:6,seg:6,rowsUp:9,rowsDown:7,full:1.75,zc:z,seed:5+k*17+d,fringe:.045,hem:1,lead:2,cord:.009,cordSeg:14,turns:1,tassels:1,tassel:.17},o);
      const rod=new THREE.CylinderGeometry(.016,.016,2*half+.14,10,1); rod.rotateZ(PI/2); rod.translate(0,top+.035,z); gold.add(M,rod,[.75,.68,.55]);
      for(const d of [1,-1]){ const b=new THREE.SphereGeometry(.034,10,8); b.translate(d*(half+.09),top+.035,z); gold.add(M,b,[.9,.82,.66]); const a=new THREE.CylinderGeometry(.009,.009,z,6,1); a.rotateX(PI/2); a.translate(d*(half+.03),top+.035,z/2); gold.add(M,a,[.6,.54,.44]);
        const wd=lerp(half+.01,half*.62,o); for(let i=0;i<=6;i++){ const r=new THREE.TorusGeometry(.026,.005,3,7); r.rotateY(PI/2); r.translate(-d*half+d*wd*i/6,top+.03,z); gold.add(M,r,[.95,.86,.7]); } } }}; });
  family('window',pairs);
  return {group,curtains,get:name=>curtains.find(c=>c.name===name),materials:{velvet,gilt,wood},
    // Off until called: t in seconds, amount in metres at the hem (try .015 to .03)
    sway(t,a=.02){ time.value=t; amount.value=a; }};
}
