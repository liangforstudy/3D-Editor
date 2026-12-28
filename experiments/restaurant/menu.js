// The leather menu the dog holds: "The Drowsy Lantern". Origin = the grip point on the outside of the spine, +y up the spine, opens towards +z.
// Leather, stitches and gold tips are modelled flat as (s along the cover, y, n inwards) and bent round the spine by setOpen(degrees).
import * as THREE from 'three';
const {sin,cos,PI,min,max,abs,sqrt,hypot}=Math, mm=.001;
const H=.23, L=PI*5*mm, W=.145, S=L/2+W, T=2.2*mm, B=.7*mm, R=5*mm, Y0=-H/6, YM=Y0+H/2;   // spine length L is a half circle of 1 cm across when closed
const PW=.139, PH=.217, PT=.35*mm, MAX=150;
const SERIF='Didot,"Bodoni 72","Hoefler Text",Baskerville,"Palatino Linotype",Georgia,"Liberation Serif","Times New Roman",serif';
const TEXT='"Hoefler Text",Baskerville,"Palatino Linotype",Palatino,Georgia,"Liberation Serif","Times New Roman",serif';

// ---------- drawing ----------
function canvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; return [c,c.getContext('2d')]; }
function texture(c,srgb){ const t=new THREE.CanvasTexture(c); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
const rnd=(s=>()=>((s=s*16807%2147483647)/2147483647))(4711);
// Spaced capitals by hand, because Safari lacks ctx.letterSpacing in older versions. Shrinks to fit `fit`.
function caps(g,text,x,y,size,gap,fit=1e9,font=SERIF,style=''){ let w; const set=()=>{ g.font=`${style} ${size}px ${font}`; w=[...text].reduce((a,c)=>a+g.measureText(c).width+gap,-gap); };
  set(); if(w>fit){ size*=fit/w; gap*=fit/w; set(); } g.textAlign='left'; x-=w/2; for(const c of text){ g.fillText(c,x,y); x+=g.measureText(c).width+gap; } return w; }
function line(g,...p){ g.beginPath(); for(let i=0;i<p.length;i+=2) g.lineTo(p[i],p[i+1]); g.stroke(); }
function paw(g,x,y,r){ g.save(); g.translate(x,y); g.scale(r,r); g.beginPath();
  g.moveTo(0,-.12); g.bezierCurveTo(.3,-.12,.38,.14,.56,.34); g.bezierCurveTo(.76,.58,.56,.86,.28,.8); g.bezierCurveTo(.1,.76,-.1,.76,-.28,.8); g.bezierCurveTo(-.56,.86,-.76,.58,-.56,.34); g.bezierCurveTo(-.38,.14,-.3,-.12,0,-.12); g.fill();
  for(const [a,b,t] of [[-.68,-.1,-.45],[-.27,-.52,-.12],[.27,-.52,.12],[.68,-.1,.45]]){ g.beginPath(); g.ellipse(a,b,.19,.28,t,0,2*PI); g.fill(); } g.restore(); }
// A round lantern: lattice in the ring, a paw in the medallion, caps and a tassel. r is its radius.
function lantern(g,x,y,r,lw,tail=true){ g.save(); g.translate(x,y); g.lineWidth=lw; const ring=q=>{ g.beginPath(); g.arc(0,0,q,0,2*PI); g.stroke(); };
  ring(r); ring(r*.92); ring(r*.6); g.lineWidth=lw*.7; ring(r*.55); g.save(); g.beginPath(); g.arc(0,0,r*.92,0,2*PI); g.arc(0,0,r*.6,0,2*PI,true); g.clip(); g.lineWidth=lw*.8;
  const n=12, a0=r*.92, a1=r*.76, a2=r*.6, at=(q,i)=>[q*cos(i*PI/n),q*sin(i*PI/n)];
  for(let i=0;i<2*n;i++){ line(g,...at(i%2?a0:a1,i),...at(i%2?a1:a2,i)); g.beginPath(); g.arc(0,0,a1,i*PI/n+(i%2?0:-.03),(i+1)*PI/n); g.stroke(); const j=i+.5; line(g,...at(i%2?a1*1.09:a1*.91,j-.5),...at(i%2?a1*1.09:a1*.91,j+.5)); }
  g.restore(); g.lineWidth=lw; paw(g,0,-r*.02,r*.36);
  for(const d of [-1,1]){ g.beginPath(); g.roundRect(-r*.36,d>0?r*1.03:-r*1.15,r*.72,r*.12,r*.03); g.fill(); g.beginPath(); g.roundRect(-r*.24,d>0?r*1.18:-r*1.25,r*.48,r*.07,r*.02); g.fill(); }
  g.beginPath(); g.arc(0,-r*1.36,r*.08,0,2*PI); g.stroke();
  if(tail){ line(g,0,r*1.25,0,r*1.4); g.beginPath(); g.arc(0,r*1.43,r*.05,0,2*PI); g.fill(); g.lineWidth=lw*.8; for(let i=-3;i<=3;i++) line(g,i*r*.018,r*1.47,i*r*.035,r*(1.86-abs(i)*.012)); } g.restore(); }
// A frame whose corners step inwards like carved Chinese window work.
function fret(g,x,y,w,h,k,lw){ g.lineWidth=lw; g.strokeRect(x,y,w,h); g.lineWidth=lw*.6; const i=k*.32, a=x+i,b=y+i,c=x+w-i,d=y+h-i;
  g.beginPath(); for(const [px,py,dx,dy,f] of [[a,b,1,1,0],[c,b,-1,1,1],[c,d,-1,-1,0],[a,d,1,-1,1]]){ const q=[[px,py+dy*k],[px+dx*k*.5,py+dy*k],[px+dx*k*.5,py+dy*k*.5],[px+dx*k,py+dy*k*.5],[px+dx*k,py]]; if(f) q.reverse(); for(const p of q) g.lineTo(...p); } g.closePath(); g.stroke();
  for(const [px,py,dx,dy] of [[a,b,1,1],[c,b,-1,1],[c,d,-1,-1],[a,d,1,-1]]) g.strokeRect(px+(dx<0?-k*.36:0),py+(dy<0?-k*.36:0),k*.36,k*.36); }

// ---------- cover: drawn in mm, once in colours and once as roughness (green) and metalness (blue) ----------
const SMM=S*1000, HMM=H*1000;
const LOOK={colour:{leather:'#6e1720',dark:'#2c070b',gold:'#f2c877',lining:'#6d1a20'},orm:{leather:'rgb(0,132,0)',dark:'rgb(0,170,0)',gold:'rgb(0,92,150)',lining:'rgb(0,200,0)'}};
function hide(g,p,w,colour){ g.fillStyle=p.leather; g.fillRect(0,0,w,HMM); if(!colour) return;
  for(let i=0;i<260;i++){ const x=rnd()*w,y=rnd()*HMM,r=6+rnd()*22,d=g.createRadialGradient(x,y,0,x,y,r); const c=rnd()<.5?'20,2,6':'150,40,44'; d.addColorStop(0,`rgba(${c},.07)`); d.addColorStop(1,`rgba(${c},0)`); g.fillStyle=d; g.fillRect(x-r,y-r,2*r,2*r); } }
function shade(g,x0,x1,stops){ const d=g.createLinearGradient(x0,0,x1,0); stops.forEach((a,i)=>d.addColorStop(i/(stops.length-1),`rgba(18,2,5,${a})`)); g.fillStyle=d; g.fillRect(x0,0,x1-x0,HMM); }
function cover(g,look,front){ const p=LOOK[look], col=look==='colour', sp=L*500; hide(g,p,SMM,col);
  g.save(); if(!front){ g.translate(SMM,0); g.scale(-1,1); }                                   // work from the spine outwards; the back's drawing has no writing
  if(col){ shade(g,sp-.5,sp+4,[0,.6,.15,.45,0]); shade(g,SMM-5,SMM,[0,.35]); for(const [y,s] of [[0,1],[HMM,-1]]){ const d=g.createLinearGradient(0,y,0,y+5*s); d.addColorStop(0,'rgba(18,2,5,.35)'); d.addColorStop(1,'rgba(18,2,5,0)'); g.fillStyle=d; g.fillRect(0,min(y,y+5*s),SMM,5); } }
  g.strokeStyle=g.fillStyle=p.gold; for(const y of [14,40,96,134,190,216]){ g.fillRect(0,y-.9,sp-1,.55); g.fillRect(0,y-.05,sp-1,1.1); g.fillRect(0,y+1.35,sp-1,.55); }
  const x0=sp+12, x1=SMM-9.5; fret(g,x0,9.5,x1-x0,HMM-19,15,.75); g.restore(); g.strokeStyle=g.fillStyle=p.gold;
  const cx=front?(x0+x1)/2:SMM-(x0+x1)/2; if(front){ lantern(g,cx,86,27,.75); caps(g,'THE',cx,156,6,2.6); caps(g,'DROWSY',cx,170,12.5,2.6,88); caps(g,'LANTERN',cx,184.5,12.5,2.6,92); g.fillRect(cx-22,191,17,.4); g.fillRect(cx+5,191,17,.4); paw(g,cx,191,2.6); } else lantern(g,cx,112,13,.55,false); }
function lining(g,look){ const p=LOOK[look]; g.fillStyle=p.leather; g.fillRect(0,0,SMM,HMM); g.fillStyle=p.lining; g.fillRect(0,5,SMM-5,HMM-10); g.strokeStyle=p.gold; g.lineWidth=.5; g.strokeRect(-2,5,SMM-3,HMM-10);
  g.save(); g.beginPath(); g.rect(0,6.5,SMM-6.5,HMM-13); g.clip(); g.globalAlpha=look==='colour'?.4:.6; g.lineWidth=.4; for(let x=0;x<SMM;x+=12) for(let y=0;y<HMM+12;y+=12){ g.strokeRect(x+2,y+2,8,8); line(g,x-2,y+6,x+2,y+6); line(g,x+10,y+6,x+14,y+6); line(g,x+6,y-2,x+6,y+2); line(g,x+6,y+10,x+6,y+14); g.strokeRect(x+4.5,y+4.5,3,3); } g.restore(); }
function coverMaps(look,scale){ const px=1024*scale, [a,g]=canvas(px,px), [b,k]=canvas(px,px); g.scale(px/SMM,px/HMM); cover(g,look,true);
  k.scale(px/2/SMM,px/HMM); k.save(); k.beginPath(); k.rect(0,0,SMM,HMM); k.clip(); cover(k,look,false); k.restore(); k.translate(SMM,0); k.beginPath(); k.rect(0,0,SMM,HMM); k.clip(); lining(k,look); return [a,b].map(c=>texture(c,look==='colour')); }
function grain(){ const n=256,[c,g]=canvas(n,n); g.fillStyle='#bbb'; g.fillRect(0,0,n,n); const pts=[]; for(let i=0;i<340;i++) pts.push([rnd()*n,rnd()*n]); const d=g.getImageData(0,0,n,n);   // pebbles: distance to the nearest edge between cells, wrapped
  for(let y=0;y<n;y++) for(let x=0;x<n;x++){ let a=1e9,b=1e9; for(const p of pts){ let u=abs(p[0]-x),v=abs(p[1]-y); u=min(u,n-u); v=min(v,n-v); const q=u*u+v*v; if(q<a){ b=a; a=q; } else if(q<b) b=q; } const v=95+min(1,(sqrt(b)-sqrt(a))/5)*130, i=4*(y*n+x); d.data[i]=d.data[i+1]=d.data[i+2]=v; }
  g.putImageData(d,0,0); const t=texture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(6,9); return t; }

// ---------- pages: drawn on 652 x 1000 units ----------
const INK='#2a1a17', RED='#8a1d22', GILT='#a97a2c', CREAM='#f3e7cd';
const SMALL=['Small Plates','to begin, or to share if you must',[['River Prawn Har Gow','four, pleated by hand; please do not bat at them',14],['Soup Dumplings','very hot inside. Wait\u2026 wait\u2026 good',16],['Crisp Spring Rolls','rolled over at the slightest encouragement',12],['Salt and Pepper Whitebait','served by the pawful, with lime',13],['Smoked Bean Curd','black vinegar, sesame and a cool stare',11]]];
const LARGE=['Large Plates','from the wok, the steamer and the oven',[['Whole Steamed Sea Bass','ginger and light soy; the head goes to the cat',42],['Lacquered Duck','carved at the table, with a bone to take home',58],['Red-Braised Short Rib','six hours in the pot, six seconds on the plate',36],['Flame-Tossed Ho Fun','wide noodles, high heat, strictly off the lead',28],['Longevity Noodles','one long strand, ideal for chasing',24]]];
const TEAS=['Teas','poured at the table, tail height permitting',[['Moonlight White','pale, quiet, best before a nap',9],['Old Tree Pu\u2019er','deep and earthy, like a well-dug garden',12],['Iron Goddess Oolong','roasted twice, admired from the windowsill',11],['Chrysanthemum','golden flowers, gently steeped',8],['Warm Milk','for the gentleman or lady who insists',6]]];
const SIDES=['Greens and Grains','the sensible part of the evening',[['Jasmine Rice','plain, perfect, second bowl free',5],['Gai Lan','steamed crisp, with oyster sauce',11],['Smacked Cucumber','it had been sitting near the edge',9],['Lotus Root','thinly sliced, lightly pickled',10],['Egg Fried Rice','for those who smelled it from the street',12]]];
const SWEETS=['Sweets','if you have been good, and you have',[['Egg Custard Tarts','three, still trembling from the oven',10],['Golden Sesame Balls','they will roll; they will be chased',9],['Mango Pudding','with cream from the very top of the jug',11],['Almond Biscuits','one for each trick, no tricks required',7],['Osmanthus Jelly','a small wobble of autumn',8]]];
const DRINKS=['Drinks','for toasting, or for knocking off the table',[['Lychee Fizz','bubbles on the nose, quite unavoidable',12],['Plum Wine','sweet, dark, one glass per whisker',14],['Ginger Cordial','warms you right down to the paws',9],['Sparkling Water','still also available; ask it to stay',6],['Lantern Punch','bright orange and slightly mysterious',15]]];
function paper(g,i){ g.fillStyle=CREAM; g.fillRect(0,0,652,1000); for(let j=0;j<900;j++){ g.fillStyle=rnd()<.5?'rgba(150,110,60,.05)':'rgba(255,255,255,.12)'; g.fillRect(rnd()*652,rnd()*1000,3+rnd()*16,1); }
  const d=g.createLinearGradient(0,0,652,0), k=['rgba(90,55,25,.34)','rgba(90,55,25,0)']; d.addColorStop(i?1:0,k[0]); d.addColorStop(i?.86:.14,k[1]); g.fillStyle=d; g.fillRect(0,0,652,1000); }   // i: the fold is on the right
function frame(g){ g.strokeStyle=GILT; fret(g,34,34,584,932,62,3); }
function rule(g,y,w=110){ g.fillStyle=g.strokeStyle=GILT; g.lineWidth=2; line(g,326-w,y,326-20,y); line(g,326+20,y,326+w,y); paw(g,326,y,10); }
function dishes(g,[title,sub,list],foot){ frame(g); g.fillStyle=RED; caps(g,title.toUpperCase(),326,148,46,7,440); g.textAlign='center'; g.fillStyle=INK; g.font=`italic 25px ${TEXT}`; g.fillText(sub,326,190,470); rule(g,220);
  let y=292; for(const [n,d,p] of list){ g.fillStyle=INK; let z=33; do g.font=`${z}px ${TEXT}`; while(g.measureText(n).width>415&&--z>20); g.textAlign='left'; g.fillText(n,78,y); const a=78+g.measureText(n).width+12; g.fillStyle=RED; g.font=`33px ${TEXT}`; g.textAlign='right'; g.fillText(p,574,y); const b=574-g.measureText(p).width-12;
    g.fillStyle=GILT; for(let x=b;x>a;x-=10){ g.beginPath(); g.arc(x,y-3,1.5,0,2*PI); g.fill(); } g.fillStyle='#5d4238'; z=24; do g.font=`italic ${z}px ${TEXT}`; while(g.measureText(d).width>490&&--z>16); g.textAlign='left'; g.fillText(d,78,y+34); y+=113; }
  rule(g,848); g.fillStyle='#5d4238'; g.textAlign='center'; g.font=`italic 22px ${TEXT}`; g.fillText(foot,326,890,430); }
function title(g){ frame(g); g.strokeStyle=g.fillStyle=RED; lantern(g,326,330,120,3.4); g.fillStyle=INK; caps(g,'THE',326,622,30,12); g.fillStyle=RED; caps(g,'DROWSY LANTERN',326,682,52,7,480); g.fillStyle=INK; g.textAlign='center'; g.font=`italic 28px ${TEXT}`; g.fillText('Fine dining for all who come when called',326,732,480); rule(g,780); caps(g,'DINNER',326,840,28,10); }
function note(g){ frame(g); g.fillStyle=RED; caps(g,'GOOD NIGHT',326,370,44,8,440); rule(g,412); g.fillStyle=INK; g.textAlign='center'; g.font=`italic 29px ${TEXT}`; ['Naps between courses are welcome.','Our waiters answer to a raised paw.','Please collect your lead, your hat','and your companion at the door.'].forEach((t,i)=>g.fillText(t,326,480+i*48,480)); g.strokeStyle=g.fillStyle=GILT; lantern(g,326,740,46,2,false); }
function sheet(...draw){ const [c,g]=canvas(1024,1024), n=draw.length; draw.forEach((f,i)=>{ g.save(); g.beginPath(); g.rect(i*1024/n,0,1024/n,1024); g.clip(); g.translate(i*1024/n,0); g.scale(1024/n/652,1.024); f(g); g.restore(); }); return texture(c,true); }

// ---------- geometry ----------
class Build{ constructor(){ this.p=[]; this.n=[]; this.u=[]; this.c=[]; this.i=[]; this.groups=[]; }
  v(p,n,u=[0,0],c=[1,1,1]){ this.p.push(...p); this.n.push(...n); this.u.push(...u); this.c.push(...c); return this.p.length/3-1; }
  tri(a,b,c){ const P=i=>new THREE.Vector3(...this.p.slice(3*i,3*i+3)), A=P(a), f=P(b).sub(A).cross(P(c).sub(A)); if(f.lengthSq()<1e-18) return; let d=0; for(const i of [a,b,c]) for(let k=0;k<3;k++) d+=this.n[3*i+k]*f.getComponent(k); d<0?this.i.push(a,c,b):this.i.push(a,b,c); }   // faces the way its normals point
  strip(cols){ for(let i=1;i<cols.length;i++) for(let j=1;j<cols[i].length;j++){ const a=cols[i-1][j-1],b=cols[i][j-1],c=cols[i][j],d=cols[i-1][j]; this.tri(a,b,c); this.tri(a,c,d); } }
  group(m,f){ const a=this.i.length; f(); this.groups.push([a,this.i.length-a,m]); }
  geometry(){ const g=new THREE.BufferGeometry(), f=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); f('position',this.p,3); f('normal',this.n,3); f('uv',this.u,2); f('color',this.c,3); g.setIndex(this.i); for(const q of this.groups) g.addGroup(...q); return g; } }
