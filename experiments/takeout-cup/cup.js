// The takeaway cup: a paper cup, a snap-on lid with a cross slit, and a bendy straw. Three separate, hollow pieces, each with a real thickness.
// Worked out in millimetres, y up, the middle of the cup's foot at 0,0,0; built in metres. The front of the label faces +z.
//   const c=makeCup({map,kind:'soda'}); scene.add(c.group);
//   c.straw   its own Y axis runs along the straw and its origin is the middle of the lid's slit, so it goes in and out along its own Y
//   c.seat(pull,lift)   straw pulled out `pull` mm, lid (and a straw in it) lifted `lift` mm. The four flaps of the slit follow the straw
//   c.gaps(pull,lift)   how far apart the parts are, in mm
import * as THREE from 'three';
import {mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
const rad=Math.PI/180, TAU=2*Math.PI, V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));

// ---- sizes, in mm (measured on the sheets, scaled to a normal 16 oz cup) ----
export const RIM=130, FLOOR=8, SEAM={soda:260,coffee:180}, PAPER=.6;
export const wall=y=>34.9+(y-9)*.0928, BEAD={r:46.2,y:RIM-1.7,s:1.7};          // outside of the cup, and its rolled rim
export const STRAW={r:4.35,in:4.05,bell:4.95,above:29,bend:43,arc:13.5,top:35,tilt:13};  // `above`: from the lid to the bend. `bell`: the ridges
const PLATE=6.4, ARM=10, HINGE=ARM*Math.SQRT1_2, FLAP=.35;                      // the slit: height over the rim, half its length, how far the folds are from the middle, thickness
const LEAN=[Math.sin(STRAW.tilt*rad),Math.cos(STRAW.tilt*rad)], SLOT=RIM+PLATE;
export const DEPTH=(SLOT-FLOOR-.1-STRAW.r*LEAN[0])/LEAN[1];                     // from the slit to the straw's foot, when it stands on the floor of the cup

// Rounds the corners of an outline. Each point is [r, y, rounding].
function round(p,n=2,closed=false){ const out=[]; p.forEach(([x,y,q=0],i)=>{ const a=p[i-1]||closed&&p.at(-1), b=p[i+1]||closed&&p[0]; if(!q||!a||!b) return out.push([x,y]);
  const la=Math.hypot(a[0]-x,a[1]-y), lb=Math.hypot(b[0]-x,b[1]-y), k=Math.min(q,la*.49,lb*.49), A=[x+(a[0]-x)*k/la,y+(a[1]-y)*k/la], B=[x+(b[0]-x)*k/lb,y+(b[1]-y)*k/lb];
  for(let j=0;j<=n;j++){ const t=j/n, u=1-t; out.push([0,1].map(c=>u*u*A[c]+2*u*t*[x,y][c]+t*t*B[c])); } }); return out; }
// Turns an outline round the y axis. angles: degrees, 0 is the front, growing towards +x. shift(r,y,angle) can move points.
function turn(line,angles,{closed=false,shift,uv,shade}={}){ const n=line.length, P=[], U=[], I=[], C=[]; for(const a of angles){ const s=Math.sin(a*rad), c=Math.cos(a*rad); for(const [r,y] of line){ const [R,Y]=shift?shift(r,y,a):[r,y]; P.push(R*s,Y,R*c); if(shade){ const k=shade(r,y,a); C.push(k,k,k); } U.push(...(uv?uv(a,y):[a/360,y/RIM])); } }
  for(let i=0;i<angles.length-1;i++) for(let j=0;j<(closed?n:n-1);j++){ const a=i*n+j, b=i*n+(j+1)%n, c=a+n, d=b+n; for(const t of [[a,c,b],[b,c,d]]){ const q=t.map(k=>P.slice(k*3,k*3+3).map(x=>Math.round(x*1e4)).join()); if(new Set(q).size===3) I.push(...t); } }
  return finish(P,U,I,32,C); }
function finish(P,U,I,crease=32,C=[]){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); if(C.length) g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); return mergeVertices(toCreasedNormals(g,crease*rad),1e-5).scale(.001,.001,.001); }
const steps=(n,more=[])=>[...new Set([...Array(n+1)].map((_,i)=>i*360/n).concat(more))].sort((a,b)=>a-b);

