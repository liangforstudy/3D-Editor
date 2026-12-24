// Firefighter bobcat, bald: the body under the fur, measured from a front / side / back sheet.
//   node tools/examples/bobcat.mjs out.json
// No mane, ear tufts, whiskers, cheek ruff or tail fluff: the drawn outline was trimmed by the
// depth of its fur (about .04 down the back, .01 elsewhere). Hair goes on top later as its own parts.
// Hands and feet come from their own close-up sheets, where 1 px is .00068 (hands) and .00077 (feet).
// The views disagree about which side the tail swings to, so it hangs straight back; its bones swing it.
import {ell,ball,cap,tube,curve,loft,lookup,solid,steps,save} from '../kit.mjs';
import {field,shapeList} from '../../js/maths.js';
const M={mirror:true}, add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), norm=v=>{ const l=Math.hypot(...v); return v.map(x=>x/l); }, mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const C={gold:'#cf9a35',goldHi:'#dcae48',goldDk:'#a87a30',belly:'#c9ad78',cream:'#e2cda0',taupe:'#7d6a50',grey:'#8d7a60',dark:'#41342a',ink:'#241a14',paw:'#594b3e', pawLt:'#75634f', pawDk:'#40352d',pad:'#51463f', palm:'#80604f',pink:'#b46f5e',earPink:'#c08d7c',lime:'#e2f04a',silver:'#b9b7a4',iris:'#d8d0aa',claw:'#37312e'};
const on=(joint,L)=>L.map(s=>s.cut?s:{...s,joint});

/* ---- torso ---- y, half width, back, front */
const TORSO=[[.62,.13,-.215,-.02],[.68,.2,-.265,.03],[.74,.226,-.288,.05],[.8,.222,-.292,.056],[.86,.208,-.285,.052],[.92,.192,-.277,.046],[.98,.185,-.278,.048],[1.04,.196,-.287,.083],[1.1,.215,-.294,.128],[1.16,.23,-.295,.165],[1.22,.24,-.288,.192],[1.28,.246,-.275,.205],[1.34,.25,-.25,.205],[1.4,.25,-.215,.185],[1.46,.225,-.165,.15]];
const torso=loft(steps(.67,1.45,.052).map(y=>{ const [x,b,f]=lookup(TORSO,y); return {c:[0,y,(b+f)/2],h:[x,(f-b)/2]}; }),{thick:.1,blend:.066});
// Neck and shoulder hump: the spine carries on forwards, almost level, into the back of the skull.
const neck=[ell([0,1.44,-.01],[.2,.155,.165],{blend:.06}),ell([0,1.488,.08],[.18,.147,.14],{blend:.06}),ell([0,1.505,.17],[.155,.148,.13],{blend:.06})];
const trap=[tube([[.05,1.525,-.02],[.16,1.49,-.02],[.27,1.415,-.015]],[.08,.078,.066],{...M,blend:.05})];
const muscle=[ell([.11,1.265,.105],[.115,.085,.08],{...M,blend:.07}),                                        // chest
  ell([.13,1.34,-.165],[.09,.12,.055],{...M,blend:.08}),                                                     // shoulder blades
  tube([[.045,1.36,-.19],[.05,1.24,-.245],[.052,1.1,-.258],[.05,.95,-.247],[.045,.84,-.235]],[.02,.03,.034,.033,.02],{...M,blend:.05}),                 // either side of the spine
  ell([.105,.725,-.19],[.105,.11,.1],{...M,blend:.07}),                                                      // buttocks
  tube([[.03,1.39,.17],[.12,1.4,.14],[.22,1.41,.06]],[.012,.014,.014],{...M,blend:.03})];                      // collarbones

