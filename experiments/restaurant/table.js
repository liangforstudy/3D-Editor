// The main table (finished wood underneath too) and what stands on its cloth.
// Two materials do nearly everything: `wood`, and `ware`, one painted atlas (colour + roughness/metalness) shared by every prop, so each prop is a single mesh that can be moved.
import * as THREE from 'three';
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {TABLE,DOG,CAT} from './layout.js';
const TAU=Math.PI*2, A=1024, {sin,cos,abs,max,min,PI}=Math, V=(x,y,z)=>new THREE.Vector3(x,y,z);
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;

// ---------- textures
const canvas=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; };
const texture=(c,colour,wrap)=>{ const t=new THREE.CanvasTexture(c); if(colour) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.wrapS=THREE.RepeatWrapping; t.wrapT=wrap?THREE.RepeatWrapping:THREE.ClampToEdgeWrapping; return t; };
// Noise that repeats every nx by ny cells, so the grain has no seams.
function noise(seed,nx,ny){ const r=rng(seed), g=Float32Array.from({length:nx*ny},()=>r()), s=t=>t*t*(3-2*t);
  return (x,y)=>{ x=(x%1+1)%1*nx; y=(y%1+1)%1*ny; const i=x|0,j=y|0,a=s(x-i),b=s(y-j),i1=(i+1)%nx,j1=(j+1)%ny;
    return (g[j*nx+i]*(1-a)+g[j*nx+i1]*a)*(1-b)+(g[j1*nx+i]*(1-a)+g[j1*nx+i1]*a)*b; }; }
// Grain runs along u. The tone is kept light here, and vertex colours stain it dark.
function grain(){ const N=1024, [c,x]=canvas(N,N), [cr,xr]=canvas(N,N), im=x.createImageData(N,N), ir=xr.createImageData(N,N);
  const w1=noise(7,3,5), w2=noise(19,6,17), fib=noise(31,14,400), pore=noise(53,70,512), broad=noise(77,2,9);
  for(let j=0;j<N;j++) for(let i=0;i<N;i++){ const u=i/N,v=j/N, warp=(w1(u,v)-.5)*.34+(w2(u,v)-.5)*.05;
    const p=(v+warp)*15, f=p-Math.floor(p), ring=f<.78?f/.78:(1-f)/.22;                        // slow rise, sharp late-wood line
    let t=.8-.36*ring**2.2+(fib(u,v)-.5)*.3+(broad(u,v)-.5)*.22; const po=pore(u,v); if(po>.8) t-=(po-.8)*1.5; t=max(.12,min(1.1,t));
    const k=(j*N+i)*4; im.data[k]=min(255,235*t+18); im.data[k+1]=min(255,205*t**1.18+4); im.data[k+2]=min(255,180*t**1.32); im.data[k+3]=255;
    ir.data[k]=ir.data[k+1]=ir.data[k+2]=150+(1-t)*110; ir.data[k+3]=255; }
  x.putImageData(im,0,0); xr.putImageData(ir,0,0); return [texture(c,true,true),texture(cr,false,true)]; }

const SW={white:['#f3efe6',.2,0],gold:['#d9a94e',.28,.85],blue:['#24468f',.22,0],black:['#120d0d',.22,0],red:['#8e1420',.3,0],soy:['#1c0a06',.1,0],tea:['#6b3c0c',.08,0],steel:['#cfccc6',.25,.85],
  twig:['#3a241a',.8,0],petal:['#f3c3c6',.65,0],petalDeep:['#d9626f',.65,0],pollen:['#e8b64a',.7,0],lacquer:['#3a1a13',.24,0],bronze:['#a87c3c',.36,.8],bronzeDark:['#5d431f',.5,.7],leaf:['#40592f',.6,0],wick:['#0c0806',1,0]};
