// Worked example: the dalmatian adventurer, from a front / side / back sheet.
//   node tools/examples/dalmatian.mjs body.json
// Then dalmatian-paws.mjs swaps in the detailed hands and feet; examples/dalmatian.json is that result.
// The order to copy: 1 type in the measured outlines, 2 loft body and limbs to them, 3 build the
// head on its own finer part, 4 put mouth, brows and spots ON the finished surface, 5 list the
// parts. It scored 95 / 94 / 96% in tools/compare.mjs.
// The numbers are sheet pixels (y down from the top, feet at 700); p() and n() turn them into
// recipe units. With tools/measure.mjs you get recipe units straight away and can skip that.
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url'; import {ell as E,cap as C,tube as T,loft as L,lookup as interp,curve as smoothPath,steps as range,solid,save} from '../kit.mjs';
const U=.003, p=(x,y,z)=>[x*U,(700-y)*U,z*U], n=v=>Math.round(v*U*1e4)/1e4;
const ell=(x,y,z,a,b,c,o)=>E(p(x,y,z),[a*U,b*U,c*U],o), cap=(a,b,r,r2=r,o)=>C(p(...a),p(...b),r*U,r2*U,o), tube=(P,r,o)=>T(P.map(q=>p(...q)),Array.isArray(r)?r.map(v=>v*U):r*U,o);
const loft=(rows,thick,blend,axis,mirror)=>L(rows.map(q=>({c:p(...q.c),h:q.h.map(v=>v*U)})),{axis,thick:thick*U,blend:blend*U,mirror});

/* measured outlines: y, half width, back z, front z */
const TORSO=[[196,30,-27,30],[208,30.5,-25,34],[220,30.5,-27,37],[232,31.5,-30,37],[244,37,-34,36],[256,46,-38,37],[268,54,-41,41],[280,59,-44,46],[292,62.5,-45,51],[304,64,-45,56],[316,64,-44,59],[328,61.5,-43,61],[340,60,-41,60],[352,58,-39,59.5],[364,56,-38,60],[376,55,-38,60],[388,54,-38,59.5],[400,54,-39.5,59],[412,55.5,-42,58],[424,57.5,-45,57],[436,59.5,-47,55],[448,61,-48,53],[460,62,-46,50],[472,58,-42,46],[484,46,-37,41],[496,34,-32,36]];
// y, inner x, outer x, back z, front z
const LEG=[[470,4,64,-46,44],[484,6,67,-44,41],[496,9,69,-40,38],[508,13,70,-38,38],[520,15.5,70.5,-34,38],[532,14.5,69.5,-31,38],[544,17.5,68,-28,36],[556,20,66.5,-26,35],[568,22.5,64.5,-25,33],[580,23.5,62,-27,26],[592,25.5,59,-29,16],[604,27,56,-33,6],[616,27,53.5,-39,-2],[628,26,54.5,-42,-6],[640,28,55,-37,-4],[652,30,56.5,-31,2],[664,31,59,-27,8],[676,31,60,-22,10],[688,31,60,-17,10]];
// x, top y, bottom y, back z, front z
const ARM=[[48,253,322,-33,28],[56,254,318,-30,24],[64,256,312,-27,20],[72,257.5,307,-25,15],[80,258.5,306.5,-24,11],[96,264,306,-24,8],[112,267,305,-23,8],[128,269,306,-22,9],[144,270.5,305.5,-20,10],[160,273,303.5,-18,10],[176,276,301,-16,8],[192,277,300.5,-16.5,7],[204,279,300,-21,8]];
const torso=loft(range(192,489,11).map(y=>{ const [w,b,f]=interp(TORSO,y); return {c:[0,y,(b+f)/2],h:[w,(f-b)/2]}; }),25,15,'y');
const legs=loft(range(478,675,10.3).map(y=>{ const [i,o,b,f]=interp(LEG,y); return {c:[(i+o)/2,y,(b+f)/2],h:[(o-i)/2,(f-b)/2]}; }),20,11,'y',true);
const arms=loft(range(52,202,10).map(x=>{ const [t,b,k,f]=interp(ARM,x); return {c:[x,(t+b)/2,(k+f)/2],h:[(b-t)/2,(f-k)/2]}; }),20,11,'x',true);
legs[0].blend=n(12); arms[0].blend=n(14); arms[1].blend=n(12);