/* ---- legs ---- y, inner x, outer x, back z, front z */
const LEG=[[.17,.146,.236,-.18,-.076],[.21,.135,.23,-.196,-.082],[.25,.134,.238,-.184,-.056],[.3,.148,.258,-.146,-.004],[.35,.158,.284,-.122,.04],[.4,.162,.312,-.108,.07],[.45,.145,.316,-.134,.077],[.5,.122,.314,-.174,.068],[.55,.096,.31,-.21,.053],[.6,.068,.302,-.24,.033],[.66,.05,.289,-.258,.014],[.72,.04,.262,-.25,.0],[.78,.05,.232,-.23,-.02],[.84,.07,.18,-.19,-.05]];
const leg=loft(steps(.192,.82,.0335).map(y=>{ const [a,b,k,f]=lookup(LEG,y); return {c:[(a+b)/2,y,(k+f)/2],h:[(b-a)/2,(f-k)/2]}; }),{thick:.07,blend:.045,mirror:true});
// No row may shrink to a sliver (the loft does that where the leg slants): slivers leave ridges.
leg.forEach(q=>{ const [a,b,k,f]=lookup(LEG,q.at[1]); q.size[0]=Math.max(q.size[0],(b-a)*.32); q.size[2]=Math.max(q.size[2],(f-k)*.32); });
leg.push(tube([[.19,.33,-.095],[.183,.222,-.158]],[.018,.024],{...M,blend:.035}),ell([.232,.425,.045],[.042,.05,.034],{...M,blend:.035}),ell([.225,.315,-.1],[.045,.075,.05],{...M,blend:.04}));
// Feet: turned out by about 28 degrees. f runs to the toes, s to the outside.
const F_=[.47,0,.883], S_=[.883,0,-.47], at=(f,s,y)=>add(add([.234,y,-.045],F_,f),S_,s);
// Its top runs up inside the leg, a hair under the leg's own skin, so the join has no step.
const foot=[...leg.filter(q=>q.at&&q.at[1]<.3).map(q=>({...q,size:q.size.map((v,i)=>i===1?v:v-.0032)})),tube([[.1885,.19,-.133],[.193,.17,-.123],[.203,.135,-.103],at(-.012,-.006,.085),at(.03,0,.066)],[.037,.0435,.0455,.045,.036],{...M,blend:.03}),ell(at(.0,0,.036),[.064,.034,.062],{...M,blend:.03})];
// Four toes with a high knuckle, and a dewclaw on the inside.
const TOE=[[-.0605,.078,.0225],[-.0205,.112,.024],[.0205,.11,.024],[.0605,.072,.0225]].map(([s,f,r])=>({s,f,r}));
const toes=TOE.flatMap(({s,f,r})=>[tube(curve([at(f-.078,s*.68,.062),at(f-.028,s*.94,.0615),at(f+.001,s,.046),at(f+.009,s,.0275)],3),[.8,.88,.95,1.02,1.02,1,1,.98,.96,.95].map(q=>q*r),{...M,blend:.0055})]);
const DEW=[[.178,.158,-.104],[.158,.143,-.085],[.151,.128,-.073]]; toes.push(tube(curve(DEW,3),[.019,.0185,.0175,.0165,.016,.0155,.0145],{...M,blend:.008}));
const footClaws=TOE.map(({s,f,r})=>tube(curve([at(f+r*.55,s,.05),at(f+r*1.25,s*1.02,.049),at(f+r*1.75,s*1.03,.03),at(f+r*1.8,s*1.03,.004)],4),[1,1,1,.98,.95,.9,.84,.77,.69,.58,.45,.32,.16].map(q=>q*.0093),M));
footClaws.push(tube(curve([[.152,.13,-.066],[.149,.122,-.054],[.149,.103,-.045],[.152,.082,-.043]],4),[1,1,1,.98,.95,.9,.84,.77,.69,.58,.45,.32,.16].map(q=>q*.0078),M));

/* ---- arms ---- y, inner x, outer x, back z, front z */
const ARM=[[1.0,.346,.462,-.118,-.01],[1.05,.334,.458,-.13,.004],[1.1,.31,.434,-.113,.014],[1.15,.288,.418,-.106,.03],[1.2,.268,.405,-.104,.044],[1.25,.25,.392,-.104,.064],[1.3,.232,.378,-.108,.086],[1.36,.21,.362,-.108,.096]];
const arm=loft(steps(1.045,1.33,.0318).map(y=>{ const [a,b,k,f]=lookup(ARM,y); return {c:[(a+b)/2,y,(k+f)/2],h:[(b-a)/2,(f-k)/2]}; }),{thick:.062,blend:.038,mirror:true});
const shoulder=[ell([.288,1.36,-.004],[.085,.118,.105],{...M,blend:.045})], elbow=[tube(curve([[.402,1.05,-.072],[.406,.975,-.03],[.406,.88,.04],[.402,.815,.0895],[.399,.79,.106]],4),[.06,.061,.062,.0625,.0625,.0625,.0625,.062,.061,.0592,.0572,.0545,.0515,.0505,.049,.047,.0445],{...M,blend:.035}),ell([.403,1.005,-.1],[.034,.05,.022],{...M,blend:.05})];
// Hands hang half turned: thumb to the front and inside, palm facing back and in.
const HD=norm([.02,-1,.1]), HW=norm([-.76,.03,.65]), HN=norm(cross(HD,HW)), WR=[.396,.752,.13], h=(d,w,n=0)=>add(add(add(WR,HD,d),HW,w),HN,n);
const SG=HN[0]>0?1:-1, hb=(d,w,n=0)=>h(d,w,n*SG);                                           // n > 0: the back of the hand
// name, knuckle [across, down], middle joint, tip, radius. Thumb side is +.
const FING=[['Index',[.0445,.1],[.0525,.153],[.0625,.198],.0152],['Middle',[.013,.11],[.0125,.17],[.014,.222],.0158],['Ring',[-.0205,.107],[-.0265,.163],[-.0285,.209],.0154],['Little',[-.0515,.096],[-.0625,.141],[-.0695,.176],.0142]]
  .map(([name,a,b,c,r])=>({name,r,k:hb(a[1],a[0],.006),m:hb(b[1],b[0],.003),q:hb((b[1]+c[1])/2+.002,(b[0]+c[0])/2,-.011),e:hb(c[1],c[0],-.036)}));