const names=Object.keys(SW), cell=n=>{ const i=names.indexOf(n); return [i*40+4,556,1,1]; };
// Places in the atlas: x, y, width, height in pixels.
const R={pot:[0,0,A,190],vase:[0,200,A,140],cup:[0,350,A,90],plate:[0,450,A,90],dial:[0,584,440,440],napkin:[460,600,256,256],wax:[740,600,24,256],label:[790,600,200,130]};
function atlas(){ const [c,x]=canvas(A,A), [cm,m]=canvas(A,A), r=rng(4242), rm=(ro,me)=>`rgb(0,${ro*255|0},${me*255|0})`;
  x.fillStyle=SW.white[0]; x.fillRect(0,0,A,A); m.fillStyle=rm(.2,0); m.fillRect(0,0,A,A);
  const box=(col,ro,me,a,b,w,h)=>{ x.fillStyle=col; x.fillRect(a,b,w,h); m.fillStyle=rm(ro,me); m.fillRect(a,b,w,h); };
  names.forEach((n,i)=>box(...SW[n],i*40-12,546,40,22));
  const gold=(y,h)=>box(...SW.gold,0,y,A,h), blue=(a,al=1)=>`rgba(${a?'28,58,140':'62,104,186'},${al})`;
  // Everything on a strip is drawn three times over so that it joins up behind.
  const wrap=(px,py,f)=>{ for(const o of [-A,0,A]){ x.save(); x.translate(px+o,py); f(); x.restore(); } };
  const band=(y,h)=>{ x.fillStyle=blue(1); x.fillRect(0,y,A,h); };
  const fret=(y,h,n)=>{ const w=A/n; x.strokeStyle=blue(1); x.lineWidth=max(1.5,h/9); for(let i=0;i<n;i++){ x.beginPath(); [[0,1],[0,0],[.82,0],[.82,.78],[.28,.78],[.28,.36],[.56,.36],[.56,.56]].forEach(([a,b],k)=>x[k?'lineTo':'moveTo'](i*w+a*w+1,y+b*h)); x.moveTo(i*w+1,y+h); x.lineTo(i*w+w+1,y+h); x.stroke(); } };
  const peony=(px,py,s)=>wrap(px,py,()=>{ const q=rng(px*31+py|0||5); for(let ring=3;ring>0;ring--) for(let i=0;i<4+ring*2;i++){ const a=i/(4+ring*2)*TAU+ring*.7+q()*.2, d=ring*s*.26; x.save(); x.rotate(a); x.beginPath(); x.ellipse(d,0,s*.3,s*.27,0,0,TAU); const g=x.createRadialGradient(d-s*.2,0,1,d,0,s*.34); g.addColorStop(0,blue(1,.9)); g.addColorStop(.6,blue(0,.55)); g.addColorStop(1,'rgba(214,226,245,.95)'); x.fillStyle=g; x.fill(); x.strokeStyle=blue(1,.85); x.lineWidth=1.2; x.stroke(); x.restore(); } x.fillStyle=blue(1); x.beginPath(); x.arc(0,0,s*.13,0,TAU); x.fill(); });
  const leaf=(px,py,a,l)=>wrap(px,py,()=>{ x.rotate(a); x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(l*.45,-l*.3,l,0); x.quadraticCurveTo(l*.45,l*.3,0,0); x.fillStyle=blue(l%2>1,.7); x.fill(); x.strokeStyle=blue(1); x.lineWidth=1; x.beginPath(); x.moveTo(0,0); x.lineTo(l,0); x.stroke(); });
  const vine=(y,amp,n,s)=>{ x.strokeStyle=blue(1); x.lineWidth=2; x.beginPath(); for(let i=0;i<=A;i+=4) x[i?'lineTo':'moveTo'](i,y+sin(i/A*TAU*n)*amp); x.stroke();
    for(let i=0;i<n*8;i++){ const u=(i+.5)/(n*8), s2=cos(u*TAU*n); leaf(u*A,y+sin(u*TAU*n)*amp,(i%2?1:-1)*(.9+r()*.5)+s2*.4,s*(.5+r()*.35)); }
    for(let i=0;i<n*2;i++) peony((i+.5)/(n*2)*A,y+(i%2?-1:1)*amp*.75,s*(i%2?.62:.78)); };
  // Strips run from the top of the piece (small y) down.
  gold(0,5); band(9,3); fret(17,20,40); band(41,3); vine(104,26,3,40); band(166,2); for(let i=0;i<32;i++){ x.fillStyle=blue(0,.75); x.beginPath(); x.ellipse(i*32+16,190,13,20,0,0,TAU); x.fill(); x.strokeStyle=blue(1); x.lineWidth=2; x.stroke(); }
  gold(200,4); band(208,3); vine(268,20,3,30); band(322,3); band(329,6);
  gold(350,5); band(359,2); fret(365,13,44); band(382,2); vine(410,9,5,15); band(434,3);
  gold(450,4); band(457,2); fret(462,10,60); band(475,2); vine(488,3,9,8); band(500,1.5); 
  { const [a,b,w]=R.dial, cx=a+w/2, cy=b+w/2; x.save(); m.save(); for(const q of [x,m]){ q.beginPath(); q.rect(a,b,w,w); q.clip(); }
    box('#9a7436',.38,.75,a,b,w,w); const g=x.createRadialGradient(cx-40,cy-50,20,cx,cy,w/2); g.addColorStop(0,'rgba(222,178,98,.45)'); g.addColorStop(1,'rgba(60,36,14,.35)'); x.fillStyle=g; x.fillRect(a,b,w,w);
    for(let i=0;i<150;i++){ const d=r()*w/2; x.strokeStyle=r()>.5?'rgba(255,220,150,.10)':'rgba(40,22,8,.12)'; x.lineWidth=.6+r(); x.beginPath(); const s=r()*TAU; x.arc(cx,cy,d,s,s+1+r()*4); x.stroke(); }
    const both=(d,lw)=>{ for(const [q,s] of [[x,'#3f2a10'],[m,rm(.62,.55)]]){ q.strokeStyle=s; q.lineWidth=lw; q.beginPath(); q.arc(cx,cy,d,0,TAU); q.stroke(); } };
    both(212,2.5); both(178,2.5); both(206,1); both(184,1); both(62,2); both(57,1); both(20,1.5);
    for(const [q,s] of [[x,'#3f2a10'],[m,rm(.62,.55)]]){ q.strokeStyle=s; q.lineWidth=2; for(let i=0;i<40;i++){ q.save(); q.translate(cx,cy); q.rotate(i/40*TAU); q.beginPath(); [[-13,-188],[-13,-202],[10,-202],[10,-190],[-6,-190],[-6,-196],[3,-196]].forEach(([p,o],k)=>q[k?'lineTo':'moveTo'](p,o)); q.stroke(); q.restore(); }
      for(let i=0;i<8;i++){ q.save(); q.translate(cx,cy); q.rotate(i/8*TAU); q.beginPath(); q.moveTo(0,-20); q.bezierCurveTo(-24,-30,-14,-50,0,-55); q.bezierCurveTo(14,-50,24,-30,0,-20); q.stroke(); q.restore(); } }
    x.restore(); m.restore(); }
  { const [a,b,w,h]=R.napkin; box('#9c1c26',.85,0,a-6,b-6,w+12,h+12); for(let i=0;i<8;i++) for(let j=0;j<8;j++){ x.strokeStyle='rgba(214,96,92,.34)'; x.lineWidth=1.5; x.beginPath(); x.arc(a+i*32+16,b+j*32+16,10,0,TAU); x.moveTo(a+i*32+16,b+j*32+4); x.lineTo(a+i*32+28,b+j*32+16); x.lineTo(a+i*32+16,b+j*32+28); x.lineTo(a+i*32+4,b+j*32+16); x.closePath(); x.stroke(); }
    box('#d6a650',.5,.4,a-6,b+h-15,w+12,5); }
  { const [a,b,w,h]=R.wax; box('#efe3c6',.45,0,a-4,b-4,w+8,h+8); const g=x.createLinearGradient(0,b,0,b+h); g.addColorStop(0,'#ffd08a'); g.addColorStop(.3,'rgba(255,214,150,0)'); x.fillStyle=g; x.fillRect(a-4,b-4,w+8,h+8); }
  { const [a,b,w,h]=R.label; box('#b01b22',.55,0,a,b,w,h); x.strokeStyle='#e2b559'; x.lineWidth=5; x.strokeRect(a+7,b+7,w-14,h-14); x.fillStyle='#f0cf86'; x.font='bold 74px serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('醤油',a+w/2,b+h/2+4); }
  return [texture(c,true),texture(cm,false)]; }

// ---------- shapes
const indexed=g=>{ if(!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); g.morphAttributes={}; for(const k in g.attributes) if(!['position','normal','uv','color'].includes(k)) g.deleteAttribute(k); return g; };
const join=gs=>mergeGeometries(gs.map(indexed),false);
const put=(g,x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1)=>g.applyMatrix4(new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(s,s,s)));
// Squeezes a shape's 0..1 uvs into a place in the atlas.
const on=(g,place)=>{ const [x,y,w,h]=typeof place==='string'?(R[place]||cell(place)):place, u=g.attributes.uv; for(let i=0;i<u.count;i++) u.setXY(i,(x+u.getX(i)*w)/A,1-(y+(1-u.getY(i))*h)/A); return g; };
const flip=g=>{ const u=g.attributes.uv; for(let i=0;i<u.count;i++) u.setY(i,1-u.getY(i)); return g; };       // strips read from the rim inwards
const curve=(pts,n)=>new THREE.SplineCurve(pts.map(p=>new THREE.Vector2(...p))).getSpacedPoints(n);
const turned=(pts,seg,n)=>new THREE.LatheGeometry(n?curve(pts,n):pts.map(p=>new THREE.Vector2(...p)),seg);
const ball=(r,w=10,h=8)=>new THREE.SphereGeometry(r,w,h);
// The other side of a thin sheet.
const sheet=g=>{ const b=indexed(g.clone()), i=b.index.array, n=b.attributes.normal; for(let k=0;k<i.length;k+=3) [i[k],i[k+1]]=[i[k+1],i[k]]; for(let k=0;k<n.count;k++) n.setXYZ(k,-n.getX(k),-n.getY(k),-n.getZ(k)); return join([g,b]); };
// A tube along points whose radius changes; flat squashes it sideways.
function hose(pts,rad,len,seg,flat=1){ const c=new THREE.CatmullRomCurve3(pts), f=c.computeFrenetFrames(len), P=[],U=[],I=[];
  for(let i=0;i<=len;i++){ const t=i/len,p=c.getPointAt(t),r=typeof rad==='number'?rad:rad(t); for(let j=0;j<=seg;j++){ const a=j/seg*TAU; p.clone().addScaledVector(f.normals[i],cos(a)*r).addScaledVector(f.binormals[i],sin(a)*r*flat).toArray(P,P.length); U.push(j/seg,t); } }
  for(let i=0;i<len;i++) for(let j=0;j<seg;j++){ const a=i*(seg+1)+j,b=a+seg+1; I.push(a,a+1,b,b,a+1,b+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); closeSeam(g,len+1,seg+1); return g; }
function closeSeam(g,rows,cols){ const n=g.attributes.normal,a=V(),b=V(); for(let i=0;i<rows;i++){ const p=i*cols,q=p+cols-1; a.fromBufferAttribute(n,p).add(b.fromBufferAttribute(n,q)).normalize(); n.setXYZ(p,a.x,a.y,a.z); n.setXYZ(q,a.x,a.y,a.z); } }

// ---------- the table
const STAIN={wood:[.088,.047,.034],deep:[.055,.029,.022],light:[.17,.092,.058],inlay:[.95,.6,.26]};
function buildTable(){ const T=TABLE.top, parts=[];
  const stain=(g,c,k=1)=>{ const n=g.attributes.position.count, a=new Float32Array(n*3); for(let i=0;i<n;i++) for(let j=0;j<3;j++) a[i*3+j]=STAIN[c][j]*k; g.setAttribute('color',new THREE.BufferAttribute(a,3)); parts.push(g); return g; };
  const uv=(g,f)=>{ const p=g.attributes.position,u=g.attributes.uv; for(let i=0;i<p.count;i++) u.setXY(i,...f(p.getX(i),p.getY(i),p.getZ(i),u.getX(i),u.getY(i))); return g; };
  const round=k=>(x,y,z,u,v)=>[u*k,v*.12];                                 // grain follows the ring
  const upright=k=>(x,y,z,u)=>[y*1.3+.2,u*k];                              // grain stands up a turned post
  // a flat ring on the top, cut in n leaves of veneer; each second leaf is flipped, as real matched veneer is
  const veneer=(r0,r1,n,c,off=0)=>{ for(let i=0;i<n;i++){ const a0=off+i/n*TAU, seg=Math.ceil(96/n), g=new THREE.RingGeometry(max(r0,1e-4),r1,seg,1,0,TAU/n), m=PI/n, f=i%2?-1:1;
    uv(g,(x,y)=>{ const r=Math.hypot(x,y), a=Math.atan2(y,x)-m; return [r*cos(a)*1.4+.1,r*sin(a)*f*2.5+.37]; }); g.rotateX(-PI/2); g.rotateY(a0); g.translate(0,T,0); stain(g,c,i%2?1:1.12); } };
  const flat=(r0,r1,c)=>{ const g=turned([[r1,T],[r0,T]],72); stain(uv(g,round(6)),c); };
  veneer(0,.115,8,'light',PI/8); flat(.115,.121,'inlay'); veneer(.121,.655,12,'wood'); flat(.655,.661,'inlay'); flat(.661,.672,'deep'); flat(.672,.675,'inlay'); flat(.675,.783,'wood');
  // edge: ogee under a bead, then the flat underside
  stain(uv(turned([[.02,T-.034],[.68,T-.034],[.684,T-.0395],[.716,T-.0395]],72),round(5)),'deep');
  stain(uv(turned([[.716,T-.0395],[.728,T-.038],[.738,T-.032],[.752,T-.0265],[.768,T-.025],[.773,T-.0235]],72,6),round(5)),'wood');
  stain(uv(turned([[.773,T-.0235],[.782,T-.0235],[.793,T-.021],[.8,T-.0125],[.796,T-.004],[.788,T-.0006],[.783,T]],72,6),round(5)),'wood',1.15);
  // apron with a cloud-cut lower edge and a raised key fret
  { const seg=112, P=[.522,.516,.5,.5], g=new THREE.CylinderGeometry(1,1,1,seg,5,true), p=g.attributes.position, top=T-.034;
    const cut=a=>{ const k=(a/TAU*8%1+1)%1, d=abs(k-.5)*2; return .068-.022*max(0,1-(d/.55)**2)+.006*cos(d*PI*3)*(d>.5?1:0); };
    for(let i=0;i<p.count;i++){ const row=i/(seg+1)|0, a=(i%(seg+1))/seg*TAU, h=cut(a), r=[.522,.522,.526,.524,.502,.5][row], y=[0,.75,.86,1,1,0][row]; p.setXYZ(i,sin(a)*r,top-h*y,cos(a)*r); }
    g.computeVertexNormals(); closeSeam(g,6,seg+1); stain(uv(g,(x,y,z,u)=>[u*6,y*2]),'wood');
    const bar=(a0,a1,y0,y1)=>{ const n=max(1,Math.ceil((a1-a0)*5)), b=new THREE.BoxGeometry(1,1,1,n,1,1), q=b.attributes.position; for(let i=0;i<q.count;i++){ const a=a0+(q.getX(i)+.5)*(a1-a0), r=.5195+(q.getZ(i)+.5)*.007; q.setXYZ(i,sin(a)*r,q.getY(i)*(y1-y0)+(y0+y1)/2,cos(a)*r); } b.computeVertexNormals(); { const ix=[...b.index.array], k=b.groups[5]; ix.splice(k.start,k.count); b.setIndex(ix); b.clearGroups(); } stain(uv(b,(x,y,z)=>[Math.atan2(x,z),y*2]),'light',.8); };
    const N=24, w=TAU/N, t=.0045, e=t/.522, y0=top-.031, y1=top-.008; for(let i=0;i<N;i++){ const a=i*w+w*.1, b=a+w*.8, ym=(y0+y1)/2; bar(a,b,y1-t,y1); bar(a,a+e,y0,y1-t); bar(b-e,b,ym-t,y1-t); bar(a+w*.28,b-e,ym-t,ym); bar(a+w*.28,a+w*.28+e,y0+t,ym-t); bar(a,b+w*.1,y0,y0+t); bar(b+w*.1-e,b+w*.2,y0,y0+t); } }
  // battens that carry the top
  const slab=(w,h,d,r)=>{ const s=new THREE.Shape(), a=w/2-r,b=h/2-r; s.moveTo(-a,-b); s.lineTo(a,-b); s.lineTo(a,b); s.lineTo(-a,b); return new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelThickness:r,bevelSize:r,bevelSegments:2}).translate(0,0,-(d-2*r)/2); };
  for(const a of [PI/4,-PI/4]) stain(uv(put(slab(.07,.03,1.0,.004),0,T-.049,0),(x,y,z)=>[z*1.5,(x+y)*2]),'deep').rotateY(a);
  // turned pillar; the bulb is gadrooned
  const post=[[.15,T-.034],[.15,T-.062],[.142,T-.07],[.118,T-.076],[.1,T-.09],[.078,T-.112],[.07,T-.122],[.082,T-.127],[.086,T-.134],[.08,T-.141],[.062,T-.147],[.052,T-.17],[.05,.5]].reverse();
  stain(uv(turned(post,30),upright(2)),'wood');
  { const seg=90, pts=curve([[.056,.285],[.08,.3],[.108,.34],[.116,.385],[.1,.43],[.072,.465],[.052,.49],[.05,.5]],11), g=new THREE.LatheGeometry(pts,seg), p=g.attributes.position;
    for(let i=0;i<p.count;i++){ const j=i%pts.length, a=(i/pts.length|0)/seg*TAU, t=j/(pts.length-1), k=1+.1*(abs(sin(a*9))**.7-.75)*sin(min(1,t*1.15)*PI)**.6; p.setX(i,p.getX(i)*k); p.setZ(i,p.getZ(i)*k); }
    g.computeVertexNormals(); const n=g.attributes.normal,L=pts.length; for(let j=0;j<L;j++){ const a=V().fromBufferAttribute(n,j).add(V().fromBufferAttribute(n,seg*L+j)).normalize(); n.setXYZ(j,a.x,a.y,a.z); n.setXYZ(seg*L+j,a.x,a.y,a.z); } stain(uv(g,upright(3)),'light',.75); }
  stain(uv(turned([[.02,.07],[.04,.072],[.052,.086],[.04,.1],[.078,.108],[.096,.13],[.098,.235],[.088,.248],[.088,.254],[.1,.262],[.103,.27],[.098,.279],[.075,.284],[.056,.287]],30),upright(3)),'wood');
  // four scrolled feet
  const s=new THREE.Shape(); s.moveTo(.06,.232); s.bezierCurveTo(.17,.24,.2,.165,.262,.105); s.bezierCurveTo(.305,.064,.35,.058,.385,.064); s.bezierCurveTo(.428,.07,.446,.044,.432,.022); s.bezierCurveTo(.424,.008,.41,.006,.392,.006); s.lineTo(.345,.006); s.bezierCurveTo(.325,.012,.3,.026,.262,.05); s.bezierCurveTo(.21,.085,.17,.118,.13,.112); s.bezierCurveTo(.1,.108,.08,.112,.06,.128);
  for(let i=0;i<4;i++){ const a=i*PI/2-PI/2, g=new THREE.ExtrudeGeometry(s,{depth:.034,bevelThickness:.009,bevelSize:.008,bevelSegments:2,curveSegments:5}); { const q=toCreasedNormals(g.clone(),.8), n=q.attributes.normal, p=q.attributes.position, u=q.attributes.uv; for(let k=0;k<p.count;k++) u.setXY(k,(p.getX(k)-p.getY(k)*.7)*1.3+i*.3,abs(n.getZ(k))>.5?(p.getY(k)+p.getX(k)*.6)*1.8:p.getZ(k)*2+.4); g.copy(q); } g.translate(0,.0024,-.017); g.rotateY(a); stain(g,'wood');
    for(const e of [-1,1]){ const c=put(turned([[.021,0],[.021,.004],[.017,.0065],[.012,.0045],[.007,.008],[0,.009]],10),.398,.036,e*.024,0,e*PI/2); uv(c,(x,y,z)=>[x*2,y*2]); c.rotateY(a); stain(c,'light'); }
    const pad=turned([[0,0],[.026,0],[.028,.003],[.028,.008],[.02,.012]],10).translate(.39,0,0); pad.rotateY(a); stain(uv(pad,round(1)),'deep'); }
  return join(parts); }

