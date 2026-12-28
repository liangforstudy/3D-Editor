// The restaurant: walls, coffered ceiling, columns, polished floor, plants, art, lanterns and the other tables.
// Wood that is alike is merged into one mesh. The lanterns' warm light on it all comes from room-kit.js; only two real lights are used.
import * as THREE from 'three';
import {ROOM as R,TABLE,COLOUR} from './layout.js';
import {Bins,timber,field,canvas,texture,woodCanvas,plasterCanvas,floorCanvas,carving,roomEnv,warm,light,LANTERNS,TAU,rng} from './room-kit.js';
import {WINDOWS,windows,paperMaterial} from './room-windows.js';
import {lanterns} from './room-lanterns.js';
import {dining,TABLES} from './room-dining.js';
const CX=2.72, ZS=[-8.2,-5,-1.8,1.4,4.6], BEAM=3.12, H=R.h;     // the building's grid: columns at x = +-CX, beams at ZS
// hanging point under each coffer's rose: x, height of the lantern's middle, z, size
const SPOTS=[[-1.36,2.38,-6.6,.9],[1.36,2.3,-6.6,.9],[-4.1,2.36,-6.6,.9],[3.9,2.36,-6.6,.9],[-1.36,2.44,-3.4,1.05],[1.36,2.52,-3.4,1.25],[-4.1,2.4,-3.4,1.05],[3.9,2.42,-3.4,1.05],[-4.1,2.42,-.2,1.1],[3.9,2.42,-.2,1.1],[-4.1,2.42,3,1.05],[3.9,2.42,3,1.05]];

// ---- carvings, all in one sheet (2 x 1): a bracket (left top), a rosette (left bottom), a running panel (right half, in two rows)
function curl(x,cx,cy,r,a,turns,dir=1){ x.beginPath(); for(let i=0;i<=40;i++){ const t=i/40,q=a+dir*t*turns*TAU,s=r*(1-.86*t); const X=cx+Math.cos(q)*s,Y=cy+Math.sin(q)*s; i?x.lineTo(X,Y):x.moveTo(X,Y); } x.stroke(); }
function leaf(x,ax,ay,bx,by,b){ const mx=(ax+bx)/2,my=(ay+by)/2,dx=(by-ay)*b,dy=-(bx-ax)*b; x.beginPath(); x.moveTo(ax,ay); x.quadraticCurveTo(mx+dx,my+dy,bx,by); x.stroke(); }
function carvedSheet(){ return carving(1024,512,[30,21,13,6],(x,w)=>{ const k=w/30;
  // bracket: against the column on its left side and the beam on its top
  x.save(); x.beginPath(); x.rect(0,0,256,256); x.clip(); x.lineWidth=w*.8; leaf(x,16,244,244,16,-.2); x.lineWidth=w*.62; leaf(x,14,10,14,236,0); leaf(x,10,14,240,14,0); curl(x,72,74,44,2.2,1.5); curl(x,146,60,32,-2.6,1.4,-1); curl(x,58,148,32,.4,1.4); curl(x,200,46,20,2.6,1.3); curl(x,44,202,20,-.6,1.3,-1); curl(x,112,118,22,-.8,1.2); leaf(x,30,30,120,112,.3); leaf(x,100,30,176,70,.4); leaf(x,30,110,70,176,-.4); x.restore();
  // rosette
  x.save(); x.beginPath(); x.rect(0,256,256,256); x.clip(); x.translate(128,384); for(let i=0;i<8;i++){ x.rotate(TAU/8); x.lineWidth=w*.95; leaf(x,24,0,84,0,.42); leaf(x,24,0,84,0,-.42); x.lineWidth=w*.55; curl(x,96,20,14,2,1,1); } x.lineWidth=w*.7; x.beginPath(); x.arc(0,0,114,0,TAU); x.stroke(); x.beginPath(); x.arc(0,0,16*k+2,0,TAU); x.fill(); x.restore();
  // running panel: a scroll with a flower in the middle and key-pattern ends
  x.save(); x.beginPath(); x.rect(256,0,768,128); x.clip(); x.translate(640,64); x.lineWidth=w*.5; x.strokeRect(-374,-54,748,108); for(const s of [-1,1]){ x.save(); x.scale(s,1); x.beginPath(); x.moveTo(374,-26); x.lineTo(318,-26); x.lineTo(318,26); x.lineTo(346,26); x.lineTo(346,0); x.stroke(); x.beginPath(); x.moveTo(290,-54); x.lineTo(290,54); x.stroke();
    x.lineWidth=w*.55; x.beginPath(); for(let i=0;i<=60;i++){ const X=34+i/60*250,Y=Math.sin(i/60*TAU*1.5)*24; i?x.lineTo(X,Y):x.moveTo(X,Y); } x.stroke(); for(let i=0;i<3;i++){ const X=76+i*83,q=i%2?1:-1; curl(x,X,q*-10,26,q*1.2,1.35,q); leaf(x,X+18,q*18,X+44,q*38,.4); leaf(x,X-14,q*22,X-38,q*40,-.4); } x.restore(); }
  x.lineWidth=w*.7; for(let i=0;i<8;i++){ x.save(); x.rotate(i*TAU/8); leaf(x,8,0,34,0,.4); leaf(x,8,0,34,0,-.4); x.restore(); } x.restore();
  // hanging lattice: squares and steps, plain wood
  x.save(); x.beginPath(); x.rect(256,128,768,192); x.clip(); x.translate(256,128); x.lineWidth=Math.max(5,w*.5); for(const y of [10,182]){ x.beginPath(); x.moveTo(0,y); x.lineTo(768,y); x.stroke(); } for(let i=0;i<4;i++){ const X=i*192; x.save(); x.scale(1.5,1); x.translate(-X/3,0); x.strokeRect(X+8,10,112,172); x.strokeRect(X+38,54,52,84); for(const [a,b,c,d] of [[8,96,38,96],[90,96,120,96],[64,10,64,54],[64,138,64,182],[8,42,38,42],[38,10,38,54],[90,10,90,54],[90,42,120,42],[8,150,38,150],[38,138,38,182],[90,138,90,182],[90,150,120,150]]){ x.beginPath(); x.moveTo(X+a,b); x.lineTo(X+c,d); x.stroke(); } x.restore(); } x.restore();
 },'#2a1006','#e2ad55',3.2); }