const TH=[hb(.022,.024,-.006),hb(.064,.07,-.02),hb(.097,.087,-.029),hb(.124,.0945,-.044)];
const palm=[tube([[.4045,.86,.0565],[.402,.815,.0895],[.399,.79,.106],[.3975,.77,.118],WR,hb(.035,0)],[.0495,.0492,.0478,.046,.0435,.034],{...M,blend:.02}),ell(hb(.07,0,-.004),[.036,.062,.037],{...M,blend:.03}),
  ...FING.map(f=>cap(hb(.02,[.022,.007,-.009,-.023][FING.indexOf(f)],.004),f.k,.024,.0175,{...M,blend:.014})),ell(hb(.052,.03,-.014),[.026,.034,.026],{...M,blend:.022}),ell(hb(.054,-.027,-.014),[.024,.036,.024],{...M,blend:.022}),tube([hb(.092,.036,-.012),hb(.094,-.034,-.012)],.02,{...M,blend:.02}),tube(TH.slice(0,2),[.027,.0205],{...M,blend:.022})];
const bend=(P,r,k)=>tube(curve(P,4),k.map(q=>q*r),{...M,blend:.0032});
const fingers=FING.map(f=>({f,shapes:[bend([f.k,f.m,f.q,f.e],f.r,[1.12,1.06,1,1.02,1.09,1.04,1,1,1.02,1.01,1,.97,.92])]}));
const thumb=[bend(TH.slice(1),.0172,[1.2,1.1,1.03,1.03,1.1,1.05,1,.97,.9])];
const claw=(e,dir,out,L,r)=>tube(curve([add(e,dir,.002),add(add(e,dir,L*.42),out,L*.12),add(add(e,dir,L*.8),out,-L*.02),add(add(e,dir,L),out,-L*.3)],4),[1,1,1,.98,.95,.9,.84,.77,.69,.58,.45,.32,.16].map(q=>q*r),M);
const back=HN.map(v=>v*SG), under=back.map(v=>-v), tipDir=(a,b)=>norm(add(norm(add(b,a,-1)),HD,.35)), nail=(a,b)=>norm(add(back,tipDir(a,b),-back.reduce((q,v,i)=>q+v*tipDir(a,b)[i],0)));
const handClaws=FING.map(f=>({n:f.name,s:claw(add(add(f.e,nail(f.q,f.e),.0055),tipDir(f.q,f.e),.004),tipDir(f.q,f.e),nail(f.q,f.e),.054,.0083)})); handClaws.push({n:'Thumb',s:claw(add(add(TH[3],nail(TH[2],TH[3]),.0055),tipDir(TH[2],TH[3]),.004),tipDir(TH[2],TH[3]),nail(TH[2],TH[3]),.052,.0088)});
// Pads: areas marked on the skin, which the app raises into thin cushions.
const heelPad=[ell(hb(.047,.034,-.038),[.021,.027,.021],M),ell(hb(.05,-.026,-.038),[.018,.029,.018],M)], midPad=[[.108,.036,.0165],[.104,.013,.0165],[.104,-.013,.0165],[.107,-.037,.016],[.12,.02,.0165],[.122,-.004,.0165],[.12,-.024,.0165]].map(([d,w,q])=>ball(hb(d,w,-.032),q+.0015,{...M,blend:.014}));
const tipPad=(q,e,r)=>{ const t=norm(add(e,q,-1)), n=norm(add(under,t,-under.reduce((a,v,i)=>a+v*t[i],0))); return cap(add(add(e,t,-r*.95),n,r*.95),add(add(e,t,r*.25),n,r*.8),r*.8,r*.74,M); };
const FP=[...TOE.map(({s,f})=>ell(at(f-.002,s,.005),[.0165,.014,.0195],M)),...[[.036,0,.021],[.02,.02,.021],[.02,-.02,.021],[.0,.031,.023],[.0,-.031,.023],[.004,0,.023]].map(([f,s,q])=>ball(at(f,s,.004),q,{...M,blend:.014})),ball([.187,.178,-.178],.0165,M),ball([.146,.127,-.088],.009,M)];