// ---------- things on the cloth. Each stands on y = 0 around its own middle.
function plate(r){ const s=r/.12; const p=a=>a.map(([x,y])=>[x*r,y*s]);
  return join([on(turned(p([[0,.002],[.5,.002],[.51,0],[.55,0],[.57,.004],[.8,.008],[1,.0185]]),40),'white'),on(turned(p([[1,.0185],[1.008,.0198],[1,.021]]),40),'gold'),on(flip(turned(p([[1,.021],[.86,.0133],[.72,.008],[.58,.006],[.29,.006],[0,.006]]),40,9)),[0,450,A,88])]); }
function teapot(){ const g=[];
  g.push(on(turned([[0,.003],[.03,.003],[.031,0],[.036,0],[.036,.005]],30),'white'));
  g.push(on(turned([[.036,.005],[.052,.014],[.0635,.034],[.0625,.054],[.05,.072],[.034,.0795]],34,12),'pot'));
  g.push(on(turned([[.034,.0795],[.034,.082],[.0325,.083]],30),'gold'));
  g.push(on(turned([[.0325,.083],[.0315,.0845],[.024,.0895],[.012,.0925],[.006,.0935]],30,5),[0,350,A,52]));
  g.push(on(turned([[.006,.0935],[.0045,.096],[.0075,.1],[.0085,.104],[.006,.108],[0,.1095]],12,6),'gold'));
  const sp=[V(.05,.028,0),V(.072,.033,0),V(.085,.053,0),V(.094,.075,0),V(.107,.086,0)];
  g.push(on(hose(sp,t=>.0165-.0105*t**.65,10,10,.85),'white'),on(hose([V(.1045,.0845,0),V(.1078,.0866,0)],t=>.0068,1,14,.85),'gold'));
  g.push(on(hose([V(.1055,.0853,0),V(.1079,.08665,0)],t=>max(.0001,.0052*(1-t)),1,10),'black'));
  g.push(on(hose([V(-.05,.066,0),V(-.074,.077,0),V(-.095,.067,0),V(-.096,.044,0),V(-.08,.028,0),V(-.058,.024,0)],t=>.0052+.002*abs(t-.5),14,8,1.35),'white'));
  for(const e of [-1,1]) g.push(on(hose([V(.055,.028,e*.0125),V(.073,.034,e*.0142),V(.084,.05,e*.0112),V(.091,.066,e*.0088)],.0011,8,5),'blue'));
  return join(g); }