// A flat piece of the sheet, several thin layers deep so that it has an edge. `cut` is x,y,w,h in sheet pixels; repeat tiles it along x.
function carved(bins,cut,w,h,x,y,z,{ry=0,thick=.03,layers=3,flip=1,tint=1,bin='carving'}={}){ for(let i=0;i<layers;i++){ const g=new THREE.PlaneGeometry(w,h), u=g.attributes.uv; for(let k=0;k<4;k++){ const a=flip<0?1-u.getX(k):u.getX(k); u.setXY(k,(cut[0]+a*cut[2])/1024,1-(cut[1]+(1-u.getY(k))*cut[3])/512); } const o=(i/(layers-1)-.5)*thick; bins.add(bin,g,x+Math.sin(ry)*o,y,z+Math.cos(ry)*o,{ry,tint:i===0||i===layers-1?tint:tint*.35}); } }
const BRACKET=[0,0,256,256], ROSE=[0,256,256,256], SCROLL=[256,0,768,128], FRET=[256,128,768,192];

// ---- pictures: a lacquer triptych for the back wall and two hanging scrolls
function pictures(){ const r=rng(42); return canvas(1024,1024,(x,W)=>{ const h=372; let g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,'#231513'); g.addColorStop(1,'#3a231a'); x.fillStyle=g; x.fillRect(0,0,W,h);
  for(let i=0;i<900;i++){ x.fillStyle=`rgba(214,160,80,${r()*.10})`; x.fillRect(r()*W,r()*h,2+r()*5,2+r()*5); }
  g=x.createRadialGradient(690,120,10,690,120,200); g.addColorStop(0,'rgba(214,150,70,.4)'); g.addColorStop(1,'rgba(214,150,70,0)'); x.fillStyle=g; x.fillRect(0,0,W,h); x.fillStyle='#b98f4e'; x.beginPath(); x.arc(690,120,66,0,TAU); x.fill();
  for(let l=0;l<4;l++){ const y0=190+l*42; g=x.createLinearGradient(0,y0-70,0,y0+90); const c=['120,80,48','98,62,40','70,42,30','40,24,20'][l]; g.addColorStop(0,`rgba(${c},.95)`); g.addColorStop(1,`rgba(${c},0)`); x.fillStyle=g; x.beginPath(); x.moveTo(0,h); for(let i=0;i<=W;i+=8) x.lineTo(i,y0-Math.abs(Math.sin(i*.0051*(l+1)+l*1.7))*52-Math.sin(i*.021+l)*11-Math.sin(i*.07+l*3)*3); x.lineTo(W,h); x.fill(); x.strokeStyle='rgba(206,152,78,.35)'; x.lineWidth=1.2; x.stroke(); }
  const flowers=[]; const branch=(X,Y,a,w,n)=>{ for(let i=0;i<n;i++){ const X2=X+Math.cos(a)*15,Y2=Y+Math.sin(a)*15; x.strokeStyle='#120a09'; x.lineWidth=w; x.lineCap='round'; x.beginPath(); x.moveTo(X,Y); x.lineTo(X2,Y2); x.stroke(); X=X2; Y=Y2; a+=(r()-.5)*.5; w*=.955; if(r()<.22&&w>1.6) branch(X,Y,a+(r()<.5?-1:1)*(.5+r()*.5),w*.6,n-i>>1); if(w<5&&r()<.6) flowers.push([X+(r()-.5)*14,Y+(r()-.5)*14]); } };
  branch(-10,300,-.62,15,34); branch(-10,250,-.1,9,24); branch(1034,60,2.7,9,20);
  for(const [X,Y] of flowers){ const s=2.5+r()*3; for(let i=0;i<5;i++){ x.fillStyle=r()<.5?'#a8322a':'#c9564a'; x.beginPath(); x.arc(X+Math.cos(i*TAU/5)*s,Y+Math.sin(i*TAU/5)*s,s*.8,0,TAU); x.fill(); } x.fillStyle='#e0b060'; x.fillRect(X-1,Y-1,2,2); }
  x.strokeStyle='#cdbb98'; x.fillStyle='#cdbb98'; for(const [X,Y,s] of [[520,96,1],[572,70,.8],[470,140,.7]]){ x.save(); x.translate(X,Y); x.scale(s,s); x.lineWidth=2.4; x.beginPath(); x.moveTo(-34,8); x.quadraticCurveTo(0,-4,30,-12); x.stroke(); for(const q of [-1,1]){ x.beginPath(); x.moveTo(-10,2); x.quadraticCurveTo(-4,q*22,-22,q*34-6); x.quadraticCurveTo(8,q*20-4,12,-4); x.fill(); } x.restore(); }
  // the scrolls: silk mount, paper, ink
  for(let n=0;n<2;n++){ const X=n*340,Y=384,w=320,H=630; x.save(); x.beginPath(); x.rect(X,Y,w,H); x.clip(); x.fillStyle='#4b1a17'; x.fillRect(X,Y,w,H); x.fillStyle='rgba(190,130,70,.16)'; for(let i=0;i<20;i++) for(let j=0;j<40;j++) if((i+j)&1) x.fillRect(X+i*16+5,Y+j*16+5,6,6); x.fillStyle='#8c6a3c'; x.fillRect(X+26,Y+84,w-52,H-150); x.fillStyle='#b9a888'; x.fillRect(X+30,Y+88,w-60,H-158); x.beginPath(); x.rect(X+30,Y+88,w-60,H-158); x.clip();
    if(!n){ for(let l=0;l<3;l++) for(let m=0;m<3;m++){ const px=X+50+r()*210,py=Y+230+l*90,hh=150-l*30+r()*50; g=x.createLinearGradient(0,py-hh,0,py+30); g.addColorStop(0,`rgba(38,34,34,${.35+l*.17})`); g.addColorStop(1,'rgba(38,34,34,0)'); x.fillStyle=g; x.beginPath(); x.moveTo(px-75,py+30); x.bezierCurveTo(px-30,py-20,px-26,py-hh,px,py-hh); x.bezierCurveTo(px+30,py-hh+8,px+26,py-10,px+80,py+30); x.fill(); } x.strokeStyle='rgba(30,26,26,.55)'; for(let i=0;i<7;i++){ x.lineWidth=1; x.beginPath(); x.moveTo(X+60+r()*80,Y+470+i*9); x.lineTo(X+170+r()*90,Y+470+i*9); x.stroke(); } }
    else { x.strokeStyle='rgba(34,34,32,.8)'; for(let i=0;i<4;i++){ let a=X+80+i*52,b=Y+H; const dx=-6+r()*18; while(b>Y+110){ x.lineWidth=8-i*1.3; x.beginPath(); x.moveTo(a,b); x.lineTo(a+dx*.6,b-52); x.stroke(); a+=dx*.6; b-=56; if(r()<.9) for(let k=0;k<4;k++){ const q=.2+r()*2.6,l=34+r()*30; x.fillStyle=`rgba(30,32,30,${.45+r()*.4})`; x.save(); x.translate(a,b); x.rotate(q); x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(l*.4,-6,l,0); x.quadraticCurveTo(l*.4,6,0,0); x.fill(); x.restore(); } } } }
    x.fillStyle='#9c2a20'; x.fillRect(X+246,Y+H-120,22,24); x.restore(); } }); }