/* ---- tail ---- thin, as a cat's is under its fur */
const TAIL=curve([[0,.77,-.2],[0,.7,-.272],[0,.6,-.302],[0,.5,-.305],[0,.4,-.325],[0,.315,-.38],[0,.262,-.46],[0,.25,-.55],[0,.27,-.63],[0,.305,-.695]],5);
const tailR=TAIL.map((_,i)=>lookup([[0,.06],[.12,.056],[.3,.048],[.5,.044],[.7,.041],[.88,.035],[1,.021]],i/(TAIL.length-1))[0]), tail=tube(TAIL,tailR,{blend:.05});

/* ---- head ---- */
const head=[ell([0,1.538,.3],[.162,.137,.155],{blend:.05}),ell([0,1.47,.32],[.172,.1,.125],{blend:.05}),        // skull, cheeks
  ell([.112,1.46,.312],[.074,.07,.08],{...M,blend:.05}),ell([0,1.545,.4],[.1,.083,.1],{blend:.045}),      // cheekbones, forehead
  tube([[0,1.505,.482],[0,1.468,.488],[0,1.436,.51]],[.042,.031,.029],{blend:.026}),                             // bridge of the nose
  ell([0,1.4,.45],[.078,.05,.078],{blend:.03}),ell([.041,1.393,.474],[.052,.037,.058],{...M,blend:.018}),         // muzzle, whisker pads
  ell([0,1.347,.458],[.045,.028,.047],{blend:.02}),ell([0,1.385,.38],[.085,.036,.09],{blend:.04}),                // chin, jaw
  tube([[.01,1.508,.513],[.052,1.516,.474],[.1,1.531,.424]],[.021,.02,.014],{...M,blend:.022})];              // frowning brow
/* ---- eyes ---- half shut under a brow that slopes to the nose. The opening is cut from the head and
   a lid shell, and the eyeball sits behind it. Outline read off the front view (x, y). */
const EC=[.058,1.487,.405], ER=.0505, EN=norm([.55,.02,.83]), onBall=([x,y],r=ER)=>{ const u=x-EC[0], v=y-EC[1]; return [x,y,EC[2]+Math.sqrt(Math.max(1e-5,r*r-u*u-v*v))]; };
const RIM=curve([[.107,1.5035],[.093,1.5015],[.077,1.4965],[.061,1.4885],[.0485,1.4795],[.055,1.4735],[.068,1.4695],[.082,1.4715],[.095,1.4795],[.103,1.4905],[.107,1.5035]],3);
const inside=([u,v])=>{ let c=false; RIM.forEach(([x,y],i)=>{ const [X,Y]=RIM[(i+1)%RIM.length]; if((y>v)!==(Y>v)&&u<(X-x)*(v-y)/(Y-y)+x) c=!c; }); return c; }, gap=([u,v])=>Math.min(...RIM.map(([x,y])=>Math.hypot(x-u,y-v)));
const hole=[]; for(let x=.046;x<.11;x+=.0035) for(let y=1.466;y<1.508;y+=.0035){ const q=[x,y], g=gap(q); if(!inside(q)||g<.002) continue; const p=onBall(q,ER-.004); hole.push(cap(add(p,EN,-.004),add(p,EN,.06),Math.min(g,.007),Math.min(g,.007),{...M,cut:true,blend:.0012})); }
const lids=[ell(EC,[ER+.0045,.042,ER+.0045],{...M,blend:.014}),tube(RIM.slice(0,13).map(([x,y])=>add(onBall([x,y+.0075],ER+.002),[0,.0015,.001])),.0075,{...M,blend:.012})];
/* ---- ears ---- a cupped shell: arcs stacked from base to tip */
const EB=[.15,1.603,.272], ET=[.228,1.735,.236], EU=norm(add(ET,EB,-1)), EW=norm([.62,-.62,-.36]), EF=norm(cross(EW,EU)), FR=EF[2]>0?1:-1;
const EAR=[[-.12,.044,.026],[0,.062,.034],[.15,.064,.032],[.3,.057,.028],[.45,.047,.022],[.6,.036,.016],[.75,.0245,.01],[.88,.0135,.005],[1,.004,.001]], EL=Math.hypot(...add(ET,EB,-1));
const ear=[], earIn=[], earBack=[]; for(const t of steps(-.12,1,.035)){ const [w,d]=lookup(EAR,t), c=add(EB,EU,t*EL), arc=(k,f)=>steps(-1,1,.25).map(q=>add(add(c,EW,q*w*k),EF,FR*(-d*(1-q*q)*.95+f))), r=.0098-.0035*Math.max(0,t); ear.push(tube(arc(1,0),r,{...M,blend:.006})); if(t>-.02) earBack.push(tube(arc(1.03,-r*.3),r*1.5,M)); if(t>-.05&&t<.93) earIn.push(tube(arc(.8,r),r*1.12,M)); }

