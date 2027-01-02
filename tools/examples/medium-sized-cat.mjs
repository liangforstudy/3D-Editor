// Medium sized cat, measured from a front / side / back sheet.
//   node tools/examples/medium-sized-cat.mjs out.json [bald] [open]      bald: the body under the fur, with no hair. open: a mouth that opens
// The body is the drawn outline trimmed by the depth of its fur (about .04 down the back, .01
// elsewhere). The hair goes on top as its own parts, so any of it can be hidden or removed.
// Hands and feet come from their own close-up sheets, where 1 px is .00068 (hands) and .00077 (feet).
// The views disagree about which side the tail swings to, so it hangs straight back; its bones swing it.
import {ell,ball,cap,tube,curve,loft,lookup,solid,steps,save} from '../kit.mjs';
import {field,shapeList,build} from '../../js/maths.js'; import {aim} from './aim.mjs';
const BALD=process.argv.includes('bald'), OPEN=process.argv.includes('open');   // open: with a mouth that opens (medium-sized-cat-mouth.mjs)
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
/* ---- hair ---- locks are light feather cards, rooted on the skin and combed along the body.
   Roots are scattered over a rough build of the skin, never closer than `gap`; the scatter is
   seeded, so every run gives the same coat. The coat is mirrored; the mane and tail are not. */
