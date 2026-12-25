// Dolphin with a glass belly, brass fittings and bones, measured from a front / side / back sheet.
//   node tools/examples/dolphin.mjs out.json [smile]      smile: eyes as they are when he smiles
// This makes the first version. examples/dolphin.json was then carved by hand from it in Maths mode (slimmer feet, soft ankle bones,
// flatter toes), so that file is the master copy: running this over it loses them.
// examples/dolphin-v2.json is that one with thumbs split off the flippers, from the user's drawing, with joints and open and closed poses. Also a master copy.
// examples/dolphin-v3.json is v2 with the arms from the user's top-view drawing: thumbs further back, shorter and plumper, slimmer shoulder cups that hug the arm. Also a master copy.
// The belly is one see-through egg. Everything that meets it (neck, legs, tail, shoulder cups)
// is cut to its surface, so through the glass you see closed ends, as in the drawing.
import {ell,ball,cap,tube,curve,loft,lookup,solid,steps,save} from '../kit.mjs';
import {field,shapeList} from '../../js/maths.js';
const RED='#cc5049', PINK='#e09a96', BRASS='#a9803a', EYE='#e6e4e0', M={mirror:true};
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), norm=v=>{ const l=Math.hypot(...v); return v.map(x=>x/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const flip=p=>[-p[0],p[1],p[2]];

/* ---- glass ---- y, half width, half depth */
const EGG=[[.56,.05,.05],[.6,.118,.115],[.64,.158,.153],[.69,.189,.187],[.74,.208,.211],[.792,.219,.225],[.846,.228,.238],[.9,.231,.243],[.954,.229,.243],[1.008,.219,.24],[1.06,.2,.231],[1.11,.179,.22],[1.158,.163,.206],[1.2,.152,.189],[1.24,.143,.163],[1.27,.13,.14]];
const egg=grow=>[ell([0,.63,0],[.118+grow,.072+grow,.115+grow],{blend:.05}),...loft(steps(.635,1.24,.0355).map(y=>{ const [x,z]=lookup(EGG,y); return {c:[0,y,0],h:[x+grow,z+grow]}; }),{thick:.105,blend:.065})];
const glass={shapes:egg(0),blend:.05}, inner=egg(0).map(s=>({...s,cut:true,blend:.004})), skin=field(shapeList(glass.shapes,'glass'),.05);
// Drop a point onto the glass along -n.
const land=(p,n)=>{ let q=add(p,n,.4); for(let i=0;i<400;i++){ const d=skin(q); if(d<2e-4) return q; q=add(q,n,-Math.max(d*.6,1e-4)); } throw Error('missed the glass'); };
// A loop on the glass round centre c, facing n; a, b: half sizes along `up` and across it.
function loop(c,n,up,a,b,k=36){ n=norm(n); const w=norm(cross(up,n)), u=cross(n,w), P=[]; for(let i=0;i<=k;i++){ const t=i/k*2*Math.PI; P.push(land(add(add(c,u,Math.cos(t)*a),w,Math.sin(t)*b),n)); } return P; }
const mean=P=>[0,1,2].map(a=>P.slice(1).reduce((q,p)=>q+p[a],0)/(P.length-1));
// Cuts a limb off flat, just inside its ring: a huge sphere stands in for a plane through c facing n.
const flat=(c,n,in_=.0)=>ball(add(c,norm(n),-1.5-in_),1.5,{cut:true,blend:.004});
const flange=loop([.2,1.125,-.045],[1,.2,0],[0,1,0],.133,.104);
// The collar is tilted: higher at the back.
const collar=[]; for(let i=0;i<=40;i++){ const t=i/40*2*Math.PI, x=Math.sin(t), z=Math.cos(t); collar.push([x*.142,1.272-z*.023,z*.139]); }
const band=(P,r)=>tube(P,r);
const studs=(P,k,out)=>steps(0,k-1,1).map(i=>P[Math.round((i+.5)/k*(P.length-1))%(P.length-1)]).map(p=>ball(out?add(p,out(p)):p,.0085));
const mirrored=L=>L.map(s=>({...s,...M}));

/* ---- head ---- y, half width, back, front (without the beak) */
const HEAD=[[1.25,.127,-.128,.128],[1.279,.127,-.128,.128],[1.333,.131,-.131,.133],[1.387,.142,-.122,.15],[1.441,.166,-.131,.19],[1.494,.176,-.146,.235],[1.548,.169,-.149,.265],[1.602,.158,-.138,.259],[1.656,.134,-.105,.225],[1.7,.1,-.07,.18]];
const head=[...loft(steps(1.285,1.67,.0325).map(y=>{ const [x,b,f]=lookup(HEAD,y); return {c:[0,y,(b+f)/2],h:[x,(f-b)/2]}; }),{thick:.068,blend:.045}),ell([0,1.644,.05],[.1,.07,.125],{blend:.035})];
const fin=[[-.062,1.655,.082,.046],[-.09,1.694,.066,.036],[-.119,1.721,.052,.029],[-.146,1.738,.039,.023],[-.17,1.748,.028,.017],[-.19,1.753,.019,.012],[-.2,1.754,.013,.009]].map(([z,y,r,w])=>ell([0,y,z],[w,r,r],{blend:.012}));
const beak=[cap([0,1.468,.19],[0,1.456,.322],.078,.05,{blend:.05}),ell([0,1.458,.275],[.077,.05,.094],{blend:.02}),ell([0,1.468,.172],[.12,.052,.085],{blend:.045}),tube([[0,1.425,.17],[0,1.418,.25],[0,1.419,.325]],[.055,.047,.031],{blend:.02}),ell([.133,1.488,.11],[.038,.042,.055],{...M,blend:.03})];
const headShapes=[...head,...beak,...fin,flat([0,1.262,0],[0,.988,.153])], S=solid({Head:{shapes:headShapes.filter(s=>!s.cut),blend:.045}});
const side=P=>S.on('side',P,{part:'Head'});
const MOUTH=[[.355,1.42],[.3,1.417],[.24,1.42],[.195,1.433],[.162,1.456],[.146,1.476]], half=side(curve(MOUTH,5)), tip=S.on('front',[[0,1.42]],{part:'Head'})[0], mouth=[...half.map(flip).reverse(),tip,...half];
// Pale from the mouth down: slices from front to back, each up to the mouth line.
const PALE=[[-.02,1.2],[0,1.24],[.02,1.3],[.045,1.355],[.08,1.405],[.12,1.448],[.146,1.476],[.162,1.456],[.195,1.433],[.24,1.42],[.3,1.417],[.4,1.42]];
const pale=steps(-.01,.39,.005).map(z=>{ const [y]=lookup(PALE,z); return {type:'box',at:[0,(y+1.15)/2,+z.toFixed(3)],size:[.3,(y-1.15)/2,.013]}; });
/* ---- eyes ---- drawn flat, from the close-up of the character's left eye, then dropped onto the
   head. u runs away from the nose, v up. The opening is cut out of the head, and the eyeball
   follows the head's own curve just under it, so it shows from the front and the side alike. */
const YAW=.66, EN=[Math.sin(YAW),0,Math.cos(YAW)], EU=[Math.cos(YAW),0,-Math.sin(YAW)], EO=[.11,1.553,.2], PX=.112/535;
const uv=([x,y])=>[(x-645)*PX,(905-y)*PX];                                          // close-up picture -> eye plane
const solidF=(L)=>field(shapeList(L.filter(s=>!s.cut),'head'),.045);
const drop=(f,[u,v],up=0)=>{ const o=add(add(EO,EU,u),[0,1,0],v); let t=.12; for(let i=0;i<300;i++){ const d=f(add(o,EN,t)); if(d<2e-4) break; t-=Math.max(d*.6,1e-4); } return add(o,EN,t+up); };
const ring=(P,k)=>curve([P.at(-1),...P,P[0],P[1]],k).slice(k,-k-1);                  // smooth closed line
// Two outlines. At rest the lower lid is round. In a smile the cheek pushes up into it and leaves a
// point by the nose; on a face that isn't smiling that point looks like a tear, so keep it for the smile.
const SMILE=[[645,640],[560,672],[497,745],[466,835],[460,930],[468,1020],[490,1100],[518,1156],[552,1174],[592,1156],[640,1102],[700,1046],[768,1010],[822,978],[834,900],[818,808],[778,720],[718,662]],
  REST=[[645,640],[560,672],[497,745],[466,835],[460,930],[478,1005],[518,1057],[578,1084],[645,1086],[715,1066],[778,1024],[822,964],[834,890],[818,808],[778,720],[718,662]];
const EDGE=ring((process.argv[3]==='smile'?SMILE:REST).map(uv),3);
const shift=(P,d)=>P.map((p,i)=>{ const a=P[(i-1+P.length)%P.length], b=P[(i+1)%P.length], t=[b[0]-a[0],b[1]-a[1]], l=Math.hypot(...t)||1; return [p[0]-t[1]/l*d*SPIN,p[1]+t[0]/l*d*SPIN]; });   // d>0: outwards
const SPIN=Math.sign(EDGE.reduce((q,p,i)=>{ const n=EDGE[(i+1)%EDGE.length]; return q+n[0]*p[1]-p[0]*n[1]; },0));
const bare=solidF(headShapes), cheekLine=curve((process.argv[3]==='smile'?[[600,1200],[660,1135],[730,1085],[810,1050],[870,1010]]:[[540,1130],[610,1150],[690,1145],[770,1110],[840,1050]]).map(uv),3), CHEEK=process.argv[3]==='smile'?-.0125:-.0155, lidLine=curve([[455,850],[490,720],[560,640],[650,606],[740,632],[805,710],[850,810]].map(uv),3);
headShapes.push(tube(cheekLine.map(p=>drop(bare,p,CHEEK)),.0175,{...M,blend:.022}),tube(lidLine.map((p,i)=>drop(bare,p,-.0065-.006*Math.abs(2*i/(lidLine.length-1)-1)**3)),lidLine.map((_,i)=>.0085-.004*Math.abs(2*i/(lidLine.length-1)-1)**3),{...M,blend:.014}));
const headF=solidF(headShapes), IN=.006;
const opening=[...shift(EDGE,-IN+.0002).map(p=>[p,IN]),...shift(EDGE,-.016).filter((_,i)=>i%4===0).map(p=>[p,.0115]),...[[600,760],[640,850],[600,950],[700,850],process.argv[3]==='smile'?[560,1050]:[592,992],[700,940]].map(uv).map(p=>[p,.016])]
  .map(([p,r])=>{ const q=drop(headF,p); return cap(add(q,EN,.03),add(q,EN,-.02),r,r,{...M,cut:true,blend:.0015}); });
// The eyeball: balls packed under the skin, a touch below the edge and fuller in the middle.
const inside=([u,v])=>{ let c=false; EDGE.forEach(([x,y],i)=>{ const [X,Y]=EDGE[(i+1)%EDGE.length]; if((y>v)!==(Y>v)&&u<(X-x)*(v-y)/(Y-y)+x) c=!c; }); return c; }, gap=([u,v])=>Math.min(...EDGE.map(([x,y])=>Math.hypot(x-u,y-v)));
const EB=.017, eyeball=[]; for(let u=-.05;u<=.05;u+=.0085) for(let v=-.066;v<=.066;v+=.0085){ const q=[u,v], g=gap(q); if(!inside(q)&&g>.0135) continue; const h=inside(q)?Math.min(1,g/.034):0, want=-(EB+(inside(q)?.0006:.0022+.3*g)-.0036*(1-(1-h)**2)); let o=drop(headF,q,-EB*.8);
  for(let i=0;i<30;i++) o=add(o,EN,(want-headF(o))*.8); eyeball.push(ball(o,EB,{...M,blend:.006})); }
const ballF=field(shapeList(eyeball,'eye'),.006), onEye=p=>drop(ballF,p);
// An upright oval on the ball: a stack of circles.
const oval=(x,y,w,h,o=M)=>tube(steps(-1,1,.125).map(t=>onEye(uv([x,y-t*(h-w*.35)]))),steps(-1,1,.125).map(t=>w*PX*Math.sqrt(Math.max(.04,1-(t*(h-w*.35)/h)**2))),o);
// The dark lid line: thick over the top, a hair line below.
const LINE=shift(EDGE,-.0013), lid=[...LINE,LINE[0]], lidR=lid.map(([,v])=>0.0016+.0025*Math.max(0,Math.min(1,(v+.012)/.045)));
const brow=curve([[512,482],[552,464],[606,457],[665,472],[725,512],[772,558]].map(uv),4).map(p=>drop(headF,p,.0006)), browR=brow.map((_,i)=>{ const t=i/(brow.length-1); return .0046*Math.min(1,.8+t)*(1-t**2.2)+.0007; });
const nostril=S.on('front',[[.027,1.457]],{part:'Head'})[0], blow=S.on('top',[[0,.128]],{part:'Head'})[0];

/* ---- arms ---- x, bottom, top, half depth, middle z */
const ARM=[[.2,1.09,1.214,.062,-.05],[.31,1.098,1.214,.063,-.05],[.381,1.107,1.212,.07,-.05],[.449,1.115,1.213,.074,-.054],[.519,1.124,1.208,.068,-.062],[.59,1.127,1.194,.052,-.074],[.645,1.13,1.178,.034,-.086],[.684,1.14,1.162,.016,-.094]];
const arm=loft(steps(.262,.6,.033).map(x=>{ const [b,t,d,z]=lookup(ARM,x); return {c:[x,(b+t)/2,z],h:[(t-b)/2,d]}; }),{axis:'x',thick:.07,blend:.045,mirror:true}); arm.push(ell([.605,1.157,-.077],[.07,.031,.047],{...M,blend:.04}),ell([.655,1.151,-.089],[.043,.015,.027],{...M,blend:.03}));
const CUP=[[.15,.99,1.235,.1,-.047],[.205,.995,1.236,.1,-.048],[.225,1.02,1.231,.09,-.049],[.245,1.048,1.228,.082,-.05],[.268,1.073,1.228,.077,-.05],[.285,1.079,1.225,.075,-.05]];
const cup=steps(.16,.284,.0085).map(x=>{ const [b,t,d,z]=lookup(CUP,x); return ell([x,(b+t)/2,z],[.021,(t-b)/2*1.02,d*1.02],{...M,blend:.018}); });
const cuff=[]; for(let i=0;i<=32;i++){ const t=i/32*2*Math.PI; cuff.push([.282,1.152+Math.cos(t)*.072,-.05+Math.sin(t)*.074]); }

/* ---- legs ---- y, inner x, outer x, back z, front z. The loft stops inside the glass. */
const LEG=[[.74,.1,.2,-.11,.085],[.64,.09,.216,-.11,.095],[.577,.076,.227,-.104,.106],[.521,.058,.232,-.093,.112],[.467,.059,.234,-.083,.111],[.413,.068,.23,-.077,.104],[.359,.078,.224,-.082,.088],[.306,.087,.214,-.09,.063],[.252,.095,.204,-.096,.043],[.198,.098,.192,-.098,.031],[.144,.094,.187,-.098,.027],[.09,.096,.188,-.1,.035],[.07,.1,.186,-.098,.04]].reverse();
const leg=loft(steps(.076,.675,.0332).map(y=>{ const [a,b,k,f]=lookup(LEG,y); return {c:[(a+b)/2,y,(k+f)/2],h:[(b-a)/2,(f-k)/2]}; }),{thick:.072,blend:.045});
/* ---- feet ---- a plesiosaur's paddle that has come to carry all his weight: one broad blade lying
   flat, thin at the edges and swept outwards, with a ridge of bone down to its single toe.
   z, middle x, half width, height */
const BLADE=[[-.06,.143,.07,.07],[-.02,.149,.096,.068],[.03,.159,.117,.064],[.075,.169,.12,.06],[.12,.181,.11,.057],[.165,.194,.091,.053],[.205,.206,.07,.05],[.24,.216,.052,.046],[.27,.224,.038,.043]];
const foot=steps(-.06,.27,.0122).map(z=>{ const [x,w,h]=lookup(BLADE,z); return ell([x,h/2,z],[w,h/2,.034],{blend:.034}); });
foot.push(tube([[.143,.12,-.03],[.152,.088,.03],[.168,.062,.1],[.192,.042,.18],[.218,.03,.265]],[.045,.046,.038,.031,.026],{blend:.045}));
/* ---- tail ---- */
const spine=curve([[0,.72,-.115],[0,.628,-.163],[0,.522,-.22],[0,.43,-.302],[0,.366,-.402],[0,.338,-.495]],8), TR=[.09,.088,.079,.066,.05,.034];
const tail=tube(spine,spine.map((_,i)=>{ const t=i/(spine.length-1)*5, k=Math.min(4,t|0); return TR[k]+(TR[k+1]-TR[k])*(t-k); }));
// Flukes tilt with the tail: each station is a bar from the front edge to the back edge.
// x, front y, z, back y, z, thickness
const FL=[[0,.355,-.45,.292,-.548,.025],[.04,.355,-.465,.262,-.592,.019],[.08,.345,-.492,.246,-.618,.015],[.12,.327,-.525,.238,-.633,.012],[.16,.3,-.56,.233,-.642,.01],[.2,.266,-.6,.229,-.65,.008],[.228,.238,-.632,.228,-.654,.006]];
const flukes=steps(0,.228,.0095).map(x=>{ const [y,z,Y,Z,r]=lookup(FL,x); return cap([x,y,z],[x,Y,Z],r*1.15,r*.6,{...(x?M:{}),blend:.012}); });

/* ---- where limbs meet the glass ---- the line where a limb's own skin crosses the glass, found by
   walking over the glass from the limb's middle until it comes out of the limb. A ring built on it
   fits all the way round, whatever shape the limb is. */
const grad=(f,p)=>norm([0,1,2].map(a=>{ const q=[...p], w=[...p]; q[a]+=1e-3; w[a]-=1e-3; return f(q)-f(w); }));
const settle=p=>{ for(let i=0;i<12;i++) p=add(p,grad(skin,p),-skin(p)); return p; };
function seam(shapes,blend,start,gap=.004,k=72){ const f=field(shapeList(shapes,'limb'),blend), c=settle(start), n=grad(skin,c), u=norm(cross(n,[.3,.2,1])), w=cross(n,u), P=[];
  if(f(c)>0) throw Error('start the seam inside the limb');
  for(let i=0;i<k;i++){ const t=i/k*2*Math.PI; let d=add(u.map(v=>v*Math.cos(t)),w,Math.sin(t)), p=c, H=.004; for(let m=0;m<400;m++){ const g=grad(skin,p); d=norm(add(d,g,-(d[0]*g[0]+d[1]*g[1]+d[2]*g[2]))); const q=settle(add(p,d,H)); if(f(q)>gap){ H/=2; if(H<2e-5) break; } else p=q; if(m===399) throw Error('the limb never leaves the glass'); } P.push(p); }
  for(let n=0;n<3;n++){ const Q=P.map((p,i)=>settle(p.map((v,a)=>v/2+(P[(i+1)%k][a]+P[(i+k-1)%k][a])/4))); P.splice(0,k,...Q); }
  return [...P,P[0]]; }
const legRing=seam([...leg,...foot],.045,[.13,.64,0]), tailRing=seam([tail],.045,[0,.66,-.17]);
// Ends a limb on the glass: one smooth ellipsoid fitted to the glass around its ring (the egg's own stacked shapes would leave ribs).
function flush(P){ const c=mean(P), S=[]; for(const p of P) for(let t=0;t<=1.3;t+=.1) S.push(settle(c.map((v,a)=>v+(p[a]-v)*t))); let v=[0,.85,0,.23,.3,.24];
  const err=v=>S.reduce((q,p)=>{ const k=Math.hypot((p[0]-v[0])/v[3],(p[1]-v[1])/v[4],(p[2]-v[2])/v[5]); return q+((k-1)*.24)**2; },0); let e=err(v), h=.03; while(h>1e-5){ let better=false; for(let a=0;a<6;a++) for(const d of [h,-h]){ const w=[...v]; w[a]+=d; const q=err(w); if(q<e){ v=w; e=q; better=true; } } if(!better) h/=2; }
  console.log('glass fit, mm at 1.75 m:',(Math.sqrt(e/S.length)*1000).toFixed(2)); return ell(v.slice(0,3),v.slice(3).map(x=>x+.004),{cut:true,blend:.002}); }
const legEnd=flush(legRing), tailEnd=flush(tailRing);
const outOf=(P,k)=>{ const c=mean(P); return p=>norm(add(grad(skin,p),norm(add(p,c,-1)),.35)).map(v=>v*k); };   // rivets face out of the band
const on=(joint,L)=>L.map(s=>s.cut?s:{...s,joint}), NECK=['Body','Neck','Head'], TL=['Body','Tail 1','Tail 2','Tail 3','Flukes'];
const back=(p)=>norm([p[0],0,p[2]]).map(v=>v*.0145), brass={color:BRASS,shine:.66,metal:.85,joint:'Body'};
const parts=[
  {name:'Head',color:RED,detail:.0046,blend:.045,shine:.5,shapes:[...on(NECK,headShapes.filter(s=>!s.cut)),...opening,{...tube(mouth,.0035),cut:true,blend:.004},{...ell(add(blow,[0,.002,0]),[.012,.012,.007]),cut:true,blend:.004},flat([0,1.262,0],[0,.988,.153])],
    paint:[{color:PINK,shapes:pale,soft:.012},{color:'#8d3535',shapes:[tube(mouth,.0048)],soft:.002},{color:'#8d3535',shapes:[ell(nostril,[.0055,.0035,.006],M)],soft:.002},{color:EYE,shapes:opening.map(({cut,blend,...q})=>cap(add(q.from,EN,-.033-q.r),q.to,q.r+.0012,q.r+.0012,M))},{color:'#5c2322',shapes:[ell(blow,[.0135,.012,.0085])],soft:.003}]},
  {name:'Glass belly',color:'#cfe4ee',opacity:.2,shine:.96,metal:0,detail:.011,joint:'Body',...glass},
  {name:'Eyes',color:EYE,detail:.0023,shine:.62,joint:'Head',blend:.006,shapes:eyeball,
    paint:[{color:'#aaa4a2',shapes:[tube(EDGE.filter(([,v])=>v>.012).sort((a,b)=>a[0]-b[0]).map(onEye),.007,M)],soft:.008},
      {color:'#0b0a0a',shapes:[oval(570,848,111,167)],soft:.0018},{color:'#322f2e',shapes:[oval(578,935,62,48)],soft:.014},{color:'#040404',shapes:[oval(556,855,72,92)],soft:.005},
      {color:'#ffffff',shapes:[oval(535,785,28,35,{}),{...oval(560,785,28,35,{})}].map((t,i)=>i?{...t,points:t.points.map(flip)}:t),soft:.0015}]},
  {name:'Eye lines',color:'#1c1010',detail:.0017,blend:.003,joint:'Head',shapes:[tube(lid.map(p=>drop(headF,p,-.0004)),lidR,M)],
    paint:[{color:'#8f3a36',shapes:lid.filter(([,v])=>v<-.004).map(p=>ball(drop(headF,p),.005,M)),soft:.004}]},
  {name:'Brows',color:'#5e2f2b',detail:.0022,blend:.003,joint:'Head',shapes:[tube(brow,browR,M)]},
  {name:'Arms',color:RED,detail:.007,shine:.5,shapes:on(['Shoulder','Elbow','Wrist'],arm),blend:.045},
  // Two objects: one leg's flat cut would reach across into the other.
  ...['L','R'].map(k=>{ const o=p=>k==='L'?p:flip(p), sh=s=>Object.fromEntries(Object.entries(s).map(([n,v])=>[n,['at','from','to'].includes(n)?o(v):n==='points'?v.map(o):v]));
    return {name:k==='L'?'Left leg':'Right leg',color:RED,detail:.007,shine:.5,shapes:[...on(['Body','Hip '+k,'Knee '+k,'Ankle '+k],[...leg,...foot].map(sh)),sh(legEnd)],blend:.045}; }),
  {name:'Tail',color:RED,detail:.0062,shine:.5,shapes:[...on(TL,[tail]),...on(TL,flukes),tailEnd],blend:.045,
    paint:[{color:PINK,shapes:[tube(spine.slice(9,36).map((p,i)=>add(p,[0,-.066+i*.001,.052-i*.0013])),spine.slice(9,36).map((_,i)=>.052-i*.001))],soft:.03}]},
  {name:'Shoulder cups',...brass,detail:.0062,blend:.012,shapes:[...cup,tube(cuff,.0075,{...M,blend:.006}),...inner]},
  {name:'Limb rings',...brass,detail:.0058,blend:.006,shapes:[tube(legRing,.0135,M),tube(tailRing,.0135)]},
  {name:'Brass bands',...brass,layerOf:'Glass belly',thick:.0075,lift:.004,detail:.0055,blend:.004,shapes:[tube(flange,.0135,M),ell(mean(flange),[.12,.128,.1],M)]},
  {name:'Collar',...brass,detail:.0055,blend:.006,shapes:[tube(collar.map(p=>add(p,[0,.013,0])),.014),tube(collar,.0145),tube(collar.map(p=>add(p,[0,-.013,0])),.014)]},
  {name:'Rivets',...brass,color:'#c29a50',detail:.0044,blend:.001,shapes:[...studs(collar,12,p=>back(p)),...mirrored(studs(legRing,12,outOf(legRing,.0115))),...studs(tailRing,9,outOf(tailRing,.0115)),...mirrored(studs(flange,10,()=>[.01,.002,0])),...mirrored(studs(cuff.map(p=>[p[0]-.022,1.152+(p[1]-1.152)*1.06,-.05+(p[2]+.05)*1.06]),8))]},
];
const J=(name,at,parent,bend,m)=>({name,at,...(parent?{parent}:{}),...(bend?{bend}:{}),...(m?M:{})});
const joints=[J('Body',[0,.9,0]),J('Neck',[0,1.32,0],'Body',.07),J('Head',[0,1.41,.01],'Neck',.09),J('Head top',[0,1.7,.03],'Head'),
  J('Shoulder',[.255,1.152,-.05],'Body',.05,1),J('Elbow',[.42,1.163,-.052],'Shoulder',.13,1),J('Wrist',[.56,1.163,-.068],'Elbow',.12,1),J('Flipper tip',[.69,1.151,-.095],'Wrist',0,1),
  J('Hip',[.135,.6,-.002],'Body',.09,1),J('Knee',[.15,.4,.012],'Hip',.12,1),J('Ankle',[.143,.11,-.035],'Knee',.08,1),J('Toes',[.222,.022,.275],'Ankle',0,1),
  J('Tail 1',[0,.62,-.17],'Body',.08),J('Tail 2',[0,.505,-.243],'Tail 1',.14),J('Tail 3',[0,.4,-.365],'Tail 2',.13),J('Flukes',[0,.352,-.485],'Tail 3',.08),J('Fluke tip',[0,.32,-.6],'Flukes')];
save(process.argv[2]||'dolphin.json',{name:'Dolphin',detail:.007,joints,parts});