const cup=()=>join([on(turned([[0,.001],[.026,.001],[.027,0],[.03,0],[.046,.007],[.0475,.0082]],24),'white'),on(turned([[.0475,.0082],[.0465,.0092]],24),'gold'),on(flip(turned([[.0465,.0092],[.034,.0045],[.02,.0035]],24)),[0,450,A,52]),on(turned([[.02,.0035],[0,.0035]],20),'white'),
  on(turned([[.015,.0035],[.0155,.0075],[.017,.008]],24),'white'),on(turned([[.017,.008],[.0235,.016],[.0275,.028],[.0295,.043]],24,6),'cup'),on(turned([[.0295,.043],[.0293,.0438],[.0285,.0438]],24),'gold'),on(turned([[.0285,.0438],[.0265,.03],[.024,.02]],24),'white'),on(turned([[.0277,.0365],[0,.0365]],24),'tea')]);
function condiments(){ const g=[], pill=(r,l,y0,y1,b)=>{ const s=new THREE.Shape(); s.absarc(l,0,r,-PI/2,PI/2); s.absarc(-l,0,r,PI/2,PI*1.5); return new THREE.ExtrudeGeometry(s,{depth:y1-y0-2*b,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:7}).rotateX(-PI/2).translate(0,y0+b,0); };
  g.push(on(pill(.026,.03,0,.009,.002),'lacquer'));
  { const pts=[]; for(let i=0;i<40;i++){ const a=i/40*TAU; pts.push(V(cos(a)*.026+Math.sign(cos(a))*.03,.03,sin(a)*.026)); } pts.push(pts[0]); g.push(on(hose(pts,.0016,40,4),'gold')); for(const [x,z] of [[-.03,.026],[.03,.026],[-.03,-.026],[.03,-.026]]) g.push(on(hose([V(x,.007,z),V(x,.03,z)],.0015,1,5),'gold')); }
  g.push(on(hose([V(0,.008,0),V(0,.05,0),V(0,.1,0)],.0019,4,8),'gold'),on(put(new THREE.TorusGeometry(.0085,.0018,5,14),0,.108,0),'gold'));
  // soy bottle with its label, then the pepper pot
  g.push(on(turned([[.018,.009],[.0205,.011],[.0205,.046],[.0185,.056],[.0105,.067],[.0085,.076],[.0085,.084]],20).translate(-.03,0,0),'soy'));
  { const l=new THREE.CylinderGeometry(.0207,.0207,.025,16,1,true,-.95,1.9).translate(-.03,.029,0); g.push(on(l,'label')); }
  g.push(on(turned([[.0085,.081],[.0105,.0815],[.0108,.092],[.0095,.0955],[0,.096]],20).translate(-.03,0,0),'red'),on(hose([V(-.021,.087,0),V(-.0145,.091,0)],t=>.0032-.0012*t,2,8),'red'));
  g.push(on(turned([[.016,.009],[.0185,.011],[.0195,.03],[.017,.05],[.0145,.058]],20,7).translate(.03,0,0),[0,350,A,90]),on(turned([[.0145,.058],[.0158,.0585],[.0158,.066],[.0125,.0725],[.006,.0755],[0,.076]],18).translate(.03,0,0),'steel'));
  for(let i=0;i<6;i++){ const a=i/6*TAU; g.push(on(ball(.0009,4,2).translate(.03+cos(a)*.006,.0756,sin(a)*.006),'black')); } return join(g); }