function makeWall(kind){ // the printed paper: a cone with a glued overlap, and a foot that is pressed in a little. The picture is cut along that overlap, so every point has one place in it (js/label.js needs that)
  const seam=SEAM[kind], line=[[wall(0)-.35,.5],[wall(9)-.35,8.7],[wall(9.2),9.1],...[...Array(23)].map((_,i)=>[wall(12+i*5),12+i*5]),[wall(RIM-3.4)+.1,RIM-3.4]];
  const lap=(r,y,a)=>{ const d=(a-seam+360)%360; return [r+(a>seam||d<300?.32*clamp(1-d/11)*Math.max(.2,clamp((RIM-4-y)/5)):0),y]; };
  return turn(line,steps(120,[seam-.03,seam-.015,seam+.02]),{shift:lap,uv:(a,y)=>[a/360+(a>seam-.02?-.5:.5),y/RIM]}); }
function makePaper(){ // everything not printed: the rolled rim, the inside, the floor and the hollow foot
  const b=[]; for(let a=-125;a<=165;a+=290/14) b.push([BEAD.r+BEAD.s*Math.cos(a*rad),BEAD.y+BEAD.s*Math.sin(a*rad)]); const w=y=>wall(y)-PAPER;
  const line=[...b,[w(RIM-4),RIM-4],...[...Array(22)].map((_,i)=>[w(122-i*5),122-i*5]),...round([[w(17),17],[w(FLOOR),FLOOR,1.4],[0,FLOOR]],3).slice(1,-1),[0,FLOOR],[0,FLOOR-.6],[w(7)-.7,FLOOR-.6],[w(0)-1,.3],[w(0)-.75,0],[wall(0)-.6,0],[wall(0)-.35,.5]];
  // Less light reaches the bottom of a cup. This is in the model as vertex colours, so it is dark in any scene.
  return turn(line,steps(96),{shade:(r,y)=>y<FLOOR-.2?.55:y>RIM-3||y<=.5?1:.4+.6*clamp((y-FLOOR)/(RIM-3-FLOOR))**1.25}); }

function makeLid(){ // one sheet of plastic, drawn as its middle line and thickened to both sides
  const mid=round([[50.5,-8.9],[49.5,-5,.8],[48.05,-4.1,.5],[48.42,-2.9,.5],[48.42,-.9,1.2],[47.3,.45,1],[45.1,.45,1.2],[43.7,-.75,.8],[42.2,.2,.7],[40.2,6.6,1],[39.2,7.6,.8],[37.9,7.6,.6],[37.1,6.2,.6],[35.8,6.1,.4],[35.4,4.9,.4],[31.2,4.9,.4],[30.8,5.8,.4],[13.3,5.8,.4],[12.6,PLATE,.4],[11,PLATE]]);
  const side=(k)=>mid.map((p,i)=>{ const a=mid[Math.max(0,i-1)], b=mid[Math.min(mid.length-1,i+1)], x=b[0]-a[0], y=b[1]-a[1], l=Math.hypot(x,y); return [p[0]-y/l*k*-1,p[1]+x/l*k*-1]; });
  const top=side(.25), under=side(-.25); top.push([0,PLATE+.25]); under.push([0,PLATE-.25]);                   // r 0 stands for the edge of the slit's square opening
  const nub=a=>1-Math.abs(((a+5)%10+10)%10-5)/5;
  const shift=(r,y,a)=>{ const q=((a%90)+90)%90; if(r<5) return [HINGE/Math.cos((q-45)*rad),y];
    if(r>47.4&&y<-4.3&&y>-7.6){ const k=Math.sin((y+4.3)/-3.3*Math.PI); return [r-.75*k*clamp(nub(a)*1.7-.7),y]; }       // grips round the skirt
    if(r>31.4&&r<35.2&&y<5.4&&y>4) return [r,y+.95*clamp((15-Math.abs(q-45))/2.6)]; return [r,y]; };                  // four raised bars in the ring
  return turn([...top,...under.reverse()],steps(144),{closed:true,shift,shade:(r,y,a)=>r>47.4&&y<-4.3&&y>-7.6?1-.3*nub(a):r>30.9&&r<35.7&&y<5.6?.8:r>41.2&&r<44.8&&y<.6?.74:r>47.4?.93:1}); }