if(!BALD){
  let seed=20261225; const rnd=()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }, spread=k=>(rnd()+rnd()-1)*k;
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), ramp=(v,a,b)=>cl((v-a)/(b-a)), D2R=Math.PI/180;
  const rough=n=>{ const p=parts.find(q=>q.name===n), {fine,...rest}=p, m=build({format:'3d-editor-maths',version:1,name:'rough',detail:.012,joints,parts:[{...rest,detail:n==='Body'?.013:.008}]})[0]; const tris=[]; let A=0;
    for(let i=0;i<m.F.length;i+=3){ const [a,b,c]=[0,1,2].map(k=>m.P.slice(m.F[i+k]*3,m.F[i+k]*3+3)), x=cross(add(b,a,-1),add(c,a,-1)), l=Math.hypot(...x); if(l<1e-12) continue; A+=l; tris.push({a,b,c,n:x.map(v=>v/l),A,col:m.C.slice(m.F[i]*3,m.F[i]*3+3)}); }
    return ()=>{ const v=rnd()*A; let lo=0,hi=tris.length-1; while(lo<hi){ const k=lo+hi>>1; tris[k].A<v?lo=k+1:hi=k; } const t=tris[lo]; let u=rnd(),w=rnd(); if(u+w>1){ u=1-u; w=1-w; } return {p:t.a.map((q,i)=>q+(t.b[i]-q)*u+(t.c[i]-q)*w),n:t.n,col:t.col}; }; };
  // Scatter roots: `style` gives each spot its lock, or nothing where no hair grows.
  const scatter=(pick,tries,style)=>{ const out=[]; for(let i=0;i<tries;i++){ const h=pick(), s=style(h.p,h.n,h.col); if(!s||out.some(o=>dist(o.p,h.p)<Math.min(s.gap,o.gap))) continue; out.push({...h,...s}); } return out; };
  // A lock lies along `flow`, lifted off the skin by `lift` degrees, its flat face to the skin. curl + flicks the tip up, - lays it down.
  const lock=(o,extra)=>{ const {p,n,flow,len,wid,lift,curl=-.05,yaw=17,sway=.42,sink=.0085*Math.min(1,lift/19),ridge=.42}=o; let t=norm(add(flow,n,-dot(flow,n))); const side=cross(n,t), y=spread(yaw)*D2R; t=norm(add(t.map(v=>v*Math.cos(y)),side,Math.sin(y)));
    const L=len*(.86+rnd()*.5), a=(lift+spread(6))*D2R, dir=norm(add(t.map(v=>v*Math.cos(a)),n,Math.sin(a))), Z=norm(add(n,dir,-dot(n,dir))), ref=Math.abs(dir[1])<.9?[0,1,0]:[0,0,1], X0=norm(cross(ref,dir)), Z0=cross(X0,dir);
    const sw=spread(sway), X=add(X0.map(v=>v*dot(Z,Z0)),Z0,-dot(Z,X0)), from=add(add(p,n,-sink),dir,-L*.1), f={from,dir,length:L,width:wid*(.85+rnd()*.3),thick:wid*ridge,twist:Math.atan2(-dot(Z,X0),dot(Z,Z0))/D2R,curl,sway:sw,lock:true,rows:5,sides:4,...extra};
    return {f,mid:u=>add(add(add(from,dir,L*u),Z,curl*L*u*u),X,sw*L*u*u),w:f.width,col:o.col,p}; };
  // Colour single locks: a streak along each one, as the drawing's darker and lighter strokes.
  const streak=(L,k,r=.95,o=M)=>L.map(l=>tube([l.mid(.12),l.mid(.5),l.mid(.95)],[l.w*r,l.w*r*.8,l.w*r*.5],o));

  // Which way the coat lies: down each limb, back from the nose.
  const ELB=[.403,1.015,-.068], KN=[.226,.41,-.01], HK=[.183,.212,-.13], FLOW=[[[0,1.5,.12],[0,1.45,-.02],[0,-.45,-1],.17],[[.05,1.42,-.1],[.05,1.3,-.16],[0,-1,-.45],.15],[[0,1.3,-.03],[0,.9,-.1],[0,-1,-.05],.2],[[0,1.36,.12],[0,1.2,.12],[0,-1,-.1],.12],[[.08,.85,-.12],[.14,.68,-.12],[.12,-1,-.12],.15],
    [[.16,.68,-.12],KN,[.1,-1,-.12],.12],[KN,HK,[-.04,-.8,-.45],.075],[HK,[.234,.05,-.02],[.15,-1,.35],.06],[[.2,1.46,-.02],[.32,1.36,-.02],[.6,-.85,-.15],.12],[[.32,1.34,-.02],ELB,[.14,-1,-.22],.085],[ELB,WR,[0,-.8,.42],.065]];
  const near=(p,a,b)=>{ const d=add(b,a,-1), t=cl(dot(add(p,a,-1),d)/dot(d,d)); return dist(p,add(a,d,t)); };
  const flow=p=>{ let g=[0,0,0]; for(const [a,b,d,R] of FLOW) g=add(g,norm(d),Math.exp(-((near(p,a,b)/R)**2))); const h=ramp(p[2],.14,.26)*ramp(p[1],1.3,1.38); if(h){ const q=norm(add(add(p,[0,1.46,.6],-1),[0,-.09,0])); g=add(norm(g).map(v=>v*(1-h)),q,h); } return norm(g); };
  const solidOf=(name,b)=>field(shapeList(parts.find(p=>p.name===name).shapes,name),b), handF=solidOf('Hands',.02), feetF=solidOf('Feet',.03), bandNear=p=>Math.min(...bands.flatMap(b=>b.p.map(q=>dist(p,q))));
  // Half width of the mane at a spot on the back, by how far down the spine it is.
  const maneW=([x,y,z])=>z>.4?.034:z>.1?lookup([[.1,.098],[.2,.082],[.3,.07],[.4,.048]],z)[0]:lookup([[.76,.016],[1.1,.02],[1.26,.03],[1.36,.062],[1.46,.105],[1.56,.108],[1.62,.1]],y)[0];
  const isBack=(p,n)=>p[2]>.02?n[1]>.3&&p[1]>1.55&&p[2]<.47:(p[1]>1.5?n[1]>.1:n[2]<-.35)&&p[2]<-.0&&(p[1]>1.2||p[2]<-.24);

  const tailGap=p=>Math.min(...TAIL.slice(1).map((q,i)=>near(p,TAIL[i],q)-tailR[i]));
  const coat=scatter(rough('Body'),46000,(p,n,col)=>{ const [x,y,z]=p; if(x<.004||y<.72&&tailGap(p)<.012) return; if(handF(p)<.001||feetF(p)<.0015&&y<.2) return;
    if(isBack(p,n)&&x<maneW(p)*.75) return; if(y<.64&&x<.02&&z>-.2) return; let f=flow(p); const S=(len,lift,gap,wid=gap*.62,curl)=>{ const b=bandNear(p)<.047; if(b&&rnd()<.45) return; return {flow:f,len:b?len*.72:len,lift:b?9:lift,gap:b?.034:gap,wid,curl}; };
    if(y>1.32&&z>.14){ if(dist(p,EB)<.045||z>.372) return; const t=ramp(z,.375,.26), cheek=ramp(x,.1,.15)*ramp(y,1.34,1.39)*ramp(y,1.57,1.5); f=norm(add(f,[1.1,-.45,.1],cheek)); return S(.042+.032*t+.055*cheek*t,10+8*t+15*cheek*t,.0175+.007*t,undefined,.08*cheek); }        // head: short by the face, long in the ruff
    if(z>.02&&n[2]>.25&&x<.2&&y>.62) return y>1.17?S(.088,15,.028):S(.062,10,.028);                                    // chest, belly
    const arm=Math.min(near(p,[.32,1.34,-.02],ELB),near(p,ELB,WR)); if(x>.25&&y>.72&&arm<.13){ if(dist(p,[.403,1.0,-.12])<.06) return S(.1,30,.027); return y>1.2?S(.092,21,.029):y>.88?S(.08,19,.027):S(.062,16,.0235); }
    if(y>1.3) return S(.095,20,.029); if(y>.84) return S(.085,16,.03); if(y>.5) return z<-.12?S(.098,22,.029):S(.08,15,.029); return z<-.09?S(.078,24,.0245):S(.064,16,.0245); }).map(o=>lock(o));
  // Wrists and ankles: the coat runs on over the join and breaks up on the hands and feet.
  const cuffs=[...scatter(rough('Hands'),9000,(p,n)=>{ const d=dot(add(p,WR,-1),HD), b=dot(n,back); if(p[0]<0||d>.052||d<-.075||(b<-.2&&d>-.005)) return; return {flow:add(HD,HW,dot(add(p,WR,-1),HW)*2),len:.052,lift:15,gap:.0195,wid:.012,j:['Elbow','Wrist']}; }),
    ...scatter(rough('Feet'),9000,(p,n)=>{ if(p[0]<0||p[1]>.235||p[1]<.105||n[1]<-.3) return; return {flow:[.12,-1,n[2]>0?.35:-.05],len:.048,lift:15,gap:.0205,wid:.0125,j:['Knee','Hock','Toes']}; })].map(o=>lock(o,{joint:o.j}));
  const chin=[-3,-2,-1,0,1,2,3].flatMap(i=>[0,1].map(k=>({p:[i*.0105+.002,1.327+Math.abs(i)*.0028-k*.002,.482-k*.022-Math.abs(i)*.004],n:norm([i*.12,-.5,.7-k*.6]),flow:[i*.03,-1,-.25],len:.031-Math.abs(i)*.003,lift:16,wid:.0085,sink:.004,col:[.8,.7,.5]}))).map(o=>lock(o,{joint:'Head'}));

  const mane=scatter(rough('Body'),60000,(p,n)=>{ const [x,y,z]=p; if(!isBack(p,n)||Math.abs(x)>maneW(p)||y<.8) return; const head=ramp(z,.08,.26), low=ramp(y,1.4,1.16)*(z<0?1:0), out=x/.09; if(z>.435) return;
    const len=.155+.002*head-.045*low, lift=13+7*head; return {flow:add([out*(.5+.3*head),-.05,-.2],flow(p)),len,lift,gap:.0205-.002*low,wid:.0235-.007*low,curl:.05+.17*rnd(),yaw:26,sway:.5,sink:.0095,ridge:.3}; }).map(o=>lock(o,{rows:7,sides:6}));
  // Placed by hand: the tall tufts of the crest, and the forelock that flops forward over his right eye.
  const topY=z=>S.hit('top',0,z)?.p?.[1]??1.66, tuft=(x,z,dir,len,wid,curl)=>{ const p=[x,topY(z)-.012-Math.abs(x)*.12,z], d=norm(dir); return lock({p,n:norm([x*2,1,.1]),flow:d,len,wid,lift:Math.asin(cl(d[1],-1,1))/D2R,curl,yaw:4,sway:.5,col:[0,0,0]},{rows:8,sides:6}); };
  const crest=[tuft(-.012,.32,[-.22,1,-.75],.125,.027,.16),tuft(.022,.35,[.1,1,-.95],.13,.024,.18),tuft(-.03,.385,[-.45,1,-.6],.14,.021,.2),tuft(.04,.38,[.45,1,-.8],.125,.02,.2),tuft(.004,.41,[-.15,1,-.35],.14,.021,.2),tuft(-.05,.27,[-.6,1,-1.1],.13,.021,.2),tuft(.055,.26,[.6,1,-1.1],.125,.021,.2),tuft(.01,.21,[.05,1,-1.3],.125,.024,.18)];
  // `face` is the way its flat side looks, `fall` the way it bends over.
  const fore=(x,z,dir,face,fall,length,width,bend)=>{ const p=[x,topY(z)-.014,z], d=norm(dir), Z=norm(add(face,d,-dot(face,d))), ref=[0,1,0], X0=norm(cross(ref,d)), Z0=cross(X0,d), X=add(X0.map(v=>v*dot(Z,Z0)),Z0,-dot(Z,X0)), sw=bend*Math.sign(dot(X,fall));
    return {f:{from:p,dir:d,length,width,thick:width*.25,twist:Math.atan2(-dot(Z,X0),dot(Z,Z0))/D2R,curl:.12,sway:sw,lock:true,rows:9,sides:6},mid:u=>add(add(add(p,d,length*u),Z,.12*length*u*u),X,sw*length*u*u),w:width,col:[0,0,0],p}; };
  crest.push(fore(-.002,.435,[-.75,.62,.62],[-.1,.45,1],[-.2,-1,.2],.15,.021,1.15),fore(.012,.428,[-.45,.9,.55],[-.1,.4,1],[-.6,-1,.2],.16,.019,.9),fore(-.024,.425,[-.95,.5,.45],[-.2,.5,1],[0,-1,.2],.12,.017,.95),fore(.03,.42,[.5,.95,.1],[.2,.3,1],[1,-.6,0],.12,.018,.3),fore(-.03,.415,[-.6,1,.05],[-.2,.3,1],[-1,-.6,0],.13,.018,.3));
  const allMane=[...mane,...crest];

  const tailT=p=>{ let b=0,m=9; TAIL.forEach((q,i)=>{ const d=dist(p,q); if(d<m){ m=d; b=i; } }); return b; }, TN=TAIL.length-1;
  const fluff=scatter(rough('Body'),60000,(p,n)=>{ const i=tailT(p), t=i/TN; if(t<.13||near(p,TAIL[Math.max(0,i-1)],TAIL[Math.min(TN,i+1)])>tailR[i]+.012) return; const a=add(TAIL[Math.min(TN,i+1)],TAIL[Math.max(0,i-1)],-1), end=ramp(t,.85,1);
    return {flow:a,len:.088+.022*ramp(t,.2,.6)-.015*end,lift:19+8*ramp(t,.2,.6)-9*end,gap:.0215,wid:.0205,curl:.02+.12*rnd(),yaw:20,sway:.45,t}; });
  const fluffL=fluff.map(o=>Object.assign(lock(o),{t:o.t})), ring=(t,at)=>at.some(([c,h])=>Math.abs(t-c)<h);

  // Ears: black tips, and cream hair fanning out from the inside edge.
  const inEar=(u,w,k=0)=>{ const [W,d]=lookup(EAR,u); return add(add(add(EB,EU,u*EL),EW,w*W),EF,FR*(-d*(1-w*w)*.95+.006+k)); }, lk=(from,dir,length,width,curl,nn,extra)=>{ const d=norm(dir), Z=norm(add(nn,d,-dot(nn,d))), ref=Math.abs(d[1])<.9?[0,1,0]:[0,0,1], X0=norm(cross(ref,d)), Z0=cross(X0,d); return {from,dir:d,length,width,thick:width*.2,twist:Math.atan2(-dot(Z,X0),dot(Z,Z0))/D2R,curl,lock:true,rows:7,sides:4,mirror:true,joint:'Ear',...extra}; }, front=EF.map(v=>v*FR);
  const earTips=[[0,0,.066,-.1],[.42,.05,.05,.2],[-.4,-.05,.052,-.2],[.12,-.35,.05,.1],[-.12,.3,.05,0]].map(([w,f,L,sw])=>lk(add(add(ET,EU,-.036),front,-.004),add(add(EU,EW,w*.7),front,f),L+.006,.0095,.1,front,{sway:sw}));
  const earFluff=[[.0,-.55,.115,-.12,.5,.009],[.02,-.7,.13,.06,.62,.0105],[.045,-.78,.138,.22,.7,.0115],[.07,-.8,.12,.34,.74,.010],[.09,-.84,.128,.55,.66,.0115],[.12,-.85,.105,.75,.6,.010],[.15,-.88,.112,1.1,.5,.0105],[.19,-.88,.09,1.6,.4,.009],[.23,-.9,.092,2.4,.3,.009],[.03,-.5,.08,.3,.6,.009],[.07,-.6,.08,.9,.5,.009],[.0,-.35,.07,.05,.5,.008]].map(([u,w,L,a,sw,W],i)=>lk(inEar(u,w,-.004),add(add(EW,EU,a),front,.34+.05*(i%3)),L,W,-.14,front,{sway:-sw}));

  const wh=[[.05,1.408,[1,.02,.1],.2],[.062,1.409,[1,.14,-.1],.185],[.074,1.407,[1,-.1,-.25],.2],[.047,1.395,[.95,-.32,.25],.205],[.059,1.394,[1,-.42,-.05],.2],[.071,1.394,[1,-.24,-.3],.19],[.052,1.381,[.75,-.75,.25],.17],[.065,1.382,[.85,-.62,-.1],.175]], whisker=(p,dir,length,curl,w=.00125)=>({from:p,dir:norm(dir),length,width:w,thick:w,curl,rows:9,sides:3,mirror:true});
  const whiskers=[...wh.map(([x,y,d,L])=>whisker(add(S.hit('front',x,y).p,[0,0,-.002]),d,L,-.1)),...[[.07,1.535,[.35,.8,.55],.1],[.084,1.533,[.6,.7,.5],.11],[.096,1.531,[.8,.55,.4],.095]].map(([x,y,d,L])=>whisker(add(S.hit('front',x,y).p,[0,0,-.002]),d,L,.1,.0011))];

  // Twigs caught in the tail, read off the side view: [z, y] points, a sideways lean, then forks.
  const TW=[[[[-.345,.47],[-.41,.462]],.03,[[-.437,.479],[-.462,.453]],'Tail 2'],[[[-.548,.31],[-.58,.408]],.02,[[-.583,.449],[-.627,.445]],'Tail 4'],[[[-.49,.3],[-.505,.36],[-.522,.408]],-.03,[],'Tail 3'],[[[-.593,.3],[-.625,.355],[-.655,.4]],-.025,[[-.645,.345]],'Tail 4'],[[[-.31,.32],[-.286,.2375]],.02,[[-.277,.206],[-.303,.183]],'Tail 3'],[[[-.47,.23],[-.548,.149]],-.035,[[-.58,.1365],[-.57,.108]],'Tail 3'],[[[-.573,.21],[-.653,.178]],.035,[],'Tail 4']];
  const twigs=TW.flatMap(([P,x,F,joint],i)=>{ const at3=([z,y],k)=>[x*(.4+.6*k)+.012*Math.sin(i*2+k*3),y,z], A=P.map((q,k)=>at3(q,k)), e=A[A.length-1]; return [{...tube(A,A.map((_,k)=>.0068-.0022*k/(A.length-1)),{blend:.003}),joint},...F.map((q,k)=>({...cap(e,add(at3(q,1.5),[k?.014:-.01,0,0]),.0046,.003,{blend:.003}),joint}))]; });

  const pickSome=(L,k,test)=>L.filter(l=>test(l)&&rnd()<k), gold=l=>l.col[0]>.3&&l.col[2]<.09, pale=l=>l.col[2]>=.13, both=[...coat,...cuffs];
  const wide=b=>({...b,r:Array.isArray(b.r)?b.r.map(v=>Math.hypot(v,.006)):Math.hypot(b.r,.006)});
  const raised=p=>[C.belly,C.cream,C.grey].includes(p.color)&&p.soft>=.045?{...p,shapes:p.shapes.map(q=>q.type==='ellipsoid'?{...q,size:q.size.map((v,i)=>v+(i===2?.03:.008))}:q)}:p;
  const chinPaint={color:C.cream,soft:.008,shapes:[ell([0,1.32,.465],[.05,.035,.05])]};
  const furPaint=[...paint.filter(p=>!p.layer).map(raised),{color:'#b98630',soft:.01,shapes:streak(pickSome(both,.16,gold))},{color:'#d9a740',soft:.01,shapes:streak(pickSome(both,.14,gold))},{color:'#b0966a',soft:.008,shapes:streak(pickSome(both,.2,pale))},chinPaint,
    ...[[1,C.lime],[.33,C.silver]].map(([k,color])=>({color,layer:'Reflective stripes',soft:.006,shapes:bands.map(wide).map(b=>tube(b.p,Array.isArray(b.r)?b.r.map(v=>v*k):b.r*k+(k<1?.004:0),b.m))}))];
  // hand[0] and the leg paint fade gold into the dark paws, so the cuffs match both.
  Object.assign(parts.find(p=>p.name==='Ears'),{color:C.dark}); for(const [n,d] of [['Claws',.0039],['Eyes',.0046],['Hand pads',.0041],['Paw pads',.0046]]) parts.find(p=>p.name===n).detail=d;
  Object.assign(parts[0],{detail:.0105,fine:{...parts[0].fine,detail:.0041}});
  parts.push({name:'Fur',color:C.gold,attach:'Body',feathers:[...coat,...cuffs].map(l=>({...l.f,mirror:true})).concat(chin.map(l=>l.f)),paint:furPaint},
    {name:'Mane',color:'#473b32',attach:'Body',feathers:allMane.map(l=>l.f),paint:[{color:'#2e251f',soft:.005,shapes:streak(pickSome(allMane,.3,()=>true),0,.95,{})},{color:'#6d5a48',soft:.005,shapes:streak(pickSome(allMane,.22,()=>true),0,.9,{})}]},
    {name:'Tail fur',color:C.dark,attach:'Body',feathers:fluffL.map(l=>l.f),paint:[{color:C.gold,soft:.012,shapes:streak(fluffL.filter(l=>l.t<.2),0,1.2,{})},{color:'#7b5f3c',soft:.008,shapes:streak(fluffL.filter(l=>ring(l.t,[[.29,.035]])),0,1.1,{})},{color:'#ab987e',soft:.006,shapes:streak(fluffL.filter(l=>ring(l.t,[[.42,.03],[.59,.032],[.76,.03]])),0,1.1,{})},{color:'#2c231d',soft:.005,shapes:streak(pickSome(fluffL,.35,l=>!ring(l.t,[[.29,.05],[.43,.06],[.6,.06],[.77,.055]])),0,.9,{})}]},
    {name:'Ear tufts',color:'#d8c6a8',joint:'Ear',feathers:[...earTips,...earFluff],paint:[{color:'#a08a70',soft:.03,shapes:[ball(inEar(.05,-.7),.035,M)]},{color:'#2f2620',soft:.012,shapes:[cap(add(ET,EU,-.03),add(ET,EU,.05),.036,.06,M)]}]},
    {name:'Twigs',color:'#5a4436',detail:.005,blend:.003,smooth:2,shapes:twigs});
  // First in the list, so they are what is selected when he opens. Sculpt dims every other object,
  // and with the body or the fur selected, bright and dim patches show through each other.
  parts.unshift({name:'Whiskers',color:'#efe7d6',joint:'Head',feathers:whiskers});
  console.log('locks:',parts.filter(p=>p.feathers).map(p=>p.name+' '+p.feathers.reduce((n,f)=>n+(f.mirror?2:1),0)).join(', '));
}
// Saved poses, in Rig > Model poses. The tail turns round the upright axis, to match either drawn side.
const tailTo=s=>({'Tail 2':[0,-14*s,0],'Tail 3':[0,-38*s,0],'Tail 4':[0,-26*s,0]});
const poses=[{name:'Standing',joints:{}},{name:'Tail to his left',joints:tailTo(1)},{name:'Tail to his right',joints:tailTo(-1)}];
// Out of his hunch: arms hanging, and straight out to the sides. Like the Thin cat's.
{ const both=joints.flatMap(j=>j.mirror?[[' L',1],[' R',-1]].map(([q,k])=>({name:j.name+q,at:[j.at[0]*k,j.at[1],j.at[2]],parent:joints.find(p=>p.name===j.parent).mirror?j.parent+q:j.parent})):[j]);
  const straight=arms=>aim(both,{Spine:{to:[0,1,.02]},Chest:{to:[0,1,.1]},Neck:{to:[0,1,.55]},Head:{turn:[0,0,0]},...Object.fromEntries([[' L',1],[' R',-1]].flatMap(([q,k])=>arms(k).map(([n,v])=>[n+q,v])))}).joints;
  poses.splice(1,0,{name:'Standing straight',joints:straight(()=>[['Shoulder',{turn:[0,0,0]}]])},{name:'Straight T-pose',joints:straight(k=>AR.map(n=>[n,{to:[k,0,0]}]))}); }
