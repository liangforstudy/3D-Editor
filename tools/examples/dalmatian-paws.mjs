// Dalmatian, step 2: replaces the simple hands and feet with ones measured from close-up sheets.
//   node tools/examples/dalmatian-paws.mjs in.json out.json
// Hands and Feet become their own finer parts. Each shares the arm / leg shapes at the seam with the
// Body, so the skin runs on. Close-up numbers are picture pixels; H() and the foot tables turn them into units.
import fs from 'fs'; import {ell,ball,cap,tube,curve,steps,lookup,save} from '../kit.mjs'; import {field,shapeList} from '../../js/maths.js';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), M={mirror:true}, part=n=>R.parts.find(p=>p.name===n), body=part('Body'), B=.033;
const F=(sh,blend)=>field(shapeList(sh,'x'),blend);

// Rows with a target [lo,hi] on two axes, resized AND re-centred until the blended skin fits both
// sides. (kit's loft only checks one side, which goes wrong on a slanting shin.)
function fit(rows,axis,thick,blend,others=[]){ const L=axis==='y'?1:0, ax=axis==='y'?[0,2]:[1,2], c=rows.map(r=>r.t.map(([a,b])=>(a+b)/2)), h=rows.map(r=>r.t.map(([a,b])=>(b-a)/2));
  const make=()=>rows.map((r,i)=>{ const at=[0,0,0],s=[0,0,0]; at[L]=r.at; s[L]=thick; ax.forEach((a,n)=>{ at[a]=c[i][n]; s[a]=h[i][n]; }); return ell(at,s,{blend,...M}); });
  for(let k=0;k<14;k++){ const f=F([...others,...make()].map(q=>({...q,mirror:false})),blend);
    rows.forEach((r,i)=>ax.forEach((a,n)=>{ const mid=[0,0,0]; mid[L]=r.at; ax.forEach((e,m)=>mid[e]=(r.t[m][0]+r.t[m][1])/2);
      const edge=s=>{ let lo=0,hi=.2; for(let b=0;b<20;b++){ const m=(lo+hi)/2,q=[...mid]; q[a]+=s*m; f(q)<0?lo=m:hi=m; } return mid[a]+s*lo; };
      const A=edge(-1),Z=edge(1),[a0,z0]=r.t[n]; c[i][n]+=((a0+z0)-(A+Z))/2*.6; h[i][n]=Math.max(.008,h[i][n]+((z0-a0)-(Z-A))/2*.6); })); }
  return make(); }

/* ---------- hands ---------- */
// Close-up pixels: u across (top view), v along (tip = small), w through (side view) -> units
const S=.00052, H=(u,v,w)=>[.575+(530-v)*S,1.234+(w-869)*S,-.0143+(u-207)*S];
// v: pinky edge, thumb-side edge, palm face, back of hand
const PALM=[[302,93,300,842,919],[330,96,301,834,924],[366,104,304,824,927],[409,111,307,815,926],[452,119,304,808,924],[495,130,296,806,922],[523,132,286,808,929]];
const armRow=x=>{ const [a,b,c,d]=lookup([[.456,1.194,1.282,-.057,.03],[.48,1.1895+.0015,1.281,-.054,.03],[.528,1.197,1.272,-.048,.024],[.56,1.1985,1.2695,-.0495,.021]],x); return {at:x,t:[[a,b],[c,d]]}; };
const palmRow=v=>{ const [a,b,c,d]=lookup(PALM,v); return {at:H(0,v,0)[0],t:[[H(0,0,c)[1],H(0,0,d)[1]],[H(a,0,0)[2],H(b,0,0)[2]]]}; };
const wrist=fit([...steps(.46,.555,.0235).map(armRow),...steps(388,523,33).reverse().map(palmRow)],'x',.042,.024);
const seamX=.6;
// finger: knuckle, middle joint, tip centre [u,v,w,r]
const FING=[[[136,392,884,31],[115,325,890,26],[104,275,884,24.5],[97,236,860,26.5]],[[176,392,886,33],[165,315,893,29.5],[161,235,884,29],[159,174,857,33.5]],[[222,392,886,33],[231,315,893,29.5],[233,230,884,29],[234,171,856,33.5]],[[266,392,884,32],[285,330,889,28],[292,275,881,27],[299,222,854,30]]];
const THUMB=[[268,462,858,40],[306,415,836,34],[326,378,822,30],[342,346,816,29.5]];
const bend=(P,k=4)=>{ const q=curve(P,k); return [q.map(a=>H(a[0],a[1],a[2])),q.map(a=>a[3]*S)]; };
const fingers=FING.map(P=>{ const [p,r]=bend(P); return tube(p,r,{...M,blend:.0036}); });
const hand=[...wrist,...fingers,(()=>{ const [p,r]=bend(THUMB); return tube(p,r,{...M,blend:.012}); })(),
  ell(H(163,474,828),[.024,.013,.016],{...M,blend:.012}), ell(H(256,470,826),[.026,.015,.025],{...M,blend:.012}), ell(H(203,372,844),[.022,.012,.04],{...M,blend:.012})];