const unit=(...a)=>{ const l=hypot(...a)||1; return a.map(x=>x/l); };
function leather(){ const b=new Build(), half=[]; for(let i=0;i<=5;i++) half.push([L/2*i/5,0,0]); half.push([S-R,0,0]); for(const q of [22,45,66]) half.push([S-R+(R-B)*sin(q*PI/180),R*(1-cos(q*PI/180)),q*PI/180]); half.push([S-B*.3,R*.72,1.25]);
  for(const d of [-1,1]){ const uv=(s,y,inside)=>inside?[.5+abs(s)/S/2,(y-Y0)/H]:d<0?[abs(s)/S,(y-Y0)/H]:[.5-abs(s)/S/2,(y-Y0)/H], out=[], ins=[];
    half.forEach(([s,cut,q],i)=>{ const hy=H/2-cut, end=i===half.length-1, sd=[d*sin(q),cos(q)], F=end?B*.8:0, fn=end?unit(d,0,-1):[0,0,-1], gn=end?unit(d,0,1):[0,0,1], x=d*s, ye=end?.4*B:B;
      const v=(y,n,N,inside,xx=x)=>b.v([xx,YM+y,n],N,uv(s,YM+y,inside)), side=k=>[sd[0],k*sd[1],0];
      out.push([v(hy,T-B,side(1)),v(hy,B,side(1)),v(hy-ye,F,fn),v(-hy+ye,F,fn),v(-hy,B,side(-1)),v(-hy,T-B,side(-1))]); ins.push([v(-hy,T-B,side(-1),1),v(-hy+ye,T-F,gn,1),v(hy-ye,T-F,gn,1),v(hy,T-B,side(1),1)]);
      if(end){ const e=(y,n)=>b.v([d*S,YM+y,n],[d,0,0],uv(s,YM+y)); const A=[hy*.999,hy-ye,-hy+ye,-hy*.999]; out.push([v(hy,T-B,side(1)),e(A[0],B),e(A[1],B),e(A[2],B),e(A[3],B),v(-hy,T-B,side(-1))]); out.push([v(hy,T-B,side(1)),e(A[0],T-B),e(A[1],T-B),e(A[2],T-B),e(A[3],T-B),v(-hy,T-B,side(-1))]); } });
    b.group(d<0?0:1,()=>b.strip(out)); b.group(1,()=>b.strip(ins)); } return b.geometry(); }