// One flap: a triangle hinged on the square's edge, tip in the middle. bend is in degrees; most of it is right at the fold.
const FN=9, FM=6, FOLD=2.4, LONG=HINGE-.28;
function flapPoints(k,bend,put){ const dir=(45+90*k)*rad, D=[Math.sin(dir),Math.cos(dir)], S=[D[1],-D[0]], th=Math.max(1e-5,bend*rad);
  for(let i=0;i<=FN;i++){ const a=i/FN*LONG, f=Math.min(1,a/FOLD), ang=th*f, x=a<FOLD?FOLD/th*Math.sin(ang):FOLD/th*Math.sin(th)+(a-FOLD)*Math.cos(th), y=a<FOLD?FOLD/th*(1-Math.cos(ang)):FOLD/th*(1-Math.cos(th))+(a-FOLD)*Math.sin(th), half=HINGE-a-.13;
    for(let j=0;j<=FM;j++) for(const t of [1,-1]){ const s=(j/FM*2-1)*half, h=t*FLAP/2, inn=HINGE-x-h*Math.sin(ang), Y=-y+h*Math.cos(ang); put(D[0]*inn+S[0]*s,Y,D[1]*inn+S[1]*s); } } }
function makeFlaps(){ const P=[], U=[], I=[], C=[], per=(FN+1)*(FM+1)*2; for(let k=0;k<4;k++){ flapPoints(k,0,(...p)=>{ P.push(...p); U.push(0,0); }); for(let i=0;i<=FN;i++) for(let j=0;j<=FM;j++){ const s=j===0||j===FM||i===FN?.5:i===0?.86:1; C.push(s,s,s,s,s,s); } const id=(i,j,t)=>k*per+(i*(FM+1)+j)*2+t, quad=(a,b,c,d)=>I.push(a,b,c,b,d,c);
    for(let i=0;i<FN;i++) for(let j=0;j<FM;j++){ quad(id(i,j,0),id(i,j+1,0),id(i+1,j,0),id(i+1,j+1,0)); quad(id(i,j,1),id(i+1,j,1),id(i,j+1,1),id(i+1,j+1,1)); }
    for(let i=0;i<FN;i++){ quad(id(i,0,0),id(i+1,0,0),id(i,0,1),id(i+1,0,1)); quad(id(i,FM,0),id(i,FM,1),id(i+1,FM,0),id(i+1,FM,1)); } for(let j=0;j<FM;j++) quad(id(FN,j,0),id(FN,j+1,0),id(FN,j,1),id(FN,j+1,1)); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); return g; }

function makeStraw(){ // a tube along a line that bends; the ridges are where it folds. Local: y along the lower part, 0 at the slit
  const {r,in:hole,bell,above,bend,arc,top}=STRAW, R=arc/(bend*rad), B=bend*rad, N=24, rows=[], ridges=7, sub=4, E=[R*(1-Math.cos(B)),above+R*Math.sin(B)];
  rows.push([0,-DEPTH,0,r],[0,-DEPTH*.5,0,r],[0,0,0,r],[0,above-.6,0,r]);
  for(let i=0;i<=ridges*sub;i++){ const t=i/(ridges*sub), a=t*B, k=(i%sub)/sub; rows.push([R*(1-Math.cos(a)),above+R*Math.sin(a),a,i===0||i===ridges*sub?r:r-.12+(bell-r+.12)*Math.sin(Math.PI*k)**.8]); }
  for(const d of [.6,top]) rows.push([E[0]+d*Math.sin(B),E[1]+d*Math.cos(B),B,r]);
  const P=[], U=[], I=[], tube=(rows,f,inward)=>{ const o=P.length/3; rows.forEach(([x,y,a,q],i)=>{ for(let j=0;j<=N;j++){ const t=j/N*TAU, c=f(q)*Math.cos(t); P.push(x+c*Math.cos(a),y-c*Math.sin(a),f(q)*Math.sin(t)); U.push(Math.min(j,N-j)/N,inward?0:.5); } }); for(let i=0;i<rows.length-1;i++) for(let j=0;j<N;j++){ const a=o+i*(N+1)+j, b=a+1, c=a+N+1, d=c+1; I.push(...(inward?[a,b,c,b,d,c]:[a,c,b,b,c,d])); } return o; };
  const o=tube(rows,q=>q), n=tube(rows.filter((_,i)=>i<4||i>=rows.length-3||(i-4)%2===0),q=>q>r?hole+.35:Math.min(hole,q-.1),true), last=P.length/3-(N+1), end=o+(rows.length-1)*(N+1);
  for(let j=0;j<N;j++) I.push(o+j,o+j+1,n+j, o+j+1,n+j+1,n+j, end+j,last+j,end+j+1, end+j+1,last+j,last+j+1);
  return finish(P,U,I,38); }