const feet=[ell(45.5,683,-6,15,16,17,{mirror:true,blend:n(8)}), ell(52,681,12,21,16,20,{mirror:true,blend:n(8)}), cap([51,672,15],[43,652,-9],11,11,{mirror:true,blend:n(9)}),
  ...[[36,31,6.2],[46.5,35,7],[58,34.5,7],[68.5,29,6.4]].flatMap(([x,z,w])=>[ell(x,683,z-4,w+.8,16.5,15,{mirror:true,blend:n(2)}), cap([x*.6+21,676,z-18],[x,676,z-4],w-.4,w,{mirror:true,blend:n(2.5)})])];
const Zf=[13,-1,-15,-28.5]; // fingers, front to back
const hands=[ell(212,289.5,-4,20,11,20,{mirror:true,blend:n(8)}), ell(226,290.5,-8,17,11.5,25,{mirror:true,blend:n(7)}),
  ...Zf.flatMap((z,i)=>{ const L=[246,250,249,244][i]; return [cap([226,290,z*.95],[L-9,291,z],8.5,8,{mirror:true,blend:n(2)}), ell(L-5,293.5,z,9.5,11.2,7,{mirror:true,blend:n(2)})]; }),
  cap([206,294,8],[216,301,16],7.5,7.2,{mirror:true,blend:n(4)})];
const body=[...torso,...legs,...arms,...feet,...hands];

/* head */
const headShapes=[ell(0,150,-20+38,49,48,52,{}), ell(0,138,18,46,36.5,49,{blend:n(8)}), ell(0,172,14,43,31,42,{blend:n(14)}),
  cap([0,185,50],[0,186.5,92],27.5,21.5,{blend:n(16)}), ell(0,178,94,20,16,21,{blend:n(9)}), ell(10.5,189,91,17,14.5,18,{mirror:true,blend:n(8)}),
  cap([0,163,56],[0,175,95],11.5,9,{blend:n(9)}), ell(0,203,72,21,11,30,{blend:n(8)}), ell(28,180,42,17,16,20,{mirror:true,blend:n(9)}),
  ell(24.5,151.5,48,15.6,13.6,17.2,{mirror:true,blend:n(4)}),
  ell(20,140,56,15,5,12,{mirror:true,blend:n(7)}),
  ...torso.slice(0,6).map((q,i)=>({...q,size:q.size.map((v,k)=>k===1?v:Math.round((v+[.6,.5,.35,.05,-.7,-2][i]*U)*1e4)/1e4),blend:n(i?15:16)})) ];
// sockets: the eyeballs show through these openings, leaving lids around them
headShapes.push(ell(24.2,150.4,66,12,9.8,14,{cut:true,mirror:true,blend:n(1.2)}));
const skull=solid({Head:{shapes:headShapes,blend:n(8)}}), px=q=>[q[0]/U,700-q[1]/U,q[2]/U];
const front=(x,y,lift=0)=>px(skull.on('front',[[x*U,(700-y)*U]],{lift:lift*U})[0]), side=(z,y)=>px(skull.on('side',[[z*U,(700-y)*U]])[0]);
// mouth: from the lip under the nose, round the muzzle to the smile corner
const lip=[[0,203.5],[6,204.8],[12,206.5]].map(([x,y])=>front(x,y));
const smile=[[86,206.5],[78,206],[70,204],[63,200.5],[58,196.5],[54.5,192.5]].map(([z,y])=>side(z,y));
const mouth=smoothPath([...lip,...smile],4);
const phil=range(190,204,3).map(y=>front(0,y));
headShapes.push(tube(mouth,1.5,{cut:true,mirror:true,blend:n(1.6)}), tube(phil,1.1,{cut:true,blend:n(1.6)}));

/* ears: y, front edge x z, back edge x z. The flap folds out, then tips forward. */
const EAR=[[110,33,27,43,8],[116,40,29,50,1],[124,44,30.5,57.5,-8],[130,46,31,65,-17],[136,47,31,71.5,-24],[142,48,31,77,-29],[148,48.5,31,81,-30],[154,49,31,82,-29],[160,49,31,81,-26],[166,50,30.5,78,-22],[172,51,30,74.5,-17],[178,52,29,71,-11],[184,54,28,68.5,-3],[190,57,26,66,5],[196,60,24,63.5,13],[200,61.5,21.5,62.5,18]];
const earRow=y=>{ const [a,b,c,d]=interp(EAR,y), L=Math.hypot(c-a,d-b), t=Math.min(.48,2.7/L); return [[a+(c-a)*t,y,b+(d-b)*t],[(a+c)/2+1.8,y,(b+d)/2+1],[c-(c-a)*t,y,d-(d-b)*t]]; };
const ears=range(112,197.6,2.45).map(y=>tube(earRow(y),2.7,{mirror:true})); ears.unshift(cap([34,118,24],[42,113,14],5,4,{mirror:true}));