export async function make(app){ const group=new THREE.Group(); group.name='room'; const B=new Bins(), env=roomEnv(app.renderer), LX=R.x1-R.x0, LZ=R.z1-R.z0, mx=(R.x0+R.x1)/2, mz=(R.z0+R.z1)/2;
  const cut=(cuv,w,h,x,y,z,ry=0)=>{ const g=field(w,h,.6), u=g.attributes.uv; for(let k=0;k<u.count;k++) u.setXY(k,(cuv[0]+u.getX(k)*cuv[2])/1024,1-(cuv[1]+(1-u.getY(k))*cuv[3])/1024); B.add('art',g,x,y,z,{ry}); };
  // ---- walls. In a wall's own space x runs along it, y is up, and +z is into the room.
  function wall(len,turn,x,z,posts,kind){ B.m.makeRotationY(turn).setPosition(x,0,z); const ends=[-len/2,...posts,len/2];
    B.wood(len,.16,.07,0,.08,.035,.012); B.wood(len,.05,.075,0,.875,.03,.014); B.wood(len,.025,.05,0,.83,.025,.006); B.wood(len,.1,.08,0,2.6,.03,.014); B.wood(len,.05,.07,0,2.975,.03,.01); B.wood(len,.5,.17,0,3.25,.085,.02); B.wood(len,.05,.21,0,3.03,.09,.014);
    for(const p of ends) B.wood(Math.abs(p)===len/2?.3:.24,3.1,.15,p,1.55,.055,.025);
    for(let i=1;i<ends.length;i++){ const a=ends[i-1],b=ends[i], w=b-a-.24, c=(a+b)/2, win=kind==='window';
      // wainscot: raised boards between stiles
      const n=Math.max(1,Math.round(w/.72)), pw=w/n; B.add('wood',field(w,.72,.5),c,.5,.012,{tint:.55}); for(let k=0;k<n;k++){ const px=c-w/2+pw*(k+.5); B.wood(pw-.13,.5,.034,px,.49,.022,.016,{tint:.9}); if(k) B.wood(.06,.68,.045,px-pw/2,.5,.022,.008); } B.wood(w,.05,.04,c,.79,.02,.006); B.wood(w,.05,.04,c,.185,.02,.006);
      // transom: a long carved panel on plaster
      B.add('plaster',field(w,.3,.5,2),c,2.8,.006,{tint:.6}); const tw=Math.min(w-.24,2.3); if(w>1){ const m=w>3.4?2:1; for(let k=0;k<m;k++) carved(B,SCROLL,m>1?w/2-.2:tw,.27,c+(m>1?(k-.5)*w/2:0),2.8,.03,{thick:.022,tint:.8}); if(m>1) B.wood(.06,.33,.05,c,2.8,.03,.01); }
      if(win){ for(const s of [-1,1]) B.add('plaster',field((w-2.2)/2+.02,1.7,.45,2),c+s*(1.1+(w-2.2)/4),1.72,.004); continue; }
      // plaster fields in a thin frame
      const m=Math.max(1,Math.round(w/1.55)), fw=w/m, back=kind==='back'&&i===2; if(!back) B.add('plaster',field(w,1.66,.42,2),c,1.73,.004); for(let k=0;k<=m;k++) if(k&&k<m) B.wood(.07,1.66,.05,c-w/2+fw*k,1.73,.022,.01);
      for(let k=0;k<m;k++){ const px=c-w/2+fw*(k+.5); for(const s of [-1,1]){ B.wood(.022,1.5,.024,px+s*(fw/2-.075),1.73,.012,.005); B.wood(fw-.15,.022,.024,px,1.73+s*.75,.012,.005); } } }
  }
  const zp=[-5-mz,-1.8-mz,1.4-mz]; // side walls: posts in the middle of the grid lines
  wall(LX,0,mx,R.z0,[-CX-mx,CX-mx],'back'); cut([0,0,1024,372],2*CX-.24,1.66,0-mx,1.73,.005);
  wall(LX,Math.PI,mx,R.z1,[mx-CX,mx+CX],'front'); wall(LZ,Math.PI/2,R.x0,mz,zp.map(z=>-z).reverse(),'left'); wall(LZ,-Math.PI/2,R.x1,mz,zp,'window');
  B.m.makeRotationY(Math.PI).setPosition(0,0,R.z1); for(const s of [-1,1]){ cut([s<0?0:340,384,320,630],.66,1.26,s*1.73,1.76,.03); for(const y of [2.39,1.13]) B.add('wood',new THREE.CylinderGeometry(.018,.018,.78,8),s*1.73,y,.035,{rz:Math.PI/2,tint:1.6}); }
  // scrolls on the left wall, in the fields between the posts
  B.m.makeRotationY(Math.PI/2).setPosition(R.x0,0,0); for(const [n,z] of [[0,-3.4],[1,-.2],[0,3],[1,-6.6]]){ const X=-z+.72; cut([n*340,384,320,630],.7,1.34,X,1.75,.03); for(const y of [2.42,1.08]) B.add('wood',new THREE.CylinderGeometry(.018,.018,.82,8),X,y,.035,{rz:Math.PI/2,tint:1.6}); }
  // ---- moon gate screen in the middle of the front wall, behind the camera
  B.m.makeRotationY(Math.PI).setPosition(0,0,R.z1); { const y=1.73,r=.72, ring=(a,b,t,z0)=>{ const g=new THREE.LatheGeometry([[a,-t],[b-.012,-t],[b,-t+.012],[b,t-.012],[b-.012,t],[a+.012,t],[a,t-.012],[a,-t]].map(([p,q])=>new THREE.Vector2(p,q)),40); g.rotateX(Math.PI/2); B.add('wood',g,0,y,z0,{tint:1.15}); }; ring(r,r+.09,.035,.045);
    const disc=new THREE.CircleGeometry(r+.02,40); B.add('glowpaper',disc,0,y,.012); const bar=(ax,ay,bx,by)=>{ const l=Math.hypot(bx-ax,by-ay); B.wood(.022,l,.024,(ax+bx)/2,y+(ay+by)/2,.045,.004,{rz:-Math.atan2(bx-ax,by-ay)}); }; for(let k=0;k<8;k++){ const a=k*TAU/8,b=a+TAU/8,p=q=>[Math.cos(q),Math.sin(q)]; const [c,s]=p(a),[c2,s2]=p(b); bar(c*.3,s*.3,c2*.3,s2*.3); bar(c*.3,s*.3,c*r,s*r); const [e,f]=p(a+TAU/16); bar(c*.52,s*.52,e*r,f*r); bar(c2*.52,s2*.52,e*r,f*r); } carved(B,ROSE,.52,.52,0,y,.05,{thick:.02});
    // a sideboard with a vase each side
    B.wood(1.9,.05,.42,0,.86,.24,.012,{caps:true}); B.wood(1.8,.16,.38,0,.75,.24,.01,{caps:true}); for(const a of [-1,1]) for(const b of [.09,.39]) B.wood(.06,.7,.06,a*.86,.36,b,.01); for(const a of [-1,1]){ B.wood(.05,.05,.3,a*.86,.16,.24,.006); carved(B,BRACKET,.16,.16,a*.74,.59,.42,{thick:.015,flip:-a}); } B.wood(1.7,.04,.04,0,.16,.24,.006);
    for(const a of [-1,1]) B.add('pots',new THREE.LatheGeometry([[.06,0],[.075,.01],[.12,.1],[.135,.19],[.1,.29],[.045,.34],[.04,.39],[.06,.42],[.054,.42],[.03,.38]].map(p=>new THREE.Vector2(...p)),22),a*.62,.885,.25,{tint:'#6f8f9c'}); }
  B.m.identity();
  // ---- ceiling: beams on the grid, a lighter beam down the middle of each bay, moulded coffers with a gilded rose
  B.add('ceiling',field(LX,LZ,.6,1.6),mx,H,mz,{rx:Math.PI/2,tint:.75});
  for(const x of [-CX,CX]){ B.wood(.26,H-BEAM+.04,LZ,x,(H+BEAM)/2+.02,mz,.03); B.wood(.32,.05,LZ,x,BEAM+.1,mz,.012); } for(const z of ZS.slice(1,-1)){ B.wood(LX,H-BEAM,.26,mx,(H+BEAM)/2,z,.03); B.wood(LX,.05,.32,mx,BEAM+.1,z,.012); }
  B.wood(.16,.2,LZ,0,H-.1,mz,.02);
  const xs=[R.x0,-CX,0,CX,R.x1]; for(let i=1;i<5;i++) for(let j=1;j<5;j++){ const a=xs[i-1]+(i===1?.17:i===3?.08:.13),b=xs[i]-(i===4?.17:i===2?.08:.13),c=ZS[j-1]+(j===1?.17:.13),d=ZS[j]-(j===4?.17:.13), X=(a+b)/2,Z=(c+d)/2,w=b-a,l=d-c;
    for(const [o,t,y] of [[.05,.1,H-.05],[.3,.05,H-.02]]) for(const s of [-1,1]){ B.wood(w-o*2+t,t,t*.9,X,y,Z+s*(l/2-o),o>.1?0:.012); B.wood(t*.9,t,l-o*2,X+s*(w/2-o),y,Z,o>.1?0:.012); }
    const q=new THREE.PlaneGeometry(.5,.5), u=q.attributes.uv; for(let k=0;k<4;k++) u.setXY(k,(ROSE[0]+u.getX(k)*256)/1024,1-(ROSE[1]+(1-u.getY(k))*256)/512); B.add('carving',q,X,H-.03,Z,{rx:Math.PI/2,tint:.8}); }
  // ---- columns, with gilded brackets under the beams and a hanging lattice between them
  const col=[[.24,0],[.25,.02],[.25,.06],[.2,.085],[.225,.12],[.235,.16],[.215,.2],[.18,.215]], shaft=[[.165,.21],[.168,.6],[.167,1.6],[.16,2.4],[.156,BEAM-.12]], cap=[[.158,BEAM-.36],[.172,BEAM-.355],[.175,BEAM-.33],[.165,BEAM-.32],[.165,BEAM-.17],[.176,BEAM-.16],[.178,BEAM-.13],[.2,BEAM-.1],[.205,BEAM]], L=(p,n)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n);
  const up=.29; for(const x of [-CX,CX]) for(const z of [-5,-1.8]){ B.add('stone',L(col,20),x,0,z); B.add('lacquer',L(shaft,24),x,0,z); B.add('gilt',L(cap,16),x,0,z);
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) carved(B,BRACKET,.46,.4,x+dx*.38,BEAM-.2,z+dz*.38,{ry:dx?0:-Math.PI/2,flip:dx||dz,thick:.05,layers:4}); }
  const fret=(x,z,w,ry)=>{ const n=Math.max(1,Math.round(w/1.2)); for(let i=0;i<n;i++){ const o=(i+.5-n/2)*w/n; carved(B,FRET,w/n,.26,x+Math.cos(ry)*o,BEAM-.14,z-Math.sin(ry)*o,{ry,thick:.028,bin:'fretwork'}); } };
  fret(0,-5,2*CX-1.26,0); for(const x of [-CX,CX]){ fret(x,-3.4,3.2-1.26,Math.PI/2); fret(x,-6.75,2.3,Math.PI/2); fret(x,.2,2.75,Math.PI/2); }
  for(const z of [-5,-1.8]){ fret(-4.2,z,1.75,0); fret(4.02,z,1.4,0); }
  // ---- plants
  { const r=rng(9); for(const [x,z,s] of [[3.12,-4.62,1.05],[-3.2,-7.75,1.1],[-4.95,4.02,1.15],[4.55,4.02,1.1]]){ B.add('pots',L([[.001,.0],[.13,0],[.145,.02],[.2,.16],[.215,.3],[.19,.38],[.215,.4],[.215,.425],[.185,.425],[.18,.38],[.001,.37]],14),x,0,z,{s,tint:'#2d4a48'});
      for(let i=0;i<27;i++){ const a=i*2.4+r()*.5, t=i/27, tall=.55+t*.85+r()*.12, out=.06+.12*r(), len=.26+r()*.16, wd=.05+r()*.03, tilt=1.25-t*.95+r()*.25, P=[],N=3, g=new THREE.PlaneGeometry(1,1,2,N), p=g.attributes.position; for(let k=0;k<p.count;k++){ const v=p.getY(k)+.5,e=p.getX(k), q=Math.sin(Math.PI*Math.pow(v*.96+.02,.8)), bend=tilt+v*.9; p.setXYZ(k,e*2*wd*q,Math.cos(bend)*len*v+Math.abs(e)*.03*q,Math.sin(bend)*len*v+.0); }
        g.computeVertexNormals(); const X=x+Math.sin(a)*out*s,Z=z+Math.cos(a)*out*s; B.add('leaves',g,X,tall*s,Z,{ry:a,s,tint:[.05+r()*.05,.13+r()*.1,.05+r()*.03]}); if(i%4===0){ const h=(tall-.3)*s, st=new THREE.CylinderGeometry(.006,.011,h,5,3,true); B.add('leaves',st,x+Math.sin(a)*out*.6*s,.36*s+h/2,z+Math.cos(a)*out*.6*s,{tint:.05}); } } } }
  // ---- materials
  const grain=texture(woodCanvas(),{repeat:true}), plaster=texture(plasterCanvas(),{repeat:true}), sheet=carvedSheet(), S=o=>new THREE.MeshStandardMaterial({vertexColors:true,...o}), M={
    wood:warm(S({color:'#6c4231',map:grain,bumpMap:grain,bumpScale:.8,roughness:.46,envMap:env,envMapIntensity:.35}),.95),
    ceiling:warm(S({color:'#4a2b22',map:grain,roughness:.7}),2.2), plaster:warm(S({color:'#8a7164',map:plaster,roughness:.92}),.62), art:warm(S({map:texture(pictures()),roughness:.55}),.7),
    carving:warm(S({...sheet,alphaTest:.5,side:THREE.DoubleSide,roughness:.36,metalness:.7,envMap:env,envMapIntensity:1.5}),.9), fretwork:warm(S({...sheet,color:'#7d4a33',alphaTest:.5,side:THREE.DoubleSide,roughness:.55}),.8), gilt:warm(S({color:'#c08a3c',roughness:.34,metalness:.85,envMap:env,envMapIntensity:1.3}),.6),
    lacquer:warm(S({color:'#7a1a18',roughness:.28,envMap:env,envMapIntensity:.7}),1), stone:warm(S({color:'#5c5450',roughness:.7}),.9), pots:warm(S({roughness:.22,envMap:env,envMapIntensity:.8}),1), leaves:warm(S({roughness:.5,side:THREE.DoubleSide}),1.4), glowpaper:new THREE.MeshBasicMaterial({map:texture(canvas(256,256,x=>{ const g=x.createRadialGradient(128,120,8,128,128,132); g.addColorStop(0,'#d08a4a'); g.addColorStop(.5,'#9a5529'); g.addColorStop(1,'#3e1a10'); x.fillStyle=g; x.fillRect(0,0,256,256); }))}) };
  // faces against a wall, the ceiling or the floor
  const unseen=(x,y,z,a,b,c)=>!(b>.9&&y>H-.22||b<-.9&&y<.03||a<-.9&&x<R.x0+.03||a>.9&&x>R.x1-.09||c<-.9&&z<R.z0+.03||c>.9&&z>R.z1-.03||y>H-.004);
  B.m.identity(); B.all.panes=windows(B).map(g=>g.toNonIndexed()); M.panes=paperMaterial();
  for(const k of Object.keys(B.all)) group.add(B.mesh(k,M[k],{cast:k==='lacquer'||k==='stone',keep:k==='wood'&&unseen}));
  group.add(floor(LX,LZ,mx,mz,env));
  // ---- lanterns, their two real lights, the other tables
  const lamp=lanterns(SPOTS,H-.03,env); group.add(lamp.group);
  const points=[[0,2.3,-3.9,9],[3.3,2.2,-5.4,6]].map(([x,y,z,i],k)=>{ const p=new THREE.PointLight('#ff9a55',i,7.5,1.8); p.position.set(x,y,z); p.name='lantern-light-'+(k+1); group.add(p); return p; });
  const rest=dining(); group.add(rest.group);
  return {group,lanterns:lamp.hooks,lanternLight:light,lanternSilk:lamp.silk,lanternGlow:lamp.glow,points,warm,env,windows:WINDOWS,update(){ lamp.sync(); }}; }