/* ---- how he bends ---- written after the hair, so the coat stays the one he had */
{ const body=parts.find(p=>p.name==='Body'), cuff=body.shapes.find(q=>q.type==='tube'&&q.blend===.035&&q.points.length>12);
  // Armpits and shoulders: the change from chest to arm is spread over the skin, in place of a few centimetres.
  body.softenNear={times:BALD?120:66,soft:.08,within:[ell([.255,1.27,-.005],[.13,.2,.16],M)]};
  // Wrists: the arm runs on into the hand and thins out under its skin. It used to end on top of it, as a sleeve.
  const P=[[.402,.815,.0895,.0505],[.399,.79,.106,.0478],[.3975,.77,.118,.0449],[...WR,.041],[...hb(.03,0),.031]]; cuff.points.splice(-4,4); cuff.r.splice(-4,4); cuff.points.push(...P.map(p=>p.slice(0,3).map(v=>+v.toFixed(4)))); cuff.r.push(...P.map(p=>p[3]));
  joints.find(j=>j.name==='Wrist').bend=.11;
  // a handle at the end of every finger, as on the Thin cat
  for(const [n,e] of [...FING.map(f=>[f.name,f.e]),['Thumb',TH[3]]]) joints.splice(joints.findIndex(j=>j.name===n+' mid')+1,0,J(n+' tip',e.map(v=>+v.toFixed(4)),n+' mid',0,1)); }
const recipe={name:'Medium sized cat'+(BALD?', bald':''),detail:.0052,joints,parts,poses};
if(OPEN){ const m=(await import('./medium-sized-cat-mouth.mjs')).openMouth(recipe,{C,on,neck,head,mouth}); (await import('./medium-sized-cat-face.mjs')).rigFace(recipe,{S,RIM,EC,ER,EN,...m}); }
save(process.argv[2]||'medium-sized-cat.json',recipe);