/* ---- nose and mouth ---- */
const nose=[ell([0,1.4215,.5265],[.025,.0095,.016],{blend:.012}),ell([.0165,1.418,.521],[.0125,.0098,.013],{...M,blend:.01}),ell([0,1.4065,.5255],[.0115,.013,.0125],{blend:.012})];
const face=field(shapeList([...neck,...head],'head'),.045), S0=solid({Body:{shapes:[...neck,...head],blend:.045}});
const LIP=[[0,1.3715],[.014,1.3685],[.03,1.361],[.042,1.3535],[.051,1.35]], mouth=S0.on('front',curve(LIP,4)), philtrum=S0.on('front',[[0,1.4],[0,1.386],[0,1.3715]]);
const nostril=[cap([.0155,1.4155,.547],[.0195,1.4125,.528],.0046,.0034,{...M,cut:true,blend:.003})];

const SPINE=['Hips','Spine','Chest','Neck','Head'], AR=['Shoulder','Elbow','Wrist'], LG=['Hip','Knee','Hock','Toes'], TL=['Hips','Tail 1','Tail 2','Tail 3','Tail 4'];
const skin=[...on(SPINE,[...torso,...muscle.slice(0,3),muscle[4],...neck]),...on(['Chest','Shoulder'],trap),...on('Hips',[muscle[3]]),...on(TL,[tail]),...on(['Hips',...LG],leg),...on(['Neck','Head'],head),...on('Head',lids),
  ...on(['Chest','Shoulder'],shoulder),...on(AR,[...arm,...elbow]),
  ...hole,{...tube(mouth,.0026,M),cut:true,blend:.004},{...tube(philtrum,.0018),cut:true,blend:.004}];

/* ---- paint ---- strokes are read off a view and dropped onto the skin */
const S=solid({Body:{shapes:skin.filter(s=>!s.cut),blend:.045}}), stroke=(view,P,r,k=3)=>{ const p=S.on(view,curve(P,k)), n=p.length-1; return tube(p,Array.isArray(r)?p.map((_,i)=>lookup(r.map((v,q)=>[q/(r.length-1),v]),i/n)[0]):r,M); };
const dabs=(view,P,r)=>P.map(([u,y,q])=>ball(S.hit(view,u,y).p,q??r,M));
// A loop round a limb or the trunk: from points on its axis, out to the skin.
const ringOn=(shapes,blend,c,axis,rise=()=>0,k=40,both=false)=>{ const f=field(shapeList(both?shapes:shapes.map(s=>({...s,mirror:false})),'limb'),blend), n=norm(axis), u=norm(cross(n,[0,0,1])), w=cross(n,u), P=[]; for(let i=0;i<=k;i++){ const t=i/k*2*Math.PI, d=add(u.map(v=>v*Math.cos(t)),w,Math.sin(t)); let q=add(c,n,rise(d)), g=0; for(let j=0;j<200&&f(add(q,d,g))<-2e-4;j++) g+=Math.max(1e-4,-f(add(q,d,g))*.7); P.push(add(q,d,g)); } return P; };
const seg=(P,Q)=>Q?P.filter(Q):P;
const armF=[...arm,...shoulder,...elbow], trunk=[...torso,...muscle.slice(0,3)];
const bands=[{p:ringOn(armF,.038,[.338,1.17,-.032],[.22,-1,-.1]),r:.043,m:M},{p:ringOn(armF,.038,[.405,.895,.018],[.05,-1,.92]),r:.041,m:M},
  {p:ringOn(trunk,.066,[0,1.12,-.08],[0,1,0],d=>d[2]<0?.07*Math.abs(d[2])**1.4-.012:-.042*d[2]**2-.012,56,true),r:.049,m:{}},
  {p:ringOn(trunk,.066,[0,.862,-.11],[0,1,0],d=>.03*Math.max(0,-d[2]),72,true).filter(p=>p[2]<-.05).sort((a,b)=>Math.atan2(a[0],-a[2]-.11)-Math.atan2(b[0],-b[2]-.11)),r:.046,m:{}}];
{ const w=bands[3], n=w.p.length-1; w.r=w.p.map((_,i)=>.046*Math.min(1,.12+Math.min(i,n-i)/8)); }
// Legs and feet share this, so the colour runs straight across the join.
const legPaint=[{color:C.goldDk,soft:.05,shapes:[tube([[.2,.33,.02],[.18,.24,-.07]],.05,M)]},{color:C.taupe,soft:.05,shapes:[tube([[.188,.165,-.13],[.2,.12,-.1],[.24,.05,0]],[.06,.085,.14],M)]},{color:C.paw,soft:.045,shapes:[tube([[.2,.11,-.105],[.24,.04,0]],[.068,.15],M)]}];
// Hands: gold fades out over the wrist; the palm side is bare skin.
const hand=[{color:C.paw,soft:.035,shapes:[tube([hb(.05,0),hb(.1,0),hb(.2,0,-.02)],[.058,.085,.09],M),tube(TH,.04,M)]},
  {color:C.pawLt,soft:.012,shapes:FING.flatMap(f=>[ball(add(f.k,back,.017),.0105,M),ball(add(f.m,back,.016),.008,M)])},
  {color:C.pawDk,soft:.012,shapes:[...FING.map(f=>cap(add(f.q,back,.008),add(f.e,back,.008),.013,.014,M)),...FING.slice(1).map((f,i)=>cap(mix(hb(.05,0,.034),mix(f.k,FING[i].k,.5),.35),add(mix(f.k,FING[i].k,.5),back,.012),.003,.006,M)),ball(add(TH[3],back,.008),.016,M)]},
  {color:C.palm,soft:.009,shapes:[ell(hb(.075,0,-.043),[.046,.062,.046],M),...FING.map(f=>tube([f.k,f.m,f.q,f.e].map((p,i)=>add(p,i>1?norm(add(under,HD,-.6)):under,f.r*1.0)),f.r*.82,M)),tube(TH.slice(1).map(p=>add(add(p,under,.012),HW,-.008)),.0135,M)]}];