const TIP=16.5*mm;
function trim(){ const b=new Build(), thread=[.82,.6,.33], gold=[1,.74,.36];
  // Stitches: little ridges 4 mm in from the edge, leaving the tips and the spine clear.
  const stitch=(x,y,dx,dy)=>{ const l=1.55*mm,w=.42*mm,z=-.5*mm, P=(a,c)=>[x+dx*a-dy*c,y+dy*a+dx*c], N=c=>unit(-dy*c,dx*c,-.7), q=[]; for(const c of [-1,1]) q.push([b.v([...P(-l*.8,w*c),.05*mm],N(c),[0,0],thread),b.v([...P(l*.8,w*c),.05*mm],N(c),[0,0],thread)]); const m=[b.v([...P(-l,0),0],[0,0,-1],[0,0],thread),b.v([...P(-l*.5,0),z],[0,0,-1],[0,0],thread),b.v([...P(l*.5,0),z],[0,0,-1],[0,0],thread),b.v([...P(l,0),0],[0,0,-1],[0,0],thread)];
    for(const e of q){ b.tri(e[0],e[1],m[2]); b.tri(e[0],m[2],m[1]); b.tri(m[0],e[0],m[1]); b.tri(m[3],e[1],m[2]); } };
  const run=(x0,y0,x1,y1)=>{ const l=hypot(x1-x0,y1-y0), n=Math.round(l/(5.6*mm)), dx=(x1-x0)/l, dy=(y1-y0)/l; for(let i=0;i<n;i++) stitch(x0+(x1-x0)*(i+.5)/n,y0+(y1-y0)*(i+.5)/n,dx,dy); }, e=4*mm;
  for(const d of [-1,1]){ for(const y of [Y0+e,Y0+H-e]) run(d*(L/2+3*mm),y,d*(S-TIP),y); run(d*(S-e),Y0+TIP,d*(S-e),Y0+H-TIP); }
  // Gold tips: a folded sheet round each corner, its inner side cut in a double scoop.
  for(const d of [-1,1]) for(const u of [-1,1]){ const cols=[], M=10, o=.35*mm; for(let i=0;i<=M;i++){ const t=i/M; let ex,ey,nx,ny; if(t<.3){ ex=TIP-(TIP-R)*t/.3; ey=0; nx=0; ny=1; } else if(t>.7){ ex=0; ey=R+(TIP-R)*(t-.7)/.3; nx=1; ny=0; } else { const q=(t-.3)/.4*PI/2; ex=R-R*sin(q); ey=R-R*cos(q); nx=sin(q); ny=cos(q); }
      const k=1.15*mm*sin(t*2*PI)**2, hx=TIP*(1-t)*.985+k+.2*mm, hy=TIP*t*.985+k+.2*mm, at=(x,y,n,N)=>b.v([d*(S-x),u>0?Y0+H-y:Y0+y,n],unit(d*N[0],u*N[1],N[2]),[0,0],gold);   // x, y measured inwards from the corner
      const eo=[ex-nx*o,ey-ny*o], q=[at(hx,hy,.1*mm,[-1,-1,-.6]),at(hx-o*.7,hy-o*.7,-o,[-.35,-.35,-1]),at(eo[0]+nx*B,eo[1]+ny*B,-o,[nx*.4,ny*.4,-1]),at(...eo,B*.5,[nx,ny,-.3]),at(...eo,T-B*.5,[nx,ny,.3]),at(eo[0]+nx*B,eo[1]+ny*B,T+o,[nx*.4,ny*.4,1]),at(hx-o*.7,hy-o*.7,T+o,[-.35,-.35,1])]; cols.push(q); }
    b.strip(cols); } return b.geometry(); }
