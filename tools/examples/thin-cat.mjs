// Thin cat: hunched and green-masked, with bones, a short coat and whiskers.
//   node tools/examples/thin-cat.mjs out.json [--open] [--bald]
// --open: the version with a mouth (thin-cat-mouth.mjs). --bald: without his fur (thin-cat-fur.mjs)
// Measured from a front / side / back sheet, with hands and feet from a close-up sheet. All tables are in sheet pixels: y runs down, `x` is the
// distance from the middle line, `z` is the side view's own x (small = forward, he faces left there).
// thin-cat.marks.json holds the brown patches and the green mask as circles, also in sheet pixels.
import fs from 'fs'; import {fileURLToPath} from 'url';
import {ell,ball,cap,tube,curve,steps,lookup,solid,save} from '../kit.mjs'; import {field,shapeList} from '../../js/maths.js'; import {aim} from './aim.mjs';
const S=1.8/648, M={mirror:true}, X=x=>x*S, Y=y=>(756-y)*S, Z=z=>(555-z)*S, P=(x,y,z)=>[X(x),Y(y),Z(z)];
const MK=JSON.parse(fs.readFileSync(fileURLToPath(new URL('./thin-cat.marks.json',import.meta.url))));
const OPEN=process.argv.includes('--open');   // the open-mouth version also has the rigged face (thin-cat-face.mjs), with fuller cheeks and bigger ears from the expression sheets
const F=(sh,blend=.03)=>field(shapeList(sh.map(({joint,...s})=>s),'x'),blend), on=(joint,L)=>L.map(s=>s.cut?s:{...s,joint});
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), norm=v=>{ const l=Math.hypot(...v); return v.map(q=>q/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

// Stacked slices whose blended skin fits measured edges. rows: [y, x inner, x outer, z front, z back].
// Slices on the middle line pass x inner as minus x outer. Both edges are fitted, so slanted limbs come out right.
function fit(rows,thick,blend,o={}){ const R=rows.map(r=>({y:Y(r[0]),t:[[X(r[1]),X(r[2])],[Z(r[4]),Z(r[3])]]})), c=R.map(r=>r.t.map(([a,b])=>(a+b)/2)), h=R.map(r=>r.t.map(([a,b])=>(b-a)/2));
  const make=(e={})=>R.map((r,i)=>ell([c[i][0],r.y,c[i][1]],[h[i][0],thick,h[i][1]],{blend,...e}));
  for(let k=0;k<16;k++){ const f=F(make(),blend); R.forEach((r,i)=>[0,1].forEach(n=>{ const a=n*2, mid=[(r.t[0][0]+r.t[0][1])/2,r.y,(r.t[1][0]+r.t[1][1])/2];
      const edge=s=>{ let lo=0,hi=.35; for(let b=0;b<20;b++){ const m=(lo+hi)/2,q=[...mid]; q[a]+=s*m; f(q)<0?lo=m:hi=m; } return mid[a]+s*lo; }, A=edge(-1), B=edge(1), [p,q]=r.t[n];
      if(r.t[0][0]!==-r.t[0][1]||n) c[i][n]+=((p+q)-(A+B))/2*.6; { const H=(q-p)/2; h[i][n]=Math.min(H*1.12,Math.max(H*.5,h[i][n]+((q-p)-(B-A))/2*.5)); } })); }
  for(const L of [c,h]) { const Q=L.map(v=>[...v]); L.forEach((v,i)=>{ if(i&&i<L.length-1) for(const n of [0,1]) v[n]=Q[i][n]/2+(Q[i-1][n]+Q[i+1][n])/4; }); }   // evens out ribs
  return make(o); }
const table=(T,ys)=>ys.map(y=>[y,...lookup(T,y)]), mid=T=>T.map(([y,w,a,b])=>[y,-w,w,a,b]);

/* ---------- torso and neck ---------- y, half width, front, back */
const TORSO=mid([[166,33,446,506],[175,38,440,533],[186,41,435,549],[198,45,430,561],[210,52,427,571],[222,60,430,581],[235,62,437,592],[250,59,440,601],[265,56,441,606],[280,54.5,446,610],[292,53.5,455,614],[304,53.5,469.5,616],[316,53.3,486,618],[328,52,508,619],[340,49.7,526,620],[352,47.8,534,621],[364,47.5,535.5,623],[376,50,534,625],[388,56,530,627],[400,60,527,627],[412,61,526,628],[424,62.5,528,628],[436,66,531,627],[448,69,534,624],[460,71,538,619]]);
const TS=curve(TORSO,4), torso=fit(table(TS.map(([y,a,b,f,k])=>[y,a,b,f+(y>206&&y<392?2.6:0),k]),steps(168,460,7.3)),X(27),X(20));
// Tubes just under the measured front, down the chest and belly: stacked slices alone crease where the ribs slope back.
const frontOf=(x,y)=>{ const [,w,f,k]=lookup(TS,y); return P(x,y,(f+k)/2-(k-f)/2*Math.sqrt(1-(x/w)**2)); }, sheet_=[0,15,29].map((x,i)=>{ const r=X([30,28,22][i]); return tube(steps(212,392,6).map(y=>{ const p=frontOf(x,y), a=add(frontOf(x,y-7),frontOf(x,y+7),-1), b=add(frontOf(x+3,y),frontOf(x-3,y),-1), n=norm(cross(b,a)); return add(p,n,-(r+X(2.8))*Math.sign(n[2])); }),r,{...(x?M:{}),blend:.026}); });
torso.push(...sheet_);
// bony landmarks under thin skin: shoulder blades, spine, collarbones
const bones=[tube([P(18,228,574),P(30,250,583),P(29,272,592)],[8,9,7.5].map(X),{...M,blend:.05}),tube(curve([P(0,205,556),P(0,235,583.5),P(0,270,601),P(0,310,611),P(0,350,614.5),P(0,390,620)],4),X(6.5),{blend:.02}),
  tube(curve([P(8,226,440),P(28,224,452),P(48,226,478)],3),X(5),{...M,blend:.025})];

/* ---------- head ---------- y, half width, front, back */
const HEAD=mid([[113,17,404,436],[118,29,392,449],[126,38.5,384,459],[136,44.5,379,465],[148,48,376.5,467],[160,49.5,377,466],[172,47.5,379,462],[182,43,383,455],[190,37.5,389,448],[197,30,394,440]]);
const skull=fit(table(HEAD,steps(125,195,7.7)),X(15),X(10)); if(OPEN) skull.push(ell(P(33,184,418),[X(15),X(17),X(21)],{...M,blend:.035}));   // cheeks, wide under the eyes
const FB=.018, face=[
  tube([P(0,130,396.5),P(0,138,385),P(0,147,379.5),P(0,158,376.5),P(0,168,372),P(0,178,366.5),P(0,184,363.5)],[16,16.5,16.5,15,12.5,10.8,10].map(X),{blend:FB}),   // forehead and bridge
  ell(P(12,192.8,370.5),[X(13.8),X(13.4),X(15.5)],{...M,blend:X(3)}),ell(P(0,186.5,362.5),[X(9.5),X(8),X(11)],{blend:.012}),                                          // whisker pads, nose base
  ell(P(23,185,396),[X(17),X(14),X(20)],{...M,blend:.03}),                                                                                                   // cheeks
  tube([P(0,210.5,377.5),P(0,205,388),P(0,197,410)],[8.2,10,13].map(X),{blend:.014}),ell(P(0,210.5,378.5),[X(12.5),X(7.8),X(10.5)],{blend:.012}),               // chin
  tube([P(7,206.5,386),P(20,198.5,402),P(31,190,423)],[6.5,9,10.5].map(X),{...M,blend:.022}),
  tube(curve([P(12,155.5,374),P(20,152,376.5),P(29,150.5,382),P(37,153,391)],3),[4,4.2,4.5,4.6,4.6,4.4,4.2,3.8,3.2,2.6].map(X),{...M,blend:.014})];              // brow over the eye
// Ears laid flat and out sideways, as on the sheet: a cupped sheet of skin between its top and lower edge.
const big=OPEN?1.3:1, earAt=([x,y,z])=>P(40+(x-40)*big,137+(y-137)*(1+(big-1)*.6),440+(z-440)*big);
const earTop=curve([[33,119,426],[46,119.5,440],[61,124,455],[77,131,468]].map(earAt),5), earLow=curve([[47,155,441],[57,149.5,451],[66,139.5,461],[77,131.5,468]].map(earAt),5), earN=norm([.25,-.35,.9]), EAR=[];
for(let j=0;j<=9;j++){ const v=j/9, line=earTop.map((p,i)=>add(add(p.map(q=>q*(1-v)),earLow[i],v),earN,-X(9)*Math.sin(Math.PI*v)*(1-i/(earTop.length-1))**.7)); EAR.push(line); }
const ear=EAR.map((L,j)=>tube(L,L.map((_,i)=>X(3.3-1.3*i/(L.length-1))*(j===0||j===9?.92:1)),{...M,blend:.006}));
ear.push(ell(P(38,136,441),[X(12),X(17),X(12)],{...M,blend:.025}));

/* ---------- eyes ---------- drawn flat in the front view, on a plane turned outwards, then dropped on the head */
const YAW=.6, EN=[Math.sin(YAW),.02,Math.cos(YAW)], EU=[Math.cos(YAW),0,-Math.sin(YAW)], EC=P(25,161.5,384), eyeP=([x,y])=>[(x-25)*S/Math.cos(YAW),(161.5-y)*S];   // front-view px -> plane
const EDGE=curve([[14.2,165],[16.5,159.5],[22,156],[29,155.2],[35.5,156.3],[35,162],[31.5,166.8],[26,169.2],[19,168.2],[14.2,165]].map(eyeP),4), headNow=()=>F([...skull,...face],.018);
let hf=headNow(); const drop=(f,[u,v],up=0,from=.06)=>{ const o=add(add(EC,EU,u),[0,1,0],v); let t=from; for(let i=0;i<300;i++){ const d=f(add(o,EN,t)); if(d<2e-4) break; t-=Math.max(d*.6,1e-4); } return add(o,EN,t+up); };
const scale=(k)=>EDGE.map(([u,v])=>{ const c=[-.0005,0]; return [c[0]+(u-c[0])*k,c[1]+(v-c[1])*k]; });
const holes=[...scale(.86),...scale(.55).filter((_,i)=>i%3===0),[0,0]].map((q,i)=>{ const p=drop(hf,q); return cap(add(p,EN,.03),add(p,EN,-.02),i<EDGE.length?X(1.35):X(3.6),undefined,{...M,cut:true,blend:.0015}); }).map(c=>({...c,r2:c.r}));
// Eyeball: small balls packed just under the head's own surface, fuller in the middle, so it sits in the lids from every side.
const ER=X(26), EY=add(drop(hf,[0,0]),EN,-ER-X(.4)), ball_=[ball(EY,ER,M),...[[[0,Y(161),Z(395)-.2],[.3,.3,.2]],[[0,Y(OPEN?146:149)+.2,Z(380)],[.3,.2,.3]],[[0,Y(OPEN?178:175)-.2,Z(380)],[.3,.2,.3]],[[0,Y(161),Z(380)],[X(8),.3,.3]]].map(([at,size])=>({type:'box',at,size,cut:true,blend:.001}))];
const bf=F(ball_,.005), onEye=q=>drop(bf,eyeP(q),-.0004);

/* ---------- arms ---------- x, y, z, radius: hanging forward of a hunched body */
const ARM=[[54,246,506,23],[63,260,500,24],[69,276,495,22.5],[74.5,300,496,20],[80,320,497.5,18],[86.5,340,499.5,16.8],[92.5,358,501.5,17.4],[95,370,501,18],[96.5,386,496,17],[101,409,482.5,14.9],[106,434,468.5,12.8],[111,460,456.5,12],[112.5,472,453,12]];
const armP=ARM.map(a=>P(a[0],a[1],a[2])), armR=ARM.map(a=>X(a[3])), aC=curve(ARM,3), aP=aC.map(a=>P(a[0],a[1],a[2])), aR=aC.map(a=>X(a[3])), cutAt=10;
const armEnd=aC.findIndex(a=>a[1]>=459.9), arm=[tube(aP.slice(0,cutAt+1),aR.slice(0,cutAt+1),{...M,blend:.034}),tube(aP.slice(cutAt,armEnd+1),aR.slice(cutAt,armEnd+1),{...M,blend:.004}),ell(P(97,368,515),[X(7),X(9),X(8)],{...M,blend:.02}),ell(P(52,236,508),[X(22),X(14),X(20)],{...M,blend:.045})];
// Hand, from the close-up: 1 px there is K px here. `a` runs across to the thumb (forward and inward), `d` down the hand,
// `n` out of the palm (back and inward). Relaxed: the fingers hang and curl a little, as in the close-up's side views.
const K=.28, HU=norm([-.72,0,.69]), HN=norm([-.69,0,-.72]), WR=P(112.5,472,453), H=(a,d,n)=>add(add(add(WR,HU,X(a)),[0,-1,0],X(d)),HN,X(n));
const PALM=[[-3,0,12,11.4],[4,0,12.2,10],[10,.4,13,8.4],[16,1.2,15,7.4],[22,1,16.4,6.8],[28,-.2,16.4,6.2],[33,-1.4,15.4,5.5]];   // d, middle, half width, half thickness
const palm=steps(-3,33,3).flatMap(d=>{ const [a,w,t]=lookup(PALM,d); return steps(0,4,1).map(i=>ball(H(a+(i/2-1)*(w-t),d,0),X(t),{...M,blend:.012})); });
palm.push(ell(H(10,14,3.5),[X(6),X(8.5),X(6)],{...M,blend:.012}),ell(H(-7,14,3),[X(5.5),X(8.5),X(5.5)],{...M,blend:.012}),...[[9,31],[1.3,33],[-6.6,32.5],[-13,29]].map(([a,d])=>ball(H(a,d,3),X(4.1),{...M,blend:.007})));   // palm cushions
// name, knuckle [a, d], spread (degrees), length, radius
const FN=[['Index',9.4,33.5,7,31.5,3.75],['Middle',.6,35.5,1,34,3.85],['Ring',-8,34,-6,30.5,3.6],['Pinky',-15,30.5,-15,23,3.15]], CURL=[7,27,50], FJ={}, tips=[], fingers=[], fingerLines=[];
for(const [name,a,d,sp,len,rad] of FN){ const D=Math.PI/180, go=(g,l)=>[Math.sin(sp*D)*Math.cos(g*D)*l,Math.cos(sp*D)*Math.cos(g*D)*l,Math.sin(g*D)*l]; let p=[a,d,-.6]; const L=[[a-Math.sin(sp*D)*7,d-7,-.6],p]; [.42,.31,.27].forEach((k,i)=>{ p=add(p,go(CURL[i],len*k)); L.push(p); });
  const Q=curve(L,5), n=Q.length-1, R=[1.02,1.02,.98,.96,.9]; const W=Q.map(q=>H(...q)); fingers.push({...tube(W,Q.map((_,i)=>X(rad*lookup(R.map((v,k)=>[k/4,v]),i/n)[0])),{...M,blend:.0032}),joint:['Wrist',name,name+' mid']},...[2,3].map(k=>({...ball(add(H(...L[k]),HN,-X(.5)),X(rad*.99),{...M,blend:.005}),joint:['Wrist',name,name+' mid']})));
  FJ[name]=[H(...L[1]),H(...L[2]),W.at(-1)]; fingerLines.push([W,rad]); tips.push([W.at(-1),norm(add(W.at(-1),W.at(-3),-1)),rad*.9,name+' mid']); }
{ const L=[[9,12,1.5],[14.5,18,3],[19.5,26,4.6],[23.6,35.5,7.4]], Q=curve(L,5), n=Q.length-1, W=Q.map(q=>H(...q)); fingers.push({...tube(W,Q.map((_,i)=>X(lookup([[0,6],[.35,5.4],[.65,4.3],[1,3.5]],i/n)[0])),{...M,blend:.008}),joint:['Wrist','Thumb','Thumb mid']});
  FJ.Thumb=[H(...L[1]),H(...L[2]),W.at(-1)]; fingerLines.push([W.slice(5),4]); tips.push([W.at(-1),norm(add(W.at(-1),W.at(-3),-1)),3.5,'Thumb mid']); }
const knuckles=FN.map(([,a,d])=>ell(H(a,d-3,-3.4),[X(3),X(4.6),X(3)],{...M,blend:.008})), wristIn=lookup(ARM.map(q=>[q[1],q[0],q[2],q[3]]),452);
const handArm=tube([[wristIn[0],452,wristIn[1]],[111,460,456.5],[112.5,472,453]].map(a=>P(...a)),[X(wristIn[2]-1.2),X(12.05),X(11.6)],{...M,blend:.01});

/* ---------- legs ---------- y, x inner, x outer, z front, z back */
const LEG=[[452,5,71,534,620],[464,5,74,527,616],[476,8,76.5,521.5,609],[488,12,78.5,517,602],[500,17,80,513.5,593],[512,22,80.8,510.5,583],[524,27,81,508,574.5],[536,32,81.2,505.5,566],[548,36.5,81.5,503.5,558.5],[558,39,81.5,502.5,554.5],[566,39.5,80.5,503.5,555.5],[576,37.5,78,507,563.5],[586,34,74.5,512,568.5],[596,32,71.5,520,571],[606,32,68,529,573],[616,33.5,64.5,539,576.5],[626,33,60.5,547,581],[636,31,57,556.5,587],[646,27.5,53.5,563,593],[655,24.5,52,566,597.5],[664,24.5,52,566,596.5],[674,27,53.5,564,593],[684,30,56,560,589],[694,32.5,58.5,557,585],[704,35,61.5,554,581],[714,37,65,551,578],[724,38,69,547,575]];
const legAll=fit(table(LEG,steps(456,722,9.2)),X(18),X(12),M), cutLeg=s=>s.at[1]>=Y(705), leg=[...legAll.filter(cutLeg),ell(P(38.5,656,589.5),[X(7.5),X(9),X(7)],{...M,blend:.014})];   // the last one: the point of the hock
// Foot: its own finer part. It shares the leg's slices at the join, where both are the same dark colour.
const FU=norm([.18,0,1]), FW=[FU[2],0,-FU[0]], ft=(a,y,f)=>{ const c=P(60,0,560); return [c[0]+FW[0]*X(a)+FU[0]*X(f),Y(y),c[2]+FW[2]*X(a)+FU[2]*X(f)]; };   // a: out, f: forward
const sole=756.5, foot=[...legAll.filter(q=>q.at[1]<Y(684)),tube([P(48.5,708,567.5),P(54,724,561),ft(-1,738,8)],[12.5,13,14].map(X),{...M,blend:.02}),ell(ft(-1,743,1),[X(17),X(12.5),X(11.8)],{...M,blend:.02}),ell(ft(0,743,13),[X(21),X(11.5),X(15)],{...M,blend:.018}),
  ...[[-14,-6],[-5,-2.5],[5,2.5],[14,6]].map(([a,b])=>tube([ft(b,725,5),ft(a*.9,734,16)],[X(2.5),X(4.4)],{...M,blend:.012}))];   // tendons down to the toes
const TOES=[[-16,33,6.3],[-5.6,41,6.7],[5.6,41,6.7],[16,33,6.3]], toeTips=[];
const toes=TOES.flatMap(([a,f,r])=>{ const Q=curve([ft(a*.84,741,f-26),ft(a*.94,738,f-16),ft(a,741,f-8.5),ft(a*1.02,748.6,f-r)],4); toeTips.push([a*1.02,f-r,r]); return [tube(Q,Q.map((_,i)=>X(r*lookup([[0,1],[.4,1.02],[.7,.98],[1,1.1]],i/(Q.length-1))[0])),{...M,blend:.0035}),ball(ft(a*.98,735.6,f-13),X(r*.62),{...M,blend:.006})]; });
// Dewclaw, on the inner side of the foot above the ground.
const dewQ=curve([P(44,703,571),P(37,712,566),P(34.5,720,561.5)],4), dew=[tube(dewQ,dewQ.map((_,i)=>X(6-1.6*i/(dewQ.length-1))),{...M,blend:.008})];
const footCut={type:'box',at:[X(60),Y(sole)-.1,Z(545)],size:[X(75),.1,X(90)],cut:true,blend:.006,...M};

/* ---------- tail ---------- hangs straight behind him; the sheet swings it to a side (see the poses) */
const TAIL=[[0,425,602,17],[0,448,614,16],[0,472,623,14.4],[0,500,627.5,13.4],[0,530,625.5,13.4],[0,558,622.3,13.4],[0,584,623.3,13],[0,606,627,12.8],[0,626,633.5,12.7],[0,644,644.5,12.7],[0,659,660,12.7],[0,669,680,12.9],[0,671.5,700,13.2],[0,668.5,715,11.5],[0,665.5,722,8]];
const tC=curve(TAIL,3), tail=tube(tC.map(a=>P(...a.slice(0,3))),tC.map(a=>X(a[3])),{blend:.02});

const LEGJ=['Hips','Hip','Knee','Hock'], ARMJ=['Shoulder','Elbow','Wrist'], TOR=['Hips','Spine','Chest','Neck','Head'], TLJ=['Hips','Tail 1','Tail 2','Tail 3','Tail 4','Tail 5'];
const shapes=[...on(TOR,[...torso,...bones]),...on('Head',skull),...on('Head',face),...on(['Head','Ear'],ear),...on(LEGJ,leg),...on(TLJ,[tail]),...on(ARMJ,arm.slice(0,3)),...on('Shoulder',[arm[3]]),   // all of the arm turns at the shoulder. With the chest in its chain, the top of a raised arm stayed behind and left a dip
  ...holes];
const handShapes=[...on(ARMJ,[handArm]),...on('Wrist',[...palm,...knuckles]),...fingers], footShapes=[...on(LEGJ,foot.slice(0,-7)),...on(['Hock','Toes'],[...foot.slice(-7),...toes]),...on('Hock',dew),footCut];

/* ---------- paint ---------- */
const bare=shapes.filter(s=>!s.cut), SK=solid({Body:{shapes:bare.map(({joint,...s})=>s),blend:.02}}), noArm=solid({Body:{shapes:[...torso,...bones,...skull,...face,...leg],blend:.02}}), headS=solid({Body:{shapes:[...skull,...face,...ear],blend:.018}});
const VX={front:x=>X(x-200),back:x=>X(825-x),side:x=>Z(x)};
// Sheet circles -> balls on the skin, from the view they were measured in.
const offPad=p=>{ const x=Math.abs(p[0]/S), y=756-p[1]/S; return !(y>179.5&&x>10.5&&x<27); };
const drops=(L,view,{on=SK,facing=.3,grow=.4,mirror=false,test=()=>true}={})=>L.map(([x,y,r])=>{ const h=on.hit(view,VX[view](x),Y(y)); return h&&h.facing>facing&&test(h.p,h,x,y)?ball(h.p,X(r+grow),mirror?M:{}):null; }).filter(Boolean);
const line=(view,pts,r,o={},on=SK)=>{ const Q=curve(pts,4).map(([x,y])=>on.hit(view,VX[view](x),Y(y))?.p).filter(Boolean), n=Q.length-1; return tube(Q,Array.isArray(r)?Q.map((_,i)=>X(lookup(r.map((v,k)=>[k/(r.length-1),v]),i/n)[0])):X(r),o); };
// A ring round a limb: rays from a point on its middle, in the plane across `axis`, out to the limb's own skin. Jagged like the sheet's brush edges.
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const ring=(f,c,axis,r,{jag=.22,k=30,o=M}={})=>{ const n=norm(axis), u=norm(cross(n,[.3,.1,1])), w=cross(n,u); return [...Array(k)].map((_,i)=>{ const t=i/k*2*Math.PI, d=add(u.map(v=>v*Math.cos(t)),w,Math.sin(t)); let q=0; while(q<.3&&f(add(c,d,q))<0) q+=.002; return ball(add(add(c,d,q),n,X(r)*(rnd()-.5)*jag*2),X(r)*(1+(rnd()-.5)*jag),o); }); };
const armF=F(arm.map(s=>({...s,mirror:false})),.02), legF=F(leg.map(s=>({...s,mirror:false})),X(12)), tailF=F([tail]);
const armAt=y=>{ const a=lookup(ARM.map(q=>[q[1],q[0],q[2]]),y), b=lookup(ARM.map(q=>[q[1],q[0],q[2]]),y+10); return [P(a[0],y,a[1]),add(P(b[0],y+10,b[1]),P(a[0],y,a[1]),-1)]; };
const legAt=y=>{ const g=y=>{ const [a,b,c,d]=lookup(LEG,y); return P((a+b)/2,y,(c+d)/2); }; return [g(y),add(g(y+14),g(y-14),-1)]; };
const LIME='#d3d450', BROWN='#8b7138', CREAM='#cdc286', GREEN='#2d443b', DARK='#35342d', OCHRE='#c59d3e';
const box=(a,h,o)=>({type:'box',at:a.map(v=>+v.toFixed(4)),size:h.map(v=>+v.toFixed(4)),...o});
// Cream front: y, half width in the front view, how far back it reaches in the side view.
const CR=[[190,34,420],[196,30,432],[202,28,440],[214,26,450],[232,26,457],[250,32,461],[262,35,462],[270,43,464],[282,43,469],[292,38,474],[304,36,500],[318,37,538],[330,39,554],[344,40,562],[358,40,563],[370,39,561],[384,38,558],[400,36,554],[420,33,550],[436,37,545],[450,37,541],[462,33,546],[470,26,556]];
const cream=steps(196,464,3).map(y=>{ const [w,z]=lookup(CR,y); return box([0,Y(y),(Z(z)+.6)/2],[X(w*(1+.05*Math.sin(y*.9)+.04*Math.sin(y*2.3))),X(9),(.6-Z(z))/2]); });
const inner=[line('front',[[222,456],[222,480],[224,502],[229,520]],[11,11,8,3],M,noArm)];
const chinCream=[ell(P(0,207,380),[X(26),X(9),X(26)]),ell(P(12.2,193.5,369),[X(14.8),X(14.5),X(18)],M),ell(P(15,183,373),[X(11.5),X(9),X(12)],M),tube([P(18,206,388),P(30,199,404),P(36,197,420)],[9,7.5,5].map(X),M)];
const rough=L=>L.flatMap(t=>t.type!=='tube'?[t]:[t,...t.points.flatMap((p,i)=>[0,1,2].map(()=>{ const R=Array.isArray(t.r)?t.r[i]:t.r, a=rnd()*6.283; return ball(add(p,[Math.cos(a)*R*.3*(p[2]<-.1?1:0),(a>3.14?1:-1)*R*(.72+.2*rnd()),Math.cos(a)*R*.3*(p[2]<-.1?0:1)]),R*(.32+.2*rnd()),M); }))]);
const lime=rough([line('side',[[474,166],[477,176],[475,189]],[4.6,5.2,3.4],M),line('side',[[519,190],[509,195],[498,204],[487,215]],[7,9,7.5,3],M),line('back',[[825,207],[806,203],[791,206]],[6,7.5,6],M),line('front',[[264,226],[258,238],[253,249]],[5,8.5,6.5],M),
  line('back',[[825,285],[808,285],[794,289]],[9.5,10.5,10],M,noArm),line('side',[[596,280],[584,277],[569,277],[556,283],[545,291],[535,299]],[10,10.5,10,9,8,5],M,noArm),
  line('back',[[804,349],[801,357]],[8.5,9],M,noArm),line('side',[[606,343],[596,342],[584,346]],[6,6.5,4],M,noArm),line('side',[[602,298],[590,304]],[4,4.5],M,noArm),
  line('back',[[825,404],[805,401],[786,396]],[8.5,10,10.5],M,noArm),line('side',[[614,392],[600,388],[586,390],[573,395]],[10.5,11,9.5,4.5],M,noArm)]);
{ const [a,ad]=armAt(306), [b,bd]=armAt(332), [c,cd]=armAt(404), [d,dd]=armAt(435); lime.push(...ring(armF,a,ad,8.6),...ring(armF,b,bd,6.4),...ring(armF,c,cd,8.6),...ring(armF,d,dd,6.4)); }
{ const [a,ad]=legAt(508), [b,bd]=legAt(608); lime.push(...ring(legF,a,add(norm(ad),[0,0,-.12]),10.5,{k:44}).filter(s=>s.at[0]>X(33)),...ring(legF,b,add(norm(bd),[0,0,.1]),8.2,{k:34})); }
const olive=[]; { const [a,ad]=legAt(632); olive.push(...ring(legF,a,ad,3.6,{k:30})); }
const sideNoLimb=h=>h[1]>Y(494)&&h[1]<Y(150);
const brown=[...drops(MK.brown.side,'side',{mirror:true,facing:.42,test:sideNoLimb}),...drops(MK.brown.back,'back',{on:noArm,facing:.5,test:sideNoLimb}),...drops(MK.brown.front,'front',{mirror:true,facing:.35})];
{ for(const [y,z,r] of [[546,515,5],[549,532,3]]) brown.push(ball(noArm.hit('side',Z(z),Y(y)).p,X(r),M)); }
// tail rings: distance along the tail from its root, in px, and half width
const tLen=[0]; for(let i=1;i<tC.length;i++) tLen.push(tLen.at(-1)+Math.hypot(tC[i][1]-tC[i-1][1],tC[i][2]-tC[i-1][2])); const tailAt=l=>{ const i=Math.max(1,tLen.findIndex(v=>v>=l)), k=(l-tLen[i-1])/(tLen[i]-tLen[i-1]), p=add(P(...tC[i-1].slice(0,3)).map(v=>v*(1-k)),P(...tC[i].slice(0,3)),k); return [p,add(P(...tC[i].slice(0,3)),P(...tC[i-1].slice(0,3)),-1)]; };
const tailRings=[56,102,152,200,247].flatMap(l=>{ const [c,d]=tailAt(l); return [-5,5].flatMap(k=>ring(tailF,tailAt(l+k)[0],d,6.2,{o:{},k:26})); });
const L_END=tLen.at(-1), tipDark=steps(L_END-45,L_END,4).map(l=>ball(tailAt(Math.min(l,L_END-.01))[0],X(16.5+2.2*rnd())));
const shin=[box([X(45),Y(690),Z(570)],[X(40),X(56),X(80)],M)], shinDark=[box([X(55),Y(758),Z(550)],[X(60),X(64),X(90)],M),tube([P(38,662,601),P(41,680,596),P(46,700,590)],[7,9,11].map(X),M)];
const handDark=[ell(P(116,512,450),[X(40),X(56),X(45)],M)], HAND='#2e4037', FOOT='#34362d', SKIN='#665249', PAD='#54453d', LINE='#3f332d';
const green=[...drops(MK.green.side,'side',{on:headS,mirror:true,facing:.25,grow:.5,test:(p,h,x,y)=>(y<150||x<404)&&offPad(p)}),...drops(MK.green.front,'front',{on:headS,mirror:true,facing:.3,grow:.5,test:offPad}),...drops(MK.green.back,'back',{on:headS,facing:.25,grow:.5}),box([0,Y(120),Z(420)],[X(34),X(24),X(66)]),box([X(30),Y(120),Z(420)],[X(20),X(27),X(56)],M),ball(P(47,145,434),X(8),M),ell(P(25,162,384),[X(14),X(12),X(14)],M),tube([P(0,140,370),P(0,160,362),P(0,180,355)],[14,12,8.5].map(X)),...EAR.map((L,j)=>tube(L,X(5.4),M))];
const earPink=EAR.slice(4,-1).map((L,j)=>tube(L.slice(3,-2).map(p=>add(p,earN,X(5.6))),L.slice(3,-2).map((_,i)=>X(4.6-1.6*i/L.length)),M));
const fr=(pts,r,o=M)=>line('front',pts.map(([x,y])=>[200+x,y]),r,o,headS);
const lids=[fr([[11,157],[17,152],[26,149.5],[36,151.5]],[1.5,3,3.2,1.5])], bags=[fr([[15,171.5],[24,174.5],[33,172.5],[39,166]],[.8,1.7,1.9,.8])], stripes=[fr([[0,131],[0,140],[0,148]],[1,2.2,.8],{}),fr([[4.5,137],[4,142],[1.5,148]],[.8,1.5,.6]),fr([[8,142],[6,146],[2.5,150]],[.6,1,.5]),fr([[13,141],[12,146],[11.5,152]],[1.6,1.8,.7])];
const mouth=[fr([[0,193],[0,197],[0,201]],.9,{}),fr([[0,201],[4,202.3],[8.5,205.2],[13,206.4],[17,205.8],[20.5,203.4]],[.9,1,1.1,1.1,.9,.5])], dots=[[13,191],[13,194.5],[14,198],[18,190.5],[18,194],[18.5,197.5]].map(([x,y])=>ball(headS.hit('front',X(x),Y(y)).p,X(.75),M));
const cheekBrown=[line('side',[[408,183],[417,179.5],[427,181]],[1,2.6,1.2],M,headS)];
const layer=(name,L)=>L.map(q=>({...q,layer:name}));
const paint=[...layer('Belly',[{color:CREAM,soft:.022,shapes:[...cream,...inner]},{color:CREAM,soft:.012,shapes:chinCream}]),
  ...layer('Brown patches',[{color:BROWN,soft:.006,shapes:[...brown,...cheekBrown]},{color:'#7f6937',soft:.09,shapes:shin},{color:BROWN,soft:.005,shapes:tailRings}]),
  ...layer('Yellow bands',[{color:LIME,soft:.006,shapes:lime},{color:'#a3a043',soft:.01,shapes:olive}]),
  ...layer('Green mask',[{color:GREEN,soft:.007,shapes:green},{color:'#5b7360',soft:.008,shapes:[...lids,...bags]},{color:'#1b2823',soft:.003,shapes:stripes}]),
  ...layer('Dark paws',[{color:FOOT,soft:.075,shapes:shinDark},{color:HAND,soft:.07,shapes:handDark},{color:DARK,soft:.008,shapes:tipDark}]),
  ...layer('Face lines',[{color:'#8f665f',soft:.004,shapes:earPink},{color:'#2a2420',soft:.0022,shapes:mouth},{color:'#6d6248',soft:.002,shapes:dots},{color:'#191a16',soft:.004,shapes:holes.map(({cut,blend,...q})=>({...q,r:q.r+X(1.1),r2:q.r+X(1.1)}))}])];

/* ---------- small parts ---------- */
const claw=(p,d,down,l,r)=>{ const Q=curve([add(p,d,-X(1.5)),add(add(p,d,X(l*.5)),down,X(l*.1)),add(add(p,d,X(l*.8)),down,X(l*.5))],4); return tube(Q,Q.map((_,i)=>X(r*(1-.72*(i/(Q.length-1))**1.6))),M); };
const claws=[...tips.map(([p,d,r,j])=>({...claw(add(add(p,d,X(r*.55)),HN,-X(r*.35)),d,HN,11,r*.66),joint:j})),...toeTips.map(([a,f,r])=>({...claw(ft(a,745.4,f+r*.62),norm(add(FU,[0,-.45,0])),[0,-1,0],9.5,2.5),joint:'Toes'})),{...claw(add(dewQ.at(-1),[0,-X(2.6),X(1.2)]),norm([-.1,-1,.35]),[0,-.3,-1],8,2),joint:'Hock'}];
/* hand paint: brown palm, darker cushions, creases */
const palmSkin=[...steps(7,34,2.2).flatMap(d=>{ const [a,w,t]=lookup(PALM,d); return steps(0,6,1).map(i=>ball(H(a+(i/3-1)*(w-t*.55),d,t*1.25),X(t*1.02),M)); }),...fingerLines.flatMap(([W,q])=>[tube(W.map((p,i)=>{ const g=norm(add(W[Math.min(i+1,W.length-1)],W[Math.max(i-1,0)],-1)), n=norm(add(HN,g,-(g[0]*HN[0]+g[1]*HN[1]+g[2]*HN[2]))); return add(p,n,X(q*1.12)); }),X(q*1.12),M)])];
const palmPads=[ell(H(9.5,15,8),[X(5.4),X(7.4),X(6.2)],M),ell(H(-6.5,15.5,8),[X(5.2),X(7.4),X(6.2)],M),...[[9,30.5],[1.3,32.3],[-6.6,31.8],[-13,28.5]].map(([a,d])=>ball(H(a,d,7.6),X(3.9),M)),...tips.map(([p,d,r])=>{ const n=norm(add(HN,d,-(d[0]*HN[0]+d[1]*HN[1]+d[2]*HN[2]))); return cap(add(add(p,n,X(r*1.05)),d,-X(3.4)),add(add(p,n,X(r*1.05)),d,X(.2)),X(r*.72),undefined,M); }).map(c=>({...c,r2:c.r}))];
const nail=[]; for(const [W,q] of fingerLines) for(const k of [.5,.74]){ const i=Math.round(k*(W.length-1)), g=norm(add(W[i+1],W[i-1],-1)), n=norm(add(HN,g,-(g[0]*HN[0]+g[1]*HN[1]+g[2]*HN[2]))), u=norm(cross(g,n)); nail.push(tube([-1,-.5,0,.5,1].map(t=>add(add(W[i],n,X(q*1.02*Math.cos(t*.8))),u,X(q*1.02*Math.sin(t*.8)))),X(.5),M)); }
/* foot paint: toe cushions and the big three-lobed one, seen from below and behind */
const footPads=[...TOES.map(([a,f,r])=>ell(ft(a*1.02,757,f-r-.5),[X(5),X(4.6),X(6.4)],M)),ell(ft(0,757,15.5),[X(9),X(5),X(8)],M),ell(ft(-8,757,8),[X(8.5),X(5),X(7.5)],M),ell(ft(8,757,8),[X(8.5),X(5),X(7.5)],M),ell(ft(-1,752.5,-12),[X(12),X(4.4),X(4)],M)];
const lidEdge=[...EDGE,EDGE[1]], lidLine=tube(lidEdge.map(q=>drop(hf,q,-.0006)),lidEdge.map(([,v])=>X(.75+.65*Math.max(0,Math.min(1,(v+.002)/.014)))),M), wing=tube(curve([[33,155.6],[37,155.6],[41,157.4]],3).map(q=>drop(hf,eyeP(q),-.0002)),[1.5,1.4,1.25,1.1,.9,.7,.4].map(X),M);
const parts=[
  {name:'Body',color:OCHRE,detail:.0055,blend:.02,smooth:3,shine:.25,reach:.03,soften:10,softenNear:{times:900,soft:.09,within:[{type:'ellipsoid',at:[.15,1.31,.12],size:[.13,.2,.16],mirror:true},{type:'ellipsoid',at:[0,1.68,.22],size:[.07,.06,.05]}]},fine:{detail:.0031,smooth:3,from:P(-52,220,470),to:P(52,108,346)},shapes,paint},
  {name:'Hands',color:OCHRE,detail:.0035,blend:.01,smooth:2,shine:.3,reach:.012,soften:3,shapes:handShapes,paint:[{color:HAND,soft:.07,shapes:handDark},{color:SKIN,soft:.005,shapes:palmSkin},{color:PAD,soft:.003,shapes:palmPads},{color:LINE,soft:.0015,shapes:nail},{color:'#46594d',soft:.008,shapes:FN.map(([,a,d])=>ell(H(a,d-3,-6.6),[X(1.8),X(4),X(1.8)],M))}]},
  {name:'Feet',color:OCHRE,detail:.0041,blend:.012,smooth:2,shine:.3,reach:.02,soften:3,shapes:footShapes,paint:[{color:'#7f6937',soft:.09,shapes:shin},{color:FOOT,soft:.075,shapes:shinDark},{color:PAD,soft:.004,shapes:footPads},{color:'#4a4b3e',soft:.008,shapes:TOES.map(([a,f,r])=>ball(ft(a*.98,732.5,f-13),X(3.4),M))}]},
  {name:'Eyes',color:'#e9b93f',detail:.0027,blend:.001,shine:.75,joint:'Head',shapes:ball_,paint:[{color:'#f3d568',soft:.012,shapes:[tube([onEye([20,165]),onEye([25,166.5]),onEye([30,165])],X(2.4),M)]},{color:'#8a6420',soft:.008,shapes:[tube([onEye([14,158]),onEye([24,154.5]),onEye([36,155])],X(2),M)]},
    {color:'#15110c',soft:.0012,shapes:[tube([onEye([24.3,157.6]),onEye([24.3,161.5]),onEye([24.3,165.6])],[.7,1.7,.6].map(X),M)]},{color:'#fffdf0',soft:.0012,shapes:[ball(onEye([21.4,158.8]),X(1),{}),ball(onEye([21.4,158.8]).map((v,i)=>i?v:-v),X(1),{})]}]},
  {name:'Eye lines',color:'#1a1712',detail:.0017,blend:.002,joint:'Head',shapes:[lidLine,wing]},
  {name:'Nose',color:'#8d5e5a',detail:.0021,blend:.007,shine:.55,joint:'Head',shapes:[ell(P(5,187.4,355.6),[X(4.8),X(3),X(4.6)],M),ell(P(0,188.6,354.8),[X(5.8),X(4),X(4.4)]),ell(P(0,192.5,356),[X(3),X(3.4),X(3.4)]),{...ell(P(5.6,189.8,352.4),[X(1.7),X(1.1),X(2.4)],M),cut:true,blend:.002}],paint:[{color:'#3a2321',soft:.002,shapes:[ell(P(5.6,190,353),[X(2),X(1.3),X(3)],M)]}]},
  {name:'Claws',color:'#463c35',detail:.0021,blend:.001,shine:.7,shapes:claws}];

/* ---------- bones ---------- */
const J=(name,at,parent,bend,m)=>({name,at:at.map(v=>+v.toFixed(4)),...(parent?{parent}:{}),...(bend?{bend}:{}),...(m?M:{})}), aj=i=>armP[i], tj=l=>tailAt(l)[0];
const joints=[J('Hips',P(0,430,580)),J('Spine',P(0,365,580),'Hips',.17),J('Chest',P(0,300,556),'Spine',.2),J('Neck',P(0,214,512),'Chest',.15),J('Head',P(0,172,452),'Neck',.12),J('Head top',P(0,125,405),'Head'),
  J('Ear',P(44,137,442),'Head',.05,1),J('Ear tip',earAt([77,131.5,468]),'Ear',0,1),
  J('Shoulder',P(57,242,506),'Chest',.09,1),J('Elbow',P(95,368,502),'Shoulder',.1,1),J('Wrist',P(111.5,466,454.5),'Elbow',.06,1),...Object.entries(FJ).flatMap(([n,[p,q,t]])=>[J(n,p,'Wrist',.02,1),J(n+' mid',q,n,.018,1),J(n+' tip',t,n+' mid',0,1)]),
  J('Hip',P(40,455,575),'Hips',.14,1),J('Knee',P(60,562,527),'Hip',.13,1),J('Hock',P(38,657,582),'Knee',.08,1),J('Toes',ft(0,744,14),'Hock',.05,1),J('Toe tips',ft(0,748,44),'Toes',0,1),
  J('Tail 1',tj(48),'Hips',.1),J('Tail 2',tj(100),'Tail 1',.12),J('Tail 3',tj(155),'Tail 2',.12),J('Tail 4',tj(210),'Tail 3',.12),J('Tail 5',tj(258),'Tail 4',.1),J('Tail tip',tj(L_END-3),'Tail 5')];
// Sheet: the front view swings the tail to his left, the back view to his right. Straight is the resting shape; these swing it.
const swing=k=>({'Tail 1':[0,0,10*k],'Tail 2':[0,0,14*k],'Tail 3':[0,-62*k,10*k],'Tail 4':[0,-18*k,0]});
// Turning a finger about the line across the palm: + curls it, - opens it. The right hand's turns are the mirror image.
const about=(ax,deg)=>{ const t=-deg*Math.PI/360; return [...ax.map(v=>v*Math.sin(t)),Math.cos(t)].map(v=>+v.toFixed(5)); }, hands=(k,m,th)=>Object.fromEntries([...FN.map(q=>q[0]),'Thumb'].flatMap(n=>[[n,n==='Thumb'?th:k],[n+' mid',n==='Thumb'?th:m]]).flatMap(([n,g])=>{ const [x,y,z,w]=about(HU,g); return [[n+' L',[x,y,z,w]],[n+' R',[x,-y,-z,w]]]; }));
const poses=[{name:'Standing',joints:{}},{name:'Tail to his left',joints:swing(1)},{name:'Tail to his right',joints:swing(-1)},{name:'Hands open',joints:hands(-9,-34,-14)},{name:'Hands hooked',joints:hands(20,34,12)},{name:'Ears up',joints:{'Ear L':[0,12,62],'Ear R':[0,-12,-62]}}];
// Standing up straight, out of his hunch: arms hanging, and straight out to the sides. The bends here and `upright` below are fitted to the outline of the side view the user painted (2026-12-30).
const both=joints.flatMap(j=>j.mirror?[[' L',1],[' R',-1]].map(([q,k])=>({name:j.name+q,at:[j.at[0]*k,j.at[1],j.at[2]],parent:joints.find(p=>p.name===j.parent).mirror?j.parent+q:j.parent})):[j]);
const straight=arms=>aim(both,{Spine:{to:[0,1,.126]},Chest:{to:[0,1,-.053]},Neck:{to:[0,1,.15]},Head:{turn:[0,0,0]},...Object.fromEntries([[' L',1],[' R',-1]].flatMap(([q,k])=>arms(k).map(([n,v])=>[n+q,v])))}).joints;
poses.splice(1,0,{name:'Standing straight',joints:straight(()=>[['Shoulder',{turn:[0,0,0]}]])},{name:'Straight T-pose',joints:straight(k=>ARMJ.map(n=>[n,{to:[k,0,0]}]))});
const recipe={name:'Thin cat',poses,detail:.0052,joints,parts,ground:{front:'Wrist',back:'Hock'}};
const BALD=process.argv.includes('--bald'), low=OPEN?(await import('./thin-cat-mouth.mjs')).openMouth(recipe,{P,X,Y,Z,M,F,on,add,norm,torso,bones,skull,face,holes,shapes,layer,TOR,J,CREAM}):null;
if(!BALD) (await import('./thin-cat-fur.mjs')).growFur(recipe,{P,X,S,M,add,norm,cross,skull,face,ear,tC,low,EAR,earN}); else recipe.name+=', bald';
if(OPEN) (await import('./thin-cat-face.mjs')).rigFace(recipe,{P,X,Y,Z,S,M,add,norm,EDGE,EN,EU,EY,ER,eyeP,hf,drop,low});
// A straight back: no hump, not as deep, and a full belly. A slider that only the upright poses switch on.
// thin-cat.nape.json: how the skin on the back of his neck moves to get onto that outline. The neck bends back there, which pushes the skin out into a hump.
const NAPE=JSON.parse(fs.readFileSync(fileURLToPath(new URL('./thin-cat.nape.json',import.meta.url))));
const upright={name:'Upright body',value:0,joints:{Hips:{at:[0,.9056,-.0694],scale:[1,1,.994]},Spine:{at:[0,1.0861,-.0694],scale:[1,1,.704]},Chest:{at:[0,1.2667,.0082],scale:[1,.775,.775]},Neck:{at:[0,1.5056,.1194],scale:[1,.76,.76]}},parts:{Body:[{at:[0,1.12,.06],r:.17,by:[0,0,.01]},{at:[0,1.02,.09],r:.12,by:[0,0,.008]},{pins:NAPE,r:.09,mirror:true}]}};
if(!BALD) upright.parts.Fur=upright.parts.Crest=[{pins:NAPE,r:.09,mirror:true}];
recipe.shapes=[...recipe.shapes||[],upright]; for(const p of recipe.poses) p.shapes={...p.shapes,'Upright body':/traight/.test(p.name)?1:0};
save(process.argv[2]||'thin-cat.json',recipe);
