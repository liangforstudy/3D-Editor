// Firefighter cat: a grumpy, hunched wildcat whose fur is marked like turnout gear, from a front / side / back sheet.
//   node tools/examples/firefighter-cat.mjs examples/firefighter-cat.json
// Hands and feet are measured from a second sheet of close-ups.
// NO HAIR YET, on purpose (the user adds it later): no mane, crest, ear tufts, whiskers or shaggy edges.
// He is the smooth body underneath, a touch inside the drawn fur, with the mane's colour already painted
// where it will grow. The drawn side view is turned about 25 degrees towards the front, so depths here allow for that.
import {ell,ball,cap,tube,curve,loft,lookup,solid,steps,save} from '../kit.mjs';
import {field,shapeList} from '../../js/maths.js';
const M={mirror:true}, m=o=>({mirror:true,...o});
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), sub=(a,b)=>a.map((v,i)=>v-b[i]), norm=v=>{ const l=Math.hypot(...v); return v.map(x=>x/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const box=(at,size,o)=>({type:'box',at:at.map(v=>+v.toFixed(4)),size:size.map(v=>+v.toFixed(4)),...o});
const GOLD='#e0ab42', DARK='#5e5044', MANE='#524437', CREAM='#e3c995', LIME='#f1f345', SILVER='#bcbdac', LINE='#2f2620', PADS='#7b655f';

/* ---- torso ---- y, half width, back, front */
const TORSO=[[.46,.2,-.21,.12],[.5,.29,-.255,.19],[.56,.33,-.292,.232],[.62,.342,-.312,.254],[.7,.336,-.328,.272],[.8,.313,-.338,.28],[.9,.3,-.346,.276],[1,.295,-.348,.268],[1.1,.3,-.342,.272],[1.2,.318,-.328,.285],[1.3,.322,-.298,.27],[1.4,.3,-.25,.225],[1.48,.265,-.2,.2],[1.54,.225,-.15,.2],[1.6,.165,-.08,.2]];
const torso=loft(steps(.49,1.57,.054).map(y=>{ const [w,b,f]=lookup(TORSO,y); return {c:[0,y,(b+f)/2],h:[w,(f-b)/2]}; }),{thick:.12,blend:.08});
const throat=[ell([0,1.53,.13],[.185,.135,.17],{blend:.08}),ell([0,1.24,.2],[.15,.15,.135],{blend:.06}),ell([0,1.4,.2],[.175,.15,.15],{blend:.06})];
const shoulders=[ell([.268,1.305,-.015],[.165,.17,.165],m({blend:.07})),ell([.21,1.44,.0],[.165,.125,.16],m({blend:.07})),ell([.12,1.51,.02],[.16,.125,.17],m({blend:.07}))];
/* ---- arms ---- y, inner x, outer x, back z, front z. The forearm hangs forwards. */
const ARM=[[1.28,.2,.446,-.17,.14],[1.2,.255,.464,-.165,.142],[1.12,.3,.487,-.155,.148],[1.05,.324,.513,-.14,.156],[.98,.334,.535,-.12,.168],[.9,.335,.536,-.09,.19],[.83,.33,.525,-.04,.222],[.77,.325,.502,.025,.27],[.72,.322,.49,.075,.302],[.68,.324,.486,.105,.318]].reverse();
const arm=loft(steps(.68,1.275,.035).reverse().map(y=>{ const [a,b,k,f]=lookup(ARM,y); return {c:[(a+b)/2,y,(k+f)/2],h:[(b-a)/2,(f-k)/2]}; }),{thick:.065,blend:.034,mirror:true});
// A hem: everything below a plane through c is cut off. (A big ball stands in for the plane, so it also bites whatever is under it that came earlier in the list:
// the list goes chest, arms, sleeve hem, then hips, legs, trouser hem, tail. The arms must come after the chest, or its softer blend welds them to his waist.)
const hem=(c,n,R)=>ball(add(c,norm(n),-R),R,m({cut:true,blend:.012})), sleeve=hem([.405,.716,.19],[0,1,-.3],.22), cuff=hem([.21,.112,0],[0,1,-.2],1.5);
/* ---- legs ---- baggy, like turnout trousers, with folds at the ankle */
const LEG=[[.56,.04,.355,-.22,.2],[.5,.04,.366,-.19,.205],[.44,.042,.368,-.155,.215],[.38,.055,.366,-.125,.222],[.32,.082,.35,-.108,.203],[.26,.1,.33,-.112,.17],[.2,.107,.309,-.12,.134],[.165,.101,.322,-.127,.134],[.13,.106,.312,-.117,.124],[.1,.101,.322,-.12,.13]].reverse();
const leg=loft(steps(.118,.55,.036).map(y=>{ const [a,b,k,f]=lookup(LEG,y); return {c:[(a+b)/2,y,(k+f)/2],h:[(b-a)/2,(f-k)/2]}; }),{thick:.066,blend:.042,mirror:true});
const butt=[ell([.135,.63,-.17],[.165,.15,.16],m({blend:.06}))];
/* ---- feet ---- from the close-up sheet: a symmetrical paw, the two middle toes in front.
   Drawn straight ahead (w across, z forwards), then turned out a little. */
const OUT=.2, turn=([w,y,z],s=1)=>[.216+w*Math.cos(OUT)+(z+.04)*Math.sin(OUT),y,-.04+(z+.04)*Math.cos(OUT)-w*Math.sin(OUT)];
const TOE=[-1,1].flatMap(k=>[[k*.1,.163,.031,0],[k*.036,.222,.0345,1]]);                        // across, tip z, thickness, middle toe?
const foot=[ell(turn([0,.052,-.045]),[.099,.057,.077],m({blend:.03})),ell(turn([0,.056,.045]),[.112,.058,.115],m({blend:.035})),ell(turn([0,.1,.02]),[.086,.062,.085],m({blend:.04})),
  ...TOE.map(([w,z,t,mid])=>tube(curve([[w*.86,t+.034,z-.1],[w*.97,t+.033,z-.047],[w,t-.003,z]].map(p=>turn(p)),3),[...Array(7)].map((_,i)=>+(t*(.94+.09*Math.sin(i/6*Math.PI))).toFixed(4)),m({blend:.0085}))),box([0,-.1,0],[1,.1,1],{cut:true,blend:.006})];
const solePads=[ell(turn([0,.004,.1]),[.05,.0065,.04]),ell(turn([-.046,.004,.063]),[.041,.0065,.034]),ell(turn([.046,.004,.063]),[.041,.0065,.034]),...TOE.map(([w,z,t])=>ell(turn([w,.004,z-.004]),[t*.64,.0065,t*.92]))].map((q,i)=>({...q,...M,blend:i<3?.008:.004}));
/* ---- hands ---- from the close-up sheet: backs forwards, relaxed curl, the thumb hanging free on the inside */
const FINGER=[[.324,.323,.55,.0212],[.362,.366,.528,.0222],[.4,.41,.533,.022],[.437,.443,.558,.0202]];         // knuckle x, tip x, tip y, thickness: index to little finger
const hand=[ell([.398,.725,.198],[.062,.06,.054],m({blend:.03})),ell([.388,.678,.232],[.069,.055,.04],m({blend:.03})),ell([.381,.645,.262],[.076,.036,.031],m({blend:.025})),
  ...FINGER.map(([k,x,y,t])=>tube(curve([[k*.9+.038,.672,.258],[k,.637,.281],[(k+x)/2,(.637+y)/2+.006,.297],[x,y,.281]],3),[1.02,1.05,1.12,1.12,1.02,.98,1.03,1.03,1.02,.98].map(q=>+(t*q).toFixed(4)),m({blend:.0065}))),
  tube(curve([[.345,.7,.222],[.304,.681,.24],[.279,.651,.25],[.271,.617,.25]],3),[.03,.0295,.0285,.027,.026,.0255,.0255,.0255,.025,.0235],m({blend:.012}))];
const palm=solid({Hand:{shapes:hand,blend:.0065}}), P=(x,y)=>palm.hit('back',x,y).p, PAD=(x,y,a,b,t=.0085,k=.004)=>ell(add(P(x,y),[0,0,.0025]),[a,b,t],m({blend:k}));
const palmPads=[PAD(.41,.638,.023,.0165,.0125,.008),PAD(.379,.63,.024,.0195,.0125,.008),PAD(.347,.637,.022,.0165,.0125,.008),PAD(.35,.677,.0225,.018),PAD(.404,.678,.019,.0155),...FINGER.map(([k,x,y])=>PAD(x,y+.009,.0145,.0205)),PAD(.272,.624,.0145,.019)];
/* ---- tail ---- swings out to his left, as in the front and side views (the back view alone draws it the other way) */
const spine=curve([[0,.65,-.24],[.004,.55,-.325],[.025,.44,-.37],[.07,.335,-.41],[.15,.25,-.455],[.26,.21,-.505],[.37,.225,-.55],[.46,.268,-.588],[.525,.312,-.615]],5), TT=i=>i/(spine.length-1);
const tailR=t=>lookup([[0,.095],[.12,.088],[.3,.08],[.5,.078],[.75,.077],[.88,.066],[.96,.045],[1,.022]],t)[0];
const tail=tube(spine,spine.map((_,i)=>+tailR(TT(i)).toFixed(4)),{blend:.06});

/* ---- head ---- */
const N45=norm([.72,0,.69]), E1=norm([N45[2],0,-N45[0]]), EYE=[.0785,1.478,.428], ER=.05, EC=add(EYE,N45,-.0455);     // eye: looks 45 degrees outwards; u runs to the ear, v up
const onBall=(u,v,k=0)=>{ const R=ER+k, w=Math.sqrt(Math.max(0,R*R-u*u-v*v)); return add(add(EC,E1,u),N45,w).map((q,i)=>i===1?q+v:q); };
const UPPER=[[-.047,-.019],[-.038,-.004],[-.022,.007],[0,.0135],[.022,.0175],[.044,.02]], LOWER=[[.044,.02],[.037,.004],[.022,-.0105],[.002,-.0175],[-.02,-.017],[-.047,-.019]];
const upper=curve(UPPER,4), lower=curve(LOWER,4), edge=[...upper.slice(0,-1),...lower.slice(0,-1)];
const inside=([u,v])=>{ let c=false; edge.forEach(([x,y],i)=>{ const [X,Y]=edge[(i+1)%edge.length]; if((y>v)!==(Y>v)&&u<(X-x)*(v-y)/(Y-y)+x) c=!c; }); return c; }, gap=([u,v])=>Math.min(...edge.map(([x,y])=>Math.hypot(x-u,y-v)));
const opening=[]; for(let u=-.05;u<=.05;u+=.0038) for(let v=-.024;v<=.026;v+=.0036){ const g=gap([u,v]); if(!inside([u,v])||g<.0014) continue; const r=Math.min(g,.0095); if(g>.0095&&(Math.round(u/.0038)+Math.round(v/.0036))%2) continue; const p=add(add(EC,E1,u),[0,1,0],v); opening.push(cap(add(p,N45,ER-.026),add(p,N45,ER+.05),r,r,m({cut:true,blend:.0012}))); }
const skull=[ell([0,1.512,.305],[.18,.148,.165],{blend:.06}),ell([.1,1.425,.28],[.105,.106,.122],m({blend:.05})),ell([0,1.54,.412],[.115,.085,.088],{blend:.045}),ell([0,1.355,.345],[.125,.05,.105],{blend:.04}),
  cap([0,1.488,.455],[0,1.432,.484],.036,.032,{blend:.03}),ell([0,1.4,.41],[.088,.056,.085],{blend:.03}),ell([.043,1.388,.448],[.052,.04,.053],m({blend:.016})),ell([0,1.33,.433],[.047,.034,.049],{blend:.026}),
  ball(EC,ER+.0045,m({blend:.016})),tube(curve([[.018,1.489,.482],[.05,1.497,.464],[.09,1.512,.424],[.13,1.519,.365]],3),[.013,.0145,.016,.0165,.017,.0165,.016,.015,.014,.012].slice(0,10),m({blend:.018}))];
/* ---- ears ---- a cupped triangle facing forwards and outwards */
const EB=[.164,1.572,.262], ET=[.231,1.722,.226], EN=norm([.68,.12,.72]), EW=norm(cross([0,1,0],EN)), earAt=t=>{ const c=mix(EB,ET,t); const w=Math.max(0,.052*(1-t**1.35)); return {c,w,o:w*Math.min(1,.3+2.6*t),r:.0215-.0145*t}; };       // o: the outer edge tucks in towards the base
const ears=steps(0,1,1/26).map(t=>{ const {c,w,o,r}=earAt(t); return cap(add(c,EW,-w),add(c,EW,o),r,r,m({blend:t<.2?.03:.012})); }); ears.unshift(ell([.15,1.525,.215],[.052,.07,.06],m({blend:.05})),cap([.115,1.52,.28],add(EB,[-.012,.004,.004]),.05,.036,m({blend:.045})));
const earCut=steps(.2,.9,.035).map(t=>{ const {c,w,o,r}=earAt(t), k=Math.max(0,w*.93-.012), K=Math.max(-k,o*.93-.012), q=add(c,EN,r*1.02); return cap(add(q,EW,-k),add(q,EW,K),r*.92,r*.92,m({cut:true,blend:.006})); });

/* ---- folds ---- shallow creases where the baggy trouser legs and sleeves bunch up */
const LS=solid({Leg:{shapes:leg,blend:.042}}), AS=solid({Arm:{shapes:arm,blend:.034}});
const fold=(A,view,pts,r=.0075)=>{ const Q=curve(pts,4), n=Q.length-1; return tube(A.on(view,Q,{lift:.0025}),Q.map((_,i)=>+(r*(.35+.65*Math.sin(Math.PI*i/n))).toFixed(4)),m({cut:true,blend:.022})); };
const folds=[fold(LS,'front',[[.125,.196],[.17,.182],[.235,.184],[.295,.203]]),fold(LS,'front',[[.13,.262],[.18,.235],[.24,.233],[.31,.262]],.0085),fold(LS,'front',[[.115,.33],[.16,.3],[.215,.294],[.28,.316]],.0085),
  fold(LS,'side',[[.02,.24],[-.03,.226],[-.075,.236]]),fold(LS,'side',[[.05,.31],[.0,.285],[-.06,.3]]),fold(LS,'back',[[.12,.21],[.18,.222],[.24,.214],[.3,.196]]),fold(LS,'back',[[.09,.4],[.17,.375],[.26,.372],[.33,.395]],.0095),fold(LS,'back',[[.12,.32],[.2,.34],[.29,.325]],.008),
  fold(AS,'front',[[.36,.99],[.41,1.008],[.46,1.004],[.505,.985]]),fold(AS,'front',[[.35,.955],[.4,.975],[.46,.968]],.0065),fold(AS,'side',[[.12,1.0],[.05,1.01],[-.03,.99]],.007)];

/* ---- put marks on the surface ---- */
const flip=p=>[-p[0],p[1],p[2]], bare=[...torso,...throat,...skull,...ears];
const S=solid({Head:{shapes:bare,blend:.05}}), F=(pts,k=3)=>S.on('front',curve(pts,k)), L=(pts,k=3)=>S.on('side',curve(pts,k)), taper=(n,r,e=.35)=>[...Array(n)].map((_,i)=>+(r*(e+(1-e)*Math.sin(Math.PI*(i+.5)/n)**.6)).toFixed(4)), stroke=(P,r,e)=>tube(P,taper(P.length,r,e),M);
const mouthHalf=[...F([[0,1.3665],[.02,1.363],[.046,1.3465]],3),...F([[.0465,1.346],[.06,1.339],[.07,1.3345]],2).slice(1)], mouth=[...mouthHalf.slice(1).map(flip).reverse(),...mouthHalf];
const philtrum=S.on('front',[[0,1.392],[0,1.38],[0,1.367]]);
const nose=[cap([-.0205,1.4115,.4985],[.0205,1.4115,.4985],.0115),ell([0,1.41,.505],[.02,.014,.02],{blend:.01}),cap([0,1.405,.508],[0,1.387,.498],.0125,.006,{blend:.008})];

/* ---- paint ---- */
const chain=(P,r,o={})=>tube(P,r,o);
const face=[
  {color:'#9b8259',soft:.045,shapes:[ell([0,1.535,.47],[.085,.1,.1]),ell([.1,1.5,.4],[.075,.035,.08],M)]},                    // brown forehead and round the eyes
  {color:'#dcc598',soft:.045,shapes:[ell([0,1.335,.36],[.225,.07,.2]),ell([0,1.42,.47],[.085,.035,.08])]},                     // pale lower cheeks and jaw
  {color:'#5b4d42',soft:.018,shapes:[stroke(F([[.048,1.45],[.08,1.439],[.112,1.446],[.14,1.468]]),.0165,.6),stroke(F([[.036,1.462],[.05,1.44]]),.012)]},   // shadow under the eyes
  {color:'#3b312a',soft:.014,shapes:[ell([0,1.478,.49],[.036,.0165,.05]),stroke(F([[.028,1.478],[.045,1.462]]),.01)]},           // dark frown between the eyes
  {color:'#84654b',soft:.012,shapes:[ell([0,1.44,.51],[.026,.024,.05])]},                                                        // bridge of the nose
  {color:'#ecd8ae',soft:.012,shapes:[ell([.047,1.383,.47],[.047,.028,.06],M),ell([0,1.334,.47],[.033,.019,.06])]},                 // muzzle and chin
  {color:'#e6d0a2',soft:.008,shapes:[stroke(F([[.058,1.507],[.085,1.518],[.112,1.52],[.13,1.513]]),.0085),stroke(F([[.05,1.499],[.045,1.52],[.049,1.546]]),.0095)]},
  {color:'#eddcb6',soft:.004,shapes:[stroke(F([[.053,1.4555],[.067,1.4515],[.084,1.4515],[.1,1.459],[.112,1.473],[.1185,1.489]]),.0068,.6)]},      // pale lower lid
];
const markings=[{color:LINE,soft:.007,shapes:[
  tube(F([[0,1.49],[.001,1.54],[0,1.6]]),.0042),stroke(F([[.026,1.512],[.031,1.532],[.041,1.553],[.045,1.566]]),.0056),stroke(F([[.0635,1.499],[.067,1.52],[.0665,1.546],[.06,1.558]]),.0072),stroke(F([[.018,1.556],[.021,1.572],[.019,1.592]]),.0045),stroke(F([[.086,1.523],[.096,1.535],[.108,1.541]]),.0045)]},
  {color:'#3d3028',soft:.006,shapes:[stroke([...F([[.118,1.501],[.14,1.499]],2),...L([[.345,1.494],[.32,1.488],[.295,1.471],[.265,1.466],[.232,1.459],[.205,1.456]])],.0078),stroke(L([[.405,1.424],[.375,1.419],[.345,1.424],[.325,1.418],[.305,1.409],[.28,1.41],[.262,1.417]]),.0052),stroke(L([[.262,1.451],[.25,1.448],[.238,1.45]]),.0042)]},
  {color:'#4a3b30',soft:.0022,shapes:[[.06,1.4],[.072,1.3995],[.05,1.385],[.062,1.3855],[.076,1.386],[.048,1.3705],[.06,1.37],[.071,1.371]].map(([x,y])=>ball(F([[x,y],[x,y]],1)[0],.0026,M))}];
const lines=[{color:'#33251e',soft:.002,shapes:[tube(mouth,.0036),tube(philtrum,.0032)]}];
const earPaint=[{color:'#54443a',soft:.012,shapes:steps(.12,1,.04).map(t=>{ const {c,w,r}=earAt(t); return cap(add(c,EW,-w-.004),add(c,EW,w+.004),r+.012,r+.012,M); })},
  {color:'#a77a69',soft:.006,shapes:earCut.map(({cut,blend,...s})=>({...s,r:s.r+.002,r2:s.r2+.002}))},{color:'#c9ab8c',soft:.035,shapes:[ell(add(earAt(.3).c,EN,.012),[.028,.026,.028],M)]}];
// Reflective bands: a lime band with a silver one down its middle. Slices, each at its own height.
const slices=(pts,step,shape)=>pts.map(shape), Yt=z=>lookup([[-.36,1.138],[-.22,1.07],[0,1.032],[.1,1.018],[.29,.995]],z)[0], Yb=z=>lookup([[-.36,.865],[-.3,.853],[-.2,.807],[-.1,.76],[.02,.71]],z)[0];
const chest=h=>steps(-.36,.3,.005).map(z=>box([0,Yt(z)-(z>0?.0:0),z],[.306,h,.0085])), hips=h=>steps(-.36,.02,.004).map(z=>box([0,Yb(z),z],[z>-.13?.329:.36,h,.0085]));
const upArm=h=>steps(.314,.54,.004).map(x=>box([x,lookup([[.3,1.085],[.38,1.118],[.5,1.166],[.54,1.178]],x)[0],0],[.0085,h,.2],M)), loArm=h=>steps(-.12,.32,.004).map(z=>{ const a=z<.02?.352:z<.12?.34:.31; return box([(a+.56)/2,lookup([[-.12,.735],[.02,.775],[.13,.825],[.24,.868],[.32,.885]],z)[0],z],[(.56-a)/2,h,.0085],M); });
const bands=h=>[...chest(h),...hips(h),...upArm(h),...loArm(h*.93)];
const ring=(t,w)=>{ const x=t*(spine.length-1), i=Math.min(spine.length-2,x|0), c=mix(spine[i],spine[i+1],x-i), d=norm(sub(spine[Math.min(spine.length-1,i+2)],spine[Math.max(0,i-1)])), u=norm(cross(d,[0,0,1])), v=cross(d,u), r=tailR(t); return tube(steps(0,24,1).map(k=>{ const a=k/24*2*Math.PI; return add(add(c,u,Math.cos(a)*r),v,Math.sin(a)*r); }),w); };
const wider=(L,k)=>L.map(q=>({...q,size:q.size.map(v=>v+k)}));
const spineLine=[[1.62,.17],[1.665,.27],[1.655,.36],[1.61,.45]];
const topAt=z=>S.hit('top',0,z).p, backAt=y=>S.hit('back',0,y).p, crest=[...[.46,.42,.38,.34,.3,.26,.22,.18,.14,.1,.06,.02,-.02,-.06].map(topAt),...[1.56,1.52,1.48,1.44,1.4,1.36,1.32,1.28,1.24,1.2].map(backAt)];
const crestR=crest.map((p,i)=>lookup([[0,.03],[3,.05],[8,.055],[13,.075],[17,.085],[19,.06],[21,.032],[23,.012]],i)[0]);
const paint=[
  {color:'#cf9836',soft:.12,shapes:[ell([0,.95,-.36],[.34,.42,.2]),ell([.21,.13,0],[.2,.12,.2],M),ell([.43,.8,-.02],[.1,.16,.1],M)]},                 // deeper gold in the shade
  {color:'#ecc05a',soft:.12,shapes:[ell([.3,1.36,0],[.17,.13,.22],M),ell([.21,.39,.2],[.09,.09,.08],M)]},                                             // sunlit shoulders and knees
  {color:CREAM,soft:.075,shapes:[ell([0,.76,.3],[.255,.235,.17]),ell([0,.6,.27],[.175,.17,.16]),chain([[0,1.12,.29],[0,1.17,.31],[0,1.24,.34],[0,1.3,.34]],[.022,.055,.1,.13])]},
  {color:'#ad8e5f',soft:.08,shapes:[ell([0,.49,.22],[.075,.09,.12])]},
  {color:'#c0a577',soft:.05,shapes:[ell([0,1.285,.35],[.07,.03,.07])]},                                                                               // shade under the chin
  ...face,...earPaint,
  {color:'#4b4037',soft:.03,shapes:[chain(spine.slice(12),spine.slice(12).map((_,i)=>+(tailR(TT(i+12))+.03).toFixed(4)))]},{color:'#a89882',soft:.02,shapes:[ring(.395,.028),ring(.575,.03),ring(.77,.022)]},
  ...lines,
  ...markings.map(q=>({...q,layer:'Face markings'})),
  {layer:'Mane colour',color:MANE,soft:.035,shapes:[chain(crest,crestR)]},{layer:'Mane colour',color:'#8b6a3c',soft:.03,shapes:[chain([1.2,1.1,1,.9,.8].map(backAt),[.02,.018,.022,.016,.01])]},
  {layer:'Reflective stripes',color:LIME,soft:.008,shapes:bands(.0515)},{layer:'Reflective stripes',color:SILVER,soft:.008,shapes:bands(.0165)},
];

for(const l of paint) if(l.soft>.04) for(const q of l.shapes) q.blend=l.soft*.6;                     // without this a wide fade shows the box round its shape

/* ---- claws and twigs ---- */
const claw=(a,b,c,r)=>{ const Q=curve([a,b,c],3); return tube(Q,Q.map((_,i)=>+(r*(1-(i/(Q.length-1))**1.6*.86)).toFixed(4)),m({blend:.002})); };
const handClaws=[...FINGER.map(([k,x,y])=>claw([x,y-.008,.289],[x,y-.027,.294],[x,y-.045,.279],.0094)),claw([.27,.606,.256],[.268,.588,.261],[.268,.572,.249],.0094)];
const footClaws=TOE.map(([w,z,t])=>claw(turn([w,t+.012,z+t*.62]),turn([w,t+.004,z+t*1.2]),turn([w*1.02,.008,z+t*1.75]),.0112));
const at=t=>{ const x=t*(spine.length-1), i=Math.min(spine.length-2,x|0); return mix(spine[i],spine[i+1],x-i); };
// t along the tail, direction it leaves in, length, then a fork
const TWIGS=[[.34,[.75,.35,-.55],.15,[.3,.9,-.2]],[.44,[-.35,-.9,-.35],.15,[-.75,-.6,-.2]],[.71,[.45,.8,.3],.2,[-.2,.95,.2]],[.83,[.35,.85,-.4],.16,[-.35,.9,-.1]],[.68,[.6,-.55,-.5],.18,[.95,-.1,-.2]]];
const twigs=TWIGS.map(([t,d,l,f],i)=>{ const o=at(t), r=tailR(t), D=norm(d), a=add(o,D,r*.7), b=add(add(o,D,r+l*.32),f,.006), c=add(o,D,r*.7+l), fork=add(b,norm(f),l*.34); return {joint:t<.4?'Tail 2':t<.6?'Tail 3':t<.8?'Tail 4':'Tail 5',L:[tube(curve([a,b,c],3),[.0082,.008,.0078,.0074,.0068,.0058,.0042]),tube([mix(a,b,.95),mix(b,fork,.55),fork],[.0062,.0052,.0036])]}; });

/* ---- parts and bones ---- */
const on=(joint,L)=>L.map(s=>s.cut?s:{...s,joint}), T=['Hips','Spine','Chest','Neck'], FN=['Elbow','Wrist','Fingers','Finger ends'], near=(L,k)=>L.map(s=>({...s,...(s.at[1]<1.1?{reach:k}:{})}));      // near: a raised arm must not drag the waist along
const parts=[
  {name:'Body',color:GOLD,detail:.0104,blend:.05,smooth:3,soften:12,reach:.06,fine:{detail:.0051,smooth:3,from:[-.19,1.3,.25],to:[.19,1.7,.53]},
    shapes:[...near(on(T,torso.filter(q=>q.at[1]>.74)),.026),...on(['Chest','Neck','Head'],throat),...on(['Chest','Shoulder'],shoulders),...near(on(['Shoulder','Elbow','Wrist'],arm),.003),sleeve,
      ...near(on(T,torso.filter(q=>q.at[1]<=.74)),.026),...near(on(['Hips','Hip'],butt),.026),...on(['Hip','Knee','Ankle'],leg),cuff,...on(['Hips','Tail 1','Tail 2','Tail 3','Tail 4','Tail 5'],[tail]),
      ...on('Head',skull),...on(['Head','Ear'],ears),...folds,...earCut,...opening,{...tube(mouth,.0026),cut:true,blend:.004},{...tube(philtrum,.0018),cut:true,blend:.004}],paint},
  {name:'Hands',color:DARK,detail:.0049,blend:.02,smooth:3,shapes:[...on(FN,hand.slice(0,-1)),...on(['Wrist','Thumb'],hand.slice(-1)),...on(['Wrist','Fingers','Finger ends'],palmPads.slice(0,-1)),...on('Thumb',palmPads.slice(-1))],
    paint:[{color:'#75665a',soft:.022,shapes:FINGER.map(([k])=>ball([k,.64,.306],.013,M))},{color:'#75665a',soft:.02,shapes:FINGER.map(([k,x,y])=>ball([(k+x)/2,(.637+y)/2+.004,.32],.01,M))},{color:'#2f2721',soft:.007,shapes:[0,1,2].map(i=>{ const [a,A,y]=FINGER[i],[b,B,Y]=FINGER[i+1]; return tube([[(a+b)/2,.625,.297],[(a+b+A+B)/4,.59,.3],[(A+B)/2,Math.max(y,Y)-.004,.285]],[.004,.007,.008],M); })},{color:'#2b231f',soft:.004,shapes:wider(palmPads,.0028)},{color:PADS,soft:.003,shapes:wider(palmPads,.0002)}]},
  {name:'Feet',color:DARK,detail:.0062,blend:.02,smooth:3,shapes:[...on(['Knee','Ankle','Toes'],foot),...on(['Ankle','Toes'],solePads)],
    paint:[{color:'#75665a',soft:.03,shapes:TOE.map(([w,z,t])=>ball(turn([w*.97,t*2+.032,z-.045]),.018,M))},{color:'#2b231f',soft:.006,shapes:wider(solePads,.006)},{color:PADS,soft:.003,shapes:wider(solePads,.0035)}]},
  {name:'Eyes',color:'#d4d0c0',detail:.0041,shine:.7,joint:'Head',blend:0,shapes:[ball(EC,ER,M)],
    paint:[{color:'#6b6a60',soft:.003,shapes:[ball(onBall(-.002,.001),.0262,M)]},{color:'#c0c1b3',soft:.005,shapes:[ball(onBall(-.002,.001),.0222,M)]},{color:'#0c0a09',soft:.0015,shapes:[ball(onBall(-.002,.004),.0112,M)]},{color:'#ffffff',soft:.0012,shapes:[ball(onBall(-.009,.009),.0034),{...ball(flip(onBall(.006,.009)),.0034)}]}]},
  {name:'Eye lines',color:'#1d1613',detail:.0019,blend:.003,joint:'Head',shapes:[tube(upper.map(([u,v])=>onBall(u,v,.0046)),upper.map((_,i)=>+(.0046+.0014*Math.sin(i/(upper.length-1)*Math.PI)).toFixed(4)),M),tube(lower.map(([u,v])=>onBall(u,v,.0042)),.0022,M),ball(onBall(-.045,-.0185,.003),.0052,M)]},
  {name:'Nose',color:'#b06f5e',detail:.0026,blend:.006,shine:.5,joint:'Head',shapes:nose,paint:[{color:'#3a2521',soft:.0025,shapes:[ell([.0175,1.4035,.512],[.0085,.0048,.012],M)]}]},
  {name:'Claws',color:'#857768',detail:.0034,blend:.002,shine:.5,shapes:[...on('Finger ends',handClaws.slice(0,-1)),...on('Thumb',handClaws.slice(-1)),...on('Toes',footClaws)]},
  {name:'Twigs',color:'#6b4c37',detail:.0038,blend:.004,shapes:twigs.flatMap(t=>on(t.joint,t.L))},
];
const J=(name,at,parent,bend,k)=>({name,at,...(parent?{parent}:{}),...(bend?{bend}:{}),...(k?M:{})});
const joints=[J('Hips',[0,.68,-.03]),J('Spine',[0,.87,-.04],'Hips',.2),J('Chest',[0,1.1,-.04],'Spine',.22),J('Neck',[0,1.4,.03],'Chest',.16),J('Head',[0,1.46,.2],'Neck',.12),J('Head top',[0,1.66,.32],'Head'),
  J('Ear',[.166,1.59,.255],'Head',.05,1),J('Ear tip',[.23,1.72,.226],'Ear',0,1),
  J('Shoulder',[.3,1.29,-.015],'Chest',.16,1),J('Elbow',[.43,.965,.02],'Shoulder',.13,1),J('Wrist',[.404,.725,.19],'Elbow',.07,1),J('Fingers',[.381,.645,.27],'Wrist',.045,1),J('Finger ends',[.383,.592,.295],'Fingers',.035,1),J('Fingertips',[.383,.515,.283],'Finger ends',0,1),J('Thumb',[.31,.684,.236],'Wrist',.045,1),J('Thumb tip',[.268,.585,.255],'Thumb',0,1),
  J('Hip',[.185,.58,0],'Hips',.16,1),J('Knee',[.212,.36,.06],'Hip',.13,1),J('Ankle',[.212,.11,-.01],'Knee',.08,1),J('Toes',[.248,.045,.12],'Ankle',.06,1),J('Toe tips',[.27,.025,.255],'Toes',0,1),
  J('Tail 1',[0,.6,-.285],'Hips',.1),...[[2,.27],[3,.46],[4,.64],[5,.82]].map(([n,t])=>J('Tail '+n,at(t).map(v=>+v.toFixed(3)),'Tail '+(n-1),.12)),J('Tail tip',spine.at(-1),'Tail 5')];
save(process.argv[2]||'firefighter-cat.json',{name:'Firefighter cat',detail:.007,joints,parts});