/* tail */
const tail=smoothPath([[0,452,-34],[0,466,-50],[0,482,-66],[0,496,-84],[0,505,-110],[0,501.5,-150],[0,488,-170]],4);
const tailR=tail.map((_,i)=>{ const t=i/(tail.length-1); return interp([[0,14],[.3,13.6],[.5,13],[.66,12.2],[.83,9.8],[.93,6.8],[1,3.6]],t)[0]; });

/* spots: measured on the sheet, then placed on the solid */
const S=solid({Body:{shapes:body,blend:n(5)},Head:{shapes:headShapes,blend:n(8)},Ears:{shapes:ears,blend:n(3)},Tail:{shapes:[tube(tail,tailR)],blend:0}});
const here=path.dirname(fileURLToPath(import.meta.url)), marks=JSON.parse(fs.readFileSync(path.join(here,'dalmatian.marks.json')));
const {paint,used,dropped}=S.place(Object.fromEntries(Object.entries(marks).map(([v,l])=>[v,l.filter(m=>!m.ear)])),{noMirror:['Tail'],skip:(v,m,part)=>part==='Ears'||(v==='back'&&part==='Body'&&Math.abs(m.at[0])<.048&&m.at[1]<.705)});
// The ear patches are odd shapes, so each is several overlapping circles, seen from the side.
for(const m of marks.side) for(const [z,y,r] of m.ear||[]){ const h=S.hit('side',z,y); if(h?.part==='Ears') paint.Ears.push({type:'sphere',at:h.p.map(v=>Math.round(v*1e4)/1e4),r:Math.round((r+.0036)*1e4)/1e4,mirror:true}); }
console.log('spots placed',used,'left out (seen better in another view)',dropped);

