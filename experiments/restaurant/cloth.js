// The red tablecloth on the main table, simulated (cloth-sim.js), and the white pleated under-skirt, which stands still.
// It opens already settled (cloth-rest.js) and costs nothing until it is touched or dropped.
import * as THREE from 'three';
import {TABLE,COLOUR} from './layout.js';
import {clothSim,MAIN,FINE,underSkirt} from './cloth-sim.js';
import {random,sheet} from './draped-table.js';
import packed from './cloth-rest.js';
const TAU=Math.PI*2, SECT=320, BAND=.11, REPEAT=24;
function canvas(w,h,draw,colour){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; if(colour) t.colorSpace=THREE.SRGBColorSpace; return t; }
// Plain weave: threads over and under, a little uneven.
function weave(threads=32,deep=1){ const n=512, rnd=random(5), H=new Float32Array(n*n), wob=[...Array(threads*2)].map(()=>.75+rnd()*.5), p=n/threads;
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const i=Math.floor(x/p),j=Math.floor(y/p),u=(x/p)%1-.5,w=(y/p)%1-.5, up=(i+j)%2, a=Math.sqrt(Math.max(0,1-4*u*u))*(up?1:.55)*wob[i], b=Math.sqrt(Math.max(0,1-4*w*w))*(up?.55:1)*wob[threads+j]; H[y*n+x]=Math.max(a,b); }
  return canvas(n,n,(g)=>{ const d=g.createImageData(n,n); for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const X=(H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n])*deep,Y=(H[((y+1)%n)*n+x]-H[((y+n-1)%n)*n+x])*deep,l=Math.hypot(X,Y,1),k=4*(y*n+x); d.data[k]=127.5-127.5*X/l; d.data[k+1]=127.5+127.5*Y/l; d.data[k+2]=127.5+127.5/l; d.data[k+3]=255; } g.putImageData(d,0,0); }); }
// Damask: a tone-on-tone pattern of round medallions and clouds that only shows in how the cloth shines.
function damask(back,front){ return canvas(1024,1024,(g,w)=>{ g.fillStyle=back; g.fillRect(0,0,w,w); g.strokeStyle=g.fillStyle=front; g.lineCap=g.lineJoin='round';
  const medal=(x,y,r)=>{ g.save(); g.translate(x,y); g.lineWidth=r*.055; for(const q of [1,.86]){ g.beginPath(); g.arc(0,0,r*q,0,TAU); g.stroke(); } for(let i=0;i<8;i++){ g.rotate(TAU/8); g.beginPath(); g.moveTo(0,-r*.2); g.bezierCurveTo(r*.3,-r*.35,r*.2,-r*.68,0,-r*.76); g.bezierCurveTo(-r*.2,-r*.68,-r*.3,-r*.35,0,-r*.2); g.fill(); } g.beginPath(); g.arc(0,0,r*.13,0,TAU); g.fill(); g.restore(); };
  const cloud=(x,y,s,f)=>{ g.save(); g.translate(x,y); g.scale(f*s,s); g.lineWidth=9; for(const [a,b,r] of [[-46,0,30],[0,-20,38],[48,2,28]]){ g.beginPath(); for(let t=0;t<=1;t+=.04){ const an=Math.PI*.9+t*TAU*1.35,q=r*(1-t*.8); g[t?'lineTo':'moveTo'](a+Math.cos(an)*q,b+Math.sin(an)*q); } g.stroke(); } g.beginPath(); g.moveTo(-88,32); g.bezierCurveTo(-40,48,40,24,96,36); g.stroke(); g.restore(); };
  for(const [x,y] of [[256,256],[768,768]]) medal(x,y,150); for(const [x,y,f] of [[768,190,1],[256,702,-1],[768,330,-1],[256,842,1]]) cloud(x,y,1.05,f); }); }
