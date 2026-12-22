// The mascot, version 2: blue-and-gold macaw from the front / side / back sheet.
//   node tools/examples/macaw-v2.mjs examples/macaw-v2.json
// Scores 88 / 88 / 88% in tools/compare.mjs.
import {ell,ball,cap,tube,loft,lookup,curve,steps,solid,save} from '../kit.mjs';
let seed=7; const rnd=()=>((seed=(seed*16807)%2147483647)/2147483647), rr=(a,b)=>a+(b-a)*rnd();
const M={mirror:true}, m=o=>({mirror:true,...o});
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),norm=a=>a.map(v=>v/(len(a)||1)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const r4=v=>Math.round(v*1e4)/1e4;
// a feather from root to tip whose flat face looks along N; curl bends the tip towards N
function leaf(a,b,N,w,o={}){ const d=sub(b,a),Y=norm(d),ref=Math.abs(Y[1])<.9?[0,1,0]:[0,0,1],X=norm(cross(ref,Y)),Z=cross(X,Y); return {from:a.map(r4),dir:Y.map(r4),length:r4(len(d)),width:r4(w),twist:r4(Math.atan2(-dot(N,X),dot(N,Z))*180/Math.PI),thick:.005,...o}; }
// the same feather, a little wider and thinner: shows as a dark rim round it from both sides
const rim=f=>({...f,width:r4(f.width+.0028),length:r4(f.length+.005),thick:r4((f.thick??.005)*.45)});

/* ---- body ---- */
const TORSO=[[.76,.2,-.112,.146],[.8,.216,-.115,.15],[.85,.206,-.112,.167],[.9,.186,-.1,.182],[.95,.16,-.084,.185],[1,.14,-.07,.18],[1.05,.132,-.066,.179],[1.1,.137,-.07,.18],[1.14,.144,-.076,.178],[1.18,.152,-.08,.176],[1.22,.157,-.08,.176],[1.26,.16,-.078,.187],[1.3,.158,-.073,.182],[1.34,.138,-.064,.162],[1.37,.104,-.054,.138],[1.41,.074,-.04,.116],[1.45,.064,-.026,.102],[1.5,.062,-.01,.1]];
const LEG=[[.45,.062,.163,-.05,.112],[.5,.05,.18,-.06,.131],[.54,.043,.191,-.069,.142],[.58,.035,.2,-.078,.149],[.63,.026,.212,-.09,.157],[.68,.016,.22,-.1,.162],[.74,.008,.222,-.11,.156],[.79,.004,.218,-.112,.146]];
const torso=loft(steps(.79,1.49,.035).map(y=>{ const [w,b,f]=lookup(TORSO,y); return {c:[0,y,(b+f)/2],h:[w,(f-b)/2]}; }),{thick:.075,blend:.045});
const legs=loft(steps(.468,.79,.032).map(y=>{ const [i,o,b,f]=lookup(LEG,y); return {c:[(i+o)/2,y,(b+f)/2],h:[(o-i)/2,(f-b)/2]}; }),{thick:.062,blend:.035,mirror:true}); legs[0].blend=.03;
const ARM=curve([[.175,1.328,-.02],[.203,1.24,-.03],[.232,1.15,-.042],[.262,1.075,-.043],[.325,.99,-.02],[.377,.913,.008],[.42,.868,.022],[.472,.815,.03]],3), armR=ARM.map((_,i)=>lookup([[0,.056],[.14,.052],[.28,.047],[.43,.045],[.57,.043],[.71,.036],[.86,.024],[1,.006]],i/(ARM.length-1))[0]);
const body=[...torso,...legs,tube(ARM,armR,m({blend:.035})),
  ell([.075,1.228,.112],[.076,.07,.08],m({blend:.028})), ell([.1,.84,-.07],[.1,.09,.066],m({blend:.05})), ell([0,.86,-.1],[.045,.05,.04],{blend:.04}),
  ball([0,.968,.187],.006,{cut:true,blend:.006})];

/* ---- face ---- */
const face=[ell([0,1.6,.066],[.113,.1,.114]), ell([0,1.645,.082],[.09,.055,.107],{blend:.03}), ell([0,1.54,.06],[.086,.066,.062],{blend:.03}), cap([0,1.61,.12],[0,1.57,.135],.045,.042,{blend:.04}), ell([.06,1.553,.06],[.044,.043,.05],m({blend:.03}))];
{ const n=norm([.72,.02,.69]), p=add([.08,1.62,.13],n,.088); face.push(ell(p,[.084,.078,.084],m({cut:true,blend:.03}))); }
const UP=[[1.444,.0035,.189,.196],[1.455,.009,.19,.21],[1.47,.017,.194,.222],[1.485,.025,.191,.231],[1.5,.034,.193,.238],[1.515,.042,.18,.243],[1.53,.05,.15,.2455],[1.55,.056,.115,.244],[1.57,.05,.12,.238],[1.59,.042,.13,.228],[1.61,.032,.14,.212],[1.625,.021,.15,.197]];
const upper=[...loft(steps(1.449,1.622,.0085).map(y=>{ const [w,b,f]=lookup(UP,y); return {c:[0,y,(b+f)/2],h:[w,(f-b)/2]}; }),{thick:.015,blend:.009}), cap([.022,1.592,.165],[.056,1.551,.124],.016,.009,m({blend:.012})),
  tube([[0,1.62,.186],[0,1.59,.216],[0,1.555,.231],[0,1.52,.232],[0,1.49,.222]],[.013,.013,.013,.012,.01],{blend:.012})];
const lower=[ell([0,1.51,.143],[.049,.04,.052]), ell([0,1.523,.124],[.053,.034,.03],{blend:.02}), cap([0,1.5,.16],[0,1.504,.192],.022,.007,{blend:.02}), ell([0,1.523,.188],[.06,.019,.034],{cut:true,blend:.005})];

/* ---- eyes: a domed ball set in the face, looking slightly outwards ---- */
const F0=solid({Face:{shapes:face,blend:.03}});
const S=F0.on('front',[[.0725,1.62]])[0], n=norm([.66,.02,.75]), R=.047, C=add(S,n,-.0335), e1=norm(cross([0,1,0],n)), e2=cross(n,e1); // e1 points to the ear
const rimR=a=>{ let lo=.012,hi=R*.995; for(let i=0;i<20;i++){ const q=(lo+hi)/2, p=add(add(add(C,e1,Math.cos(a)*q),e2,Math.sin(a)*q),n,Math.sqrt(R*R-q*q)); F0.parts.Face(p)>0?lo=q:hi=q; } return lo; }; // where the eyeball meets the face
const onEye=(u,v,k=0)=>{ const w=Math.sqrt(Math.max(0,R*R-u*u-v*v))+k; return add(add(add(C,e1,u),e2,v),n,w); };
const eyePart=[]; const both=(p,r)=>[1,-1].map(s=>ball([p[0]*s,p[1],p[2]],r));
const ov=(u,v,a,b)=>{ const o=[]; for(const k of [-1,-.5,0,.5,1]) o.push(...both(onEye(u,v+k*(b-a)),a)); return o; };
const iu=-.0085, iv=-.001; const irisK=1;
const glint=[1,-1].map(s=>{ const p=onEye(iu,iv), q=[p[0]*s,p[1],p[2]]; return add(add(q,[1,0,0],-.007),[0,1,0],.0095); });
const eyePaint=[{color:'#d9d3e0',soft:.012,shapes:both(onEye(0,.036),.02)},{color:'#16264f',soft:.0016,shapes:ov(iu,iv,.0205,.0245)},{color:'#2f62b8',soft:.002,shapes:ov(iu,iv,.0178,.0218)},{color:'#5fa3e6',soft:.01,shapes:ov(iu,iv-.011,.009,.0105)},{color:'#0a0f22',soft:.0016,shapes:ov(iu,iv+.002,.0102,.0135)},{color:'#ffffff',soft:.0016,shapes:glint.map(p=>ball(p,.0056))}];
// upper lash line: thick at the top, sweeping out to a flick; thin line below
const lashAt=(a,k,out=0)=>{ const r=rimR(a)+out; return onEye(Math.cos(a)*r,Math.sin(a)*r,k); }, D=Math.PI/180;
const face1=solid({Face:{shapes:face,blend:.03},Eyes:{shapes:[ball(C,R)],blend:0}});
const top=steps(8,168,10).map(a=>lashAt(a*D,.0012)), topR=top.map((_,i)=>lookup([[0,.0046],[.35,.0052],[.7,.0044],[1,.0016]],i/(top.length-1))[0]);
const flick=(a,l,up)=>{ const p=lashAt(a*D,.001), q=add(add(add(p,e1,l),e2,up),n,-.002); return tube(curve([p,mix(p,q,.5).map((v,i)=>v-e2[i]*.0015),q],3),[.0046,.0044,.004,.0034,.0026,.0018,.0009]); };
const lashes=[tube(top,topR,M),{...flick(10,.02,.007),...M},{...flick(28,.017,.012),...M},tube(steps(-170,-8,9).map(a=>lashAt(a*D,.0004)),.0014,M)];

/* ---- hair ---- */
const L=(pts,r0,o={},k=4)=>{ const P=curve(pts,k); return tube(P,P.map((_,i)=>{ const t=i/(P.length-1); return Math.max(.0015,r0*lookup([[0,.75],[.3,1],[.62,.9],[.82,.58],[1,.06]],t)[0]); }),{blend:.007,...o}); };
const hair=[ell([0,1.645,.017],[.138,.125,.152]), ell([0,1.7,.04],[.096,.066,.122],{blend:.05}), ell([0,1.55,-.055],[.146,.13,.096],{blend:.05}), ell([0,1.41,-.09],[.128,.17,.06],{blend:.05}), ell([.125,1.52,-.028],[.034,.11,.05],m({blend:.03}))];
hair.push(ell([.074,1.568,.15],[.112,.117,.128],m({cut:true,blend:.008})), ell([0,1.5,.13],[.12,.1,.12],{cut:true,blend:.01}));
// back curtain, side to centre: [angle, tip y, tip x scale, tip z]
const curtain=[[4,1.375,1.12,-.05],[18,1.36,1.06,-.12],[32,1.265,.9,-.165],[46,1.3,1,-.2],[58,1.205,.86,-.172],[72,1.17,.72,-.17],[86,1.135,.9,-.158]];
for(const [a,ty,tx,tz] of curtain) for(const s of [1,-1]){ const c=Math.cos(a*D), q=Math.sin(a*D), j=s<0?.012:0, X=k=>s*k*c, Z=k=>.01-k*q*.92; hair.push(L([[X(.118),1.66,Z(.112)],[X(.138),1.57,Z(.128)],[X(.149),1.48,Z(.138)],[X(.166)+.004*s,1.4,Z(.148)],[X(.16)*(1+tx)/2+s*.012*q,(1.39+ty)/2-.005,(Z(.15)+tz)/2-.008],[X(.15)*tx+s*.012*q,ty+j,tz]],.03)); }
hair.push(L([[.03,1.6,-.118],[.035,1.48,-.138],[.032,1.36,-.168],[.028,1.24,-.17],[.012,1.13,-.148]],.03), L([[-.02,1.6,-.118],[-.02,1.48,-.138],[-.02,1.36,-.166],[-.02,1.25,-.168],[-.03,1.165,-.152]],.03));
for(const [x,y,z] of [[.112,1.2,-.112],[.078,1.17,-.12],[-.104,1.215,-.112],[-.07,1.185,-.12],[.145,1.27,-.1],[-.145,1.28,-.1]]) hair.push(L([[x*.95,1.5,-.08],[x*1.1,1.4,-.105],[x*1.08,1.3,-.118],[x,y,z]],.028));
// flicks at the temple and shoulder, both sides, and at the back
hair.push(L([[.09,1.71,-.02],[.121,1.665,-.038],[.145,1.622,-.052],[.183,1.578,-.062]],.024,m({blend:.016})), L([[.15,1.56,-.03],[.16,1.49,-.035],[.177,1.445,-.035],[.208,1.41,-.03]],.022,M),
  L([[.03,1.72,-.075],[.045,1.665,-.112],[.053,1.622,-.14],[.06,1.588,-.186]],.026,{blend:.016}), L([[-.045,1.71,-.075],[-.055,1.65,-.112],[-.065,1.605,-.135],[-.078,1.565,-.172]],.024,{blend:.016}),
  L([[.08,1.47,-.11],[.09,1.415,-.145],[.1,1.375,-.182],[.11,1.348,-.238]],.024), L([[-.08,1.48,-.11],[-.09,1.42,-.145],[-.1,1.38,-.178],[-.11,1.35,-.224]],.024));
// locks framing the face
hair.push(L([[.12,1.655,.0],[.134,1.61,.012],[.136,1.56,.012],[.124,1.505,.006]],.02,M), L([[.13,1.63,-.02],[.146,1.57,-.008],[.146,1.53,-.006],[.139,1.485,-.012]],.02,M),
  L([[.128,1.6,-.02],[.124,1.53,.0],[.107,1.465,.03],[.1,1.415,.075],[.116,1.362,.118]],.024), L([[.14,1.57,-.02],[.14,1.5,-.008],[.132,1.44,.012],[.14,1.4,.04],[.17,1.362,.052]],.021),
  L([[-.13,1.62,-.015],[-.128,1.53,.004],[-.108,1.46,.036],[-.094,1.4,.088],[-.088,1.35,.146],[-.099,1.298,.19]],.026,{},5), L([[-.14,1.58,-.02],[-.14,1.5,-.008],[-.128,1.43,.012],[-.13,1.395,.04],[-.15,1.37,.058]],.021));
// crown: upright tuft, swept lock, brow sweep
hair.push(L([[-.07,1.715,.115],[-.058,1.742,.1],[-.036,1.768,.078],[-.013,1.801,.05]],.024,{blend:.012}), L([[-.01,1.738,.1],[.02,1.757,.06],[.06,1.76,-.01],[.098,1.752,-.07],[.126,1.741,-.12]],.03,{blend:.012}), L([[-.05,1.74,.06],[-.05,1.754,.0],[-.055,1.735,-.065],[-.065,1.69,-.12]],.026,{blend:.014}),
  L([[0,1.735,.125],[.05,1.728,.105],[.095,1.69,.062],[.119,1.64,.025]],.017,M), L([[0,1.72,.15],[.045,1.71,.14],[.09,1.672,.098],[.112,1.63,.05]],.012,M));
for(let i=-2;i<3;i++) hair.push(L([[i*.022,1.72,.13],[i*.019,1.696,.158],[i*.011,1.672-Math.abs(i)*-.006,.182]],.013));

/* ---- scaly legs and feet ---- */
const SH=[[.07,.112,.168,-.018,.055],[.1,.11,.178,-.02,.05],[.15,.104,.176,-.022,.042],[.2,.1,.168,-.034,.03],[.25,.096,.157,-.049,.02],[.3,.085,.146,-.068,.011],[.34,.069,.144,-.083,.012],[.37,.06,.144,-.09,.02],[.41,.064,.147,-.08,.048],[.45,.076,.15,-.058,.068],[.5,.08,.15,-.05,.07]];
const shin=loft(steps(.075,.49,.021).map(y=>{ const [i,o,b,f]=lookup(SH,y); return {c:[(i+o)/2,y,(b+f)/2],h:[(o-i)/2,(f-b)/2]}; }),{thick:.036,blend:.022,mirror:true});
const TOES=[[[.13,.084,.03],[.117,.07,.09],[.11,.04,.15],[.107,.004,.2]],[[.148,.086,.035],[.18,.076,.1],[.21,.044,.168],[.225,.006,.222]],[[.156,.09,.015],[.206,.086,.06],[.262,.058,.108],[.299,.018,.144]],[[.135,.088,.0],[.118,.078,-.045],[.1,.064,-.092],[.088,.026,-.144]]];
const feet=[...shin,ell([.14,.08,.018],[.037,.036,.043],m({blend:.025}))], claws=[], pads=[];
TOES.forEach((T,i)=>{ const P=curve([T[0],T[1],T[2]],4); feet.push(tube(P,P.map((_,k)=>.029-.004*Math.sin(k/8*Math.PI)),m({blend:.012})), ell(add(T[2],[0,-.004,0]),[.03,.03,.031],m({blend:.012})));
  const d=norm(sub([T[3][0],0,T[3][2]],[T[2][0],0,T[2][2]])), a=add(add(T[2],d,.012),[0,.008,0]), b=add(add(T[2],d,.034),[0,.011,0]); claws.push(tube(curve([a,b,mix(b,T[3],.6).map((v,k)=>v+(k===1?.008:0)),T[3]],3),[.0145,.015,.0145,.0135,.0122,.0106,.0086,.0062,.0036,.0012],M)); });
const LS=solid({Legs:{shapes:feet,blend:.012}}), scute=[];
for(const y of steps(.105,.44,.028)){ const [i,o]=lookup(SH,y), c=(i+o)/2+.004, w=(o-i)*.33; scute.push(tube(LS.on('front',[-1,-.6,0,.6,1].map(t=>[c+t*w,y+(1-t*t)*-.004+t*.003]),{lift:0}),.0021,M)); }
TOES.forEach(T=>{ for(const t of [.2,.4,.6,.8]){ const k=1, p=mix(mix(T[0],T[1],Math.min(1,t*2)),T[2],Math.max(0,t*2-1)), d=norm(sub(T[2],T[1])), s=norm([d[2],0,-d[0]]); scute.push(tube(LS.on('top',[-.8,-.4,0,.4,.8].map(q=>{ const z=add(p,s,q*.022); return [z[0],z[2]]; })),.002,M)); } });

/* ---- wings: rows of real feathers from the arm to the measured tips ---- */
const root=[[.44,.84,.026],[.425,.858,.02],[.407,.878,.014],[.387,.902,.006],[.376,.93,-.004],[.35,.96,-.014],[.325,.99,-.022],[.3,1.02,-.032],[.274,1.055,-.042],[.252,1.1,-.05],[.228,1.15,-.055]];
const tip=[[.464,.59,.01],[.424,.527,-.05],[.377,.512,-.095],[.332,.588,-.118],[.292,.688,-.132],[.258,.75,-.152],[.233,.81,-.17],[.21,.88,-.182],[.183,.95,-.186],[.165,1.015,-.177],[.157,1.07,-.158]];
const at=(A,t)=>{ const x=t*(A.length-1), i=Math.min(A.length-2,x|0); return mix(A[i],A[i+1],x-i); };
const wN=t=>{ const a=at(root,Math.max(0,t-.06)),b=at(root,Math.min(1,t+.06)),d=sub(at(tip,t),at(root,t)); let q=norm(cross(sub(b,a),d)); return q[0]-q[2]<0?q.map(v=>-v):q; }; // outer face
const flight=[],cov1=[],cov2=[],cov3=[],under=[],under2=[];
const row=(out,n,t0,t1,f0,f1,lift,w,wEnd,curl,thick)=>{ for(let i=0;i<n;i++){ const t=t0+(t1-t0)*i/(n-1), N=wN(t), a=at(root,t), b=at(tip,t), k=lift+(i%2)*.0016; out.push(leaf(add(mix(a,b,f0),N,k),add(mix(a,b,typeof f1==='function'?f1(t):f1),N,k*.55),N,w+(wEnd-w)*t,m({thick,curl}))); } };
row(flight,15,0,1,0,1,-.002,.0235,.02,-.03,.0045);
row(cov1,14,.03,1,.0,t=>.62+.08*t,.011,.021,.018,-.03,.0042);
row(cov2,15,.05,1,-.06,t=>.4+.1*t,.02,.0185,.0165,-.03,.004);
row(cov3,16,.1,1,-.05,t=>.2+.12*t,.03,.0165,.015,-.03,.004);
row(under,13,.03,.95,.0,t=>.55+.06*t,-.013,.021,.018,.03,.0042);
row(under2,13,.06,.95,-.03,t=>.34+.08*t,-.021,.0175,.016,.03,.004);

/* ---- tail ---- */
const up=norm([0,.54,-.84]), tw=[], ty=[], tc=[];
const T=(o,a,b,w,c=0,lift=0,mi=true)=>o.push(leaf(add(a,up,lift),add(b,up,lift),norm(add(up,[a[0]===0&&b[0]===0?0:1.0,0,0])),w,{thick:.0065,curl:c,...(mi?M:{})}));
T(tw,[0,.865,-.105],[0,.168,-.53],.037,.02,.002,false); T(tw,[.012,.855,-.1],[.016,.19,-.497],.034,.02,-.007); T(tw,[.022,.845,-.095],[.034,.21,-.458],.031,.02,-.016);
T(ty,[.03,.845,-.095],[.058,.262,-.378],.026,.02,-.022); T(ty,[.043,.84,-.09],[.088,.36,-.306],.025,.02,-.03); T(ty,[.052,.835,-.088],[.118,.44,-.25],.023,.02,-.03); T(ty,[.056,.835,-.085],[.15,.56,-.19],.022,.02,-.028); T(ty,[0,.8,-.075],[0,.3,-.385],.032,.02,-.03,false);
T(tc,[0,.925,-.1],[0,.635,-.262],.04,-.02,.012,false); T(tc,[.03,.92,-.09],[.052,.7,-.225],.032,-.02,.006); T(tc,[.056,.91,-.08],[.092,.765,-.19],.028,-.02,.012); T(tc,[.018,.935,-.092],[.026,.765,-.205],.028,-.02,.03); T(tc,[.056,.925,-.082],[.066,.81,-.165],.025,-.02,.026); T(tc,[0,.95,-.09],[0,.82,-.176],.028,-.02,.04,false);

/* ---- fur tufts ---- */
const B=solid({Body:{shapes:body,blend:.03}}), blueT=[], goldT=[];
const wisp=(o,h,dir,l,w,lift,mi=true)=>{ const d=norm(add(dir,h.n,-dot(dir,h.n))), a=add(h.p,h.n,-w*.72), b=add(add(h.p,d,l),h.n,lift), c=add(add(h.p,d,l*.5),h.n,lift*.25-w*.12); const P=curve([a,c,b],3); o.push(tube(P,P.map((_,k)=>w*lookup([[0,.9],[.35,1],[.7,.62],[1,.1]],k/(P.length-1))[0]),mi?M:{})); };
for(let i=0;i<30;i++){ const a=i/30*2*Math.PI, dir=[-Math.cos(a),0,-Math.sin(a)]; let p=[.112+Math.cos(a)*.2,.497+(i%3)*.012,.03+Math.sin(a)*.2]; for(let k=0;k<400&&B.parts.Body(p)>.0005;k++) p=add(p,dir,.0007); wisp(blueT,{p,n:dir.map(v=>-v)},[0,-1,0],rr(.05,.092),rr(.014,.019),-.006); }
for(const [z,y,l] of [[-.03,1.372,.05],[-.058,1.355,.05],[0,1.366,.046],[-.07,1.325,.048],[-.01,1.335,.05],[-.045,1.315,.052],[.022,1.345,.044],[-.03,1.285,.046],[-.07,1.285,.046]]){ const h=B.hit('side',z,y); if(h) wisp(blueT,h,[.4,-1,-.15],l,.0105,.012); }
for(const [z,y] of [[.0,.8],[-.035,.775],[.035,.765],[.0,.745],[-.06,.74]]){ const h=B.hit('side',z,y); wisp(blueT,h,[0,-1,-.1],.05,.0095,.009); }
for(const [x,y,l] of [[0,1.43,.055],[.026,1.427,.052],[.048,1.42,.05],[.013,1.4,.055],[.04,1.395,.052],[.066,1.385,.05],[0,1.37,.06],[.03,1.365,.058],[.058,1.36,.054],[.086,1.35,.05],[.014,1.335,.06],[.045,1.33,.056],[.075,1.322,.05]]){ const h=B.hit('front',x,y); if(h) wisp(goldT,h,[x*2.2+rr(-.12,.12),-1,.1],l*rr(.9,1.15),.0115,.011,x>0); }
for(const [x,y,l] of [[0,1.285,.075],[.016,1.3,.066],[.032,1.31,.06],[.01,1.262,.05]]){ const h=B.hit('front',x,y); if(h) wisp(goldT,h,[-x*4,-1,.1],l,.0105,.006,x>0); }
const chin=[]; for(const [x,z,l,q] of [[.008,.112,.03,.0],[.021,.106,.043,.2],[.034,.094,.031,.5],[.042,.08,.02,.7],[.028,.085,.03,.3],[.012,.095,.036,.1]]){ const a=[x,1.487,z-.008], b=[x+q*.02,1.482-l,z-.004]; chin.push(tube([a,mix(a,b,.5),b],[.013,.0115,.0015],M)); }

/* ---- paint ---- */
// yellow front: thin slabs with a ragged edge. y, half width, back edge z
const GOLD=[[.64,.03,.09],[.68,.052,.09],[.74,.078,.1],[.79,.095,.118],[.85,.112,.12],[.9,.122,.108],[.95,.124,.1],[1,.118,.098],[1.05,.114,.098],[1.1,.121,.095],[1.15,.138,.085],[1.2,.17,.062],[1.26,.17,.055],[1.31,.148,.052],[1.35,.118,.05],[1.39,.09,.045],[1.43,.075,.035],[1.52,.075,.03]];
const gold=[]; for(let y=.64,i=0;y<1.52;y+=.009,i++){ const [w,z]=lookup(GOLD,y), saw=((i*.62)%1)*.014-.007+rr(-.003,.003), W=Math.max(.01,w+saw), Z=z-saw; gold.push({type:'box',at:[0,r4(y),r4((Z+.32)/2)],size:[r4(W),.02,r4((.32-Z)/2)]}); }
const strokes=(view,n,box,ok,dir,r,l)=>{ const o=[]; for(let i=0,g=0;i<n&&g<n*20;g++){ const u=rr(box[0],box[1]),y=rr(box[2],box[3]),h=B.hit(view,u,y); if(!h||h.facing<.45||!ok(h.p)) continue; const d=dir(h.p),a=h.p,b=add(a,norm(add(d,h.n,-dot(d,h.n))),l*rr(.7,1.3)); o.push(cap(a,b,r*.75,r*.2)); i++; } return o; };
const isGold=p=>{ const [w,z]=lookup(GOLD,p[1]); return p[1]>.64&&Math.abs(p[0])<w-.006&&p[2]>z+.008; }, isBlue=p=>!(p[1]>.62&&Math.abs(p[0])<lookup(GOLD,p[1])[0]+.012&&p[2]>lookup(GOLD,p[1])[1]-.012);
const down=p=>[p[0]*.6,-1,0];
const lightB=[...strokes('front',130,[-.24,.24,.48,1.36],isBlue,down,.0055,.03),...strokes('back',150,[-.24,.24,.48,1.3],isBlue,down,.0055,.03),...strokes('side',90,[-.11,.15,.48,1.34],isBlue,down,.0055,.03),...strokes('side2',90,[-.11,.15,.48,1.34],isBlue,down,.0055,.03)];
const darkB=[...strokes('front',90,[-.24,.24,.48,1.3],isBlue,down,.005,.028),...strokes('back',100,[-.24,.24,.48,1.3],isBlue,down,.005,.028),...strokes('side',60,[-.11,.15,.48,1.3],isBlue,down,.005,.028),...strokes('side2',60,[-.11,.15,.48,1.3],isBlue,down,.005,.028)];
const lightG=strokes('front',130,[-.15,.15,.68,1.36],isGold,down,.005,.028), darkG=strokes('front',90,[-.15,.15,.68,1.36],isGold,down,.0045,.026);
const crease=[tube(B.on('front',curve([[.146,1.185],[.11,1.163],[.07,1.162],[.035,1.178],[.012,1.2]],3)),.009,M)];
const groin=tube(B.on('front',curve([[.122,.868],[.085,.825],[.045,.782],[.012,.762]],3)),.0038,M);
// cheek dashes, brow and lid lines, read off the side view
const FS=F0, dash=(z,y,l,t)=>{ const a=FS.on('side',[[z-l,y-l*t],[z+l,y+l*t]]); return cap(a[0],a[1],.0021,.0021,M); };
const dashes=[[.047,1.598,.006,-.35],[.063,1.588,.006,0],[.036,1.58,.006,-.1],[.052,1.576,.0025,-.3],[.085,1.58,.006,.1],[.107,1.579,.005,.25],[.123,1.582,.003,.5],[.061,1.567,.007,.1],[.088,1.563,.006,.15],[.113,1.565,.005,.35],[.13,1.572,.003,.5],[.137,1.59,.0025,.6]].map(q=>dash(...q));
const near=[cap(F0.on('front',[[.034,1.622]])[0],F0.on('front',[[.0365,1.612]])[0],.0022,.0022,M)];
const lid=tube(steps(35,150,11.5).map(a=>{ const p=add(add(lashAt(a*D,0),e2,.0085*Math.sin(a*D)),e1,.004*Math.cos(a*D)), h=F0.hit('front',p[0],p[1]); return h?h.p:p; }),.0019,M);

const HS=solid({Hair:{shapes:hair,blend:.02}});
// strands follow the hair: back from the brow over the crown, then down and slightly backwards
const hs=(view,k,box,flow,l0,l1,w)=>{ const o=[]; for(let i=0,g=0;i<k&&g<k*25;g++){ const u=rr(box[0],box[1]),y=rr(box[2],box[3]),l=rr(l0,l1),P=[]; for(let j=0;j<7;j++){ const [a,b]=flow(u,y,l*j/6), h=HS.hit(view,a,b); if(!h||h.facing<.3||(P.length&&len(sub(h.p,P.at(-1)))>l*.45)) break; P.push(h.p); } if(P.length<7) continue; o.push(tube(P,[.0006,w*.7,w,w,w,w*.7,.0006])); i++; } return o; };
const fall=(u,y,t)=>[u*(1+t*.7),y-t], brow=(u,y,t)=>{ const d=norm([u,y-1.63]); return [u+d[0]*t,y+d[1]*t]; }, sweep=(z,y,t)=>{ const f=Math.max(0,Math.min(1,(z+.06)/.16)); return [z-t*(.35+.65*f),y-t*(.93-1.05*f)-t*t*2.2*f]; };
const hairDark=[...hs('back',60,[-.15,.15,1.25,1.68],fall,.08,.17,.0034),...hs('side',44,[-.13,.13,1.45,1.74],sweep,.07,.14,.0032),...hs('side2',44,[-.13,.13,1.45,1.74],sweep,.07,.14,.0032),...hs('front',26,[-.11,.11,1.685,1.74],brow,.035,.07,.003),...hs('front',12,[-.17,.17,1.48,1.6],fall,.06,.12,.0032)];
const hairLight=[...hs('back',46,[-.12,.12,1.6,1.72],fall,.04,.08,.0032),...hs('side',34,[-.1,.14,1.6,1.75],sweep,.04,.08,.003),...hs('side2',34,[-.1,.14,1.6,1.75],sweep,.04,.08,.003),...hs('front',26,[-.09,.09,1.69,1.73],brow,.025,.05,.0028)];
const HB='#3a7ab3';
const recipe={name:'Macaw v2',about:'The mascot, version 2. Anthro blue-and-gold macaw, 1.8 tall, facing +z, arms lowered. Matched to the front, side and back sheet. Hair, face, beak, eyes, wings, tail, tufts and legs are separate objects.',detail:.0055,parts:[
 {name:'Body',color:'#3d8fc6',blend:.03,smooth:5,detail:.0076,shapes:body,paint:[
  {color:'#2f74ae',soft:.09,shapes:[ell([0,1,-.02],[.24,.11,.07]),ell([0,.47,.02],[.25,.045,.2])]},
  {color:'#f6c44c',soft:.008,shapes:gold},
  {color:'#d99a35',soft:.02,shapes:[...crease,ell([0,1.455,.1],[.075,.036,.06])]},{color:'#c48a34',soft:.005,shapes:[groin,ell([0,.968,.183],[.0035,.013,.012])]},{color:'#e3a53c',soft:.03,shapes:[ell([0,.72,.1],[.06,.05,.1])]},
  {color:'#52a3d4',layer:'Fur light',soft:.006,shapes:lightB},{color:'#3480b8',layer:'Fur dark',soft:.006,shapes:darkB},{color:'#ffd36a',layer:'Fur light',soft:.006,shapes:lightG},{color:'#eab545',layer:'Fur dark',soft:.006,shapes:darkG}]},
 {name:'Body tufts',color:'#3d8fc6',blend:.004,smooth:2,detail:.0056,shapes:blueT,paint:[{color:'#2f74ae',soft:.05,shapes:[ell([0,.43,.02],[.25,.03,.2])]}]},
 {name:'Chest tufts',color:'#f6c44c',blend:.004,smooth:2,detail:.0043,shapes:goldT,paint:[{color:'#d99a35',soft:.03,shapes:[ell([0,1.445,.1],[.075,.03,.06])]}]},
 {name:'Face',color:'#f5eaed',blend:.03,smooth:4,detail:.0033,shapes:face,paint:[{color:'#d8c6d6',soft:.022,shapes:[ell([0,1.478,.05],[.13,.028,.1]),ell([.118,1.55,.03],[.025,.08,.035],M)]},{color:'#e8d2dc',soft:.018,shapes:[ell(add(S,[0,.034,0]),[.04,.014,.03],M)]},{color:'#a58fa3',soft:.002,shapes:[lid]},{color:'#1b1c22',layer:'Cheek marks',soft:.0014,shapes:[...dashes,...near]}]},
 {name:'Upper beak',color:'#3b3c41',blend:.01,smooth:4,detail:.0036,shapes:upper,paint:[{color:'#26272b',soft:.02,shapes:[ell([0,1.45,.2],[.03,.03,.03]),ell([.055,1.54,.13],[.02,.02,.025],M)]},{color:'#7d7a78',soft:.006,shapes:[tube([[0,1.625,.2],[0,1.59,.2285],[0,1.555,.243],[0,1.52,.243],[0,1.485,.231]],.0028)]},{color:'#141416',soft:.003,shapes:[ell([.03,1.607,.186],[.02,.0085,.0055],M)]}]},
 {name:'Lower beak',color:'#313237',blend:.012,smooth:4,detail:.0034,shapes:lower},
 {name:'Tongue',color:'#7c3a3c',blend:.01,smooth:3,detail:.0026,shapes:[ell([0,1.507,.164],[.027,.009,.026])]},
 {name:'Eyes',color:'#ffffff',blend:0,smooth:2,detail:.0034,shapes:[ball(C,R,M)],paint:eyePaint},
 {name:'Eyelashes',color:'#14151d',blend:.002,smooth:2,detail:.0018,shapes:lashes},
 {name:'Hair',color:HB,blend:.02,smooth:3,detail:.0055,shapes:hair,paint:[{color:'#4a92c9',soft:.07,shapes:[ell([0,1.72,.05],[.12,.05,.13])]},{color:'#2a5f9c',soft:.12,shapes:[ell([0,1.18,-.1],[.25,.13,.2])]},{color:'#29609f',layer:'Strands',soft:.005,shapes:hairDark},{color:'#5c9fd1',layer:'Sheen',soft:.005,shapes:hairLight}]},
 {name:'Chin feathers',color:'#1b1b1f',blend:.003,smooth:2,detail:.0034,shapes:chin},
 {name:'Legs',color:'#8b776b',blend:.012,smooth:4,detail:.0058,shapes:feet,paint:[{color:'#6c5a55',soft:.06,shapes:[ell([.1,.44,0],[.1,.05,.12],M),ell([.1,.3,-.08],[.08,.16,.035],M)]},{color:'#a18c7d',soft:.03,shapes:[ell([.128,.22,.045],[.026,.15,.03],M)]},{color:'#55443f',layer:'Scales',soft:.002,shapes:scute}]},
 {name:'Claws',color:'#2c2b2f',blend:0,smooth:2,detail:.0038,shapes:claws},
 {name:'Flight feathers',color:'#3767ae',feathers:flight,paint:[{color:'#3f86c2',soft:.12,shapes:[ell([.36,.92,-.03],[.2,.15,.16],M)]}]},
 {name:'Wing coverts',color:'#3f86c0',feathers:[...cov1,...under]},
 {name:'Small coverts',color:'#489bcd',feathers:[...cov2,...under2]},
 {name:'Arm coverts',color:'#3d8fc6',feathers:cov3},
 {name:'Feather edges',color:'#1f4275',feathers:[...flight,...cov1,...cov2,...cov3,...under,...under2,...tw,...tc].map(rim)},
 {name:'Tail',color:'#3470b8',feathers:tw,paint:[{color:'#3d8fc6',soft:.25,shapes:[ell([0,.8,-.14],[.2,.2,.2])]}]},
 {name:'Tail gold',color:'#eeb23f',feathers:ty,paint:[{color:'#4f94ad',soft:.09,shapes:[ell([0,.285,-.4],[.2,.075,.12])]}]},
 {name:'Tail gold edges',color:'#8f6420',feathers:ty.map(rim)},
 {name:'Tail coverts',color:'#3d8fc6',feathers:tc},
]};
save(process.argv[2]||'macaw-v2.json',recipe);