function candle(){ return join([on(turned([[0,.002],[.03,0],[.033,.002],[.031,.005],[.018,.008],[.0085,.012],[.007,.018],[.0095,.022],[.0075,.026],[.011,.031],[.0165,.034],[.0165,.036],[.0095,.0365]],24),'gold'),on(turned([[.0075,.034],[.0076,.12],[.0072,.1255],[.0055,.1262],[.003,.1245],[0,.124]],14),'wax'),on(put(hose([V(0,0,0),V(.0006,.004,0),V(.0014,.007,0)],.0007,2,5),0,.124,0),'wick'),
  on(hose([V(.0068,.1245,.002),V(.008,.118,.0024),V(.0083,.108,.0025),V(.0079,.104,.0024)],t=>.0009+.0011*t,6,6),'wax')]); }
function flame(){ const g=turned([[0,-.002],[.0035,.001],[.0052,.0065],[.0042,.014],[.002,.022],[0,.029]],10,8), p=g.attributes.position, c=[], a=new THREE.Color('#4a6ad8'),b=new THREE.Color('#fff0b8'),d=new THREE.Color('#ff9a30'),k=new THREE.Color(); for(let i=0;i<p.count;i++){ const t=(p.getY(i)+.002)/.031; k.copy(t<.25?a:b).lerp(t<.25?b:d,t<.25?t*4:max(0,(t-.5)*2)); c.push(k.r*1.6,k.g*1.6,k.b*1.6); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }
// A little vase with plum blossom.
function vase(){ const g=[on(turned([[0,.002],[.014,.002],[.015,0],[.018,0],[.0175,.004]],20),'white'),on(turned([[.0175,.004],[.025,.016],[.0275,.032],[.021,.05],[.0105,.062],[.0095,.07],[.0135,.078]],22,10),'vase'),on(turned([[.0135,.078],[.0128,.0788],[.012,.0782]],20),'gold'),on(turned([[.012,.0782],[.0085,.07],[.0085,.05]],20),'white')], r=rng(99);
  const tw=[[V(0,.05,0),V(.003,.085,0),V(-.006,.108,.004),V(.004,.13,.002),V(.018,.146,-.002)],[V(-.003,.1,.003),V(-.018,.112,.008),V(-.034,.116,.004),V(-.043,.127,.002)],[V(.002,.05,0),V(.006,.088,.003),V(.022,.1,.01),V(.036,.118,.01)]];
  tw.forEach((t,i)=>g.push(on(hose(t,q=>(i?.0013:.0019)*(1-.55*q),8,4),'twig')));
  const bloom=(p,s,dir)=>{ const b=[]; for(let i=0;i<5;i++){ const q=new THREE.CircleGeometry(.0052,5), a=q.attributes.position; for(let k=0;k<a.count;k++){ const x=a.getX(k),y=a.getY(k)+.0046; a.setXYZ(k,x*(.75+y*45),y,(y*y+x*x)*42); } q.computeVertexNormals(); b.push(on(sheet(q),'petal').rotateZ(i/5*TAU)); }
    b.push(on(ball(.0016,5,3).translate(0,0,.001),'petalDeep')); for(let i=0;i<5;i++){ const a=i/5*TAU+.6; b.push(on(ball(.0006,3,2).translate(cos(a)*.003,sin(a)*.003,.0028),'pollen')); }
    const f=join(b); f.applyMatrix4(new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromUnitVectors(V(0,0,1),dir.normalize()),V(s,s,s))); g.push(f); };
  tw.forEach((t,i)=>{ const c=new THREE.CatmullRomCurve3(t); for(const q of i?[.6,.82,1]:[.62,.8,1]){ const d=V(r()*2-1,r()*.7,.4+r()*.7); bloom(c.getPointAt(q).addScaledVector(d.clone().normalize(),.002),1+r()*.45,d); } for(const q of [.5,.72,.92]) g.push(on(ball(.0019,5,4).translate(...c.getPointAt(q).add(V((r()-.5)*.006,.002,(r()-.5)*.006)).toArray()),'petalDeep')); });
  return join(g); }