const claw=(a,b,c,r)=>{ const p=curve([a,b,c],4), n=p.length-1; return [tube(p,p.map((_,i)=>r*(1-.66*(i/n)**2.2)),M)]; };
const clawsH=[...FING.map(P=>{ const [u,v,w,r]=P.at(-1); return claw(H(u,v-r*.6,w+r*.3),H(u,v-r*1.25,w+r*.05),H(u,v-r*1.85,w-r*.6),11.5*S); }),claw(H(352,336,814),H(364,320,808),H(375,298,795),11.5*S)].flat();
const handF=F(hand.map(q=>({...q,mirror:false})),.012);
const below=(f,x,z,from=-1,to=3)=>{ let y=from; while(y<to){ const d=f([x,y,z]); if(d<3e-4) return y; y+=Math.max(d*.6,3e-4); } throw Error('no skin over '+[x,z]); };
// pad outline in palm-view pixels -> an ellipsoid through the skin of the palm; the pad is a skin over it
const P=(u,v,ru,rv,depth=.013)=>{ const [x,,z]=H(u,v,0); return ell([x,below(handF,x,z,1,1.4),z],[rv*S,depth,ru*S],{...M,blend:.007}); };
const padsH=[P(155,384,34,31),P(202,350,42,43),P(252,370,29,30),P(203,376,44,22), P(164,466,27,31),P(248,461,34,34),P(262,448,30,30),
  P(100,251,21,31,.016),P(160,190,25.5,36,.018),P(234,186,26,36,.018),P(296,238,23,31,.016)].map((q,i)=>i>3&&i!==5&&i!==6?{...q,blend:.001}:q);
{ const a=H(327,366,790),b=H(341,342,786); padsH.push(cap(a,b,.0125,.0118,{...M,blend:.001})); }