const NS=12, NY=4, SHEET=[{side:-1,r:1.75,z:T+.35*mm,f0:.8,f1:.95},{side:-1,r:.75,z:T+1.25*mm,f0:.52,f1:.93},{side:1,r:.75,z:T+1.25*mm,f0:.5,f1:.9},{side:1,r:1.75,z:T+.35*mm,f0:.8,f1:.95}];
// Which picture (material, column of 1 or 2) is on each leaf's outer face and on the face towards the middle.
const FACE=[[[2,0,2],[3,0,2]],[[3,1,2],[0,0,1]],[[4,0,2],[1,0,1]],[[2,1,2],[4,1,2]]];
function leaves(){ const b=new Build(), rest=[]; SHEET.forEach((lf,k)=>{ const t=i=>i/NS, y=j=>YM-PH/2+PH*j/NY, d=lf.side; const face=inner=>{ const [m,c,n]=FACE[k][inner], cols=[]; for(let i=0;i<=NS;i++){ cols.push([]); for(let j=0;j<=NY;j++){ const u=(inner===1)===(d>0)?t(i):1-t(i); cols[i].push(b.v([d*t(i),y(j),inner?.1:-.1],[0,0,inner?1:-1],[(c+u)/n,j/NY])); rest.push([k,i,j,inner?1:-1,0]); } } b.group(m,()=>b.strip(cols)); };
    face(0); face(1); const [m]=FACE[k][1], edge=[...Array(NS+1).keys()].map(i=>[i,0,0,-1]).concat([...Array(NY+1).keys()].map(j=>[NS,j,1,0]),[...Array(NS+1).keys()].map(i=>[NS-i,NY,0,1]));   // the cut edge, sampled from a clean bit of paper
    b.group(m,()=>b.strip(edge.map(([i,j,ex,ey])=>[-1,1].map(q=>{ rest.push([k,i,j,q,ex?2:ey<0?3:4]); return b.v([d*t(i),y(j),q*.1],[d*ex,ey,0],[.02,.012]); })))); }); const g=b.geometry(); g.userData.rest=rest; return g; }
