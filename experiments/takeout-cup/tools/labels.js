// Draws the wrap-around labels, flat. Runs in a browser (make-labels.mjs opens one).
// Positions are in mm on the cup: x along the paper from the middle of the front, y up from the table.
// Items copied off a sheet are drawn in that sheet's own pixels, through at().
export const W=4096, H=2048, HIGH=130, ROUND=251.3;   // one turn at half height, in mm
const SX=W/ROUND, SY=H/HIGH, rad=Math.PI/180, deg=d=>d/360*ROUND;
const CREAM='#ebe3d3', RUST='#a8624a', TAN='#ba8e69', INK='#8f4730', COFFEE='#b98a70', DARK='#583122';
let seed=1; const rnd=()=>{ seed=(seed*16807)%2147483647; return seed/2147483647; }, R=(a,b)=>a+(b-a)*rnd();
const canvas=()=>{ const c=document.createElement('canvas'); c.width=W; c.height=H; return c.getContext('2d'); };
// Everything is drawn three times, a turn apart, so it runs on over the edge of the picture.
const wrap=(g,f)=>{ const s=seed; for(const k of [-1,0,1]){ seed=s; g.save(); g.setTransform(SX,0,0,SY,W/2+k*W,H); f(g); g.restore(); } };
const at=(g,d,z,scale,ox,oy,f)=>{ g.save(); g.translate(deg(d),-z); g.scale(scale,scale); g.translate(-ox,-oy); f(g); g.restore(); };
const rect=(g,x0,x1,z0,z1,c)=>{ g.fillStyle=c; g.fillRect(x0,-z1,x1-x0,z1-z0); };
const line=(g,w,c,...p)=>{ g.strokeStyle=c; g.lineWidth=w; g.lineCap=g.lineJoin='round'; g.beginPath(); g.moveTo(p[0],p[1]); for(let i=2;i<p.length;i+=6) g.bezierCurveTo(...p.slice(i,i+6)); g.stroke(); };
const star=(g,x,y,r,c,turn=0,n=5,k=.42)=>{ g.fillStyle=c; g.beginPath(); for(let i=0;i<n*2;i++){ const a=(turn-90+i*180/n)*rad, q=i%2?r*k:r; g.lineTo(x+q*Math.cos(a),y+q*Math.sin(a)); } g.closePath(); g.fill(); };
// Letters x0 to x1 wide and `high` tall, on a baseline that starts at y and climbs by `rise` degrees. `fat` rounds and thickens them.
const word=(g,t,x0,x1,y,high,c,{rise=0,fat=0,font='Bebas Neue',cap=.7,weight=400,gap=0}={})=>{ g.save(); const size=(high-fat)/cap; g.font=`${weight} ${size}px "${font}"`; g.letterSpacing=size*gap+"px"; const m=g.measureText(t), l=m.actualBoundingBoxLeft, w=l+m.actualBoundingBoxRight; g.translate(x0,y); g.transform(1,-Math.tan(rise*rad),0,1,0,0); g.scale((x1-x0-fat)/w,1); g.translate(l+fat/2,-fat/2); g.fillStyle=g.strokeStyle=c; g.lineJoin='round'; g.lineWidth=fat; g.fillText(t,0,0); if(fat) g.strokeText(t,0,0); g.restore(); };

const stripes=(g,z0,z1,colours,from=0,skip=()=>false)=>{ for(let i=0;i<16;i++){ const a=i*22.5+from; if(!skip(a>180?a-360:a)) rect(g,deg(a-5.8-180),deg(a+5.8-180),z0,z1,colours[i%colours.length]); } };