export function strawMap(kind){ const c=document.createElement('canvas'); c.width=256; c.height=4; const g=c.getContext('2d'); g.fillStyle='#ebe8e3'; g.fillRect(0,0,256,4); g.fillStyle=kind==='coffee'?'#a5714f':'#bd635b'; for(let i=0;i<4;i++) g.fillRect(28+i*64,0,8,4); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.RepeatWrapping; t.anisotropy=8; return t; }

export function makeCup({map=null,kind='soda',lines=typeof document==='undefined'?null:strawMap(kind)}={}){
  const mat=(name,o)=>Object.assign(new THREE.MeshStandardMaterial(o),{name}), mesh=(name,g,m)=>{ const o=new THREE.Mesh(g,m); o.name=name; o.castShadow=o.receiveShadow=true; return o; }, node=(name,...k)=>{ const o=new THREE.Group(); o.name=name; o.add(...k); return o; };
  const print=mat('Printed paper',{map,color:map?'#fff':'#e9dfca',roughness:.72}), paper=mat('Plain paper',{color:'#e6dfd0',roughness:.6,vertexColors:true}), plastic=mat('Lid plastic',{color:'#dcdbd9',roughness:.34,vertexColors:true,transparent:true,opacity:.76,depthWrite:false}), tube=mat('Straw plastic',{map:lines,emissiveMap:lines,emissive:lines?'#474543':'#000',roughness:.34});
  const cup=node('Cup',mesh('Cup print',makeWall(kind),print),mesh('Cup paper',makePaper(),paper)), flaps=mesh('Lid flaps',makeFlaps(),plastic), lid=node('Lid',mesh('Lid shell',makeLid(),plastic),flaps), straw=node('Straw',mesh('Straw tube',makeStraw(),tube)), group=node(kind==='coffee'?'Coffee cup':'Soda cup',cup,lid,straw);
  flaps.position.y=PLATE/1000; lid.position.y=RIM/1000; const tilt=new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-STRAW.tilt*rad);

  // Clear plastic shows only its nearest surface: first its depth is drawn, then its colour. For drawing on a page; a saved GLB leaves it out.
  const veil=new THREE.MeshBasicMaterial({colorWrite:false}); const veiled=()=>{ plastic.depthWrite=true; for(const o of [...lid.children]){ const v=new THREE.Mesh(o.geometry,veil); v.position.copy(o.position); v.renderOrder=1; o.renderOrder=2; v.name=o.name+' depth'; veil.transparent=true; lid.add(v); } };

  // The flaps are pushed down by the straw just far enough to lie against it. pull null: no straw in the slit.
  const fp=flaps.geometry.attributes.position, hits=(k,bend,tip)=>{ let hit=false; flapPoints(k,bend,(x,y,z)=>{ if(hit) return; const q=x*LEAN[0]+y*LEAN[1]; if(q>tip-.9&&Math.hypot(x-q*LEAN[0],y-q*LEAN[1],z)<STRAW.r+.03) hit=true; }); return hit; };
  const angles=pull=>[0,1,2,3].map(k=>{ const tip=pull===null?99:pull-DEPTH; if(tip>2||!hits(k,3,tip)) return 3; let a=3,b=125; for(let i=0;i<13;i++){ const m=(a+b)/2; hits(k,m,tip)?a=m:b=m; } return b; });
  const setFlaps=(bends,to=fp.array)=>{ let i=0; bends.forEach((b,k)=>flapPoints(k,b,(x,y,z)=>{ to[i++]=x/1000; to[i++]=y/1000; to[i++]=z/1000; })); return to; };
  let shown=''; const flap=pull=>{ const b=angles(pull), s=b.map(x=>x.toFixed(1)).join(); if(s===shown) return b; shown=s; setFlaps(b); fp.needsUpdate=true; flaps.geometry.computeVertexNormals(); flaps.geometry.computeBoundingSphere(); return b; };
  // Where the straw is when it goes through the lid's slit, or leans in the open cup.
  const inLid=(pull=0,lift=0)=>({pos:V(LEAN[0]*pull,SLOT+lift+LEAN[1]*pull,0).multiplyScalar(.001),quat:tilt.clone()});
  const open=(()=>{ const foot=t=>{ const s=Math.sin(t),c=Math.cos(t); return [-(wall(FLOOR+2)-PAPER-1.4-STRAW.r*c),FLOOR+.1+STRAW.r*s]; }, off=t=>{ const [x,y]=foot(t); return (BEAD.r-x)*Math.cos(t)-(BEAD.y-y)*Math.sin(t); }; let a=.2,b=1; for(let i=0;i<40;i++){ const m=(a+b)/2; off(m)>BEAD.s+STRAW.r+.05?a=m:b=m; } return {t:a,foot:foot(a)}; })();
  const inCup=(pull=0)=>{ const s=Math.sin(open.t),c=Math.cos(open.t),d=DEPTH+pull; return {pos:V(open.foot[0]+s*d,open.foot[1]+c*d,0).multiplyScalar(.001),quat:new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-open.t)}; };
  const seat=(pull=0,lift=0)=>{ lid.position.set(0,(RIM+lift)/1000,0); lid.quaternion.identity(); const p=inLid(pull,lift); straw.position.copy(p.pos); straw.quaternion.copy(p.quat); return flap(pull); };

  // Smallest distance between the parts. Points are taken along every edge of the lid and the cup, so nothing slips between two of them.
  const cloud=o=>{ o.updateWorldMatrix(true,true); const out=[], a=V(), b=V(); o.traverse(m=>{ if(!m.isMesh) return; const g=m.geometry, p=g.attributes.position, x=g.index.array; for(let i=0;i<x.length;i+=3) for(let e=0;e<3;e++){ a.fromBufferAttribute(p,x[i+e]).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(p,x[i+(e+1)%3]).applyMatrix4(m.matrixWorld); const n=Math.ceil(a.distanceTo(b)/.0015); for(let k=0;k<n;k++) out.push(a.clone().lerp(b,k/n)); } }); return out; };
  const gaps=(pull=0,lift=0)=>{ seat(pull,lift); group.updateMatrixWorld(true); const back=straw.matrixWorld.clone().invert(), q=V(), near=o=>{ let m=1; for(const p of cloud(o)){ q.copy(p).applyMatrix4(back); const y=q.y*1000, d=Math.hypot(q.x,q.z)*1000-STRAW.r, e=-DEPTH-y; if(y<STRAW.above-1) m=Math.min(m,e>0?Math.hypot(Math.max(0,d),e)/1000:d/1000); } return m*1000; };
    let rim=99; const at=lid.children[0]; at.updateWorldMatrix(true,false); const p=at.geometry.attributes.position; for(let i=0;i<p.count;i++){ q.fromBufferAttribute(p,i).applyMatrix4(at.matrixWorld).multiplyScalar(1000); rim=Math.min(rim,Math.hypot(Math.hypot(q.x,q.z)-BEAD.r,q.y-BEAD.y)-BEAD.s); } return {strawCup:near(cup),strawLid:near(lid),lidRim:rim}; };
  seat(); return {group,cup,lid,flaps,straw,materials:{print,paper,plastic,tube,veil},veiled,seat,flap,angles,setFlaps,inLid,inCup,gaps,dispose(){ group.traverse(o=>o.geometry?.dispose()); for(const m of [print,paper,plastic,tube,veil]){ m.map?.dispose(); m.dispose(); } }}; }