function susan(){ const g=[on(turned([[0,.002],[.108,0],[.112,.003],[.112,.008],[.1,.013],[.09,.0165]],32),'lacquer')], y=.034, r=.262;
  g.push(on(turned([[.02,.0165],[.225,.0165],[.246,.0175],[.257,.0205],[r,.0255],[.2605,.031],[.255,.034],[.2495,.0345]],64),'lacquer'));
  g.push(on(turned([[.2495,.0345],[.248,.0352],[.2445,.0352],[.2435,y]],64),'gold'));
  const top=turned([[.2435,y],[0,y]],64), p=top.attributes.position, u=top.attributes.uv; for(let i=0;i<p.count;i++) u.setXY(i,.5+p.getX(i)/.2435*.495,.5-p.getZ(i)/.2435*.495); g.push(on(top,'dial')); return join(g); }
// One chopstick along x, thick end at -x, square at the top and round at the tip.
function stick(){ const L=.236, at=(t0,t1,c)=>{ const n=2, q=hose([V(-L/2+t0*L,0,0),V(-L/2+(t0+t1)/2*L,0,0),V(-L/2+t1*L,0,0)],t=>.0042-.0025*(t0+(t1-t0)*t),n,8); return on(q,c); };
  const end=(x,r,s,c)=>on(put(new THREE.CircleGeometry(r,8),x,0,0,s*PI/2),c); return join([at(0,.05,'red'),at(.05,.062,'gold'),at(.062,.25,'black'),at(.25,.262,'gold'),at(.262,.985,'black'),at(.985,1,'gold'),end(-L/2,.0042,-1,'red'),end(L/2,.0017,1,'gold')]); }