function tasselParts(cordMat,goldMat){ const g=new THREE.Group(), b=new Build(), g2=new Build(), red=[.62,.05,.06], deep=[.4,.02,.035];
  const lathe=(o,prof,n,col,wave=0)=>{ const cols=[]; for(let i=0;i<=n;i++){ const a=i/n*2*PI, w=wave&&i%2?1-wave:1; cols.push(prof.map(([r,y,nr=1,ny=0])=>o.v([cos(a)*r*w*mm,y*mm,sin(a)*r*w*mm],unit(cos(a)*nr,ny,sin(a)*nr),[0,0],wave?(i%2?deep:red):col))); } o.strip(cols); };
  const tube=(pts,r,closed,n,col=red)=>{ const q=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p).multiplyScalar(mm)),closed),n,r*mm,4,closed), P=q.attributes.position, N=q.attributes.normal, base=b.p.length/3; for(let i=0;i<P.count;i++) b.v([P.getX(i),P.getY(i),P.getZ(i)],[N.getX(i),N.getY(i),N.getZ(i)],[0,0],col); for(const i of q.index.array) b.i.push(base+i); };
  tube([[0,0,0],[.25,-7,0],[0,-14,0]],.6,false,3); const knot=[]; for(let i=0;i<32;i++){ const a=i/32*2*PI, r=3.6+2.7*cos(4*a); knot.push([r*sin(3*a)*1.12,-20.5+r*cos(3*a)*1.12,.95*sin(8*a)]); } tube(knot,.62,true,64);
  tube([[0,-26,0],[0,-31,0]],.6,false,1); lathe(g2,[[.5,-28.5,.2,1],[2.1,-29.6,1,.6],[2.4,-31,1,0],[2,-32.4,1,-.5],[1.5,-33,1,0],[2.9,-34.2,.6,1],[3.4,-36,1,.2],[3.3,-39,1,0],[2.6,-39.2,.2,-1]],10,[1,.74,.36]); lathe(b,[[2.8,-39,1,.2],[3.6,-48,1,.1],[3.9,-62,1,0],[4.2,-78,1,0],[1,-78.6,.1,-1]],20,red,.16);
  const mesh=(o,m,n)=>{ const q=new THREE.Mesh(o.geometry(),m); q.name=n; q.castShadow=true; g.add(q); }; mesh(b,cordMat,'tasselSilk'); mesh(g2,goldMat,'tasselBead'); return g; }
