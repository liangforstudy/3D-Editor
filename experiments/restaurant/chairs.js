// The dining chairs: dark arched frame, red upholstery with piping, brass studs, and a gap above the seat for a tail.
// chairGeometry({simple}) gives [{geometry, material}] for one chair, its origin on the floor under the seat and its front at +z.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CHAIR,DOG,CAT,SPARE,COLOUR} from './layout.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{ t=clamp(t); return t*t*(3-2*t); };
const S=CHAIR.seat, W=CHAIR.width/2, D=CHAIR.depth/2, TOP=CHAIR.back;
const STILE=.036, CREST=.054, LEAN=.075, BOW=.015, ZB=-D-.005, RAIL=S+.158, PADLOW=RAIL+.0125;   // RAIL: middle of the low back rail
const FRAMETOP=S-.062, APRON=.056;
// The back is a surface z = back(x,y): straight at the seat, leaning further the higher it goes, a little hollow across. Legs kick back below.
const halfX=y=>W-STILE/2-.012*clamp((y-S)/(TOP-S));
const back=(x,y)=>ZB-(y>S?LEAN*((y-S)/(TOP-S))**1.35+BOW*ease((y-S-.05)/.25)*(1-clamp(Math.abs(x)/halfX(y))**2):.042*((S-y)/S)**1.7);
const out=(x,y,h=0)=>{ const e=.002, n=V(-(back(x+e,y)-back(x-e,y))/(2*e),-(back(x,y+e)-back(x,y-e))/(2*e),1).normalize(); return V(x,y,back(x,y)).addScaledVector(n,h); };

// ---- wood: a rounded, optionally grooved, section carried along a run of rings {p,a,b,w,d,shade,g,s}. a is across, b faces out.
function section(w,d,r,g,n){ const P=[], hw=w/2,hd=d/2, arc=(cx,cy,from)=>{ if(!n){ const q=Math.PI/2; for(const t of [from,from+q]) P.push([cx+Math.cos(from+q/2)*Math.SQRT2*r,cy+Math.sin(from+q/2)*Math.SQRT2*r,Math.cos(t),Math.sin(t)]); return; } for(let i=0;i<=n;i++){ const t=from+i/n*Math.PI/2; P.push([cx+Math.cos(t)*r,cy+Math.sin(t)*r,Math.cos(t),Math.sin(t)]); } };
  arc(hw-r,hd-r,0); if(g!==undefined){ const q=.0032,c=.0,k=Math.SQRT1_2; P.push([c+q,hd,0,1],[c+q,hd,-k,k],[c,hd-g,-k,k],[c,hd-g,k,k],[c-q,hd,k,k],[c-q,hd,0,1]); }
  arc(-hw+r,hd-r,Math.PI/2); arc(-hw+r,-hd+r,Math.PI); arc(hw-r,-hd+r,Math.PI*1.5); P.push(P[0]); return P; }
let grain=0;
function sweep(rings,{r=.005,n=2,groove=false,caps=false}={}){ const p=[],m=[],u=[],c=[],ix=[]; let L=0, K=0; const u0=(grain=(grain+.381966)%1), v0=(u0*7.13)%1;
  rings.forEach((R,i)=>{ if(i) L+=R.p.distanceTo(rings[i-1].p); const sec=section(R.w,R.d,Math.min(r,R.w/2.1,R.d/2.1),groove?(R.g??.0024):undefined,n); K=sec.length; let per=0; sec.forEach((q,j)=>{ if(j) per+=Math.hypot(q[0]-sec[j-1][0],q[1]-sec[j-1][1]); p.push(...V(0,0,0).copy(R.p).addScaledVector(R.a,q[0]).addScaledVector(R.b,q[1]).toArray()); m.push(...V(0,0,0).addScaledVector(R.a,q[2]).addScaledVector(R.b,q[3]).toArray()); u.push(u0+per/.26,v0+L/.9); const s=R.shade??1; c.push(s,s,s); }); });
  for(let i=1;i<rings.length;i++) for(let j=1;j<K;j++){ const A=(i-1)*K+j-1,B=A+1,C=i*K+j-1,E=C+1; if(!n&&j%2) continue; ix.push(A,B,C,B,E,C); }   // with sharp corners every other strip has no width
  if(caps) for(const e of [0,rings.length-1]){ const R=rings[e], t=V(0,0,0).crossVectors(R.a,R.b).multiplyScalar(e?1:-1), o=p.length/3; for(let j=0;j<K-1;j++){ p.push(p[(e*K+j)*3],p[(e*K+j)*3+1],p[(e*K+j)*3+2]); m.push(...t.toArray()); u.push(u0+j*.01,v0); c.push(.8,.8,.8); } for(let j=2;j<K-1;j++) e?ix.push(o,o+j-1,o+j):ix.push(o,o+j,o+j-1); }
  return geo(p,m,u,c,ix); }