// The strip along the hem. Up in the picture is up the cloth; the top row is plain, and goes on over the whole cloth.
function border(kind){ const colour=kind==='colour', W=1024, H=512, mm=H/(BAND*1000), base=colour?'#87212b':'#000', gold=colour?'#c39a55':'#00f'; const t=canvas(W,H,g=>{ const y=v=>H-v*mm, bar=(a,b,c)=>{ g.fillStyle=c; g.fillRect(0,y(b),W,(b-a)*mm); };
    bar(0,BAND*1000,base); if(colour){ bar(0,13,'#6f1820'); bar(12.4,13.4,'#4c0f15'); g.fillStyle='#9c3a42'; for(let i=0;i<128;i++) g.fillRect(i*8,y(11.4),5,3.2); }
    bar(25,29,gold); bar(51,52.6,gold); if(colour) bar(29,51,'#7a1b25');
    // key pattern between the two gold lines
    g.strokeStyle=colour?'#5a1219':'#000'; g.lineWidth=2.1*mm; g.lineJoin='miter'; const n=10,p=W/n,a=31.5,b=48.5; for(let i=0;i<n;i++){ const X=i*p,s=q=>X+q*p; g.beginPath(); g.moveTo(s(-.02),y(a)); g.lineTo(s(.1),y(a)); g.lineTo(s(.1),y(b)); g.lineTo(s(.82),y(b)); g.lineTo(s(.82),y(a)); g.lineTo(s(.34),y(a)); g.lineTo(s(.34),y((a+b)/2+1)); g.lineTo(s(.6),y((a+b)/2+1)); g.stroke(); g.beginPath(); g.moveTo(s(.82),y(a)); g.lineTo(s(1.02),y(a)); g.stroke(); } },colour);
  t.wrapT=THREE.ClampToEdgeWrapping; t.channel=1; return t; }