/* recipe */
const FUR='#efece8', INK='#1d1b1c', spot=(l,soft=2)=>({color:INK,layer:'Spots',soft:n(soft),shapes:l});
const claw=[...[[36,41,6],[46.5,45.5,7],[58,45,7],[68.5,39.5,6]].map(([x,z])=>cap([x,694,z-2],[x,698,z-1],2.4,1.9,{mirror:true})),...Zf.map((z,i)=>cap([[251,255,254,249][i]-.5,300,z],[[251,255,254,249][i]-2,304,z],2.4,2.1,{mirror:true}))];
const pads=[ell(220,303,-7,11,4.5,15,{mirror:true}),...Zf.map((z,i)=>ell([238,242,241,236][i],306,z,7,3.6,5,{mirror:true})),ell(215,309.5,16,6,3,5,{mirror:true})];
const ringPts=r=>range(0,24,1).map(i=>{ const a=i/24*2*Math.PI; return [26.3+Math.cos(a)*r,152+Math.sin(a)*r,82-Math.max(0,Math.cos(a))*3]; });
const brow=smoothPath([[41,137.5],[36,130.5],[28,127.2],[22,126.4],[14.5,126]].map(([x,y])=>{ return front(x,y,.3); }),4);
const eyeC=[24.2,150.5,52.2], er=13.2, on=(dx,dy,k=0)=>[eyeC[0]+dx,eyeC[1]+dy,eyeC[2]+Math.sqrt(er*er-dx*dx-dy*dy)+k];
const eyePaint=[]; for(const sx of [1,-1]){ const M=q=>({...q,at:[sx*q.at[0],q.at[1],q.at[2]]}), sp=(dx,dy,r)=>M({type:'sphere',at:p(...on(dx,dy)),r:n(r)}); eyePaint.push([['#3a2015',sp(-1.6,.4,6.9)],['#693a1f',sp(-1.6,.4,6.1)],['#8d5531',sp(-1.6,2.6,3.6)],['#0d0a0a',sp(-1.6,.4,3.3)],['#ffffff',{type:'sphere',at:p(sx*(eyeC[0])+(-1.6*sx)+2.3,eyeC[1]-2.2,on(-1.6,-2.2)[2]),r:n(1.5)}]]); }
const inner=range(152,190,3.5).map(y=>{ const [A,,B]=earRow(y), t=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k), d=Math.hypot(B[0]-A[0],B[2]-A[2]), N=[(B[2]-A[2])/d,0,-(B[0]-A[0])/d], q=k=>t(A,B,k).map((v,i)=>v+N[i]*4.6); return cap(q(.14),q(.76),5,5,{mirror:true}); });
const innerDark=[...range(126,150,3),...range(180,199,3)].map(y=>{ const [A,,B]=earRow(y), up=y<152, d=Math.hypot(B[0]-A[0],B[2]-A[2])||1, N=[(B[2]-A[2])/d,0,-(B[0]-A[0])/d], q=k=>A.map((v,i)=>v+(B[i]-v)*k+N[i]*4.6); return cap(q(up?.3:.8),q(1),4.6,4.6,{mirror:true}); });
const recipe={name:'Dalmatian adventurer',about:'Anthro dalmatian with round glasses, 1.8 tall, T-pose, facing +z. Matched to the front, side and back drawings. Spots are a paint layer on the Body, Head, Ears and Tail; the glasses, eyes, nose, eyebrows, ears and tail are their own objects.',detail:.005,parts:[
  {name:'Body',color:FUR,blend:n(5),smooth:9,detail:.005,shapes:body,paint:[{color:'#5a4039',layer:'Pads and claws',soft:n(1.2),shapes:[...pads,...claw]},spot(paint.Body)]},
  {name:'Head',color:FUR,blend:n(8),smooth:4,detail:.004,shapes:headShapes,paint:[{color:'#cfc4bd',soft:n(9),shapes:[ell(24.2,150.5,64,14,12,12,{mirror:true})]},{color:'#2a1f1e',soft:n(1.1),shapes:[tube(mouth,[...mouth.keys()].map(i=>i>mouth.length-4?1.1:1.9),{mirror:true}),tube(phil,1.5)]},spot(paint.Head)]},
  {name:'Nose',color:'#29262a',blend:n(4),smooth:3,detail:.0026,shapes:[ell(0,174.5,110.5,15.5,9,11.5,{}),ell(0,180.5,113,11.5,10.5,10.5,{}),ell(9,176,108,7.5,7,9,{mirror:true}),ell(6.3,181,124.5,3,2.7,4,{mirror:true,cut:true,blend:n(1.2)}),cap([10,182,121],[15,179.5,114],1.3,.9,{mirror:true,cut:true,blend:n(1)})],paint:[{color:'#0c0b0c',soft:n(1),shapes:[ell(6.3,181,122,3.2,2.9,4.5,{mirror:true})]}]},
  {name:'Eyes',color:'#f7f4f0',blend:0,smooth:2,detail:.0026,shapes:[{type:'sphere',at:p(...eyeC),r:n(er),mirror:true}],paint:eyePaint[0].flatMap(([c,q],i)=>[{color:c,soft:n(i===4?.6:.9),shapes:[q,eyePaint[1][i][1]]}])},
  {name:'Eyebrows',color:'#221f20',blend:n(1),smooth:2,detail:.0025,shapes:[tube(brow,brow.map((_,i)=>0.9+1.8*Math.sqrt(i/(brow.length-1))),{mirror:true})]},
  {name:'Ears',color:FUR,blend:n(3),smooth:6,detail:.0038,shapes:ears,paint:[spot([...paint.Ears,tube(range(114,132,3).map(y=>earRow(y)[0]),[4,4.5,5,5,4.5,4,3],{mirror:true})],2.6),{color:'#c4908b',layer:'Inner ear',soft:n(1.6),shapes:inner},spot(innerDark,2.6)]},
  {name:'Tail',color:FUR,blend:0,smooth:4,detail:.005,shapes:[tube(tail,tailR)],paint:[spot(paint.Tail)]},
  {name:'Glasses',color:'#74432f',blend:n(.6),smooth:2,detail:.0019,shapes:[tube(ringPts(16.3),.85,{mirror:true}),tube(smoothPath([[-10.4,148.5,82],[-6,145.6,84],[0,144.6,84.8],[6,145.6,84],[10.4,148.5,82]],3),.95),tube([[42.4,149,79],[46.5,148.5,77],[49.6,148.5,70],[51.2,148.5,50],[51.5,148.5,28]],.95,{mirror:true})]},
]};
save(process.argv[2]||'dalmatian.json',recipe);