// A small warm room for the gold to reflect, as metal without one goes black.
function glow(renderer){ const s=new THREE.Scene(), box=(c,x,y,z,w,h,d)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c[0],c[1],c[2]),side:THREE.DoubleSide})); m.position.set(x,y,z); s.add(m); };
  box([.16,.1,.08],0,0,0,12,8,12); box([7,4.6,2.6],-2,3.6,1,3,.2,2); box([3,1.5,.7],4.5,1,2,.2,2,3); box([1,1.1,1.5],-5,1,-1,.2,3,2); box([2.4,1.4,.8],0,1,5.5,4,1.2,.2); box([1.6,1,.6],1,1.5,-5.5,3,1,.2); const p=new THREE.PMREMGenerator(renderer), t=p.fromScene(s,.03).texture; p.dispose(); s.traverse(o=>{ o.geometry?.dispose(); o.material?.dispose(); }); return t; }

export function make(app){ const group=new THREE.Group(); group.name='menu'; const env=glow(app.renderer), std=o=>new THREE.MeshStandardMaterial({envMap:env,...o});
  const [mapA,mapB]=coverMaps('colour',1), [ormA,ormB]=coverMaps('orm',1), bump=grain(), hideMat=(map,orm)=>std({map,roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,bumpMap:bump,bumpScale:.35,envMapIntensity:.8});
  const goldMat=std({vertexColors:true,metalness:.85,roughness:.3,envMapIntensity:1.1}), silk=std({vertexColors:true,roughness:.62,envMapIntensity:.4});
  const foot1='A light service charge of one good scratch is included.', foot2='No begging, please. Simply raise a paw.', page=m=>std({map:m,roughness:.86,envMapIntensity:.25});
  const pageMats=[sheet(g=>{ paper(g,1); dishes(g,SMALL,foot1); }),sheet(g=>{ paper(g,0); dishes(g,LARGE,foot2); }),sheet(g=>{ paper(g,0); title(g); },g=>{ paper(g,1); note(g); }),sheet(g=>{ paper(g,1); dishes(g,TEAS,'All pots are bottomless. Most cups are not.'); },g=>{ paper(g,0); dishes(g,SIDES,'Hiding greens under the bowl is noticed.'); }),sheet(g=>{ paper(g,1); dishes(g,SWEETS,'Nothing on this page contains chocolate.'); },g=>{ paper(g,0); dishes(g,DRINKS,'Bowls gladly provided instead of glasses.'); })].map(page);
  const add=(geo,mat,name,to=group)=>{ const m=new THREE.Mesh(geo,mat); m.name=name; m.castShadow=m.receiveShadow=true; to.add(m); return m; };
  const covers=add(leather(),[hideMat(mapA,ormA),hideMat(mapB,ormB)],'menuCovers'), metal=add(trim(),goldMat,'menuTrim'), pages=add(leaves(),pageMats,'menuPages');
  // The cord runs down the outside of the spine and back up the fold; both lines stay put when it opens.
  const cord=new Build(); { const z1=T+1.75*mm, z0=-.35*mm, y0=Y0-.5*mm, y1=Y0+H+.5*mm, q=new THREE.CurvePath(), v=(y,z)=>new THREE.Vector3(0,y,z), P=[v(y0,z0),v(y1,z0),v(y1,z1),v(y0,z1),v(y0,z0)]; for(let i=1;i<5;i++) q.add(new THREE.LineCurve3(P[i-1],P[i])); for(let i=1;i<5;i++){ const t=new THREE.CylinderGeometry(.6*mm,.6*mm,P[i].distanceTo(P[i-1])+.5*mm,6,1,true); t.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),P[i].clone().sub(P[i-1]).normalize())); t.translate(0,(P[i].y+P[i-1].y)/2,(P[i].z+P[i-1].z)/2); const a=t.attributes, base=cord.p.length/3; for(let j=0;j<a.position.count;j++) cord.v([a.position.getX(j),a.position.getY(j),a.position.getZ(j)],[a.normal.getX(j),a.normal.getY(j),a.normal.getZ(j)],[0,0],[.62,.05,.06]); for(const j of t.index.array) cord.i.push(base+j); } }
  add(cord.geometry(),silk,'menuCord'); const tassel=tasselParts(silk,goldMat); tassel.name='menuTassel'; tassel.position.set(0,Y0-.6*mm,T/2); group.add(tassel);
  // Named empties that follow the covers, for fingers: [s, y, n].
  const SPOT={grip:[0,0,0],spineTop:[0,Y0+H,0],spineBottom:[0,Y0,0],frontPalm:[-.045,.02,0],backPalm:[.045,.02,0],frontEdge:[-S,YM,T/2],backEdge:[S,YM,T/2],frontCorner:[-S+.008,Y0+.008,0],backCorner:[S-.008,Y0+.008,0]}, spots={};
  for(const k in SPOT){ const o=spots[k]=new THREE.Object3D(); o.name='menu_'+k; group.add(o); } const holder=name=>spots[name];
  const flat=[covers,metal].map(m=>[m.geometry,m.geometry.attributes.position.array.slice(),m.geometry.attributes.normal.array.slice()]);
  let open=0; const f={x:0,z:0,c:1,s:0};
  function bend(s,k){ const h=L/2, q=max(-h,min(h,s)), a=k*q; f.c=cos(a); f.s=sin(a); f.x=f.c&&sin(a)/k+f.c*(s-q); f.z=(1-cos(a))/k+f.s*(s-q); return f; }
  function setOpen(deg=55){ open=max(0,min(MAX,deg)); const th=open*PI/180, k=(PI-th)/L, a=th/2;
    for(const [g,P,N] of flat){ const p=g.attributes.position, n=g.attributes.normal; for(let i=0;i<p.count;i++){ const j=3*i; bend(P[j],k); p.setXYZ(i,f.x-f.s*P[j+2],P[j+1],f.z+f.c*P[j+2]); n.setXYZ(i,f.c*N[j]-f.s*N[j+2],N[j+1],f.s*N[j]+f.c*N[j+2]); } p.needsUpdate=n.needsUpdate=true; g.computeBoundingSphere(); g.computeBoundingBox(); }
    const paths=SHEET.map(lf=>[...Array(NY+1).keys()].map(j=>{ const r=lf.r*mm, out=[], fold=PI/2-a*lf.f0, SUB=8, y=1-j/NY; let x=0,z=lf.z,s=0,h=PI/2; const ds=PW/NS/SUB; out.push([0,z,PI/2]);      // walk along the paper: round the fold, then relaxing towards its cover
      for(let i=1;i<=NS*SUB;i++){ s+=ds; const t=s/PW, turn=s/r, e=min(1,t/.55), lay=a*(lf.f0+(lf.f1-lf.f0)*e*e*(3-2*e)); h=turn<fold?PI/2-turn:lay-(.12+.3*y*y)*sin(a)*max(0,t-.6)**2*6; x+=sin(h)*ds; z+=cos(h)*ds; if(i%SUB===0) out.push([x,z,h]); } return out; }));
    const g=pages.geometry, p=g.attributes.position, n=g.attributes.normal, rest=g.userData.rest; rest.forEach(([k,i,j,q,e],m)=>{ const d=SHEET[k].side, [x,z,h]=paths[k][j][i], nx=-cos(h), nz=sin(h), o=q*PT/2; p.setXYZ(m,d*(x+nx*o),p.getY(m),z+nz*o); e===2?n.setXYZ(m,d*sin(h),0,cos(h)):e>2?n.setXYZ(m,0,e===3?-1:1,0):n.setXYZ(m,d*nx*q,0,nz*q); }); p.needsUpdate=n.needsUpdate=true; g.computeBoundingSphere(); g.computeBoundingBox();
    for(const n in SPOT){ const [s,y,i]=SPOT[n], o=spots[n]; bend(s,k); o.position.set(f.x-f.s*i,y,f.z+f.c*i); o.rotation.y=-Math.atan2(f.s,f.c); } return open; }
  setOpen(55);
  // Call after the hand is posed: the tassel then hangs straight down in the world.
  const q=new THREE.Quaternion(); function hang(){ group.updateWorldMatrix(true,false); group.getWorldQuaternion(q); tassel.quaternion.copy(q.invert()); }
  if(!app.parts.dog&&new URLSearchParams(location.search).get('part')==='menu') group.position.y=1;
  return {group,setOpen,get open(){ return open; },tassel,hang,holder,covers,pages,size:{width:.15,height:H,thickness:.01}}; }