function geo(p,m,u,c,ix){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); if(m) g.setAttribute('normal',new THREE.Float32BufferAttribute(m,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(ix); if(!m) g.computeVertexNormals(); return g; }
const UP=V(0,1,0);
// A straight rail through `mid`, facing `b`, w tall and d thick. low(t) lets its lower edge curve.
function rail(mid,b,len,w,d,o={}){ const t=V(0,0,0).crossVectors(UP,b), N=o.n2??1, R=[]; for(let i=0;i<=N;i++){ const k=i/N*2-1, cut=o.low?o.low(k):0; R.push({p:V(0,0,0).copy(mid).addScaledVector(t,k*len/2).addScaledVector(UP,cut/2),a:UP,b,w:w-cut,d,shade:mix(1,.55,Math.abs(k)**8)}); } return sweep(R,o); }

// The outline of the back frame seen from the front, as (x,y): up the left leg, over the arch, down the right.
function outline(){ const P=[], top=TOP-CREST/2, X=halfX(1), rise=.04, arch=x=>top-rise*(x/X)**2, y1=arch(X)-.046, x2=-X+.05; for(let i=0;i<=120;i++){ const y=y1*i/120; P.push([-halfX(y),y]); }
  const c=[-halfX(arch(X)),arch(X)+.004], a=[-halfX(y1),y1], b=[x2,arch(x2)]; for(let i=1;i<=30;i++){ const t=i/30,q=1-t; P.push([q*q*a[0]+2*q*t*c[0]+t*t*b[0],q*q*a[1]+2*q*t*c[1]+t*t*b[1]]); } for(let i=1;i<=40;i++){ const x=x2*(1-i/40); P.push([x,arch(x)]); }
  for(let i=P.length-2;i>=0;i--) P.push([-P[i][0],P[i][1]]); const s=[0]; for(let i=1;i<P.length;i++) s.push(s[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const at=q=>{ let i=1; while(i<s.length-1&&s[i]<q) i++; const t=clamp((q-s[i-1])/(s[i]-s[i-1])); return [mix(P[i-1][0],P[i][0],t),mix(P[i-1][1],P[i][1],t)]; }; return {at,L:s.at(-1),s1:s[120],s2:s[150]}; }
const O=outline(), wide=q=>{ const e=Math.min(q,O.L-q), [,y]=O.at(q); return e<O.s1?mix(.027,STILE,ease(y/S)):mix(STILE,CREST,ease((e-O.s1)/(O.s2-O.s1+.05))); };
function ringAt(q,o={}){ const [x,y]=O.at(q), e=.004, A=O.at(Math.max(0,q-e)), B=O.at(Math.min(O.L,q+e)), t=V(B[0],B[1],back(...B)).sub(V(A[0],A[1],back(...A))).normalize(), b=out(x,y,1).sub(V(x,y,back(x,y))); b.addScaledVector(t,-t.dot(b)).normalize();
  return {p:V(x,y,back(x,y)),a:V(0,0,0).crossVectors(b,t),b,w:wide(q)-(o.in??0),d:mix(.027,.036,ease(y/S))-.004*ease((y-S)/.5)-(o.in??0),g:y<S+.02?0:y<S+.05?.0012:.0024,shade:(o.shade??1)*mix(.62,1,ease(y/.05))*(1-.35*Math.exp(-(((y-FRAMETOP+.02)/.04)**2)))}; }
function frame(simple){ const half=[]; const add=(q,o)=>half.push([q,o]);
  if(simple){ for(const q of [0,.22,S,.7,.87,O.s1,mix(O.s1,O.s2,.33),mix(O.s1,O.s2,.67),O.s2,mix(O.s2,O.L/2,.5)]) add(q); } else { add(0,{in:.005}); add(.004); for(let y=.05;y<O.s1-.03;y+=.066) add(y); const j=O.s1-.012; add(j-.0016); add(j,{in:.0022,shade:.3}); add(j+.0016); for(let i=0;i<=8;i++) add(mix(O.s1,O.s2,i/8)); for(let i=1;i<5;i++) add(mix(O.s2,O.L/2,i/5)); }
  const R=half.map(([q,o])=>ringAt(q,o)); R.push(ringAt(O.L/2)); for(const [q,o] of half.reverse()) R.push(ringAt(O.L-q,o)); return sweep(R,{r:simple?.0001:.007,n:simple?0:2,groove:!simple}); }
function wood(simple){ const o=simple?{r:.0001,n:0}:{r:.0035,n:1}, G=[frame(simple)], lx=W-.021, lz=D-.021;
  for(const x of [-lx,lx]){ const leg=(y,w,shade)=>({p:V(x*(1+.012*(1-y/S)),y,lz+.004*(1-y/S)),a:V(1,0,0),b:V(0,0,1),w,d:w,shade}), flip=R=>(R.b=V(0,0,1),R.a=V(-1,0,0),R);
    G.push(sweep((simple?[leg(0,.026,.7),leg(FRAMETOP,.04)]:[leg(0,.021,.6),leg(.004,.026,.7),leg(.05,.0275),leg(FRAMETOP-APRON-.012,.0395),leg(FRAMETOP-APRON,.04,.7),leg(FRAMETOP,.04)]).map(flip),simple?{...o,caps:true}:{r:.005,n:2,caps:true})); }
  const ay=FRAMETOP-APRON/2, bow=k=>-.014*Math.abs(k)**5+.012*Math.cos(k*Math.PI/2)**.8*(1-Math.exp(-((k/.13)**2))*.7), inner=2*lx-.034;                        // a small drop in the middle of the apron
  G.push(rail(V(0,ay,lz+.004),V(0,0,1),inner,APRON,.022,simple?o:{...o,n2:16,low:k=>bow(k)+.004,groove:true}));
  for(const s of [-1,1]) G.push(rail(V(s*(lx+.004),ay,-.012),V(s,0,0),2*lz-.0,APRON,.022,simple?o:{...o,groove:true}));
  G.push(rail(V(0,ay,ZB+.002),V(0,0,-1),2*lx-.02,APRON,.02,o));
  const sy=.155; for(const s of [-1,1]) G.push(rail(V(s*(lx+.001),sy,-.02),V(s,0,0),2*lz+.012,.026,.017,o)); G.push(rail(V(0,sy,.0),V(0,0,1),2*lx-.008,.024,.017,o));
  { const N=simple?1:8, R=[]; for(let i=0;i<=N;i++){ const k=i/N*2-1, x=k*(halfX(RAIL)-.01), b=out(x,RAIL,1).sub(out(x,RAIL)); R.push({p:out(x,RAIL),a:V(0,0,0).crossVectors(b,V(1,0,0)).normalize(),b,w:.034,d:.028,shade:mix(1,.6,Math.abs(k)**8)}); } G.push(sweep(R,simple?o:{r:.006,n:2,groove:true})); }
  return mergeGeometries(G); }

// ---- upholstery: closed outlines, filled with rings that shrink to a spine, puffed up in between.
function even(P,n){ const Q=[...P,P[0]], s=[0]; for(let i=1;i<Q.length;i++) s.push(s[i-1]+Math.hypot(Q[i][0]-Q[i-1][0],Q[i][1]-Q[i-1][1])); const R=[]; let j=1; for(let i=0;i<n;i++){ const q=i/n*s.at(-1); while(s[j]<q) j++; const t=(q-s[j-1])/(s[j]-s[j-1]); R.push([mix(Q[j-1][0],Q[j][0],t),mix(Q[j-1][1],Q[j][1],t)]); } return R; }
const corner=(cx,cy,r,from,n=6)=>Array.from({length:n+1},(_,i)=>{ const t=from+i/n*Math.PI/2; return [cx+Math.cos(t)*r,cy+Math.sin(t)*r]; });
function backLoop(n,inset){ const P=[]; for(let i=0;i<=80;i++){ const q=O.L*i/80,[x,y]=O.at(q); if(y<PADLOW+.02) continue; const e=.004,A=O.at(q-e),B=O.at(q+e),l=Math.hypot(B[0]-A[0],B[1]-A[1]),k=wide(q)/2+inset; P.push([x+(B[1]-A[1])/l*k,y-(B[0]-A[0])/l*k]); }
  const x=halfX(PADLOW)-STILE/2-inset, r=.016; return even([...P,...corner(x-r,PADLOW+inset+r,r,-Math.PI/2).reverse(),...corner(-x+r,PADLOW+inset+r,r,Math.PI).reverse()],n).reverse(); }   // counter-clockwise from the front
function seatLoop(n,inset=0){ const xf=W-.002-inset, xb=W-.012-inset, zf=D-.002-inset, zb=-D+.01+inset, r=.026; const P=[...corner(xf-r,-zf+r,r,-Math.PI/2),...corner(xb-.012,-zb-.012,.012,0),...corner(-xb+.012,-zb-.012,.012,Math.PI/2),...corner(-xf+r,-zf+r,r,Math.PI)]; return even(P,n); } // (x,-z), counter-clockwise from above
const puff=k=>.72*Math.sqrt(1-k**7)+.28*(1-k*k);
// Soft pulls that run in from the piping and die away: uneven on purpose.
const pull=(i,n,k)=>{ const a=i/n*Math.PI*2; return (Math.sin(a*11+1.3*Math.sin(a*2))*.5+Math.sin(a*17+.7+2*Math.sin(a*3))*.35)*Math.exp(-(((k-.86)/.1)**2)); };
function pad(loop,steps,spine,place,{amp=.0022,tile=.17,skirt=[],edge=.55}={}){ if(skirt.length){ const b=loop.findIndex(q=>q[0]<0&&q[1]===Math.max(...loop.map(e=>e[1]))); loop=[...loop.slice(b),...loop.slice(0,b)]; loop.push(loop[0]); }   // starts behind a back leg, where the join of the pattern can't be seen
  const n=loop.length, wrap=skirt.length?n-1:n, p=[],u=[],c=[],ix=[]; const row=(fn)=>loop.forEach((q,i)=>fn(q,i));
  for(const [y,o,s] of skirt) row((q,i)=>{ const a=loop[(i+wrap-1)%wrap],b=loop[(i+1)%wrap],l=Math.hypot(b[0]-a[0],b[1]-a[1]); p.push(q[0]+(b[1]-a[1])/l*o,y,-(q[1]-(b[0]-a[0])/l*o)); u.push(i/wrap*1.85/tile,y/tile); c.push(s,s,s); });
  const seam=skirt.length; for(const k of steps) row((q,i)=>{ const m=spine(q), x=mix(m[0],q[0],k), y=mix(m[1],q[1],k), h=puff(k), v=place(x,y,h,amp*pull(i,wrap,k)); p.push(v.x,v.y,v.z); u.push(x/tile,y/tile); const s=mix(1,edge,ease((k-.8)/.2)); c.push(s,s,s); });
  const rows=seam+steps.length; for(let j=1;j<rows;j++) for(let i=0;i<wrap;i++){ const e=(i+1)%n, A=(j-1)*n+i,B=(j-1)*n+e,C=j*n+i,E=j*n+e; ix.push(A,B,E,A,E,C); }
  return geo(p,null,u,c,ix); }
function flip(g){ const i=g.index.array; for(let k=0;k<i.length;k+=3){ const t=i[k]; i[k]=i[k+1]; i[k+1]=t; } g.computeVertexNormals(); return g; }
function piping(pts,r,sides,shade=.8){ const n=pts.length,p=[],m=[],u=[],c=[],ix=[]; for(let i=0;i<=n;i++){ const o=pts[i%n], t=V(0,0,0).subVectors(pts[(i+1)%n],pts[(i+n-1)%n]).normalize(), a=V(0,0,0).crossVectors(t,Math.abs(t.y)>.9?V(0,0,1):Math.abs(t.z)>.9?UP:V(.0,.3,1)).normalize(), b=V(0,0,0).crossVectors(t,a); for(let j=0;j<=sides;j++){ const q=j/sides*Math.PI*2, d=V(0,0,0).addScaledVector(a,Math.cos(q)).addScaledVector(b,Math.sin(q)); p.push(o.x+d.x*r,o.y+d.y*r,o.z+d.z*r); m.push(d.x,d.y,d.z); u.push(j/sides*.12,i/n*9); c.push(shade,shade,shade); } }
  for(let i=0;i<n;i++) for(let j=0;j<sides;j++){ const A=i*(sides+1)+j,B=A+1,C=A+sides+1,E=C+1; ix.push(A,B,E,A,E,C); } return geo(p,m,u,c,ix); }
const FRONT=.036, REAR=.022, EDGE=S-.026;
function cloth(simple){ const n=simple?18:60, steps=simple?[1,.86,.5,0]:[1,.98,.93,.84,.68,.38,0], ys=PADLOW+W, ye=TOP-W-.02, spineB=q=>[0,clamp(q[1],Math.min(ys,ye),Math.max(ys,ye))*1], G=[], B=backLoop(n,simple?-.004:-.002);
  G.push(pad(B,steps,spineB,(x,y,h,w)=>out(x,y,.004+(FRONT-.004)*h+w)));
  G.push(flip(pad(B,simple?[1,.8,0]:[1,.97,.88,.6,0],spineB,(x,y,h,w)=>out(x,y,-.004-(REAR-.004)*h-w))));
  const Q=seatLoop(n,.004), spineS=q=>[clamp(q[0],-.02,.02),0], y0=FRAMETOP-.004;
  G.push(pad(Q,steps,spineS,(x,y,h,w)=>V(x,EDGE+(S-EDGE)*h+w,-y),{skirt:simple?[[y0,0,.5],[EDGE-.012,.003,.95]]:[[y0,0,.45],[y0+.008,.0015,.8],[y0+.02,.005,1],[EDGE-.011,.005,.95],[EDGE-.002,.0005,.55]],edge:.8,amp:.0011}));
  { const p=[],u=[],c=[],ix=[]; seatLoop(n>20?24:8,.006).forEach(q=>{ p.push(q[0],y0+.001,-q[1]); u.push(q[0]*5,q[1]*5); c.push(.12,.12,.12); }); for(let i=2;i<p.length/3;i++) ix.push(0,i,i-1); G.push(geo(p,null,u,c,ix)); }
  if(!simple){ G.push(piping(backLoop(76,.0035).map(q=>out(q[0],q[1],.0165)),.0036,5)); G.push(piping(backLoop(48,.003).map(q=>out(q[0],q[1],-.0135)),.003,4)); G.push(piping(seatLoop(72,.0015).map(q=>V(q[0],EDGE,-q[1])),.0036,5)); }
  return mergeGeometries(G); }

function studs(){ const G=[], y=FRAMETOP+.0065, one=(x,z,ry)=>{ const g=new THREE.SphereGeometry(.0058,6,3,0,Math.PI*2,0,Math.PI/2); g.rotateX(Math.PI/2); g.scale(1,1,.62); g.rotateY(ry); g.translate(x,y,z); G.push(g); }, xf=W-.034, zf=D-.034, e=.0045; for(let i=0;i<14;i++) one(mix(-xf,xf,i/13),D-e,0); for(const s of [-1,1]) for(let i=0;i<12;i++){ const z=mix(zf,-D+.03,i/11); one(s*mix(W-e,W-e-.01,(zf-z)/(2*D)),z,s*Math.PI/2); } return mergeGeometries(G); }

// ---- surfaces, drawn once and shared by every chair
const seeded=s=>()=>(s=(s*16807)%2147483647)/2147483647;
function canvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
function tex(c,colour){ const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; if(colour) t.colorSpace=THREE.SRGBColorSpace; return t; }
function woodMaps(){ const w=512,h=1024,[c,g]=canvas(w,h),[d,k]=canvas(w,h), r=seeded(77), base=new THREE.Color(COLOUR.wood), light=new THREE.Color(COLOUR.woodLight), css=(t,a)=>`rgba(${[base.r,base.g,base.b].map((_,i)=>Math.round(255*new THREE.Color().copy(base).lerp(light,t).convertLinearToSRGB().toArray()[i]))},${a})`;
  g.fillStyle=css(.7,1); g.fillRect(0,0,w,h); k.fillStyle='#808080'; k.fillRect(0,0,w,h);
  for(let i=0;i<620;i++){ const x=r()*w, a=3+r()*9, f=1+Math.floor(r()*2), ph=r()*6.3, dark=r()<.55, lw=.6+r()*r()*7, col=dark?`rgba(14,6,5,${.06+r()*.15})`:css(1.3+r()*.6,.08+r()*.14), hi=dark?'rgba(40,40,40,.25)':'rgba(190,190,190,.16)';
    for(const off of [-w,0,w]){ for(const [q,s] of [[g,col],[k,hi]]){ q.strokeStyle=s; q.lineWidth=lw; q.beginPath(); for(let y=0;y<=h;y+=32){ const X=x+off+a*Math.sin(y/h*Math.PI*2*f+ph)+a*.4*Math.sin(y/h*Math.PI*6+ph*2); y?q.lineTo(X,y):q.moveTo(X,y); } q.stroke(); } } }
  for(let i=0;i<2600;i++){ const x=r()*w,y=r()*h,l=8+r()*34; g.fillStyle='rgba(8,3,3,.35)'; g.fillRect(x,y,1,l); k.fillStyle='rgba(0,0,0,.5)'; k.fillRect(x,y,1,l); }          // pores
  return [tex(c,true),tex(d)]; }
function clothMaps(){ const n=1024,[c,g]=canvas(n,n),[d,k]=canvas(n,n), r=seeded(5); g.fillStyle=COLOUR.seatRed; g.fillRect(0,0,n,n); k.fillStyle='#777'; k.fillRect(0,0,n,n);
  const flower=(q,x,y,s)=>{ q.save(); q.translate(x,y); q.scale(s,s); const petal=(a,l,w)=>{ q.save(); q.rotate(a); q.beginPath(); q.moveTo(0,-14); q.bezierCurveTo(-w,-l*.4,-w*.8,-l*.8,0,-l); q.bezierCurveTo(w*.8,-l*.8,w,-l*.4,0,-14); q.fill(); q.stroke(); q.restore(); };
    for(let i=0;i<8;i++) petal(i*Math.PI/4,i%2?74:104,i%2?20:30); q.beginPath(); q.arc(0,0,13,0,7); q.fill(); for(const a of [0,1,2,3]){ q.save(); q.rotate(a*Math.PI/2+Math.PI/4); q.beginPath(); q.moveTo(0,-88); q.bezierCurveTo(-34,-104,-34,-140,-6,-140); q.bezierCurveTo(12,-140,14,-120,0,-118); q.moveTo(0,-88); q.bezierCurveTo(34,-104,34,-140,6,-140); q.stroke(); q.restore(); } q.restore(); };
  const lattice=q=>{ for(const [sx,o] of [[1,0],[-1,0]]) for(let j=-1;j<=2;j++){ q.beginPath(); for(let t=-20;t<=n+20;t+=16){ const y=sx*t+j*n+(sx<0?n:0)+34*Math.sin(t/n*Math.PI*4); t===-20?q.moveTo(t,y):q.lineTo(t,y); } q.stroke(); } };
  for(const [q,f,s,lw] of [[g,'rgba(255,110,95,.085)','rgba(255,120,105,.1)',5],[k,'rgba(255,255,255,.2)','rgba(255,255,255,.25)',5]]){ q.fillStyle=f; q.strokeStyle=s; q.lineWidth=lw; q.lineCap='round'; for(const [x,y] of [[0,n/2],[n,n/2],[n/2,0],[n/2,n]]) flower(q,x,y,1.45); q.lineWidth=9; lattice(q); }
  for(const [q,a] of [[g,14],[k,70]]){ const im=q.getImageData(0,0,n,n),p=im.data; for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const over=((x>>2)+(y>>2))&1, e=over?Math.sin((x&3)/3*Math.PI):Math.sin((y&3)/3*Math.PI), v=(e-.5)*a+(r()-.5)*a*.5, i=(y*n+x)*4; p[i]+=v; p[i+1]+=v*(q===g?.4:1); p[i+2]+=v*(q===g?.4:1); } q.putImageData(im,0,0); }
  return [tex(c,true),tex(d)]; }
let mats; const made={};
function materials(){ if(mats) return mats; const [wc,wb]=woodMaps(),[cc,cb]=clothMaps(); return mats={
  wood:new THREE.MeshStandardMaterial({name:'chair wood',map:wc,bumpMap:wb,bumpScale:.6,roughness:.4,metalness:0,vertexColors:true}),
  cloth:new THREE.MeshStandardMaterial({name:'chair cloth',color:'#c4b4b4',map:cc,bumpMap:cb,bumpScale:.8,roughness:.72,metalness:0,vertexColors:true}),
  brass:new THREE.MeshStandardMaterial({name:'chair brass',color:COLOUR.brass,roughness:.32,metalness:.75,emissive:COLOUR.brass,emissiveIntensity:.06}) }; }
export function chairGeometry({simple=false}={}){ const M=materials(); return made[simple]??=[{geometry:wood(simple),material:M.wood},{geometry:cloth(simple),material:M.cloth},...(simple?[]:[{geometry:studs(),material:M.brass}])]; }

export function make(app){ const group=new THREE.Group(); group.name='chairs'; const parts=chairGeometry(), chair=(name,seat)=>{ const g=new THREE.Group(); g.name=name; g.position.set(seat.x,0,seat.z); g.rotation.y=seat.turn; for(const {geometry,material} of parts){ const m=new THREE.Mesh(geometry,material); m.name=name+' '+material.name.slice(6); m.castShadow=material!==mats.brass; m.receiveShadow=true; g.add(m); } group.add(g); return g; };
  const at=y=>+(out(0,y,y>PADLOW+.01?FRONT*.97:.014).z).toFixed(3);
  // For posing, in a chair's own space. backFront: how far back a spine can go at the middle of the back, by height.
  const size={seat:S,seatEdge:EDGE,seatFront:D,opening:{low:EDGE,high:+(RAIL-.017).toFixed(3),halfWidth:+(halfX(S+.08)-STILE/2).toFixed(3),z:+back(0,S+.08).toFixed(3)},backFront:Object.fromEntries([.6,.65,.7,.8,.9,1,1.05].map(y=>[y,at(y)])),backAt:at,top:TOP,stretcher:.155};
  return {group,dogChair:chair('dogChair',DOG),catChair:chair('catChair',CAT),spare1:chair('spare1',SPARE[0]),spare2:chair('spare2',SPARE[1]),size}; }