function rest(){ const g=hose([V(0,.006,-.026),V(0,.0052,-.012),V(0,.0044,0),V(0,.0052,.012),V(0,.006,.026)],t=>.0052+.0022*abs(t-.5)*2,6,10,1), e=[-1,1].map(s=>on(ball(.0074,8,5).translate(0,.0066,s*.026),'blue')); const p=g.attributes.position; for(let i=0;i<p.count;i++) if(p.getY(i)<0) p.setY(i,0); return join([on(g,'white'),...e]).translate(0,.0004,0); }
const pair=(a,b)=>join([a,b]);
// A pleated fan napkin through a brass ring; the ring is at 0, the fan opens towards +z.
function napkin(){ const N=55,M=7,s0=-.04,s1=.094, g=new THREE.PlaneGeometry(1,1,N,M), p=g.attributes.position;
  for(let i=0;i<p.count;i++){ const u=p.getX(i)*2, v=.5-p.getY(i), s=s0+(s1-s0)*v, d=abs(s), open=(s>0?.85:.6), a=u*open*min(1,d/.02)**.5, rag=s>0?1:1-.12*abs(u); const wid=.0085*u;
    const amp=.0014+.062*d*(s>0?1:.85), ply=sin(u*PI*5.5), from=Math.hypot(sin(a)*d+wid,cos(a)*s-.024);
    p.setXYZ(i,sin(a)*d*rag+wid,.0085+amp*(1+ply)*(1-.25*abs(u))+max(0,from-.068)*.32+(d<.02?(1-d/.02)*.003*(1-u*u):0),cos(a)*s*rag); }
  g.computeVertexNormals(); const f=on(sheet(g),'napkin'), ring=turned([[.0118,-.006],[.0132,-.0065],[.014,-.004],[.0134,0],[.014,.004],[.0132,.0065],[.0118,.006],[.0116,0],[.0118,-.006]],28); const q=on(ring.rotateX(PI/2),'gold'); q.scale(1,.72,1); return join([f,q.translate(0,.0155,0)]); }