// Where a fold turns away, a sliver of its back can show and be lit from the wrong side: a dark hairline. Such slivers keep the light of the front.
function clean(m){ m.onBeforeCompile=s=>{ s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ?','( gl_FrontFacing || dot( normalize( vNormal ), normalize( vViewPosition ) ) > -.2 ) ?')); }; return m; }
export function make(){ const group=new THREE.Group(); group.name='tablecloth'; const sim=clothSim(MAIN);
  const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0)), q=new Int16Array(bytes.buffer); if(q.length===sim.x.length) sim.set(Float32Array.from(q,a=>a/FINE)); else { console.warn('cloth-rest.js does not fit the cloth: run bake() again'); sim.flat(.3); for(let i=0;i<120;i++) sim.step(); }
  // --- drawn finer than it is simulated: a smooth curve through the points, first round each ring, then from ring to ring
  const rings=sim.rings, K=rings.length, edge=rings.findIndex(g=>g.t!==undefined), rows=[0,2,4,5,6,7,7.5]; for(let f=8;f<K-1+.01;f+=1/3) rows.push(Math.min(K-1,f));
  const J=rows.length, HEM=3, W=SECT+1, n=W*(J+HEM), P=new Float32Array(n*3), D=new Float32Array(n*3), uv=new Float32Array(n*2), uv1=new Float32Array(n*2), idx=[], R=new Float32Array(K*SECT*3), S=new Float32Array(sim.x.length);
  const cat=t=>[(-t+2*t*t-t*t*t)/2,(2-5*t*t+3*t*t*t)/2,(t+4*t*t-3*t*t*t)/2,(t*t*t-t*t)/2], cl=k=>Math.max(0,Math.min(K-1,k));
  const mix=rows.map(f=>{ const a=Math.min(K-2,Math.floor(f)); return {k:[cl(a-1),a,a+1,cl(a+2)],w:cat(f-a)}; }), turn=rings.map(g=>[...Array(SECT/g.n>=1&&g.n>1?SECT/g.n:1)].map((_,i,l)=>cat(i/l.length)));
  { const far=rows.map((f,j)=>i=>{ const a=i/SECT*TAU,h=MAIN.hem(a),s=k=>{ const g=rings[k]; return g.t===undefined?g.s:.792+(h-.792)*g.t; },k=Math.min(K-2,Math.floor(f)); return s(k)+(s(k+1)-s(k))*(f-k); });
    for(let j=0;j<J+HEM;j++) for(let i=0;i<W;i++){ const k=2*(j*W+i),a=i/SECT*TAU,s=far[Math.min(j,J-1)](i),up=j<J?MAIN.hem(a)-s:[.001,.003,.013][j-J]; uv[k]=Math.sin(a)*(s+(j<J?0:.002))/.07; uv[k+1]=Math.cos(a)*s/.07; uv1[k]=a/TAU*REPEAT; uv1[k+1]=up/BAND; } }
  for(let j=0;j<J+HEM-1;j++) for(let i=0;i<SECT;i++){ const a=j*W+i,b=a+1,c=a+W,d=c+1; if(j) idx.push(a,c,b); idx.push(b,c,d); }
  const geo=new THREE.BufferGeometry(), pos=new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage), nor=new THREE.BufferAttribute(D,3).setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position',pos); geo.setAttribute('normal',nor); geo.setAttribute('uv',new THREE.BufferAttribute(uv,2)); geo.setAttribute('uv1',new THREE.BufferAttribute(uv1,2)); geo.setIndex(idx); geo.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.8,0),1.6);
  const rc=TABLE.r-.018, yc=TABLE.top-.018, RR=.0225;
  function draw(){ const {x,before,alpha:al}=sim; for(let i=0;i<S.length;i++) S[i]=before[i]+(x[i]-before[i])*al;
    for(let r=0;r<K;r++){ const g=rings[r],o=r*SECT*3; if(g.n===1){ for(let i=0;i<SECT;i++) for(let c=0;c<3;c++) R[o+3*i+c]=S[c]; continue; } const m=SECT/g.n; for(let i=0;i<g.n;i++){ const a=3*(g.start+(i+g.n-1)%g.n),b=3*(g.start+i),d=3*(g.start+(i+1)%g.n),e=3*(g.start+(i+2)%g.n); for(let u=0;u<m;u++){ const w=turn[r][u],k=o+3*(i*m+u); for(let c=0;c<3;c++) R[k+c]=S[a+c]*w[0]+S[b+c]*w[1]+S[d+c]*w[2]+S[e+c]*w[3]; } } }
    for(let j=0;j<J;j++){ const {k,w}=mix[j], a=k[0]*SECT*3,b=k[1]*SECT*3,d=k[2]*SECT*3,e=k[3]*SECT*3,o=j*W*3; for(let i=0;i<SECT*3;i++) P[o+i]=R[a+i]*w[0]+R[b+i]*w[1]+R[d+i]*w[2]+R[e+i]*w[3];
      for(let i=0;i<SECT*3;i+=3){ const X=P[o+i],Y=P[o+i+1],Z=P[o+i+2],s=Math.sqrt(X*X+Z*Z); if(Y>yc+RR||Y<yc-.01) continue; if(s<=rc) P[o+i+1]=yc+RR; else { const u=s-rc,v=Math.max(0,Y-yc),l=Math.sqrt(u*u+v*v); if(l<RR&&l>1e-6){ const f=(rc+u/l*RR)/s; P[o+i]=X*f; P[o+i+2]=Z*f; if(v) P[o+i+1]=yc+v/l*RR; } } } // keeps the drawn curve off the wood
      P[o+SECT*3]=P[o]; P[o+SECT*3+1]=P[o+1]; P[o+SECT*3+2]=P[o+2]; }
    for(let j=0;j<J;j++){ const o=j*W,u=Math.max(0,j-1)*W,d=Math.min(J-1,j+1)*W; for(let i=0;i<SECT;i++){ const l=3*(o+(i+SECT-1)%SECT),r=3*(o+i+1),a=3*(u+i),b=3*(d+i),k=3*(o+i); const ux=P[r]-P[l],uy=P[r+1]-P[l+1],uz=P[r+2]-P[l+2],wx=P[b]-P[a],wy=P[b+1]-P[a+1],wz=P[b+2]-P[a+2]; let X=wy*uz-wz*uy,Y=wz*ux-wx*uz,Z=wx*uy-wy*ux; const q=Math.sqrt(X*X+Y*Y+Z*Z); if(j&&q>1e-14){ D[k]=X/q;D[k+1]=Y/q;D[k+2]=Z/q; } else { D[k]=0;D[k+1]=1;D[k+2]=0; }
        if(j===J-1){ const w=Math.sqrt(wx*wx+wy*wy+wz*wz)||1,tx=wx/w,ty=wy/w,tz=wz/w,nx=D[k],ny=D[k+1],nz=D[k+2]; for(let e=0;e<HEM;e++){ const m=k+3*W*(e+1),dn=[.0014,0,-.013][e],bk=[-.0018,-.0036,-.0032][e],s=e?0:1,f=e?-1:-.2; P[m]=P[k]+tx*dn+nx*bk;P[m+1]=P[k+1]+ty*dn+ny*bk;P[m+2]=P[k+2]+tz*dn+nz*bk; D[m]=tx*s+nx*f;D[m+1]=ty*s+ny*f;D[m+2]=tz*s+nz*f; } } }
      for(let e=0;e<=(j===J-1?HEM:0);e++){ const a=3*(o+e*W),b=a+SECT*3; for(let c=0;c<3;c++){ P[b+c]=P[a+c]; D[b+c]=D[a+c]; } } }
    pos.needsUpdate=nor.needsUpdate=true; }
  const thread=weave(); const shine=damask('#1c1c1c','#4c4c4c'), rough=damask('#00d000','#00a800'); for(const t of [shine,rough]) t.repeat.set(.07/.34,-.07/.34);
  const red=new THREE.MeshPhysicalMaterial({name:'red cloth',map:border('colour'),metalnessMap:border('metal'),metalness:.75,roughness:.95,roughnessMap:rough,normalMap:thread,normalScale:new THREE.Vector2(.35,.35),sheen:.7,sheenColor:new THREE.Color('#c8404c'),sheenColorMap:shine,sheenRoughness:.42,side:THREE.DoubleSide});
  clean(red); const cloth=new THREE.Mesh(geo,red); cloth.name='tablecloth red'; cloth.castShadow=cloth.receiveShadow=true;
  // --- the under-skirt: soft pleats, each its own width and depth, gathered at the top and opening a little to the floor
  const rnd=random(11), PL=54, COL=PL*9, wide=[...Array(PL)].map(()=>.75+rnd()*.5), sum=wide.reduce((a,b)=>a+b), start=[]; wide.reduce((a,b,i)=>(start[i]=a/sum,a+b),0); const deep=wide.map(w=>w*(.8+rnd()*.4)), lean=wide.map(()=>(rnd()-.5)*.012), low=wide.map(()=>rnd()*.006);
  const ROW=[0,.05,.12,.24,.38,.52,.66,.8,.92,1], shade=[], TOP=TABLE.top-.03;
  const skirtGeo=sheet(ROW.length,COL,(j,i,u,p)=>{ const c=Math.floor(i/9),f=(i%9)/9,w=wide[c]/sum,t=ROW[j]; const fold=.5-.5*Math.cos(f*TAU), round=Math.pow(fold,.72), amp=(.011+.017*t)*deep[c], a=(start[c]+f*w)*TAU+Math.sin(f*TAU)*.006*t+lean[c]*fold*t, q=underSkirt(TOP-t*TOP)-.03+amp*round+.018*t*t+.004*Math.sin(3*a+t*2);
    p[0]=Math.sin(a)*q; p[1]=TOP-t*(TOP-.016-low[c]*fold); p[2]=Math.cos(a)*q; p[3]=a/TAU*70; p[4]=p[1]*14; });
  for(let j=0;j<ROW.length;j++) for(let i=0;i<=COL;i++){ const f=(i%9)/9,v=.5-.5*Math.cos(f*TAU),k=(.5+.5*Math.pow(v,.8))*Math.min(1,.62+ROW[j]*.55); shade.push(k,k*.985,k*.97); } skirtGeo.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
  const skirt=new THREE.Mesh(skirtGeo,clean(new THREE.MeshStandardMaterial({name:'white skirt',color:COLOUR.skirt,roughness:.88,vertexColors:true,normalMap:thread,normalScale:new THREE.Vector2(.2,.2),side:THREE.DoubleSide}))); skirt.name='tablecloth skirt'; skirt.castShadow=skirt.receiveShadow=true;
  const stands=skirtGeo.attributes.position.array.slice(); let dented=false;
  // Knees push the under-skirt in, straight towards the middle.
  function dent(caps){ if(!caps.length&&!dented) return; dented=caps.length>0; const a=skirtGeo.attributes.position, A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),l=new THREE.Line3(); const cs=caps.map(c=>{ const v=q=>Array.isArray(q)?new THREE.Vector3(...q):q; return {l:new THREE.Line3(v(c.a),v(c.b)),r:c.r+.012}; }); const w=COL+1, rowsN=ROW.length, inn=new Float32Array(a.count);
    for(let i=0;i<a.count;i++){ A.fromArray(stands,3*i); const q=Math.hypot(A.x,A.z); let s=q; for(const c of cs) for(let g=0;g<45;g++){ const e=q-g*.01; B.set(A.x*e/q,A.y,A.z*e/q); c.l.closestPointToPoint(B,true,C); if(C.distanceTo(B)<c.r) s=Math.min(s,e-.01); } inn[i]=q-s; }
    for(let m=0;m<4;m++){ const o=inn.slice(); for(let j=0;j<rowsN;j++) for(let i=0;i<w;i++){ const at=(J,I)=>o[Math.max(0,Math.min(rowsN-1,J))*w+(I+COL)%COL]; inn[j*w+i]=Math.max(o[j*w+i],(at(j,i-3)+at(j,i+3)+at(j-1,i)+at(j+1,i))/4); } } // the dent fades out into the pleats round it
    for(let i=0;i<a.count;i++){ const X=stands[3*i],Z=stands[3*i+2],q=Math.hypot(X,Z),f=(q-Math.min(inn[i],q-.2))/q; a.setXYZ(i,X*f,stands[3*i+1],Z*f); } a.needsUpdate=true; skirtGeo.computeVertexNormals(); }
  group.add(skirt,cloth); draw();
  const cast=new THREE.Raycaster(), hit=ray=>{ cast.ray.copy(ray); return cast.intersectObject(cloth,false)[0]?.point; }, plane=new THREE.Plane(), to=new THREE.Vector3(); let holding=false;
  const api={group,mesh:cloth,skirt,sim,material:red,
    update(dt){ if(sim.advance(dt)) draw(); },
    get awake(){ return sim.awake; },
    drop(height=.5){ holding=false; sim.drop(height); },
    // A finger or the mouse on the hanging part. dragStart answers true when it took hold, so the page can stop turning the camera.
    dragStart(ray){ const p=hit(ray); if(!p||p.y>TABLE.top-.03) return false; plane.setFromNormalAndCoplanarPoint(ray.direction.clone().setY(0).normalize(),p); sim.grab(p.toArray()); return holding=true; },
    dragMove(ray){ if(holding&&ray.intersectPlane(plane,to)) sim.moveTo(to.toArray()); },
    dragEnd(){ if(holding){ holding=false; sim.release(); } },
    poke(ray,strength=1){ const p=hit(ray); if(!p||p.y>TABLE.top-.02) return false; const d=ray.direction; sim.push(p.toArray(),[d.x+d.z*.6,.35,d.z-d.x*.6],1.7*strength); return true; },
    breeze(amount=0){ sim.breeze(amount); },
    settle(seconds=1){ for(let i=Math.round(seconds*60);i>0&&sim.awake;i--) sim.step(); sim.alpha=1; draw(); return sim.awake; },
    setCapsules(list=[]){ sim.setCapsules(list); dent(list); } };
  return api; }