function logo(g){ // in the pixels of the front view
  const C=[312,787], ring=(r,c,rough)=>{ g.fillStyle=c; g.beginPath(); for(let i=0;i<360;i++){ const a=i*rad, q=r+(rough?R(-1,1)*rough+(rnd()<.04?R(-6,1):0):0); g.lineTo(C[0]+q*Math.cos(a),C[1]+q*Math.sin(a)); } g.closePath(); g.fill(); };
  ring(157,CREAM,.8); ring(151,RUST,.7); ring(139.5,CREAM); ring(134,RUST);
  g.save(); g.beginPath(); g.arc(...C,137,0,7); g.clip();
  line(g,5.5,CREAM,170,722,250,716,330,700,400,668); line(g,2.6,CREAM,168,734,250,729,330,712,384,690);
  line(g,2.4,CREAM,292,748,322,745,345,739,368,730);
  line(g,5.5,CREAM,205,912,290,884,370,862,452,846); line(g,2.6,CREAM,250,906,300,889,360,876,405,868);
  g.restore();
  star(g,232,687,14.5,CREAM,4); star(g,196,772,12.5,CREAM,-4); star(g,204,814,13,CREAM,6);
  // A bendy straw stands in the word and comes out of the badge, bending to the right (the user's own outline, 2026-12-30).
  const way=[[388,756],[407,628],[413,584],[452,569],[520,546]], tube=(w,c)=>{ g.strokeStyle=c; g.lineWidth=w; g.lineCap='butt'; g.lineJoin='round'; g.beginPath(); g.moveTo(...way[0]); g.lineTo(...way[1]); g.quadraticCurveTo(...way[2],...way[3]); g.lineTo(...way[4]); g.stroke(); };
  const turn=Math.atan2(way[4][1]-way[3][1],way[4][0]-way[3][0]), end=(a,b,c)=>{ g.fillStyle=c; g.beginPath(); g.ellipse(...way[4],a,b,turn,0,7); g.fill(); };
  end(17,31,CREAM); tube(62,CREAM); tube(50,RUST); tube(41,CREAM); tube(21,RUST); tube(12,CREAM);
  for(let i=0;i<6;i++){ const t=.04+i*.184, u=1-t, q=k=>u*u*way[1][k]+2*u*t*way[2][k]+t*t*way[3][k], d=k=>u*(way[2][k]-way[1][k])+t*(way[3][k]-way[2][k]), l=Math.hypot(d(0),d(1)), n=[-d(1)/l,d(0)/l], bar=(h,w,c)=>line(g,w,c,q(0)-n[0]*h,q(1)-n[1]*h,q(0),q(1),q(0),q(1),q(0)+n[0]*h,q(1)+n[1]*h); bar(24,13.5,RUST); bar(23,6.5,CREAM); }
  end(11.5,25,RUST); end(8,20.5,CREAM); end(5,15,INK);
  for(const [dx,dy,c,f] of [[7,8,INK,12],[0,0,CREAM,4]]){ word(g,'S',216+dx,283+dx,880+dy,138,c,{rise:5,fat:f}); word(g,'ODA',287+dx,428+dx,856+dy,103,c,{rise:5,fat:f}); }
}
function sipBack(g){ // in the pixels of the close-up
  const o={rise:9,fat:4,gap:.03}; word(g,'SIP BACK',203,637,474,118,RUST,o); word(g,'&',371,424,530,76,RUST,{fat:3}); word(g,'RELAX!',256,592,677,112,RUST,{rise:8.5,fat:4,gap:.03});
  line(g,7,TAN,254,287,250,270,224,280,226,302,228,328,262,328,300,316,370,296,430,254,512,264); line(g,6,TAN,262,303,300,300,322,272,362,268);
  line(g,5.5,TAN,232,508,270,506,310,500,344,486); line(g,5.5,TAN,234,534,276,534,310,526,346,508); line(g,5.5,TAN,452,464,500,440,560,434,606,435); line(g,5.5,TAN,454,489,500,466,560,460,600,461);
  line(g,7,TAN,556,682,556,700,598,702,599,674,600,650,566,648,530,658,460,676,400,712,313,704); line(g,6,TAN,444,707,480,704,510,684,548,678);
}
function nutrition(g){ // the same close-up
  const C=[832,392]; star(g,...C,102,TAN,8,5,.5); star(g,C[0]-1,C[1]+6,52,'#e9dfcadd',8,5,.42);
  for(let i=0;i<70;i++){ const a=R(0,6.3), q=R(16,78); line(g,R(.8,2),'#e9dfca99',C[0]+q*Math.cos(a),C[1]+q*Math.sin(a),...[0,1,2].flatMap(k=>[C[0]+(q+R(4,12)*k)*Math.cos(a+.03*k),C[1]+(q+R(4,12)*k)*Math.sin(a+.03*k)])); }
  for(const [a,b,c,d] of [[760,292,776,314],[790,273,802,300],[904,276,893,300],[928,296,908,318],[928,342,906,346],[722,400,748,402],[728,428,754,420],[893,446,905,463],[904,430,922,434],[818,492,818,506]]) line(g,7,TAN,a,b,a,b,c,d,c,d);
  const f={font:'Barlow Condensed',weight:600,rise:1.5,fat:1.2}; word(g,'NUTRITION IN',730,905,570,29,INK,f); word(g,'EVERY DROP!',725,906,610,30,INK,f); line(g,4,TAN,720,634,780,632,850,628,908,624); word(g,'WE LIKE TO GET',722,902,683,28,INK,f); word(g,'YOUR PAYCHECK!',714,904,722,28,INK,f);
}
function reinvest(g){ // in the pixels of the side view's close-up
  const o={rise:9.5,fat:1.5,gap:.03}; word(g,'REINVESTMENT',846,1322,1450,72,RUST,o); word(g,'IN EVERY',948,1216,1516,66,RUST,o); word(g,'DROP!',935,1216,1632,92,RUST,{rise:9,fat:3,gap:.03});
  star(g,950,1322,25,TAN,0,4,.25); star(g,1102,1288,18,TAN,0,4,.25); star(g,896,1503,20,TAN,0,4,.25);
  const ring=(x,y,r,w=5)=>{ g.strokeStyle=TAN; g.lineWidth=w; g.beginPath(); g.arc(x,y,r,0,7); g.stroke(); }; ring(1018,1302,28); ring(1026,1306,20,3); ring(1261,1443,22); ring(1261,1443,3,4); ring(1289,1394,13,4); ring(1289,1394,2,3);
  const drop=(x,y,a,b,t)=>{ g.save(); g.translate(x,y); g.rotate(t*rad); g.fillStyle=TAN; g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(a*.6,-b,a,-b*.3); g.quadraticCurveTo(a,b*.9,0,0); g.fill(); g.restore(); }; drop(1240,1502,70,16,-8); drop(1240,1520,42,13,22);
  g.save(); g.translate(1010,1252); g.rotate(-4*rad); g.fillStyle=g.strokeStyle=TAN; g.lineWidth=4; g.beginPath(); g.ellipse(-32,4,26,10,.1,0,7); g.fill(); g.beginPath(); g.ellipse(30,-2,27,11,-.1,0,7); g.stroke(); g.restore();
}
function seam(g,d){ const x=deg(d>180?d-360:d); rect(g,x-.5,x,0,HIGH,'#0000001c'); rect(g,x-.1,x+.12,0,HIGH,'#5b4a3a99'); rect(g,x+.12,x+.4,0,HIGH,'#ffffff40'); }