// The floor mirrors without a second render: for each point the mirrored line of sight is tested against the lanterns, the tables (as cylinders) and the windows.
function floor(LX,LZ,mx,mz){ const map=texture(floorCanvas(),{repeat:true}), tables=[[0,0],...TABLES].map(([x,z])=>new THREE.Vector2(x,z)), n=tables.length, g=new THREE.PlaneGeometry(LX,LZ); g.rotateX(-Math.PI/2); g.translate(mx,0,mz); const p=g.attributes.position,u=g.attributes.uv,q=Math.SQRT1_2/2.4; for(let i=0;i<4;i++) u.setXY(i,(p.getX(i)+p.getZ(i))*q+.13,(p.getX(i)-p.getZ(i))*q+.06);
  const mat=new THREE.MeshStandardMaterial({map,color:'#7b7a80',roughness:.34}); mat.onBeforeCompile=s=>{ s.uniforms.uL=light.uL; s.uniforms.uWarm=light.uWarm; s.uniforms.uT={value:tables}; s.vertexShader='varying vec3 wp;\n'+s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n wp=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader=`varying vec3 wp; uniform vec4 uL[${LANTERNS}]; uniform vec3 uWarm; uniform vec2 uT[${n}];\n`+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  float shade=1.; for(int i=0;i<${n};i++){ float r=distance(wp.xz,uT[i]); shade*=1.-.62*smoothstep(1.02,.72,r)-.2*smoothstep(1.6,.9,r); }
  { vec2 e=min(wp.xz-vec2(${R.x0.toFixed(2)},${R.z0.toFixed(2)}),vec2(${R.x1.toFixed(2)},${R.z1.toFixed(2)})-wp.xz); shade*=.55+.45*smoothstep(0.,.5,min(e.x,e.y)); } diffuseColor.rgb*=shade;`)
    .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
  { float w=0.; vec3 V=normalize(wp-cameraPosition), Rf=vec3(V.x,-V.y,V.z); Rf=normalize(Rf+vec3(sin(wp.x*7.+wp.z*3.),0.,sin(wp.z*6.-wp.x*4.))*.004);
    vec3 refl=vec3(.022,.012,.009)+vec3(.03,.015,.009)*smoothstep(.0,.5,Rf.y); float hit=0.; vec3 seen=vec3(0.); float near=99.;
    // tables: white skirt below, red cloth above
    for(int i=0;i<${n};i++){ vec2 c=uT[i]-wp.xz; float a=dot(Rf.xz,Rf.xz), t=dot(c,Rf.xz)/a, d=length(c-Rf.xz*t); if(t>0.&&d<.9){ float k=t-sqrt(max(0.,.72-d*d))/sqrt(a), y=Rf.y*max(k,0.), b=.03+.05*max(k,0.); float m=smoothstep(.9,.8-b,d)*(1.-smoothstep(.74-b,.74+b,y)); if(m>.01&&k<near){ near=k; hit=m; float lit=.0; vec3 sp=wp+Rf*max(k,0.); for(int j=0;j<${LANTERNS};j++){ vec3 l=uL[j].xyz-sp; lit+=uL[j].w/(dot(l,l)+.6); } seen=mix(vec3(.34,.29,.26),vec3(.21,.022,.022),smoothstep(.42-b,.42+b,y))*(.16+.5*lit); } } }
    refl=mix(refl,seen,hit);
    vec3 glow=vec3(0.);
    for(int i=0;i<${LANTERNS};i++){ vec3 D=uL[i].xyz-wp; float t=max(0.,dot(D,Rf)); vec3 C=D-Rf*t; float q=dot(C.xz,C.xz)+C.y*C.y*.3, s=sqrt(uL[i].w)*.3, r=s+.02*t; w+=uL[i].w*D.y/(dot(D,D)*length(D)+.2)*3.2; glow+=vec3(2.6,.62,.16)*exp(-q/(r*r)*1.4)+vec3(1.6,1.,.45)*exp(-q/(r*r)*7.)+vec3(.14,.04,.012)*exp(-q/(r*r)*.2); }
    // moonlit windows, and the light they throw on the floor
    float tx=(${(R.x1-.1).toFixed(2)}-wp.x)/max(Rf.x,.0001); vec3 h=wp+Rf*tx; float zz=abs(fract((h.z+8.2)/3.2)-.5)*3.2; if(Rf.x>0.&&tx<30.) glow+=vec3(.1,.13,.19)*smoothstep(1.15,.95,zz)*smoothstep(.55,.8,h.y)*smoothstep(2.65,2.4,h.y);
    refl+=glow*(1.-hit); float c0=max(0.,-V.y), F=.055+.75*pow(1.-c0,4.); totalEmissiveRadiance+=refl*F*(.6+.4*shade); totalEmissiveRadiance+=diffuseColor.rgb*uWarm*w*.5;
    float sx=${R.x1.toFixed(2)}-wp.x, wy=sx*.72, wz=fract((wp.z-sx*.22+8.2)/3.2)*3.2-1.6; float mo=smoothstep(1.1,.98,abs(wz))*smoothstep(.62,.75,wy)*smoothstep(2.6,2.3,wy); mo*=.45+.55*smoothstep(.06,.14,abs(fract(wz/.52)-.5)*.52*2.)*smoothstep(.05,.12,abs(fract(wy/.6)-.5)*1.2); totalEmissiveRadiance+=diffuseColor.rgb*vec3(.14,.18,.27)*mo*.7*shade; }`).replace('#include <aomap_fragment>','#include <aomap_fragment>\n reflectedLight.directSpecular*=.35;'); };
  const m=new THREE.Mesh(g,mat); m.name='room-floor'; m.receiveShadow=true; return m; }