/* ---------- feet ---------- */
// y: inner x, outer x, back z, front z. Widths from the body sheet, slant from the close-up.
const LEG=[[.0,.09,.19,-.036,.06],[.03,.09,.197,-.045,.066],[.06,.087,.198,-.056,.066],[.09,.086,.187,-.07,.05],[.12,.086,.175,-.083,.024],[.15,.083,.168,-.097,-.001],[.18,.079,.1635,-.111,-.0155],[.21,.0765,.163,-.1235,-.021],[.24,.0765,.1635,-.127,-.018],[.27,.0795,.164,-.114,-.001],[.30,.08,.171,-.1,.028],[.33,.0755,.178,-.087,.052],[.36,.0705,.186,-.081,.078],[.39,.067,.1905,-.078,.09]];
const legRow=y=>{ const [a,b,c,d]=lookup(LEG,y); return {at:y,t:[[a,b],[c,d]]}; };
const upper=body.shapes.filter(q=>q.mirror&&q.type==='ellipsoid'&&Math.abs(q.at[0])<.14&&q.at[1]>.4&&q.at[1]<.7&&q.size[1]===.06);
const shin=fit(steps(.045,.39,.023).map(legRow),'y',.042,.026,upper);
// toes, inner to outer: x, tip z, half width, top y
const TOES=[[.1075,.108,.0212,.083],[.1445,.135,.0238,.093],[.1835,.132,.0232,.091],[.2135,.098,.0196,.08]];
const toes=TOES.flatMap(([x,z,w,t])=>[ell([x,(t-.012)/2,z-.05],[w*1.05,(t+.012)/2,.05],{...M,blend:.0055}), tube([[.5*x+.077,.066,z-.088],[.92*x+.0125,t-w*.93-.002,z-.066],[x,t-w*.93-.002,z-.043]],[w*.8,w*.93,w*.93],{...M,blend:.008})]);
const thin=(q,on,k=.93)=>on?{...q,size:q.size.map((v,i)=>v===.042?v:+(v*k).toFixed(4))}:q; // tucked under its neighbour at the seam
const foot=[...shin.filter(q=>q.at[1]<.26).map(q=>thin(q,q.at[1]>.2)),ell([.153,.046,.014],[.06,.046,.06],{...M,blend:.014}),...toes,ell([.16,.018,.026],[.064,.024,.062],{...M,blend:.008}),ell([.148,.064,.026],[.046,.036,.046],{...M,blend:.014}),{type:'box',at:[.155,-.05,.03],size:[.14,.0535,.22],cut:true,blend:.007,...M}];
const clawsF=TOES.flatMap(([x,z,w])=>claw([x,.045,z-.011],[x,.028,z+.004],[x,.0075,z+.0105],.0078));
const footF=F(foot.map(q=>({...q,mirror:false})),.012);
const Q=(x,z,rx,rz,o={})=>ell([x,below(footF,x,z),z],[rx,.009,rz],{...M,blend:.008,...o});
const padsF=[Q(.161,.026,.03,.03),Q(.1305,.001,.022,.021),Q(.1915,.001,.021,.02),Q(.161,.008,.036,.02),...TOES.map(([x,z,w])=>Q(x,z-.038,w*.78,w*1.2,{blend:.001}))];

/* ---------- body: keep everything but the old hands, feet and shins ---------- */
const armOld=q=>q.mirror&&q.type==='ellipsoid'&&q.size[0]===.06&&q.at[1]>1.1;
const keep=body.shapes.filter(q=>{ const p=q.at||q.from; if(p[1]>1.15&&p[0]>.6) return false; if(armOld(q)&&p[0]>.45) return false; if(p[0]>.05&&p[1]<.4) return false; return true; });
body.shapes=[...keep,...shin.filter(q=>q.at[1]>.13).map(q=>thin(q,q.at[1]<.18)),...wrist.filter(q=>q.at[0]<=seamX).map(q=>thin(q,q.at[0]>.54))];