// ---- printing and age: ink that didn't take, then dirt over everything ----
function worn(g,amount){ g.save(); g.setTransform(1,0,0,1,0,0); g.globalCompositeOperation='destination-out';
  for(let i=0;i<26000*amount;i++){ g.fillStyle=`rgba(0,0,0,${R(.15,.85)})`; const r=Math.pow(rnd(),5)*4.5+.8; g.beginPath(); g.ellipse(R(0,W),R(0,H),r,r*R(.5,1),R(0,3),0,7); g.fill(); }
  for(let i=0;i<520*amount;i++){ const x=R(0,W), y=R(0,H), a=R(-1.2,1.2)+1.57*(rnd()<.6), l=Math.pow(rnd(),2)*190+15; g.strokeStyle=`rgba(0,0,0,${R(.12,.55)})`; g.lineWidth=R(.7,2.2); g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+l*.5*Math.cos(a)+R(-9,9),y+l*.5*Math.sin(a)+R(-9,9),x+l*Math.cos(a),y+l*Math.sin(a)); g.stroke(); }
  for(let i=0;i<16*amount;i++){ const x=R(0,W), y=R(0,H), a=R(-.5,.1); for(let k=0;k<9;k++){ g.strokeStyle=`rgba(0,0,0,${R(.2,.6)})`; g.lineWidth=R(1,5); const u=x+R(-26,26), v=y+k*6, l=R(12,54); g.beginPath(); g.moveTo(u,v); g.lineTo(u+l,v+l*Math.tan(a)); g.stroke(); } }
  g.restore(); }