export function make(app){
  const [map,rough]=grain(), [ware,wareRM]=atlas(), env=app.scene.environment?null:surroundings(app.renderer);
  const wood=new THREE.MeshStandardMaterial({name:'wood',map,roughnessMap:rough,roughness:.52,bumpMap:map,bumpScale:.25,vertexColors:true,envMap:env,envMapIntensity:.8});
  const china=new THREE.MeshStandardMaterial({name:'ware',map:ware,roughnessMap:wareRM,metalnessMap:wareRM,roughness:1,metalness:1,envMap:env,envMapIntensity:.8});
  const fire=new THREE.MeshBasicMaterial({name:'flame',vertexColors:true,toneMapped:false});
  const group=new THREE.Group(); group.name='tableSet'; const props={};
  const mesh=(name,g,parent=group,m=china)=>{ const o=new THREE.Mesh(g,m); o.name=name; o.castShadow=o.receiveShadow=true; parent.add(o); props[name]=o; return o; };
  const table=mesh('table',buildTable(),group,wood); delete props.table;
  const lazySusan=new THREE.Group(); lazySusan.name='lazySusan'; lazySusan.position.y=TABLE.cloth; group.add(lazySusan);
  const S=.034, onto=(o,x,z,turn=0)=>{ o.position.set(x,S,z); o.rotation.y=turn; return o; };
  mesh('lazySusanDisc',susan(),lazySusan); delete props.lazySusanDisc;
  onto(mesh('teapot',teapot(),lazySusan),.095,.085,.5);
  const cups=props.cups=new THREE.InstancedMesh(cup(),china,2); cups.name='cups'; cups.castShadow=cups.receiveShadow=true; cups.position.y=S; [[-.045,.165,.4],[-.135,.115,2]].forEach(([x,z,t],i)=>cups.setMatrixAt(i,new THREE.Matrix4().makeRotationY(t).setPosition(x,0,z))); cups.computeBoundingSphere(); lazySusan.add(cups);
  onto(mesh('condiments',condiments(),lazySusan),-.135,-.01,.25);
  onto(mesh('vase',vase(),lazySusan),-.03,-.075,.2);
  const cd=onto(mesh('candle',candle(),lazySusan),.045,-.03); const fl=mesh('flame',flame(),cd,fire); fl.position.set(.0014,.1305,0); fl.castShadow=fl.receiveShadow=false;
  // Places are laid facing the middle: at(seat, out, side) with side to the sitter's own right.
  const at=(o,seat,out,side,turn=0)=>{ const a=Math.atan2(seat.x,seat.z), f=[sin(a),cos(a)]; o.position.set(f[0]*out-f[1]*side*-1,TABLE.cloth,f[1]*out+f[0]*side*-1); o.rotation.y=a+PI+turn; return o; };
  at(mesh('dogPlate',plate(.112)),DOG,.6,0);
  at(mesh('dogNapkin',napkin()),DOG,.6+.024,0);
  const lay=(o,x,y,z,ry,rz)=>put(o,x,y,z,ry,0,rz);
  // sticks point to the middle of the table, tips up on the rest
  at(mesh('dogChopsticks',join([rest().rotateY(PI/2).translate(0,0,.07),lay(stick(),-.0055,.0088,.0,-PI/2+.012,.041),lay(stick(),.006,.0088,.0,-PI/2-.02,.041)])),DOG,.6,.155);
  // the cat pushed his things away to the outside: the plate askew, sticks crossed, one off its rest
  const cp=mesh('catPlate',join([plate(.1),lay(stick(),.012,.0225,.012,.55,.0),lay(stick(),.018,.0262,-.006,1.0,.0),rest().rotateY(.9).translate(-.075,0,.125)])); cp.position.set(.632,TABLE.cloth,.0); cp.rotation.y=.3;
  return {group,table,lazySusan,props,materials:{wood,ware:china,flame:fire}}; }

// Dim warm room for the lacquer, glaze and brass to mirror; without it metal is black. Not used if the scene has its own.
function surroundings(renderer){ const s=new THREE.Scene(), add=(c,k,w,h,x,y,z)=>{ const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(k),side:THREE.DoubleSide})); m.position.set(x,y,z); m.lookAt(0,0,0); s.add(m); };
  s.background=new THREE.Color('#1c1210'); add('#ffcf98',9,1.6,1,-1.5,3.4,2.4); add('#ff7a38',6,.7,.8,2.4,2.2,-2.6); add('#ff7a38',6,.7,.8,-2.8,2,-2.2); add('#ffb070',3,3,.5,0,3.6,-1.5); add('#8fa6d8',1.6,.8,2,4.2,1.4,.6); add('#3a1512',1,9,9,0,-2.5,0);
  const g=new THREE.PMREMGenerator(renderer), t=g.fromScene(s,.03).texture; g.dispose(); return t; }