/* ---------- spots ---------- */
const spots=body.paint.find(p=>p.layer==='Spots'), at=s=>s.at||s.from.map((v,i)=>(v+s.to[i])/2), onHand=s=>Math.abs(at(s)[0])>.585&&at(s)[1]>1.1;
spots.shapes=spots.shapes.filter(s=>!onHand(s)); body.paint=[spots];
const near=(f,s,m)=>[m?1:0,1].some(k=>{ const p=at(s); return f([Math.abs(p[0]),p[1],p[2]])<(s.r||0)*.6; });
const carry=(f,test)=>spots.shapes.filter(s=>test(at(s))&&near(f,s));
const above=(x,z)=>{ for(;;z*=.96){ let y=1.4; while(y>1.1){ const d=handF([x,y,z]); if(d<3e-4) return [x,y,z]; y-=Math.max(d*.6,3e-4); } } }; // slides inward if it misses the edge
const under=s=>Math.abs(at(s)[0])>.51&&at(s)[1]<1.206&&at(s)[1]>1.1; spots.shapes=spots.shapes.filter(s=>!under(s));
const T=(u,v,ru,rv)=>{ const e=Math.max(0,rv-ru),q=k=>{ const [x,,z]=H(u,v+k,0); return above(x,z); }; return e>1?cap(q(-e),q(e),ru*S,ru*S,M):ball(q(0),ru*S,M); };
const back=[T(157,392,18.5,24),T(261,423,17,22),T(142,460,9.5,13.5),T(231,469,9.5,12),T(199,521,14.5,16.5),T(114,455,6,13),T(309,466,7,9),T(239,210,9,11.5),T(299,277,6,7)];
spots.shapes.push(...back.filter(q=>at(q)[0]<.63));
const heel=[[.146,.017,.0075],[.172,.026,.0085],[.1,.125,.0062]].map(([x,y,r])=>{ let z=-.3; for(;;){ const d=footF([x,y,z]); if(d<3e-4) break; z+=Math.max(d*.6,3e-4); } return cap([x,y-r*.45,z+.002],[x,y+r*.45,z-.002],r,r,M); });
const ink=(shapes,soft=.0035)=>({color:'#1d1b1c',layer:'Spots',soft,shapes}), FUR=body.color;
const pink=[ell(H(205,392,800),[.05,.022,.056],M),...FING.map(P=>cap(H(P[0][0],P[0][1],846),H(P[2][0],P[2][1],842),.012,.011,M)),cap(H(305,415,800),H(330,375,786),.012,.01,M)];
const legSpots=carry(footF,p=>p[1]<.24&&Math.abs(p[0])<.25), armSpots=carry(handF,p=>Math.abs(p[0])>.45&&p[1]>1.1);

const leather=(c,s)=>[{color:c,soft:.012,shapes:s}];
const add=[
  {name:'Hands',color:FUR,blend:.012,smooth:5,detail:.0033,shapes:hand,paint:[{color:'#dcc3bd',layer:'Pink skin',soft:.016,shapes:pink},ink([...back,...armSpots])]},
  {name:'Feet',color:FUR,blend:.012,smooth:3,detail:.0042,shapes:foot,paint:[ink([...heel,...legSpots])]},
  {name:'Hand pads',color:'#3b2e2d',layerOf:'Hands',blend:.004,thick:.0028,lift:.0008,smooth:2,detail:.0029,shapes:padsH,paint:leather('#583c39',padsH.map(q=>q.at?{...ball(q.at,Math.min(q.size[0],q.size[2])*.45,M)}:ball(q.from,.005,M)))},
  {name:'Foot pads',color:'#352b2a',layerOf:'Feet',blend:.004,thick:.0032,lift:-.0006,smooth:4,detail:.0031,shapes:padsF,paint:leather('#4a3632',padsF.map(q=>ball(q.at,Math.min(q.size[0],q.size[2])*.45,M)))},
  {name:'Claws',color:'#66524e',blend:.002,smooth:1,detail:.001,shapes:[...clawsH,...clawsF],paint:[{color:'#3a2d2b',soft:.012,shapes:[...clawsH,...clawsF].map(q=>ball(q.points.at(-1),.008,M))}]}];
body.detail=.0064; part('Head').detail=.0043; part('Ears').detail=.0043; R.parts.splice(1,0,...add); R.about='Anthro dalmatian with round glasses, 1.8 tall, T-pose, facing +z. Matched to the front, side and back drawings, with hands and feet from their own close-up sheets. Spots are a paint layer; hands, feet, pads, claws, glasses, eyes, nose, eyebrows, ears and tail are their own objects.';
spots.shapes=(f=>spots.shapes.filter(s=>near(f,s)))(F(body.shapes,body.blend)); // drop spots that belonged to the old hands
{ const h=part('Hands').shapes; for(const q of h) if(q.type==='ellipsoid'&&q.at[0]<.5) h[h.indexOf(q)]=thin(q,true); }
const {format,version,...rest}=R; save(OUT,rest);