const feet=[...legPaint,{color:C.paw,soft:.012,shapes:[tube(DEW,.024,M)]},{color:C.pawLt,soft:.02,shapes:TOE.map(({s,f})=>ball(at(f-.02,s*.95,.086),.012,M))},{color:C.pawDk,soft:.012,shapes:[...TOE.slice(1).map((t,i)=>cap(at(Math.min(t.f,TOE[i].f)-.05,(t.s+TOE[i].s)*.36,.08),at(Math.min(t.f,TOE[i].f)+.02,(t.s+TOE[i].s)/2,.045),.004,.009,M)),ell(at(.03,0,.0),[.1,.012,.1],M)]},{color:'#7a5743',soft:.02,shapes:[ell([.192,.15,-.158],[.018,.02,.012],M)]}];
const ringT=(t,w)=>{ const i=Math.round(t*(TAIL.length-1)); return tube(ringOn([tail],.05,TAIL[i],add(TAIL[i+1],TAIL[i-1],-1),()=>0,20),w); };
const paint=[
  // body
  {color:C.goldHi,soft:.07,shapes:[ell([.32,1.38,.04],[.07,.09,.09],M),ell([.14,1.33,-.24],[.07,.09,.05],M),ell([.27,.55,.03],[.05,.13,.06],M),ell([.12,.75,-.29],[.07,.07,.05],M)]},
  {color:C.goldDk,soft:.06,shapes:[ell([.19,1.0,-.1],[.06,.1,.14],M),tube([[.12,.6,-.02],[.13,.47,-.05]],.05,M),ell([.4,1.04,-.12],[.06,.06,.05],M),ell([.25,1.2,-.04],[.03,.1,.1],M)]},
  {color:C.belly,soft:.05,shapes:[ell([0,1.2,.2],[.165,.125,.1]),ell([0,.95,.07],[.12,.18,.075]),ell([0,.74,.06],[.1,.15,.08]),ell([.03,1.33,.2],[.09,.1,.08],M)]},
  {color:C.cream,soft:.07,shapes:[ell([.06,1.29,.21],[.05,.05,.04],M),ell([0,.87,.065],[.06,.1,.04])]},
  {color:C.grey,soft:.045,shapes:[ell([0,1.34,.24],[.075,.065,.09]),ell([0,1.02,.09],[.17,.035,.07])]},
  {color:C.taupe,soft:.05,shapes:[tube([[0,1.3,-.27],[0,1.1,-.3],[0,.97,-.29]],[.03,.034,.02])]},
  {color:C.dark,soft:.045,shapes:[tube([[0,1.645,.41],[0,1.66,.32],[0,1.66,.2],[0,1.62,.08],[0,1.56,-.06],[0,1.47,-.18],[0,1.36,-.25],[0,1.28,-.28]],[.03,.05,.058,.066,.074,.068,.042,.016])]},
  // legs and hands
  ...legPaint,
  hand[0],
  // tail
  {color:C.dark,soft:.05,shapes:[tube(TAIL.slice(14),.075)]},{color:'#9c8a72',soft:.02,shapes:[ringT(.43,.026),ringT(.6,.03),ringT(.78,.026)]},{color:C.pawDk,soft:.03,shapes:[tube(TAIL.slice(-5),.05)]},
  // face
  {color:C.cream,soft:.03,shapes:[ell([0,1.375,.48],[.105,.052,.085])]},{color:'#d8bc84',soft:.055,shapes:[ell([.11,1.4,.37],[.06,.026,.075],M)]},
  {color:C.taupe,soft:.03,shapes:[tube([[0,1.64,.42],[0,1.58,.49],[0,1.52,.53]],[.05,.066,.062]),ell([.1,1.473,.4],[.06,.03,.075],M),ell([.05,1.48,.45],[.03,.03,.04],M),ell([.05,1.44,.48],[.028,.03,.04],M)]},
  {color:C.goldDk,soft:.016,shapes:[tube([[0,1.468,.53],[0,1.436,.545]],[.024,.03])]},
  {color:'#d3bb8c',soft:.016,shapes:[stroke('front',[[.058,1.516],[.08,1.525],[.1,1.527],[.125,1.524]],[.004,.0095,.0095,.003]),stroke('front',[[.047,1.523],[.05,1.54],[.054,1.556]],[.008,.01,.004]),stroke('front',[[.056,1.463],[.078,1.4605],[.099,1.469]],[.004,.0062,.004])]},
  {color:C.dark,soft:.012,shapes:[stroke('front',[[0,1.505],[0,1.545],[0,1.6]],[.018,.008,.007]),stroke('front',[[.024,1.527],[.03,1.55],[.042,1.574]],[.003,.006,.003]),stroke('front',[[.058,1.52],[.064,1.543],[.058,1.572]],[.004,.007,.004]),stroke('front',[[.0,1.492],[.02,1.49],[.036,1.481]],[.012,.012,.01]),stroke('front',[[.044,1.48],[.04,1.462],[.036,1.445]],[.007,.006,.003]),
    stroke('side',[[.43,1.449],[.4,1.434],[.37,1.437],[.345,1.44],[.315,1.429],[.283,1.438]],[.003,.0065,.0065,.0065,.0075,.003])]},
  {color:C.dark,soft:.02,shapes:[stroke('side',[[.418,1.504],[.4,1.5065],[.375,1.509],[.345,1.503],[.315,1.483],[.28,1.471],[.242,1.468]],[.006,.008,.0095,.0105,.0105,.0095,.003])]},
  {color:C.ink,soft:.003,shapes:[tube(RIM.map(q=>onBall(q,ER+.004)),RIM.map((_,i)=>i<13?.0058:.0042),M),stroke('front',[[.05,1.479],[.044,1.4735],[.041,1.466]],[.0042,.0034,.001])]},
  {color:C.ink,soft:.0025,shapes:[tube(mouth,mouth.map((_,i)=>i<mouth.length-3?.0046:.0028),M),tube(philtrum,.0034)]},
  {color:C.taupe,soft:.002,shapes:dabs('front',[[.052,1.406],[.064,1.408],[.076,1.407],[.046,1.394],[.058,1.394],[.071,1.394],[.054,1.38],[.066,1.381]],.003)},
  // reflective stripes: on their own paint layer, so they can be hidden or recoloured
  ...[[1,C.lime],[.33,C.silver]].map(([k,color])=>({color,layer:'Reflective stripes',soft:.006,shapes:bands.map(b=>tube(b.p,Array.isArray(b.r)?b.r.map(v=>v*k):b.r*k,b.m))})),
];
const eye=[ball(EC,ER,M)], look=([x,y])=>onBall([x,y]);
const padAt=(d,w,n,r,o)=>ell(hb(d,w,n),r,{...M,blend:.008,...o});
const J=(name,at,parent,bend,m)=>({name,at,...(parent?{parent}:{}),...(bend?{bend}:{}),...(m?M:{})});
const joints=[J('Hips',[0,.79,-.12]),J('Spine',[0,.98,-.125],'Hips',.2),J('Chest',[0,1.2,-.09],'Spine',.2),J('Neck',[0,1.46,.03],'Chest',.16),J('Head',[0,1.515,.19],'Neck',.12),J('Head top',[0,1.66,.36],'Head'),
  J('Ear',EB,'Head',.05,1),J('Ear tip',ET,'Ear',0,1),J('Shoulder',[.285,1.36,-.005],'Chest',.13,1),J('Elbow',[.403,1.015,-.068],'Shoulder',.1,1),J('Wrist',WR,'Elbow',.07,1),
  ...FING.flatMap(f=>[J(f.name,f.k,'Wrist',.024,1),J(f.name+' mid',f.m,f.name,.022,1)]),J('Thumb',TH[1],'Wrist',.03,1),J('Thumb mid',TH[2],'Thumb',.02,1),
  J('Hip',[.15,.7,-.125],'Hips',.16,1),J('Knee',[.226,.41,-.01],'Hip',.11,1),J('Hock',[.18,.212,-.13],'Knee',.08,1),J('Toes',at(.035,0,.045),'Hock',.05,1),J('Toe tip',at(.125,0,.03),'Toes',0,1),
  J('Tail 1',[0,.7,-.272],'Hips',.09),J('Tail 2',[0,.5,-.305],'Tail 1',.12),J('Tail 3',[0,.33,-.368],'Tail 2',.12),J('Tail 4',[0,.252,-.53],'Tail 3',.12),J('Tail tip',[0,.305,-.695],'Tail 4')];