function dirt(g){ g.save(); g.setTransform(1,0,0,1,0,0);
  const blot=(x,y,r,c)=>{ for(const k of [-W,0,W]){ const q=g.createRadialGradient(x+k,y,0,x+k,y,r); q.addColorStop(0,c); q.addColorStop(1,c.slice(0,7)+'00'); g.fillStyle=q; g.fillRect(x+k-r,y-r,2*r,2*r); } };
  g.globalCompositeOperation='multiply'; for(let i=0;i<170;i++) blot(R(0,W),R(0,H),R(50,300),['#c9a56a','#b89a70','#c7b48c'][i%3]+['12','1c','26'][i%3]);
  for(let i=0;i<46;i++) blot(R(0,W),H-Math.pow(rnd(),2)*190,R(40,150),'#a5834f2c');
  // veins, as if the paper had been wet once
  for(let i=0;i<64;i++){ let x=R(0,W), y=R(0,H), a=R(0,6.3); g.strokeStyle=`rgba(${R(120,150)|0},${R(105,125)|0},85,${R(.2,.55)})`; g.beginPath(); g.moveTo(x,y); for(let k=0,n=R(8,34);k<n;k++){ a+=R(-.75,.75); x+=11*Math.cos(a); y+=11*Math.sin(a); g.lineTo(x,y); } g.lineWidth=R(1.4,4.2); g.lineJoin='round'; g.stroke(); }
  // grey scuffs, brushed on
  for(let i=0;i<17;i++){ const x=R(0,W), y=R(0,H), a=R(-1.25,-.75), n=R(8,24)|0, big=R(.5,1.3); for(let k=0;k<n;k++){ g.strokeStyle=`rgba(118,112,104,${R(.14,.42)})`; g.lineWidth=R(1.5,8)*big; const l=R(14,74)*big, u=x+R(-24,24)*big, v=y+R(-38,38)*big; g.beginPath(); g.moveTo(u,v); g.quadraticCurveTo(u+l*.4*Math.cos(a)+R(-8,8),v+l*.5*Math.sin(a),u+l*Math.cos(a),v+l*Math.sin(a)); g.stroke(); } }
  g.globalCompositeOperation='source-over'; const d=g.getImageData(0,0,W,H), p=d.data; for(let i=0;i<p.length;i+=4){ const n=R(-5,5)+R(-3,3); p[i]+=n; p[i+1]+=n; p[i+2]+=n; } g.putImageData(d,0,0); g.restore(); }

export function draw(kind){ seed=kind==='soda'?77:4242; const g=canvas(), ink=canvas(); g.fillStyle=CREAM; g.fillRect(0,0,W,H);
  if(kind==='soda'){ wrap(ink,g=>{ stripes(g,86.5,HIGH,[RUST,TAN]); stripes(g,10,43,[RUST,TAN]); rect(g,-ROUND/2,ROUND/2,9,10.5,RUST); });
    wrap(ink,g=>{ at(g,0,62.5,.1712,312,787,logo); at(g,90,62,.0905,1082,1440,reinvest); at(g,180,64.7,.079,420,478,sipBack); at(g,180+49,64.7,.079,816,494,nutrition); }); }
  else{ const front=a=>Math.abs(a-180)<67.5||Math.abs(a+180)<67.5; wrap(ink,g=>{ stripes(g,87,HIGH,[COFFEE],11.25); stripes(g,8.6,42.5,[COFFEE],11.25); stripes(g,42.4,87.1,[COFFEE],11.25,front);
      word(g,'COFFEE',-39.5,37.5,-51.5,28.5,DARK,{fat:1.3,gap:.035}); g.fillStyle=DARK; g.beginPath(); g.moveTo(-32,-45.4); g.quadraticCurveTo(0,-47.6,32,-47.5); g.quadraticCurveTo(34,-46.3,32,-45.2); g.quadraticCurveTo(0,-44.4,-32,-45); g.fill();
      g.save(); g.translate(43.6,-52); g.rotate(-86*rad); g.transform(1,0,-.12,1,0,0); g.font='700 6.1px Nunito'; g.letterSpacing='.35px'; g.fillStyle=DARK; g.fillText('refreshing!',0,0); g.restore(); }); }
  worn(ink,1); g.drawImage(ink.canvas,0,0); dirt(g); wrap(g,g=>seam(g,SEAM[kind])); return g.canvas; }
export const SEAM={soda:260,coffee:180};
