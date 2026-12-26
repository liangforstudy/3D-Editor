// Snow leopard taur: an upright torso on a snow leopard's four-legged body, one skin from nose to tail tip.
//   node tools/examples/snow-leopard.mjs out.json          the amputee form
//   node tools/examples/snow-leopard.mjs out.json arms     the form with arms and legs
// Measured from three sheets (body: front, side, back; body: top, bottom; head close-up). Every spot was traced off them by
// machine: snow-leopard.marks.json holds circles as [across, height, radius] for each view.
// Two forms, both by design. The amputee form floats: the arms are drawn in to rounded shoulders and there are
// no legs, just soft swells where they would start. Don't add limbs to it. Every sheet shows the legs.
// Her form with arms is the same body with forearms and hands added; no sheet shows those, so they are made up,
// with fingers taken from the dalmatian's (which came from close-ups).
// The coat is smooth on purpose: a fur layer can go on top.
import fs from 'fs'; import {ell,ball,cap,tube,curve,loft,lookup,solid,steps,save} from '../kit.mjs';
const ARMS=process.argv[3]==='arms', LIMBS=ARMS;
const M={mirror:true}, on=(joint,L)=>L.map(s=>s.cut?s:{...s,joint}), add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), norm=v=>{ const l=Math.hypot(...v); return v.map(x=>x/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const GREY='#beb6a9', DARK='#a59c8e', WARM='#c9bda8', CREAM='#e4ded1', WHITE='#f1eee6', SPOTS=['#322b25','#4d443b','#776e62'], FILL='#948a7b', SOLE='#6c6358', INK='#1d1815';
const TORSO=['Front','Fold','Waist','Ribs','Chest','Neck','Head'], BARREL=['Front','Back','Hips'], FORE=['Front','Front leg','Front elbow','Front wrist'], HIND=['Hips','Hip','Knee','Hock'], TAIL=['Hips','Tail 1','Tail 2','Tail 3','Tail 4','Tail 5','Tail 6'], ARM=['Chest','Shoulder'];

/* ---- upright torso and neck ---- y, half width, back, front */
const T=[[.5,.19,-.2,.075],[.56,.215,-.2,.125],[.62,.226,-.2,.15],[.68,.23,-.2,.17],[.74,.228,-.2,.178],[.8,.222,-.2,.192],[.86,.215,-.19,.2],[.9,.207,-.17,.205],[.93,.198,-.15,.206],[.96,.19,-.125,.206],[1.0,.181,-.101,.208],[1.05,.175,-.098,.21],[1.1,.18,-.112,.213],[1.15,.192,-.128,.214],[1.2,.203,-.145,.216],[1.25,.207,-.158,.206],[1.3,.203,-.165,.197],[1.35,.192,-.163,.18],[1.4,.17,-.156,.155],[1.44,.146,-.147,.13],[1.48,.13,-.126,.118],[1.52,.124,-.112,.105],[1.56,.12,-.099,.1],[1.6,.115,-.09,.1]];
const torso=loft(steps(.56,1.58,.051).map(y=>{ const [x,b,f]=lookup(T,y); return {c:[0,y,(b+f)/2],h:[x,(f-b)/2]}; }),{thick:.1,blend:.066});
/* ---- cat body ---- z, bottom, top, half width */
const B=[[.1,.52,.8,.2],[.04,.475,.88,.228],[-.03,.45,.93,.236],[-.12,.437,.95,.236],[-.2,.428,.936,.228],[-.28,.425,.921,.222],[-.36,.424,.914,.214],[-.44,.43,.923,.208],[-.52,.452,.931,.206],[-.6,.474,.936,.211],[-.68,.49,.939,.222],[-.75,.505,.924,.23],[-.8,.52,.908,.23],[-.85,.55,.888,.226],[-.9,.6,.858,.2],[-.94,.65,.82,.165]];
const barrel=loft(steps(.05,.93,.055).map(t=>{ const z=-t+.05, [b,t2,x]=lookup([...B].reverse().map(r=>[...r]),z); return {c:[0,(b+t2)/2,z],h:[x,(t2-b)/2]}; }),{axis:'z',thick:.105,blend:.07});
/* ---- legs ---- y, inner x, outer x, back z, front z */
const F=[[.05,.046,.186,-.122,.0],[.121,.05,.18,-.137,-.002],[.149,.056,.177,-.141,-.008],[.205,.06,.183,-.143,-.009],[.261,.064,.191,-.153,-.009],[.317,.06,.204,-.17,-.006],[.372,.053,.214,-.18,-.001],[.428,.043,.223,-.194,.004],[.48,.042,.229,-.206,.014],[.54,.045,.232,-.215,.036],[.6,.05,.236,-.215,.06],[.66,.06,.236,-.2,.075]];
const H=[[.05,.1,.2,-.957,-.85],[.118,.095,.197,-.968,-.851],[.146,.09,.193,-.977,-.86],[.174,.086,.189,-.984,-.866],[.202,.08,.19,-.988,-.869],[.23,.083,.189,-.996,-.86],[.258,.089,.192,-.999,-.841],[.286,.09,.2,-.988,-.816],[.313,.084,.21,-.963,-.788],[.341,.078,.22,-.947,-.76],[.369,.071,.226,-.938,-.729],[.397,.067,.229,-.931,-.704],[.425,.055,.23,-.926,-.683],[.453,.042,.23,-.926,-.67],[.5,.026,.229,-.927,-.648],[.55,.02,.236,-.933,-.64],[.6,.02,.246,-.94,-.65],[.66,.03,.251,-.94,-.67],[.72,.05,.247,-.93,-.7]];
const leg=(tab,y0,y1,d)=>loft(steps(y0,y1,d).map(y=>{ const [a,b,k,f]=lookup(tab,y); return {c:[(a+b)/2,y,(k+f)/2],h:[(b-a)/2,(f-k)/2]}; }),{thick:.066,blend:.042,mirror:true});
const fore=leg(F,.07,.64,.034), hind=leg(H,.07,.7,.034);
/* ---- paws ---- a palm, then four fat toes, each split from the next by a crease */
const toe=(x,z,r,l,h,yaw=0)=>[cap([x-yaw*l,h*.62,z-l],[x,h*.5,z],r*.98,r*.92,{...M,blend:.007}),cap([x-yaw*l,r,z-l],[x,r*.97,z+.002],r,r*.97,{...M,blend:.007}),ell([x+yaw*.006,h*.47,z+.004],[r*.98,h*.47,r*1.18],{...M,blend:.008})];
const paw=(cx,cz,w,T)=>[ell([cx,.047,cz-.012],[w*.84,.047,.066],{...M,blend:.035}),ell([cx,.066,cz+.02],[w*.78,.036,.056],{...M,blend:.028}),...T.flat()];
const forePaw=paw(.134,-.042,.09,[toe(.068,.032,.0265,.045,.084,-.12),toe(.112,.052,.0285,.05,.095,-.03),toe(.161,.05,.0285,.05,.094,.06),toe(.203,.024,.026,.045,.08,.2)]);
const hindPaw=paw(.166,-.885,.076,[toe(.122,-.82,.023,.042,.08,-.1),toe(.158,-.8,.025,.046,.091,.02),toe(.198,-.805,.0245,.046,.09,.14),toe(.229,-.832,.0215,.04,.076,.24)]);
/* ---- tail ---- thick and even, up at the tip */
const TP=[[0,.8,-.88,.078],[0,.73,-.94,.074],[0,.645,-.973,.067],[0,.56,-.997,.0615],[0,.48,-1.014,.061],[0,.4,-1.038,.062],[0,.32,-1.082,.0645],[0,.25,-1.155,.0655],[0,.221,-1.24,.0675],[0,.238,-1.31,.0735],[0,.27,-1.345,.066]];
const tp=curve(TP,4), tail=[tube(tp.map(p=>p.slice(0,3)),tp.map(p=>p[3]),{blend:.05}),ell([0,.272,-1.343],[.066,.066,.063],{blend:.03})];
/* ---- shoulders, upper arms and muscles ---- */
const arms=!LIMBS?[cap([.06,1.488,-.055],[.17,1.418,-.055],.05,.06,{...M,blend:.05}),cap([.174,1.368,-.052],[.196,1.262,-.05],.074,.03,{...M,blend:.028})]:[cap([.06,1.492,-.055],[.215,1.4,-.055],.05,.068,{...M,blend:.05}),ell([.236,1.35,-.055],[.086,.088,.098],{...M,blend:.045}),cap([.24,1.33,-.06],[.261,1.186,-.068],.073,.056,{...M,blend:.035}),ell([.257,1.22,-.07],[.058,.08,.07],{...M,blend:.03})];
const muscle=[ell([.083,1.28,.138],[.1,.072,.079],{...M,blend:.014}),ell([.14,1.32,.075],[.08,.07,.09],{...M,blend:.035}),ell([.075,1.345,.11],[.095,.07,.075],{...M,blend:.04}),   // chest
  ...[[1.105,.05,.062],[1.0,.047,.05]].map(([y,x,h])=>ell([x,y,.153],[.052,h,.062],{...M,blend:.022})), ell([.052,.925,.15],[.055,.06,.062],{...M,blend:.04}),   // belly
  ell([.118,1.36,-.118],[.075,.085,.052],{...M,blend:.035}),ell([.112,1.2,-.078],[.08,.19,.052],{...M,blend:.07}),ell([.05,1.08,-.06],[.042,.14,.052],{...M,blend:.035}),   // back
  cap([.022,1.432,.112],[.19,1.425,.0],.014,.016,{...M,blend:.03})];                                                          // collar bones
const cat=[ell([.148,.7,-.075],[.086,.15,.115],{...M,blend:.05}),ell([.144,.7,-.79],[.096,.15,.14],{...M,blend:.05}),ell([.08,.6,.055],[.09,.1,.09],{...M,blend:.06})];
if(!LIMBS) cat.push(ell([.112,.59,-.07],[.09,.125,.115],{...M,blend:.09}),ell([.11,.635,-.76],[.095,.13,.14],{...M,blend:.09}));   // where legs would start
const grooves=[tube([[0,1.42,-.178],[0,1.3,-.186],[0,1.18,-.162],[0,1.07,-.126],[0,.99,-.122]],.017,{cut:true,blend:.03}),tube([[0,1.36,.212],[0,1.25,.232],[0,1.21,.238]],.012,{cut:true,blend:.02}),tube([[0,1.2,.236],[0,1.1,.236],[0,.985,.232]],.0135,{cut:true,blend:.018}),ell([0,.952,.21],[.007,.0085,.012],{cut:true,blend:.006})];

/* ---- head ---- from the close-up */
const skull=[ell([0,1.667,.05],[.126,.122,.128],{blend:.05}),ell([0,1.7,.115],[.088,.07,.104],{blend:.035}),ell([.082,1.622,.035],[.069,.09,.07],{...M,blend:.03}),ell([.088,1.588,.028],[.052,.058,.056],{...M,blend:.02}),ell([.062,1.612,.112],[.056,.05,.066],{...M,blend:.035}),
  cap([0,1.672,.172],[0,1.606,.226],.046,.034,{blend:.03}),ell([.045,1.698,.158],[.036,.021,.042],{...M,blend:.025}),
  ell([.0315,1.566,.212],[.0355,.0315,.046],{...M,blend:.012}),ell([0,1.585,.2],[.045,.036,.056],{blend:.025}),ell([0,1.526,.186],[.045,.034,.05],{blend:.012}),ell([.036,1.553,.15],[.042,.044,.06],{...M,blend:.025})];
// Eyes: a ball, a lid shell over it, and an almond opening cut along the way she looks.
const EC=[.0535,1.664,.147], ER=.0265, YAW=.56, ED=norm([Math.sin(YAW),-.02,Math.cos(YAW)]), EU=[Math.cos(YAW),0,-Math.sin(YAW)], EV=cross(ED,EU);
const eye=(u,v,r=ER)=>{ const w=Math.sqrt(Math.max(1e-6,r*r-u*u-v*v)); return add(add(add(EC,EU,u),EV,v),ED,w); };
const LID=[[-.0225,-.0075],[-.0165,.001],[-.0085,.0072],[0,.0092],[.009,.0092],[.017,.0066],[.0235,.0025]], LOW=[[.0235,.0025],[.0168,-.0065],[.008,-.0128],[-.001,-.0148],[-.0095,-.0135],[-.0165,-.0105],[-.0225,-.0075]];
const upL=curve(LID,4), loL=curve(LOW,4), almond=[...upL,...loL.slice(1,-1)];
const through=(u,v,r)=>{ const p=add(add(EC,EU,u),EV,v); return cap(add(p,ED,.004),add(p,ED,.033),r,r,M); };   // a line painted right through the lid
const lids=[ball(EC,ER+.0042,{...M,blend:.014})], eyeCuts=[...almond.map(([u,v])=>[u*.86,v*.8,.0032]),...[[-.011,-.002],[0,0],[.011,.001]].map(q=>[...q,.0085])].map(([u,v,r])=>cap(add(eye(u,v),ED,.02),add(eye(u,v),ED,-.006),r,r,{...M,cut:true,blend:.002}));
// Ears: ribs fanned from the root to a round rim, sunk in the middle to make a cup.
const RIM=curve([[.071,1.763,.082],[.095,1.785,.066],[.124,1.794,.04],[.1435,1.783,.018],[.153,1.762,.004],[.147,1.727,.002],[.132,1.687,.012]],4), EN=norm([.64,-.155,.75]), BA=[.074,1.752,.066], BZ=[.12,1.69,.016];
const earP=(i,k)=>{ const t=i/(RIM.length-1), base=add(BA,add(BZ,BA,-1),t), sag=Math.sin(Math.PI*t)*(k<.5?1:4*k*(1-k))**.8; return add(add(base,add(RIM[i],base,-1),k),EN,-.021*sag); };
const earI=RIM.map((_,i)=>i), ears=[...earI.map(i=>tube([0,.3,.6,.85,1].map(k=>earP(i,k)),[.013,.011,.0092,.0078,.0066],{...M,blend:.007})),tube(RIM,.007,{...M,blend:.005})];
const mouthL=[[0,1.551],[.012,1.5455],[.026,1.5385],[.04,1.5375],[.052,1.5395]], lipZ=[[.225,1.5405],[.2,1.5385],[.176,1.541],[.152,1.546]];

const skin0=[...on(TORSO,torso),...on(BARREL,barrel),...(LIMBS?[...on(FORE,fore),...on(HIND,hind),...on('Front wrist',forePaw),...on('Hock',hindPaw)]:[]),...on(TAIL,tail),...on(ARM,arms.slice(0,1)),...on('Shoulder',arms.slice(1)),...on(TORSO,muscle),...on(BARREL,cat),...on('Head',[...skull,...lids]),...on(['Head','Ear'],ears)];
const S0=solid({Body:{shapes:skin0,blend:.04}}), front=(P,l=0)=>S0.on('front',P,{lift:l}), side=(P,l=0)=>S0.on('side',P,{lift:l});
const mouth=[...front(curve(mouthL,4)),...side(lipZ.slice(1),0)], cutMouth=[tube(front(curve(mouthL,4)),.0034,{...M,cut:true,blend:.005}),tube([front([[0,1.57]])[0],front([[0,1.551]])[0]],.003,{cut:true,blend:.005})];
const shapes=[...skin0,...grooves,...eyeCuts,...cutMouth], S=solid({Body:{shapes,blend:.04}});

/* ---- spots ---- each traced mark goes on the surface from the view that sees it most squarely */
const marks=JSON.parse(fs.readFileSync(new URL('./snow-leopard.marks.json',import.meta.url))), taken=[], tone={0:[],1:[],2:[]}, fills=[], whisk=[];
const face=(p)=>p[1]>1.49&&p[2]>.0;
function put(list,view,{mirror=false,min=.45,grow=.0032,gap=.004,least=.005,test=()=>true}={}){ const c=[]; for(const m of list){ const h=S.hit(view,...m.at); if(h&&h.facing>=min&&test(h.p,m)&&!(view==='side'&&h.n[1]>.66&&h.p[2]<-.24)) c.push({m,h}); }
  for(const {m,h} of c){ if(taken.some(t=>t.v!==view&&Math.hypot(...t.p.map((v,k)=>v-h.p[k]))<t.r+m.r+gap)) continue;
    const sh=m.circles.map(([u,y,r])=>{ const q=S.hit(view,u,y); return q&&Math.hypot(...q.p.map((v,k)=>v-h.p[k]))<.09&&ball(q.p,Math.max(r+grow,least),mirror?M:{}); }).filter(Boolean); if(!sh.length) continue;
    taken.push({v:view,p:h.p,r:m.r}); if(mirror) taken.push({v:view,p:[-h.p[0],h.p[1],h.p[2]],r:m.r}); m.used=true; tone[face(h.p)?(m.tone>95?1:0):m.tone<84?0:m.tone<118?1:2].push(...sh); } }
const fill=(list,view,mirror)=>{ for(const m of list) for(const [u,y,r] of m.circles){ const h=S.hit(view,u,y); if(h&&h.facing>.5&&(view!=='back'||Math.abs(u)>.045)&&(view!=='side'||y<1.45||h.p[2]<-.05)&&taken.some(t=>t.v===view&&Math.hypot(...t.p.map((v,k)=>v-h.p[k]))<.06)) fills.push(ball(h.p,r+.004,mirror?M:{})); } };
put(marks.face,'front',{mirror:true,min:.25,grow:.0011,least:.0033,test:p=>p[0]<.092&&p[0]>.007}); put(marks.cheek,'side',{mirror:true,min:.4,grow:.0013,gap:.006,least:.0036,test:p=>p[0]>.09});
put(marks.top.spots,'top',{min:.62}); fill(marks.top.fills,'top',false);
put(marks.side.spots,'side',{mirror:true,min:.55,gap:.008}); put(marks.bottom.spots,'bottom',{min:.6,gap:.01}); put(marks.back.spots,'back',{min:.5}); put(marks.front.spots,'front',{min:.5});
fill(marks.side.fills,'side',true); fill(marks.back.fills,'back',false); fill(marks.front.fills.filter(m=>m.at[1]<1.4),'front',false);
for(const m of marks.whisker) for(const [u,y,r] of m.circles){ const h=S.hit('front',u,y); if(h) whisk.push(ball(h.p,Math.max(r,.0022),M)); }
for(const z of [-.36,-.41,-.63,-.67]) tone[0].push(ell(S.hit('top',0,z).p,[.014,.02,.022]));                              // the dark line down her back runs unbroken here
// Rosettes along the tail, spaced as in the view from above. That sheet shows it laid out straight, so
// they are placed by length along the tail (0 to 1), wrapped round its upper side.
const long=[0]; for(let i=1;i<tp.length;i++) long.push(long[i-1]+Math.hypot(...tp[i].slice(0,3).map((v,k)=>v-tp[i-1][k])));
const onTail=(f,a)=>{ const [x,y,z,rad]=lookup(long.map((l,i)=>[l/long.at(-1),...tp[i]]),f), P=lookup(long.map((l,i)=>[l/long.at(-1),...tp[i]]),f+.02), t=norm([0,P[1]-y,P[2]-z]), n=[0,-t[2],t[1]]; return add(add([x,y,z],n,Math.cos(a)*rad),[1,0,0],Math.sin(a)*rad); };
for(const [f,w] of [[.17,.4],[.27,.42],[.37,.42],[.48,.45],[.595,.48],[.71,.5]]){ const L=.021+.006*f; for(let i=0;i<5;i++){ const t=(i+.5)/5*2*Math.PI; tone[0].push(tube([t-.45,t,t+.45].map(q=>onTail(f+Math.cos(q)*L/long.at(-1),Math.sin(q)*w)),.0098)); } fills.push(ball(onTail(f,0),.02)); }

/* ---- her form with arms ---- built after the traced spots, so those land the same in both forms */
const armParts=[], armShapes=[], armCream=[];
if(ARMS){ const AX=[[.243,1.3,-.06,.066],[.262,1.19,-.068,.0575],[.283,1.1,-.07,.0505],[.305,1.02,-.061,.0535],[.331,.935,-.046,.0435],[.35,.87,-.035,.0355],[.356,.848,-.0315,.028]], ax=curve(AX,4), LIMB=['Shoulder','Elbow','Wrist'];
  armShapes.push(...on(LIMB,[tube(ax.map(p=>p.slice(0,3)),ax.map(p=>p[3]),{...M,blend:.035}),ell([.301,1.035,-.047],[.045,.075,.046],{...M,blend:.035})]));
  // The dalmatian's hand lies along +x, palm down. Hers hangs: along the forearm, palm to her side, thumb forward.
  const A=norm([.2,-1,.14]), Bk=norm(add([1,0,0],A,-A[0])), C=cross(A,Bk), W=[.353,.858,-.033], K=1.02;
  const H=(p,curl=0)=>{ let a=(p[0]-.6)*K, b=(p[1]-1.234)*K; const z=(p[2]+.0143)*K; if(a>.045){ const e=a-.045, t=curl*e/.12; a=.045+e*Math.cos(t); b-=e*Math.sin(t); } return add(add(add(W,A,a),Bk,b),C,z); };
  const dal=JSON.parse(fs.readFileSync(new URL('../../examples/dalmatian-open.json',import.meta.url))).parts, of=n=>dal.find(p=>p.name===n).shapes, move=(q,o={},k=1)=>({type:'tube',points:q.points.map(p=>H(p,.36).map(v=>+v.toFixed(4))),r:[q.r].flat().map(v=>+(v*K*k).toFixed(4)),...M,...o});
  const F5=of('Hands').filter(q=>q.type==='tube'), knuckle=i=>H(F5[i].points[0]);
  const palm=[tube([ax[14],ax[17],ax[20],W,H([.622,1.234,-.014])].map(p=>p.slice(0,3)),[.029,.0335,.0372,.037,.034],{...M,blend:.016}),...[0,1,2,3].map(i=>cap(H([.612,1.234,-.034+i*.0135]),knuckle(i),.0225,.0185,{...M,blend:.014})),
    cap(H([.607,1.222,.004]),H([.632,1.219,.022]),.0215,.018,{...M,blend:.014}),cap(H([.606,1.22,-.036]),H([.64,1.222,-.042]),.0175,.0145,{...M,blend:.014})];
  const cream=[tube(ax.slice(3).map(p=>[p[0]-p[3]*1.05,p[1],p[2]+.012]),ax.slice(3).map(p=>p[3]*.8),M),tube([H([.6,1.205,-.01]),H([.65,1.202,-.014]),H([.72,1.2,-.018],.36)],[.034,.044,.04],M)];
  armCream.push(...cream);
  // Spots: rosettes by the elbow, then plain spots that shrink towards the knuckles, as on her front legs. The inside stays pale.
  const limb=solid({Arm:{shapes:[...arms,...armShapes],blend:.035}}).distance, at=(t,a)=>{ const i=Math.min(ax.length-1.001,t*(ax.length-1)), k=i|0, u=i-k, p=ax[k].map((v,n)=>v+(ax[k+1][n]-v)*u); const d=[Math.cos(a),0,Math.sin(a)]; let q=add(p.slice(0,3),d,.14); for(let n=0;n<200;n++){ const e=limb(q); if(e<3e-4) break; q=add(q,d,-Math.max(e*.7,2e-4)); } return q; };
  let seed=7; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  for(const [t,a] of [[.42,-.9],[.5,.35],[.56,-1.55]]){ for(let i=0;i<5;i++){ const q=(i+.5)/5*2*Math.PI; tone[0].push(tube([q-.42,q,q+.42].map(e=>at(t+Math.cos(e)*.045,a+Math.sin(e)*.4)),.0092,M)); } fills.push(ball(at(t,a),.019,M)); }
  for(const [t,a,z] of [[.27,.55,1],[.28,-.5,1],[.3,-1.7,.9],[.34,.15,1.05],[.36,1.15,.95],[.35,-1.15,1],[.47,1.25,.95],[.44,-2.0,.9],[.585,-.55,1.1],[.6,1.0,1],[.63,.3,.95],[.64,-1.2,.95],[.66,-2.1,.8],[.695,.85,.85],[.7,-.25,.95],[.72,-1.6,.8],[.755,.35,.8],[.765,-.85,.8],[.77,1.3,.7],[.82,-.2,.72],[.83,.8,.68],[.835,-1.4,.66],[.885,.3,.62],[.89,-.75,.62]]){ const j=(rnd()-.5)*.5; tone[rnd()<.75?0:1].push(tube([at(t-.022*z,a-j*.4),at(t+.022*z,a+j*.4)],[.0115*z,.0096*z],M)); }
  const backs=[[.625,-.034],[.632,-.002],[.648,-.022],[.655,.012]].map(([x,z],i)=>tube([H([x-.004,1.26,z]),H([x+.004,1.259,z+.002])],[.0082,.007],M)), onFinger=[0,1,2,3].map(i=>{ const q=F5[i].points, m=q[Math.round(q.length*.42)]; return ball(H([m[0],m[1]+.017,m[2]],.36),.0065,M); });
  armParts.push({name:'Hands',color:GREY,shine:.12,detail:.0038,blend:.014,smooth:4,reach:.03,shapes:[...on(['Elbow','Wrist'],palm.slice(0,1)),...on('Wrist',palm.slice(1)),...F5.slice(0,4).flatMap(q=>on(['Wrist','Knuckles'],[move(q,{blend:.0045},1.06)])),...on(['Wrist','Thumb'],[move(F5[4],{blend:.012},1.06)])],handPaint:[cream,[...backs,...onFinger]]},
    {name:'Hand pads',color:'#4c423b',shine:.3,detail:.0042,blend:.006,shapes:[...on('Wrist',[[.652,-.041,.0165],[.667,-.017,.02],[.659,.009,.0155],[.609,-.036,.0155],[.612,.009,.018]].map(([x,z,k])=>ball(H([x,1.2165+k*.42,z]),k,M))),...of('Hand pads').filter(q=>q.type==='tube').flatMap((q,i)=>on(i<4?'Knuckles':'Thumb',[move(q,{blend:.001})]))]},
    {name:'Claws',color:'#5d5047',shine:.5,detail:.0022,blend:.002,shapes:of('Claws').slice(0,5).flatMap((q,i)=>on(i<4?'Knuckles':'Thumb',[move(q)]))});
  armParts.hand={H,W}; }

/* ---- colours ---- */
const box=(a,b)=>({type:'box',at:a.map((v,i)=>+((v+b[i])/2).toFixed(4)),size:a.map((v,i)=>+(Math.abs(v-b[i])/2).toFixed(4))});
const paint=[
  {color:DARK,soft:.12,shapes:[tube([[0,1.74,-.13],[0,1.5,-.2],[0,1.25,-.23],[0,1.03,-.17],[0,.99,-.3],[0,.99,-.6],[0,.95,-.86],[0,.8,-1.04],[0,.6,-1.09],[0,.42,-1.12]],[.07,.09,.11,.09,.1,.1,.1,.06,.05,.04])]},
  {color:WARM,soft:.1,shapes:[tube([[.25,.6,-.2],[.25,.57,-.45],[.24,.56,-.66]],.08,M),tube([[.2,1.02,.12],[.23,.9,.12],[.25,.78,.12]],.05,M),tube([[.24,.4,-.06],[.22,.2,-.05]],.07,M),tube([[.25,.4,-.8],[.23,.2,-.92]],.07,M)]},
  {color:CREAM,soft:.09,shapes:[tube([[0,1.5,.17],[0,1.38,.2],[0,1.25,.22],[0,1.1,.22],[0,.95,.22],[0,.8,.22],[0,.66,.2],[0,.54,.12]],[.06,.13,.165,.15,.13,.135,.14,.13]),tube([[0,.47,.05],[0,.42,-.2],[0,.41,-.45],[0,.46,-.66]],[.15,.17,.165,.13]),
    tube([[.045,.52,-.02],[.045,.3,-.07],[.05,.13,-.07]],[.05,.045,.03],M),tube([[.03,.6,-.86],[.05,.46,-.85],[.075,.32,-.87]],[.09,.06,.035],M),tube([[.2,.45,-.2],[.2,.45,-.4],[.2,.48,-.62]],.075,M),tube([[.05,.72,-.95],[.075,.58,-.95],[.09,.45,-.94]],[.05,.06,.04],M),tube([[0,.57,-.925],[0,.44,-.96],[0,.3,-1.0],[0,.2,-1.08],[0,.14,-1.2],[0,.15,-1.32]],[.035,.035,.042,.045,.045,.04])]},
  ...(ARMS?[{color:CREAM,soft:.03,shapes:armCream}]:[]),
  {color:WHITE,soft:.07,shapes:[tube([[0,1.33,.24],[0,1.22,.26]],[.09,.1]),tube([[0,1.0,.24],[0,.62,.2]],[.06,.09])]},
  {color:CREAM,soft:.05,shapes:[ell([.115,1.585,.07],[.08,.07,.1],M),ell([.14,1.665,.015],[.05,.075,.05],M),ell([.07,1.555,.13],[.05,.04,.06],M)]},
  {color:'#8d8477',soft:.05,shapes:[tube([[0,1.505,.1],[0,1.49,.13]],.05)]},                                             // shade under the chin
  {color:WHITE,soft:.012,shapes:[ell([.032,1.561,.225],[.037,.027,.05],M),ell([0,1.522,.2],[.05,.036,.06]),ell([.045,1.55,.185],[.03,.022,.05],M)]},
  {color:WHITE,soft:.01,shapes:[tube([[-.024,-.013],[-.012,-.021],[0,-.0225],[.013,-.0185],[.024,-.008]].map(([u,v])=>eye(u,v,ER+.012)),[.006,.0085,.0095,.0085,.005],M),ball(eye(-.027,-.004,ER+.012),.0085,M),tube([[-.012,.021],[0,.0245],[.012,.0225],[.021,.0165]].map(([u,v])=>eye(u,v,ER+.012)),[.008,.0095,.0095,.007],M)]},
  {color:WHITE,soft:.008,shapes:[tube(front([[.036,1.703],[.04,1.722],[.05,1.73]]),[.007,.0085,.007],M)]},
  {color:'#8f8578',soft:.03,shapes:[tube(front([[0,1.75],[0,1.7]]),[.02,.012])]},
  {color:CREAM,soft:.012,shapes:earI.map(i=>tube([.1,.5,.9].map(k=>add(earP(i,k),EN,.0115)),.0095,M))},
  {color:'#7b7063',soft:.018,shapes:[tube([.12,.4,.66].map(k=>add(earP(15,k),EN,.012)),[.012,.015,.01],M)]},
  {color:'#29231f',soft:.006,shapes:earI.map(i=>tube([0,.3,.65,1].map(k=>add(earP(i,k),EN,-.0125)),[.013,.0125,.0115,.009],M))},
  {color:WHITE,soft:.01,shapes:[tube([add(earP(9,.55),EN,-.012),add(earP(10,.82),EN,-.012)],[.014,.015],M)]},
  {color:FILL,soft:.008,shapes:fills},
  {color:SPOTS[2],soft:.005,shapes:tone[2]},{color:SPOTS[1],soft:.005,shapes:tone[1]},{color:SPOTS[0],soft:.005,shapes:tone[0]},
  {color:'#3b332c',soft:.016,shapes:[ell([0,.275,-1.366],[.09,.085,.052]),ell([0,.262,-1.258],[.09,.078,.021])]},                                                  // tail tip
  {color:INK,soft:.003,shapes:whisk},
  {color:INK,soft:.004,shapes:[tube(front(curve(mouthL,4)),.0056,M),tube([front([[0,1.572]])[0],front([[0,1.549]])[0]],.0046),tube(side([[.2,1.539],[.18,1.539],[.162,1.542],[.152,1.5455]]),[.0045,.0085,.0095,.004],M)]},
  {color:INK,soft:.004,shapes:[...almond.map(([u,v],i)=>through(u,v,i<upL.length?.005:.0034)),...[[-.0225,-.0085],[-.026,-.012],[-.0285,-.017],[-.03,-.0225]].map(([u,v],i)=>through(u,v,.0045-i*.0004)),through(.0255,.0035,.0036),through(.0285,.0045,.003)]},
  {color:'#b09a8c',soft:.004,shapes:[ell(front([[.119,1.238]])[0],[.0105,.0085,.012],M)]},{color:'#4a4037',soft:.005,shapes:[ell(front([[0,.952]])[0],[.0065,.008,.02])]},
  ...(LIMBS?[{color:SOLE,soft:.014,shapes:[tube([[.138,.225,-1.0],[.141,.14,-.985],[.148,.05,-.965]],[.026,.027,.03],M)]}]:[]),
];
if(LIMBS){ const claws=[[.066,.03,.0265],[.112,.05,.0285],[.162,.048,.0285],[.205,.022,.026],[.122,-.822,.023],[.158,-.803,.025],[.198,-.808,.0245],[.229,-.835,.0215]].map(([x,z,r],i)=>tube(S.on('front',[[x,.045],[x,.03],[x,.016]].map(p=>p)).map(p=>i<4?p:[p[0],p[1],p[2]]),.003,M));
paint.push({color:'#3a322b',soft:.003,shapes:claws.slice(0,4)});
{ const hz=(x,y,z)=>{ let q=[x,y,z+.12]; for(let i=0;i<300;i++){ const d=S.distance(q); if(d<3e-4) break; q=[x,y,q[2]-Math.max(d*.6,2e-4)]; } return q; }; paint.push({color:'#3a322b',soft:.003,shapes:[[.122,-.822],[.158,-.803],[.198,-.808],[.229,-.835]].map(([x,z])=>tube([.043,.029,.016].map(y=>hz(x,y,z)),.0028,M))}); } }

/* ---- eyes, nose, whiskers ---- */
const disc=(r)=>[[0,0],...steps(0,11,1).map(i=>[Math.cos(i*Math.PI/6)*r*.55,Math.sin(i*Math.PI/6)*r*.55])], irisC=[-.0045,-.0002], dot=(u,v,r)=>ball(eye(u,v),r,M);
const eyes={name:'Eyes',color:'#d9d5ca',detail:.0019,shine:.85,joint:'Head',shapes:[ball(EC,ER,M)],paint:[{color:'#26221e',shapes:[dot(...irisC,.0156)],soft:.001},{color:'#8b9a88',shapes:[dot(...irisC,.0138)],soft:.0015},{color:'#aab7a3',shapes:[dot(irisC[0],irisC[1]-.006,.007)],soft:.006},{color:'#0b0a09',shapes:[dot(...irisC,.0052)],soft:.001},{color:'#ffffff',shapes:[ball(eye(-.0065,.006),.0024),ball(((p)=>[-p[0],p[1],p[2]])(eye(-.0025,.006)),.0024)],soft:.0008}]};
const pad=(x,z,a,b,h=.009)=>ell([x,.005,z],[a,h,b],{...M,blend:.004}), PAD=(x,z,k)=>[pad(x,z,.036*k,.021*k),pad(x-.021*k,z-.014*k,.017*k,.017*k),pad(x+.021*k,z-.014*k,.017*k,.017*k),pad(x,z+.012*k,.021*k,.016*k)];
const pads=LIMBS&&{name:'Paw pads',color:'#4c423b',shine:.3,detail:.0042,blend:.006,shapes:[...on('Front wrist',[pad(.071,.03,.0125,.018),pad(.112,.05,.0135,.02),pad(.16,.05,.0135,.02),pad(.2,.024,.0125,.018),...PAD(.134,-.018,1.05),ell([.118,.135,-.137],[.012,.013,.012],M)]),...on('Hock',[pad(.125,-.823,.0105,.016),pad(.158,-.803,.0115,.018),pad(.196,-.807,.0115,.018),pad(.225,-.834,.0105,.016),...PAD(.17,-.862,.9)])]};
const nz=S0.hit('front',0,1.587).p[2];
const nose={name:'Nose',color:'#8a5d52',detail:.0024,shine:.45,joint:'Head',blend:.008,shapes:[ell([0,1.5925,nz-.0095],[.024,.0095,.0145]),ell([.0135,1.587,nz-.0105],[.0115,.0095,.0125],M),ell([0,1.5805,nz-.0085],[.0125,.0125,.013])],
  paint:[{color:'#1f1815',soft:.004,shapes:[ell([.0215,1.5845,nz-.001],[.0085,.0055,.012],M),tube([[0,1.584,nz+.008],[0,1.565,nz+.006]],.0032)]},{color:'#5c3d36',soft:.006,shapes:[tube([[-.026,1.6005,nz],[0,1.603,nz+.004],[.026,1.6005,nz]],.0035)]}]};
const wh=[[.045,1.573,8,.1],[.051,1.569,2,.115],[.044,1.563,-6,.12],[.052,1.559,-14,.115],[.043,1.553,-24,.1],[.05,1.55,-32,.085]].map(([x,y,a,l],i)=>{ const p=S.hit('front',x,y).p; return {from:add(p,[0,0,-.002]),dir:[Math.cos(a*Math.PI/180)*.92,Math.sin(a*Math.PI/180),-.28+i*.02],length:l,width:.0012,thick:.0009,curl:-.12,mirror:true}; });
const J=(name,at,parent,bend,m)=>({name,at,...(parent?{parent}:{}),...(bend?{bend}:{}),...(m?M:{})});
const joints=[J('Front',[0,.72,-.03]),J('Fold',[0,.84,.075],'Front',.24),J('Waist',[0,.96,.055],'Fold',.2),J('Ribs',[0,1.07,.045],'Waist',.17),J('Chest',[0,1.17,.04],'Ribs',.16),      // Fold: where her upright half meets the cat, so she can lean right down
  J('Neck',[0,1.45,-.01],'Chest',.13),J('Head',[0,1.565,.0],'Neck',.09),J('Head top',[0,1.79,.05],'Head'),
  J('Ear',[.1,1.728,.02],'Head',.03,1),J('Ear tip',[.133,1.795,.02],'Ear',0,1),LIMBS?J('Shoulder',[.232,1.36,-.058],'Chest',.11,1):J('Shoulder',[.13,1.38,-.054],'Chest',.09,1),...(ARMS?[J('Elbow',[.279,1.1,-.07],'Shoulder',.11,1),J('Wrist',armParts.hand.W,'Elbow',.06,1),J('Knuckles',armParts.hand.H([.655,1.24,-.017]),'Wrist',.035,1),J('Finger tips',armParts.hand.H([.77,1.225,-.018],.36),'Knuckles',0,1),J('Thumb',armParts.hand.H([.628,1.22,.03]),'Wrist',.03,1),J('Thumb tip',armParts.hand.H([.685,1.2,.055]),'Thumb',0,1)]:[J('Shoulder tip',[.235,1.35,-.052],'Shoulder',0,1)]),
  ...(LIMBS?[J('Front leg',[.14,.62,-.06],'Front',.14,1),J('Front elbow',[.133,.43,-.115],'Front leg',.12,1),J('Front wrist',[.118,.15,-.078],'Front elbow',.07,1),J('Front toes',[.14,.03,.06],'Front wrist',0,1)]:[]),
  J('Back',[0,.7,-.38],'Front',.26),J('Hips',[0,.72,-.72],'Back',.22),
  ...(LIMBS?[J('Hip',[.13,.68,-.79],'Hips',.16,1),J('Knee',[.142,.46,-.75],'Hip',.13,1),J('Hock',[.137,.24,-.94],'Knee',.09,1),J('Back toes',[.175,.03,-.8],'Hock',0,1)]:[]),
  J('Tail 1',[0,.78,-.905],'Hips',.09),J('Tail 2',[0,.63,-.977],'Tail 1',.12),J('Tail 3',[0,.48,-1.014],'Tail 2',.12),J('Tail 4',[0,.33,-1.075],'Tail 3',.12),J('Tail 5',[0,.235,-1.18],'Tail 4',.1),J('Tail 6',[0,.23,-1.29],'Tail 5',.09),J('Tail tip',[0,.3,-1.37],'Tail 6')];
const parts=[{name:'Body',color:GREY,shine:.12,blend:.04,detail:LIMBS?.0068:.0062,fine:{detail:.0037,smooth:3,from:[-.158,1.49,-.03],to:[.158,1.81,.285]},smooth:4,reach:.05,soften:4,softenNear:{times:40,soft:.06,within:[ell([.2,1.33,-.05],[.09,.15,.13],M)]},shapes:[...shapes,...armShapes],paint},eyes,nose,...(LIMBS?[pads]:[]),
  {name:'Whiskers',color:'#f3f0e8',joint:'Head',feathers:wh}];
for(const p of armParts){ if(p.handPaint){ const [c,k]=p.handPaint; delete p.handPaint; p.paint=[{color:CREAM,soft:.03,shapes:c},{color:SPOTS[0],soft:.005,shapes:[...k,...tone[0].slice(-32)]}]; } parts.push(p); }
console.log('spots',tone[0].length,tone[1].length,tone[2].length,'fills',fills.length,'unused',['top','side','bottom','front','back'].map(v=>marks[v].spots.filter(m=>!m.used).length).join(' '));
// The tail is straight in the model, so mirrored sculpting works; the sheet's sideways swing is a saved pose.
const poses=[{name:'Standing',joints:{}},{name:'Tail as drawn',joints:{'Tail 1':[0,0,-7],'Tail 2':[0,0,-6],'Tail 3':[0,12,-4],'Tail 4':[0,26,0],'Tail 5':[0,24,0],'Tail 6':[0,14,0]}}];
for(const l of paint) if(l.soft>.04) for(const q of l.shapes) q.blend=l.soft*.6;   // keeps the wide fades free of steps
// Two sliders take the form with arms and legs to the floating one: its body, read from its own recipe, is what they close onto.
const shapes2=[]; if(ARMS){ const body=JSON.parse(fs.readFileSync(new URL('../../examples/snow-leopard.json',import.meta.url))).parts.find(p=>p.name==='Body'), solid=body.shapes.filter(q=>String(q.joint)!=='Head,Ear'&&!(q.cut&&q.type==='capsule')).map(({joint,...q})=>q), into=(o)=>({part:'Body',shapes:solid,blend:body.blend,soft:.12,...o});
  shapes2.push({name:'Legs away',value:0,into:into({limbs:[[.14,.05,-.03],[.16,.05,-.87]],within:[{type:'box',at:[0,.45,-.45],size:[.6,.52,.52]}],ends:[{type:'box',at:[.137,.05,-.03],size:[.13,.075,.16],mirror:true},{type:'box',at:[.166,.05,-.88],size:[.12,.075,.16],mirror:true}],hide:['Paw pads']})},{name:'Arms away',value:0,into:into({limbs:[[.35,.87,-.035]],within:[{type:'box',at:[0,1.32,0],size:[.6,.32,.5]}],ends:[ball([.354,.858,-.032],.052,M)],gap:.012,hide:['Hands','Hand pads','Claws']})});
  // Magic hands and paws: see-through copies that take the places of the real ones once those are inside, each
  // trailing off into a wisp. Their joints sit in the body, so turning one swings it about on nothing.
  const bare=l=>l.map(({joint,...q})=>q), GH=[.2,1.27,-.055], GF=[.112,.53,-.07], GB=[.11,.57,-.76], see={shine:.9,opacity:.42,metal:0,color:'#7fe3ff',blend:.014,smooth:4}, faint=(t)=>({color:'#c9a6ff',soft:.12,shapes:t});
  parts.push({name:'Ghost hands',detail:.0052,...see,shapes:on('Ghost hand',[...bare(armParts[0].shapes.slice(1)),tube(curve([[.357,.83,-.028],[.35,.89,-.04],[.335,.95,-.075],[.338,1.01,-.1],[.36,1.055,-.095]],4),curve([[.034,0],[.031,0],[.022,0],[.012,0],[.003,0]],4).map(p=>p[0]),{...M,blend:.02})]),paint:[faint([ball([.35,1.02,-.09],.1,M)])]},
    {name:'Ghost paws',detail:.0062,...see,shapes:[...on('Ghost front paw',[...forePaw,tube(curve([[.13,.07,-.045],[.122,.13,-.075],[.122,.2,-.06],[.112,.26,-.085],[.125,.31,-.075]],4),curve([[.056,0],[.044,0],[.03,0],[.015,0],[.003,0]],4).map(p=>p[0]),{...M,blend:.03})]),
      ...on('Ghost back paw',[...hindPaw,tube(curve([[.155,.07,-.905],[.14,.13,-.93],[.138,.2,-.925],[.128,.26,-.95],[.14,.31,-.93]],4),curve([[.052,0],[.042,0],[.029,0],[.015,0],[.003,0]],4).map(p=>p[0]),{...M,blend:.03})])],paint:[faint([ball([.12,.26,-.08],.1,M),ball([.135,.26,-.94],.1,M)])]});
  joints.push(J('Ghost hand',GH,'Chest',0,1),J('Ghost front paw',GF,'Front',0,1),J('Ghost back paw',GB,'Hips',0,1));
  shapes2.push({name:'Ghost hands',value:0,after:true,grow:{parts:['Ghost hands'],from:[[.36,.78,-.03]],hide:[GH]}},{name:'Ghost paws',value:0,after:true,grow:{parts:['Ghost paws'],from:[[.137,.06,-.02],[.166,.06,-.87]],hide:[GF,GB]}});
  const all={'Legs away':1,'Arms away':1,'Ghost hands':1,'Ghost paws':1}, none={'Legs away':0,'Arms away':0,'Ghost hands':0,'Ghost paws':0}; poses.push({name:'Floating',joints:{},shapes:all}); poses[0].shapes=poses[1].shapes=none; }

/* ---- slither ---- one wave runs from her front to the tip of her tail, growing as it goes, like a snake's.
   Headings are worked out in the room (left-right, up-down, roll) and then turned into each joint's own turn. */
const animations=[]; if(ARMS){ const N=24, W={}, rad=Math.PI/180, mulq=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]], ax=(k,d)=>{ const q=[0,0,0,Math.cos(d*rad/2)]; q[k]=Math.sin(d*rad/2); return q; };
  // joint: [parent, swing in degrees, how late in the wave (turns), lift, roll]
  // She lies on the floor like a snake: limbs in, no ghost paws, belly and tail down,
  // leaning forward from the waist with her head level.
  const plan={Front:[null,12,.0,0,2],Back:['Front',27,.17,-6,2],Hips:['Back',36,.36,-7,1],'Tail 1':['Hips',40,.5,23,0],'Tail 2':['Tail 1',43,.62,44,0],'Tail 3':['Tail 2',46,.74,60,0],'Tail 4':['Tail 3',49,.86,42,0],'Tail 5':['Tail 4',52,.97,0,0],'Tail 6':['Tail 5',55,1.08,-30,0],
    Waist:['Front',7,.55,20,-4],Chest:['Waist',9,.62,30,-5],Neck:['Chest',4,.6,14,-2],Head:['Neck',2,.5,2,0]};
  const out={}, move=[]; for(let i=0;i<N;i++){ const t=i/N, world={}; for(const [n,[up,sw,late,lift,roll]] of Object.entries(plan)){ const s=Math.sin((t-late)*2*Math.PI), c=Math.cos((t-late)*2*Math.PI); world[n]=mulq(ax(1,sw*s),mulq(ax(0,lift),ax(2,roll*c))); const P=up?world[up]:[0,0,0,1]; (out[n]||=[]).push(mulq([-P[0],-P[1],-P[2],P[3]],world[n]).map(v=>+v.toFixed(5))); }
    move.push([.045*Math.cos(t*2*Math.PI),-.427,0].map(v=>+v.toFixed(4)));
    const g=(n,late,a,b,c)=>(out[n]||=[]).push([a*Math.sin((t-late)*2*Math.PI),b*Math.sin((t-late-.2)*2*Math.PI),c*Math.sin((t-late)*2*Math.PI)].map(v=>+v.toFixed(3)));   // ghost hands drift behind the wave
    g('Ghost hand L',.1,-9,5,4); g('Ghost hand R',.6,-9,5,-4); }   // if they are out
  animations.push({name:'Slither',length:2.4,joints:out,move,shapes:{'Legs away':1,'Arms away':1,'Ghost hands':0,'Ghost paws':0},travel:.55}); }
save(process.argv[2]||'snow-leopard.json',{name:ARMS?'Snow leopard, arms':'Snow leopard',detail:.0068,joints,parts,...(shapes2.length?{shapes:shapes2}:{}),poses,...(animations.length?{animations}:{})});