const parts=[
  {name:'Body',color:C.gold,blend:.045,smooth:3,reach:.03,detail:.0078,fine:{detail:.0036,smooth:4,from:[-.12,1.34,.38],to:[.12,1.56,.56]},shapes:skin,paint},
  {name:'Eyes',color:C.iris,detail:.004,shine:.7,joint:'Head',shapes:eye,paint:[{color:'#a5a58f',soft:.006,shapes:[tube(RIM.slice(0,13).map(look),.006,M)]},{color:C.ink,soft:.0015,shapes:[tube([look([.0745,1.5]),look([.0745,1.49])],[.0098,.0094],M)]}]},
  {name:'Eyelids',color:C.ink,detail:.0017,blend:.002,joint:'Head',shapes:[tube([...RIM].map(q=>onBall(q,ER+.0026)),RIM.map((_,i)=>i<13?.0034-.0008*Math.abs(i-6)/6:.0024),M)]},
  {name:'Nose',color:C.pink,detail:.0022,shine:.5,joint:'Head',blend:.01,shapes:[...nose,...nostril],paint:[{color:C.ink,soft:.002,shapes:[cap([.0155,1.4155,.547],[.0195,1.4125,.523],.0056,.0048,M)]}]},
  {name:'Ears',color:C.gold,blend:.006,smooth:3,detail:.0042,shapes:on(['Head','Ear'],ear),paint:[{color:C.dark,soft:.007,shapes:earBack},{color:C.earPink,soft:.005,shapes:earIn}]},
  {name:'Hands',color:C.gold,blend:.02,smooth:3,reach:.012,detail:.0039,shapes:[...on(['Elbow','Wrist'],palm),...fingers.flatMap(({f,shapes})=>on(['Wrist',f.name,f.name+' mid'],shapes)),...on(['Wrist','Thumb','Thumb mid'],thumb)],paint:hand},
  {name:'Feet',color:C.gold,blend:.03,smooth:3,reach:.02,detail:.006,shapes:on(['Knee','Hock','Toes'],[...foot,...toes]),paint:feet},
  {name:'Hand pads',color:C.pad,layerOf:'Hands',thick:.0044,lift:.001,detail:.0036,reach:.01,blend:.004,shapes:[...on('Wrist',[...heelPad,...midPad]),...FING.map(f=>({...tipPad(f.q,f.e,f.r),joint:[f.name,f.name+' mid']})),{...tipPad(TH[2],TH[3],.0165),joint:['Thumb','Thumb mid']}]},
  {name:'Paw pads',color:C.pad,layerOf:'Feet',thick:.0046,lift:.001,detail:.004,reach:.02,blend:.005,shapes:on(['Knee','Hock','Toes'],FP)},
  {name:'Claws',color:C.claw,detail:.0033,shine:.42,blend:.002,shapes:[...handClaws.map(({n,s})=>({...s,joint:n+' mid'})),...on(['Hock','Toes'],footClaws)]},
];
// Saved poses, in Rig > Model poses. The tail turns round the upright axis, to match either drawn side.
const tailTo=s=>({'Tail 2':[0,-14*s,0],'Tail 3':[0,-38*s,0],'Tail 4':[0,-26*s,0]});
const poses=[{name:'Standing',joints:{}},{name:'Tail to his left',joints:tailTo(1)},{name:'Tail to his right',joints:tailTo(-1)}];
save(process.argv[2]||'bobcat.json',{name:'Firefighter bobcat',detail:.0052,joints,parts,poses});
