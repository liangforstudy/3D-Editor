// The deer: a purple fawn with a spotted saddle, from the user's turnaround sheets (2026-12-30).
//   node tools/examples/deer.mjs out.json          bald, no hair at all
//   node tools/examples/deer.mjs out.json --hair   the same deer with the fringe and mane on top (deer-hair.mjs)
// Intended behaviour:
//  - the bald deer is finished by itself. Hair is only ever added as parts and joints of its own, so it can be taken off, restyled or simulated
//  - the sheets draw his back in two ways: tail up (side views) and tail down (back views), and with his head up or down. It is one deer; those are poses
//  - his mouth is modelled shut, with a real slit in the skin. The Jaw joint opens it
//  - eyelids are half balls that roll round the eye. He is half-lidded at rest, as drawn
// Units: 360 px of the main sheet = 1. y up, hooves on 0, he faces +z. L is his own left (+x).
// The coat was traced off the side view by machine: deer.marks.json holds discs [z, y, r] per colour, and spots as ellipses.
import fs from 'fs'; import {ell,ball,cap,tube,curve,loft,solid,save} from '../kit.mjs'; import {field,shapeList} from '../../js/maths.js';
const [,,OUT='deer.json',...FLAGS]=process.argv, HAIR=FLAGS.includes('--hair');
const MARKS=JSON.parse(fs.readFileSync(new URL('./deer.marks.json',import.meta.url)));
const M={mirror:true}, rad=Math.PI/180, r4=x=>+x.toFixed(4), P4=p=>p.map(r4), add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), norm=v=>{ const l=Math.hypot(...v); return v.map(x=>x/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const on=(joint,L,o={})=>L.map(s=>s.cut?s:{...s,joint,...o});
export const C={purple:'#53305f',deep:'#3e2350',lilac:'#75518a',ink:'#120a18',salmon:'#fb8d88',wine:'#b54d70',spot:'#f1efe8',blush:'#fcc3b4',mint:'#a7f3e5',teal:'#6fb7b2',ear:'#dffcf7',earShade:'#a6c8ca',iris:'#74c9bd',irisDark:'#36797c',white:'#fbfcfb',mouth:'#6d2b3f',tongue:'#ee8178'};

/* ---- body ---- z, bottom, top, half width */
const T=[[-.3,.55,.87,.142],[-.25,.555,.9,.168],[-.2,.572,.916,.176],[-.15,.588,.921,.175],[-.1,.594,.917,.171],[-.05,.583,.907,.169],[0,.568,.9,.169],[.05,.557,.9,.171],[.1,.552,.905,.172],[.15,.554,.908,.171],[.2,.566,.9,.166],[.25,.588,.876,.155],[.295,.625,.845,.134]];
const torso=loft(T.map(([z,b,t,x])=>({c:[0,(b+t)/2,z],h:[x,(t-b)/2]})),{axis:'z',thick:.085,blend:.055});
const N=[[.84,.05,.364,.135],[.88,.1,.357,.118],[.92,.128,.347,.104],[.96,.144,.338,.095],[1.0,.15,.33,.091],[1.04,.149,.326,.09],[1.08,.142,.322,.092],[1.12,.132,.312,.097],[1.16,.122,.3,.1]];
const neck=loft(N.map(([y,b,f,x])=>({c:[0,y,(b+f)/2],h:[x,(f-b)/2]})),{thick:.07,blend:.045});
const F=[[.6,.1,.19,.056,.072],[.55,.096,.166,.055,.065],[.5,.091,.164,.051,.056],[.45,.082,.168,.044,.046],[.405,.074,.17,.0375,.04],[.365,.07,.172,.0385,.0425],[.325,.069,.171,.032,.037],[.28,.069,.173,.029,.0325],[.235,.07,.175,.0285,.0295],[.19,.072,.178,.029,.03],[.15,.075,.18,.032,.034],[.112,.08,.184,.0355,.0385],[.075,.086,.193,.0385,.0405]];
const H=[[.6,.135,-.205,.066,.1],[.55,.132,-.22,.061,.092],[.505,.125,-.245,.055,.08],[.465,.116,-.291,.046,.071],[.425,.111,-.318,.0405,.055],[.385,.11,-.329,.0365,.0445],[.34,.111,-.335,.034,.038],[.29,.114,-.338,.032,.0345],[.24,.118,-.339,.031,.0335],[.195,.123,-.338,.032,.0345],[.15,.13,-.335,.035,.0385],[.112,.137,-.329,.0365,.0405],[.075,.143,-.319,.039,.041]];
const leg=T=>loft(curve(T,2).map(([y,x,z,a,b])=>({c:[x,y,z],h:[a,b]})),{thick:.042,blend:.034,mirror:true});
const tuft=(a,b,r,o={})=>cap(a,b,r,.0022,{blend:.014,...o});

/* ---- head ---- */
const EYE=[.093,1.226,.305], ER=.0555, S5=(z,y,x=.11)=>[[-x,y,z],[x,y,z]];
// The mouth: z, y down the side view. The slit follows it right across the muzzle, so the lips are real and the gap is the drawn line.
export const MOUTH=curve([[.56,1.0855],[.51,1.0855],[.475,1.083],[.445,1.0845],[.42,1.093],[.397,1.1065],[.376,1.115]].map(([z,y])=>[0,y,z]),6);
const slit=MOUTH.map((p,i)=>cap([-.12,p[1],p[2]],[.12,p[1],p[2]],p[2]>.45?.004:Math.max(.0018,.0036*Math.min(1,(MOUTH.length-1-i)/6+.25)),undefined,{cut:true,blend:.002}));
const cavity=[ell([0,1.0855,.432],[.034,.0135,.046],{cut:true,blend:.004})];
// Which side of the mouth line skin is on decides its bone, not which lump of muzzle is nearest: shut lips are only a hair apart.
const strip=s=>MOUTH.slice(1).map((p,i)=>{ const q=MOUTH[i], z=(p[2]+q[2])/2, y=(p[1]+q[1])/2; return {type:'box',at:P4([0,y+s*.1,z]),size:P4([.2,.1,Math.abs(q[2]-p[2])/2+.0002])}; }), BELOW={except:strip(-1)}, ABOVE={except:strip(1)};

const head=[...on('Head',[ell([0,1.247,.232],[.134,.118,.122]),ell([.072,1.175,.215],[.083,.083,.092],M),ell([0,1.25,.325],[.098,.076,.095]),ell([.052,1.12,.285],[.056,.047,.085],M)],{blend:.045,...BELOW}),
  ...on('Head',[cap([0,1.193,.4],[0,1.138,.49],.047,.038),cap([.032,1.14,.365],[.023,1.1235,.478],.05,.0365,M),cap([0,1.121,.43],[0,1.1205,.474],.0285,.0275)],{blend:.035,...BELOW}),
  ...on(['Head','Jaw'],[tube([[.032,1.093,.315],[.0285,1.0705,.43],[.022,1.0655,.459],[.0115,1.065,.479]],[.036,.0235,.0205,.0195],M),cap([0,1.0645,.45],[0,1.065,.4845],.0195,.0195)],{blend:.018,...ABOVE}),
  ...on('Head',[tuft([.13,1.185,.205],[.179,1.149,.172],.024,M),tuft([.12,1.15,.205],[.163,1.111,.176],.024,M)],{blend:.012})];

/* ---- ears ---- a cupped leaf made of thin ribs. ear(t,s): t from root to tip, s from -1 to 1 across; off moves it along the way it opens */
const EAR=curve([[.108,1.303,.195],[.172,1.325,.155],[.236,1.37,.1],[.29,1.43,.04],[.324,1.488,-.012]],8), EW=[...Array(33)].map((_,i)=>{ const t=i/32, u=Math.max(0,(t-.5)/.5); return .085*(.4+.6*Math.sin(Math.PI/2*Math.min(1,t/.48)))*Math.pow(Math.max(0,1-u**2.1),.8); }), OPEN=norm([.28,-.16,.92]);
export function ear(t,s,off=0,k=1){ const u=t*(EAR.length-1), i=Math.min(EAR.length-2,Math.floor(u)), f=u-i, c=EAR[i].map((v,a)=>v+(EAR[i+1][a]-v)*f), w=(EW[i]+(EW[i+1]-EW[i])*f)*k, a=norm(add(EAR[i+1],EAR[i],-1)), n=norm(add(OPEN,a,-dot(OPEN,a))), W=cross(n,a), deep=.66-.4*t; return P4(c.map((v,q)=>v+W[q]*w*s+n[q]*(w*deep*(s*s-.35)+off))); }
const ribs=(n,m,t0,t1,off,k,r)=>[...Array(n)].map((_,i)=>{ const t=t0+(t1-t0)*i/(n-1); return tube([...Array(m)].map((_,j)=>ear(t,j/(m-1)*2-1,off,k)),r,M); });
const ears=on(['Ear','Ear mid'],ribs(38,11,.02,.985,0,1,.0076),{blend:.012});

const shapes=[...on(['Hips','Spine','Chest'],torso),...on(['Hips','Hip'],[ell([.112,.7,-.262],[.095,.14,.103],{...M,blend:.05}),ell([.125,.61,-.215],[.07,.1,.095],{...M,blend:.06})]),...on(['Chest','Shoulder'],[ell([.098,.725,.2],[.077,.125,.09],{...M,blend:.055})]),
  ...on(['Chest','Neck','Neck 2','Head'],neck,BELOW),...on(['Shoulder','Elbow','Knee','Fetlock'],leg(F)),...on(['Hip','Stifle','Hock','Hind fetlock'],leg(H)),
  ...on('Chest',[tuft([0,.815,.32],[0,.737,.39],.05),tuft([0,.745,.315],[0,.67,.364],.046)],{blend:.035}),
  ...on('Fetlock',[tuft([.08,.14,.156],[.083,.083,.137],.017,M)]),...on('Hind fetlock',[tuft([.133,.145,-.36],[.139,.087,-.382],.018,M)]),
  ...head,...ears,...slit,...cavity];

/* ---- hooves ---- two toes each, turned out a little; small dew claws above the heel, as on the hoof sheet */
const turnOut=(x,z,deg)=>([u,y,v])=>{ const a=deg*rad; return P4([x+u*Math.cos(a)+v*Math.sin(a),y,z-u*Math.sin(a)+v*Math.cos(a)]); };
const hoof=(x,z,deg)=>{ const at=turnOut(x,z,deg), L=[]; for(const s of [-1,1]) L.push(tube([[s*.0165,.047,.0],[s*.0205,.033,.012],[s*.02,.02,.034],[s*.0135,.0095,.06]].map(at),[.024,.0265,.0195,.0095],{...M,blend:.0035}));
  for(const s of [-1,1]) L.push(cap(at([s*.0165,.0165,-.022]),at([s*.018,.021,.01]),.0185,.0245,{...M,blend:.012})); for(const s of [-1,1]) L.push(tube([[s*.02,.13,-.034],[s*.0235,.112,-.05],[s*.0235,.09,-.058]].map(at),[.0105,.0115,.004],{...M,blend:.002})); return L; };
const hooves={name:'Hooves',color:C.mint,shine:.55,detail:.0048,blend:.004,smooth:3,shapes:[...on('Fetlock',hoof(.089,.197,17)),...on('Hind fetlock',hoof(.146,-.316,17)),{type:'box',at:[0,-.05,0],size:[.6,.05,.6],cut:true,blend:.002}],paint:[]};
{ const G=[turnOut(.089,.197,17),turnOut(.146,-.316,17)]; hooves.paint.push({color:C.teal,soft:.012,shapes:G.flatMap(g=>[tube([[0,.075,.0],[0,.045,.03],[0,.01,.058]].map(g),.0065,M),cap(g([0,-.004,-.04]),g([0,-.004,.05]),.05,.05,{...M})].map((s,i)=>i?{type:'box',at:[...g([0,0,0]).slice(0,1),-.004,g([0,0,0])[2]],size:[.07,.006,.08],mirror:true}:s))},{color:'#d9fff7',soft:.008,shapes:G.flatMap(g=>[-1,1].map(s=>tube([[s*.025,.052,.024],[s*.0215,.034,.043]].map(g),.0045,M)))}); }

/* ---- tail ---- a part of its own, turning on a ball inside the rump, so it can swing from up to right down without creasing.
   Its top side is pink and wine red, the underside is purple: up, you see purple from behind; down, you see the pink. */
const TL=[[0,.862,-.312],[0,.905,-.352],[0,.96,-.383],[0,1.015,-.393],[0,1.052,-.387],[0,1.08,-.374]], TJ=['Tail','Tail 2'];
const tailCore=curve(TL,4), tr=curve([.04,.046,.044,.033,.02,.004].map(r=>[r,0,0]),4).map(p=>p[0]);
const tail={name:'Tail',color:C.purple,detail:.0045,blend:.018,smooth:4,shine:.2,reach:.05,shapes:on(TJ,[tube(tailCore,tr),tube(tailCore.map((p,i)=>[.037*Math.sin(Math.PI*Math.min(1,.12+i/tailCore.length*.95)),p[1],p[2]]),tr.map(r=>r*.84),M),tube([[0,.865,-.35],[0,.9,-.395],[0,.95,-.415],[0,1.0,-.412],[0,1.035,-.4]],[.035,.046,.044,.032,.012]),tube([[.022,.87,-.35],[.026,.905,-.388],[.022,.955,-.405]],[.03,.038,.03],M),
  ...[[[0,.94,-.41],[0,1.03,-.442],.034],[[0,.875,-.4],[0,.968,-.468],.04],[[0,.845,-.36],[0,.893,-.462],.038],[[.026,.92,-.4],[.036,1.005,-.43],.028,1],[[.028,.865,-.38],[.044,.943,-.438],.032,1],[[.022,.84,-.35],[.036,.872,-.432],.03,1],[[.04,.9,-.375],[.094,.985,-.384],.034,1],[[.028,.965,-.388],[.066,1.043,-.384],.03,1],[[.034,.875,-.35],[.082,.928,-.362],.03,1]].map(([a,b,r,m])=>cap(a,b,r,.0025,{...(m?M:{}),blend:.012}))]),
  paint:[{color:C.salmon,soft:.003,shapes:tailCore.slice(0,-1).flatMap((p,i)=>i%2?[]:[ell([0,p[1]-.0,p[2]+.052],[.105,.032,.058])]).concat([ell([0,1.055,-.355],[.05,.045,.034])])},
    {color:C.blush,soft:.008,shapes:[cap([.074,.94,-.35],[.098,.99,-.36],.015,.022,M),cap([.052,1.0,-.36],[.07,1.05,-.36],.014,.022,M),cap([0,1.05,-.352],[0,1.085,-.352],.014,.03),cap([.066,.9,-.33],[.086,.932,-.34],.013,.02,M)]},
    {color:C.wine,soft:.004,shapes:[tube([[0,.86,-.27],[0,.905,-.305],[0,.96,-.335],[0,1.005,-.35],[0,1.035,-.355]],[.052,.05,.042,.027,.004]),tube([[.03,.9,-.305],[.042,.945,-.328],[.036,.975,-.345]],[.02,.012,.003],M)]},
    {color:C.spot,soft:.002,shapes:[ell([.038,.908,-.312],[.013,.016,.018],M),ell([.042,.95,-.335],[.01,.014,.018],M),ell([.034,.986,-.348],[.008,.012,.018],M)]}]};

/* ---- the coat ---- */
const body={name:'Body',color:C.purple,shine:.2,detail:.0068,blend:.04,smooth:4,reach:.05,soften:4,fadeBones:true,
  // The skin where the legs and neck join shares its bones widely, so it neither tears at the groin nor creases at the rump (checked with tools/skincheck.mjs)
  softenNear:{times:420,soft:.1,within:[ell([.11,.68,-.22],[.15,.2,.19],M),ell([.09,.67,.19],[.13,.17,.16],M),ell([0,.98,.23],[.14,.19,.15])]},shapes}, S=solid({Body:body}), field_=S.parts.Body;
const across=L=>L.map(([z,y,r])=>cap([-.3,y,z],[.3,y,z],r+.0012)), surf=(view,L,r,o)=>tube(S.on(view,L,{part:'Body'}),r,o);
const spots=S.place({side:MARKS.spots.filter(m=>m.at[0]<.16).map(m=>({...m,at:m.at})),back:[[.052,1.03,.0085,.013],[.058,.972,.0095,.0145],[.052,.921,.01,.014]].map(([x,y,b,a])=>({at:[x,y],a,b,dir:[.15,.98],keep:true}))},{minFacing:.2}).paint.Body;
const top=[[.036,.05,.011],[.05,-.012,.0085],[.034,-.085,.012],[.046,-.16,.0135],[.032,-.235,.0095]].map(([x,z,r])=>S.hit('top',x,z,'Body')).map((h,i)=>ball(h.p,[.0135,.009,.0125,.0155,.011][i],M));
for(const x of S.place({back:[[.052,1.03,.0085,.013],[.058,.972,.0095,.0145],[.052,.921,.01,.014]].map(([x,y,b,a])=>({at:[-x,y],a,b,dir:[-.15,.98],keep:true}))},{}).paint.Body) spots.push(x);
const saddle=[...across(MARKS.all),tube([[0,1.13,.12],[0,1.08,.135],[0,1.02,.142],[0,.96,.135],[0,.92,.115]],[.05,.055,.062,.07,.07]),tube([[.03,1.04,.15],[.035,.97,.15],[.05,.93,.12],[.06,.9,.08]],[.045,.05,.055,.055],M),surf('back',[[.03,.872],[.066,.832],[.102,.782],[.138,.728],[.163,.684]],[.02,.022,.024,.022,.02],M),surf('back',[[.168,.7],[.185,.675],[.19,.65]],[.028,.022,.012],M)];
const dark=[surf('back',[[.055,.888],[.098,.85],[.14,.795],[.174,.735]],[.016,.021,.022,.016],M),...across(MARKS.dark),surf('back',[[0,1.13],[0,1.06],[0,1.0],[0,.95],[0,.925]],[.022,.026,.03,.034,.038]),tube([[0,.935,.135],[0,.918,.11],[0,.905,.07],[0,.9,.03]],[.04,.05,.055,.06]),tube([[0,.9,.05],[0,.9,-.05],[0,.92,-.15],[0,.9,-.25],[0,.868,-.305]],[.05,.05,.05,.045,.032])];
const eyeRing=r=>[ball(EYE,r,M)];
body.paint=[{color:C.salmon,soft:.0022,shapes:saddle},{color:C.wine,soft:.0022,shapes:dark},{color:C.spot,soft:.0022,shapes:[...spots,...top]},
  {color:C.lilac,soft:.004,shapes:[...eyeRing(.079),{type:'box',at:[0,1.1,.3],size:[.3,.108,.3],cut:true,blend:.02}]},
  {color:C.lilac,soft:.012,shapes:[cap([-.027,1.0585,.482],[.027,1.0585,.482],.0165)]},
  {color:C.ink,soft:.0022,shapes:[...eyeRing(ER+.0035)]},
  ];
body.fine={detail:.0036,smooth:3,from:[-.082,1.045,.36],to:[.082,1.13,.51]};

/* ---- face parts ---- */
const LOOK=norm([.17,-.08,1]), iris=(k,a,b,c=a)=>{ const p=EYE.map((v,i)=>v+LOOK[i]*ER*k); return ell(p,[a,b,c],M); };
const hi=(x,y,r)=>{ const d=norm([LOOK[0]+x,LOOK[1]+y,LOOK[2]]); return ball(EYE.map((v,i)=>v+d[i]*ER),r,M); };
const eyes={name:'Eyes',color:C.white,shine:.8,detail:.0035,smooth:2,blend:0,joint:'Head',shapes:[ball(EYE,ER,M)],paint:[{color:C.deep,soft:.002,shapes:[{type:'box',at:[EYE[0],EYE[1]+.066,EYE[2]-.08],size:[.07,.046,.06],mirror:true}]},{color:C.irisDark,soft:.0014,shapes:[iris(1,.0305,.034,.03)]},{color:C.iris,soft:.0016,shapes:[iris(1,.0278,.0313,.028)]},{color:'#0a080c',soft:.0014,shapes:[iris(1,.0165,.0215,.02)]},{color:'#ffffff',soft:.0012,shapes:[hi(.32,.16,.0085),hi(.2,-.24,.004)]}]};
const LIDS={up:11,low:-58};   // the lower lid waits just inside the eyeball and swells out over it when he shuts or squints, so it never shows by accident
// half: how much of the ball it covers, as an angle from its middle (90 is half the ball). The lower one is a smaller cap, so from the side it doesn't cover the white.
const lid=(name,deg,s,R,colour,line,half=90)=>{ const a=deg*rad, h=half*rad, m=a+s*h, n=[0,Math.sin(m),Math.cos(m)], e=[0,-n[2]*s,n[1]*s], far=1.5, rim=(k,q)=>[...Array(17)].map((_,i)=>{ const t=(i/16-.5)*Math.PI*q; return P4(EYE.map((c,j)=>c+(R+k)*(n[j]*(Math.cos(h)+.012)+Math.sin(h)*(j===0?Math.sin(t):e[j]*Math.cos(t))))); });
  return {name,color:colour,blend:0,smooth:2,detail:.0048,shine:.25,joint:'Head',shapes:[ball(EYE,R,M),{...ball(EYE.map((c,k)=>c-n[k]*(far-R*Math.cos(h))),far,M),cut:true,blend:.0012},...(line?[tube(rim(.0004,.94),[...Array(17)].map((_,i)=>.0031+.0021*Math.sin(Math.PI*i/16)),{...M,blend:.001})]:[])],paint:[{color:C.ink,soft:.0016,shapes:[tube(rim(0,.98),line?.0062:.0035,M)]}]}; };
const upper=lid('Upper eyelids',LIDS.up,1,ER+.0032,C.deep,true), lower=lid('Lower eyelids',LIDS.low,-1,ER*.962,C.purple,false,103);
upper.paint.unshift({color:C.purple,soft:.004,shapes:[{type:'box',at:[EYE[0]-.004,EYE[1]+.05,EYE[2]],size:[.0055,.06,.08],mirror:true}]});
const onto=(p,d)=>{ let q=add(p,d,.12); for(let i=0;i<4000&&field_(q)>0;i++) q=add(q,d,-.0004); return q; }, FACE=norm([.6,.12,.8]), IN=norm([-.8,0,.6]);   // FACE: the way the eye socket faces, IN: towards the nose
export const BROW=curve([[55,.083],[78,.089],[100,.091],[124,.09],[148,.086]].map(([a,r])=>onto(add(add(EYE,IN,r*Math.cos(a*rad)),[0,1,0],r*Math.sin(a*rad)),FACE)),3).map(P4);
const brows={name:'Brows',color:C.ink,blend:.002,smooth:2,detail:.0028,joint:'Head',shapes:[tube(BROW,BROW.map((_,i)=>.0016+.0036*Math.sin(Math.PI*i/(BROW.length-1))),M)]};
const nose={name:'Nose',color:'#8fdcd2',shine:.7,detail:.0032,blend:.012,smooth:3,joint:'Head',shapes:[ell([0,1.147,.503],[.044,.0255,.0375]),ell([.027,1.146,.496],[.0255,.0225,.031],M),ell([0,1.112,.512],[.037,.0295,.027]),{...ball([.043,1.124,.522],.0115,M),cut:true,blend:.003},{...cap([.047,1.122,.514],[.062,1.117,.492],.0105,.008,M),cut:true,blend:.003}],
  paint:[{color:'#4b5a66',soft:.003,shapes:[ball([.042,1.124,.518],.0135,M)]},{color:'#c9fbf4',soft:.006,shapes:[tube([[-.034,1.166,.522],[0,1.1645,.537],[.034,1.166,.522]],[.003,.0055,.003])]}]};
const inEar={name:'Ear insides',color:C.ear,shine:.2,detail:.0066,blend:.01,smooth:7,shapes:on(['Ear','Ear mid'],ribs(34,10,.1,.93,.0066,.8,.0058)),paint:[{color:C.earShade,soft:.004,shapes:[tube([.06,.2,.35,.5,.65,.8,.9].map(t=>ear(t,-.78,.008,.78)),[.03,.03,.026,.024,.02,.013,.005],M),cap(ear(.1,-.2,.008,.78),ear(.42,.12,.008,.78),.026,.002,M)]}]};
const tongue={name:'Tongue',color:C.tongue,shine:.5,detail:.0026,smooth:6,blend:.008,joint:'Jaw',shapes:[tube([[0,1.0835,.392],[0,1.0765,.415],[0,1.0735,.442],[0,1.0735,.467]],[.006,.0075,.0078,.0062]),...[.55,1].map(k=>tube([[.013*k,1.0835,.394],[.019*k,1.0768,.415],[.02*k,1.0737,.441],[.013*k,1.0735,.4645]],[.006,.0076,.0079,.0062],M))],paint:[{color:'#d5626a',soft:.004,shapes:[tube([[0,1.0905,.4],[0,1.0842,.42],[0,1.0815,.448]],.0025)]}]};

// A thin plate just inside the lips, moving with the head. Shut, its dark edge is the drawn mouth line; open, it is the roof of the mouth.
const uncut=field(shapeList(head,'head').filter(q=>!q.cut),.04), wide=(y,z)=>{ let x=.12; while(x>0&&uncut([x,y,z])>0) x-=.0005; return x; };
const plate=MOUTH.filter((p,i)=>p[2]<.505&&p[2]>.384).map(p=>[wide(p[1],p[2])-.0045,p[1],p[2]]).filter(p=>p[0]>.004);
const roof={name:'Mouth',color:C.mouth,shine:.4,detail:.0032,blend:.002,smooth:2,joint:'Head',shapes:plate.map(([x,y,z])=>cap([-x+.003,y+.0008,z],[x-.003,y+.0008,z],.0036)),paint:[{color:C.ink,soft:.003,shapes:plate.map(([x,y,z])=>ball([x,y,z],.0085,M))}]};

// Inside of the lips red, their outer edge dark
{ const edge=MOUTH.filter((p,i)=>i%2===0&&p[2]<.515).map(p=>P4([wide(p[1],p[2]),p[1],p[2]])); body.paint.push({color:C.mouth,soft:.003,shapes:[ell([0,1.0855,.432],[.041,.02,.054]),...edge.filter(p=>p[0]>.012).map(([x,y,z])=>cap([.012-x,y,z],[x-.012,y,z],.0085))]},{color:C.ink,soft:.002,shapes:[tube(edge,.0062,M),...edge.filter(p=>p[2]>.488&&p[2]<.515).slice(0,2).map(([x,y,z])=>cap([-x-.004,y,z],[x+.004,y,z],.0062))]}); }

/* ---- bones ---- */
const J=(name,at,parent,bend,m)=>({name,at:P4(at),...(parent?{parent}:{}),...(bend?{bend}:{}),...(m?M:{})});
// Ears and tail swing (js/swing.js): floppier than the hair, which springs back 6 times a second. hz, damp, hang, limit
const sw=(j,hz,damp,hang,limit)=>({...j,swing:{hz,damp,hang,limit}});
export const joints=[{...J('Hips',[0,.79,-.235]),round:[[0,.74,-.245,.2]]},J('Spine',[0,.8,-.06],'Hips',.16),J('Chest',[0,.79,.1],'Spine',.16),J('Neck',[0,.9,.225],'Chest',.13),J('Neck 2',[0,1.02,.238],'Neck',.17),J('Head',[0,1.14,.225],'Neck 2',.12),J('Jaw',[0,1.125,.292],'Head',.08),J('Jaw tip',[0,1.068,.49],'Jaw'),
  sw(J('Ear',ear(.06,0),'Head',.05,1),3.4,.44,.05,13),sw(J('Ear mid',ear(.52,0),'Ear',.1,1),3.2,.38,.08,18),J('Ear tip',ear(1,0),'Ear mid',0,1),
  J('Shoulder',[.1,.7,.205],'Chest',.12,1),J('Elbow',[.094,.555,.165],'Shoulder',.1,1),J('Knee',[.07,.365,.172],'Elbow',.075,1),J('Fetlock',[.081,.115,.18],'Knee',.05,1),J('Hoof',[.1,.012,.25],'Fetlock',0,1),
  J('Hip',[.105,.735,-.245],'Hips',.18,1),J('Stifle',[.13,.575,-.2],'Hip',.17,1),J('Hock',[.112,.432,-.325],'Stifle',.1,1),J('Hind fetlock',[.136,.115,-.332],'Hock',.05,1),J('Hind hoof',[.163,.012,-.263],'Hind fetlock',0,1),
  sw(J('Tail',[0,.862,-.3],'Hips',.05),4.2,.4,.05,15),sw(J('Tail 2',[0,.965,-.383],'Tail',.09),4,.36,.08,18),J('Tail tip',[0,1.078,-.375],'Tail 2')];

const R={name:HAIR?'Deer':'Deer, bald',about:'A purple fawn with a spotted saddle.',detail:.0056,parts:[body,tail,hooves,inEar,eyes,upper,lower,brows,nose,roof,tongue],joints,ground:{front:'Hoof',back:'Hind hoof'}};

/* ---- face sliders ---- L is his own left */
const F1=(name,parts,o={})=>({name,value:0,face:true,parts,...o}), side=s=>[{type:'box',at:[s*.12,1.23,.3],size:[.11,.12,.12]}], both={within:side(1),soft:.001,at:EYE,mirror:true}, one=s=>({within:side(s),soft:.001,at:[s*EYE[0],EYE[1],EYE[2]]});
const shut=s=>({'Upper eyelids':[{...one(s),turn:[65,0,0]}],'Lower eyelids':[{...one(s),scale:1.061}]});
// Brows slide over the forehead: f(t) gives [towards the nose, up], t from the inner end (0) to the outer (1).
const brow=(f,sides=[1,-1])=>({Brows:sides.map(s=>({path:BROW.filter((_,i)=>i%2===0).map(([x,y,z])=>[s*x,y,z]),to:BROW.filter((_,i)=>i%2===0).map((p,i,l)=>{ const [u,v]=f(i/(l.length-1)), q=onto(add(add(p,IN,u),[0,1,0],v),FACE); return P4([s*q[0],q[1],q[2]]); }),r:.03}))});
// Lips: both lips and the mouth line go along one path from the corner to the front. Moves are [out, up, forward].
const LIP=MOUTH.filter((p,i)=>i%5===0&&p[2]<.51).reverse().map(p=>P4([wide(p[1],p[2]),p[1],p[2]])), lips=(d,r=.032)=>{ const h={path:LIP,to:LIP.map((p,i)=>P4(add(p,d(i/(LIP.length-1))))),r,...M}; return {Body:[h],Mouth:[h]}; };
const plus=(a,b)=>{ const o={...a}; for(const k in b) o[k]=[...(o[k]||[]),...b[k]]; return o; };
R.shapes=[F1('Eye shut L',shut(1),{arc:true,blink:1}),F1('Eye shut R',shut(-1),{arc:true,blink:1}),
  F1('Eyes open',{'Upper eyelids':[{...both,turn:[-15,0,0]}]},{blink:0}),F1('Eyes wide',{'Upper eyelids':[{...both,turn:[-36,0,0]}]},{blink:0}),
  F1('Lower lids up',{'Lower eyelids':[{...both,scale:1.061,turn:[-20,0,0]}],Body:[{at:[.115,1.165,.325],r:.05,by:[.002,.006,.002],...M}]},{arc:true}),
  F1('Lids angry',{'Upper eyelids':[{...both,turn:[0,0,21]}]}),F1('Lids sad',{'Upper eyelids':[{...both,turn:[0,0,-19]}]}),
  F1('Look left',{Eyes:[{...one(1),turn:[0,26,0]},{...one(-1),turn:[0,26,0]}]}),F1('Look right',{Eyes:[{...one(1),turn:[0,-26,0]},{...one(-1),turn:[0,-26,0]}]}),F1('Look up',{Eyes:[{...both,turn:[-18,0,0]}]}),F1('Look down',{Eyes:[{...both,turn:[20,0,0]}]}),
  F1('Small pupils',{Eyes:[{at:P4(EYE.map((v,i)=>v+LOOK[i]*ER)),r:.042,scale:[.55,.55,1],...M}]}),
  F1('Brow up L',brow(t=>[0,.013+.006*Math.sin(Math.PI*t)],[1])),F1('Brow up R',brow(t=>[0,.013+.006*Math.sin(Math.PI*t)],[-1])),
  F1('Brows angry',brow(t=>[.014*(1-t),-.043*(1-t)**1.1-.012*t])),F1('Brows sad',brow(t=>[.006*(1-t),.02*(1-t)-.02*t])),
  F1('Smile',plus(lips(k=>[.004*(1-k),.019*(1-k)**1.5,-.012*(1-k)]),{Body:[{at:[.085,1.135,.35],r:.05,by:[.003,.006,0],puff:.004,...M}]})),
  F1('Frown',lips(k=>[.001*(1-k),-.021*(1-k)**1.3+.003*k,.004*(1-k)])),
  F1('Tongue up',{Tongue:[{at:[0,1.071,.4],r:.25,scale:[1.42,1.7,1.12],by:[0,.009,0]}]}),
  F1('Pout',lips(k=>[-.008*(1-k),.002,.004+.004*k],.036))];

/* ---- expressions ---- */
// Cute smile is the mouth as drawn on the open mouth sheet (the jaw turned 16 degrees). Happy opens wider than the sheet; the user wants both.
const jaw=o=>({Jaw:[r4(27*o),0,0]}), eyesOff=k=>({'Eye shut L':k,'Eye shut R':k}), browsUp=k=>({'Brow up L':k,'Brow up R':k});
// Ears: up lifts them, back lays them against the neck.
const earsAt=(up,back=0)=>({'Ear L':[-back,0,up],'Ear R':[-back,0,-up]}), E=(name,joints,sh={})=>({name,joints,shapes:sh});
R.expressions=[E('Neutral',jaw(0)),E('Happy',{...jaw(1),...earsAt(6)},{Smile:.8,'Eyes open':1,'Tongue up':.8}),E('Cute smile',{...jaw(.59),...earsAt(3)},{Smile:.6,'Eyes open':1,'Tongue up':1}),E('Smiling',{...jaw(0),...earsAt(4)},{Smile:1,'Eyes open':.7,'Lower lids up':.7,...browsUp(.4)}),
  E('Fed up',{...jaw(0),...earsAt(-14)},{Frown:1,...eyesOff(.12),'Look left':.35}),E('Sad',{...jaw(0),...earsAt(-30,10)},{Frown:.9,'Lids sad':1,'Brows sad':1,'Look down':.4}),
  E('Angry',{...jaw(0),...earsAt(-18,38)},{Frown:.8,'Lids angry':1,'Brows angry':1,'Lower lids up':1}),E('Surprised',{...jaw(.65),...earsAt(12)},{'Eyes wide':1,'Small pupils':.5,...browsUp(1),Pout:.7}),
  E('Scared',{...jaw(.2),...earsAt(-24,34)},{'Eyes wide':1,'Small pupils':1,'Brows sad':1,Frown:.6}),E('Laughing',{...jaw(.9),...earsAt(8)},{Smile:1,...eyesOff(1),...browsUp(.7),'Tongue up':.8}),
  E('Smug',{...jaw(0),...earsAt(0)},{Smile:.9,...eyesOff(.1),'Look right':.7,'Brow up L':1}),E('Wink',{...jaw(.35),...earsAt(5)},{Smile:1,'Eye shut L':1,'Brow up R':.9}),
  E('Side eye',{...jaw(0),'Ear L':[0,0,2],'Ear R':[-20,0,22]},{'Look left':1,Frown:.4,'Brow up R':.7}),E('Sleepy',{...jaw(0),...earsAt(-22,6)},{...eyesOff(.45),'Brows sad':.3}),E('Eyes shut',{...jaw(0),...earsAt(-4)},{...eyesOff(1),Smile:.35})];

/* ---- legs ---- worked out in the side plane: where a hoof should be gives the turns of its joints. All turns are around x */
const at=n=>joints.find(j=>j.name===n).at, zy=n=>[at(n)[2],at(n)[1]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1]], ang=v=>Math.atan2(v[0],v[1]), len=v=>Math.hypot(...v), wrap=a=>{ while(a>Math.PI) a-=2*Math.PI; while(a<-Math.PI) a+=2*Math.PI; return a; }, deg=a=>r4(a/rad);
// Two bones from A reaching for T; way: which side the middle joint goes.
const reach2=(A,l1,l2,T,way)=>{ const d=sub(T,A), D=Math.min(len(d),(l1+l2)*.9995), a=ang(d), k=Math.acos(Math.max(-1,Math.min(1,(l1*l1+D*D-l2*l2)/(2*l1*D)))), a1=a+way*k, m=[A[0]+l1*Math.sin(a1),A[1]+l1*Math.cos(a1)], e=[A[0]+Math.sin(a)*D,A[1]+Math.cos(a)*D]; return [a1,ang(sub(e,m))]; };
// go: how far the hoof is from where it stands [forward, up]; flex: how much the hoof curls back, degrees; drop: how far the body has come down; lean: the body's own turn
function foreLeg(side,[f,u],flex=0,drop=0){ const S=zy('Shoulder'), K=zy('Knee'), Q=zy('Fetlock'), T=[Q[0]+f,Q[1]+u+drop], [a,b]=reach2(S,len(sub(K,S)),len(sub(Q,K)),T,-1), t1=wrap(a-ang(sub(K,S))), t2=wrap(b-ang(sub(Q,K))); return {['Shoulder '+side]:[deg(t1),0,0],['Knee '+side]:[deg(t2-t1),0,0],['Fetlock '+side]:[r4(flex-deg(t2)),0,0]}; }
function hindLeg(side,[f,u],flex=0,drop=0,shin=0){ const A=zy('Hip'), B=zy('Stifle'), H=zy('Hock'), Q=zy('Hind fetlock'), t3=shin*rad, c=sub(Q,H), l=len(c), a3=ang(c)+t3, T=[Q[0]+f-l*Math.sin(a3),Q[1]+u+drop-l*Math.cos(a3)], [a,b]=reach2(A,len(sub(B,A)),len(sub(H,B)),T,-1), t1=wrap(a-ang(sub(B,A))), t2=wrap(b-ang(sub(H,B))); return {['Hip '+side]:[deg(t1),0,0],['Stifle '+side]:[deg(t2-t1),0,0],['Hock '+side]:[r4(shin-deg(t2)),0,0],['Hind fetlock '+side]:[r4(flex-shin),0,0]}; }

/* ---- poses ---- */
const legs={...foreLeg('L',[-.03,0]),...foreLeg('R',[.085,0]),...hindLeg('L',[-.045,0],0,0,-3),...hindLeg('R',[.185,0],0,0,14)};
const TAILDOWN={Tail:[-104,0,0],'Tail 2':[-66,0,0]}, UP={Neck:[-6,0,0],'Neck 2':[-4,0,0],Head:[-14,0,0]}, DOWN={Neck:[46,0,0],'Neck 2':[26,0,0],Head:[-30,0,0]};
R.poses=[{name:'Standing',joints:legs},{name:'Looking up',joints:{...legs,...UP}},{name:'Looking down',joints:{...legs,...DOWN}},
  {name:'Back 1: head up, tail down',joints:TAILDOWN},{name:'Back 2: head down, tail down',joints:{...TAILDOWN,...DOWN}},{name:'Straight',joints:{}}];

/* ---- animations ---- */
const N1=24, TAU=2*Math.PI, all=f=>{ const o={}; for(let i=0;i<N1;i++) for(const [n,v] of Object.entries(f(i/N1))) (o[n]||=[]).push(v.map(r4)); return o; }, wave=(t,late=0,k=1)=>Math.sin(TAU*(t*k-late));
// Walk: one hoof at a time, left hind, left front, right hind, right front, as a deer walks.
{ const DUTY=.64, STEP=.3, LIFT=.075, T=1.15, move=[]; const foot=p=>{ p=((p%1)+1)%1; if(p<DUTY) return {f:STEP*(.5-p/DUTY),u:0,flex:0,s:0}; const q=(p-DUTY)/(1-DUTY), e=q*q*(3-2*q); return {f:STEP*(e-.5),u:LIFT*Math.sin(Math.PI*q),flex:32*Math.sin(Math.PI*q)**2,s:Math.sin(Math.PI*q)}; };
  const joints=all(t=>{ const drop=.012+.006*wave(t,.1,2), o={}; for(const [s,off] of [['L',0],['R',.5]]){ const h=foot(t+off), g=foot(t+off-.25+1); Object.assign(o,hindLeg(s,[h.f,h.u],h.flex,drop,h.f*70+20*h.s),foreLeg(s,[g.f,g.u],g.flex*1.3,drop)); }
    return {...o,Hips:[0,0,1.5*wave(t,.05)],Spine:[0,0,-1.5*wave(t,.05)],Neck:[4+2.5*wave(t,.2,2),0,0],'Neck 2':[2,0,0],Head:[-5-2*wave(t,.28,2),0,0],Tail:[-8+4*wave(t,.1,2),0,9*wave(t,.1)],'Tail 2':[0,0,8*wave(t,.2)],'Ear L':[-4+4*wave(t,.3,2),0,-3],'Ear R':[-4+4*wave(t,.34,2),0,3]}; });
  for(let i=0;i<N1;i++) move.push([r4(.006*wave(i/N1,.05)),r4(-(.012+.006*wave(i/N1,.1,2))),0]);
  R.animations=[{name:'Walk',length:T,joints,move,travel:r4(STEP/(DUTY*T))}]; }
// Idle: he breathes, looks about, flicks one ear and then his tail.
{ const bump=(t,a,b)=>t<a||t>b?0:Math.sin(Math.PI*(t-a)/(b-a))**2; R.animations.push({name:'Idle',length:6,joints:all(t=>{ const l=bump(t,.08,.5), r=bump(t,.55,.92); return {...Object.fromEntries(Object.entries(legs)),Chest:[.8*wave(t,0,2),0,0],Neck:[-1+wave(t,.1,2),7*l-6*r,0],'Neck 2':[0,8*l-7*r,0],Head:[-1.2*wave(t,.15,2),13*l-10*r,4*l-3*r],'Ear L':[-24*bump(t,.3,.46),0,-3*r],'Ear R':[-6*l,0,16*bump(t,.62,.8)],Tail:[-6*l,0,18*(bump(t,.5,.6)-bump(t,.57,.67)+bump(t,.64,.74))],'Tail 2':[0,0,14*(bump(t,.53,.63)-bump(t,.6,.7)+bump(t,.67,.77))]}; })}); }
export {R,EYE,ER,on,add,norm,cross,dot,P4,r4,M,rad,field_,onto,ball,cap,tube,curve,ell,J};
if(HAIR){ const {addHair}=await import('./deer-hair.mjs'); addHair(R,{field:field_}); }
save(OUT,R);
