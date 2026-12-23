// Dolphin with a glass belly, brass fittings and bones, measured from a front / side / back sheet.
//   node tools/examples/dolphin.mjs out.json
// The belly is one see-through egg. Everything that meets it (neck, legs, tail, shoulder cups)
// is cut to its surface, so through the glass you see closed ends, as in the drawing.
import {ell,ball,cap,tube,curve,loft,lookup,solid,steps,save} from '../kit.mjs';
import {field,shapeList} from '../../js/maths.js';
const RED='#cc5049', PINK='#e09a96', BRASS='#a9803a', M={mirror:true};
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
const HIP=[.137,.66,-.012], HIPN=[.785,-.62,0], TAIL=[0,.672,-.17], TAILN=[0,-.57,-.822];
const legRing=loop(HIP,HIPN,[.62,.785,0],.108,.112), tailRing=loop(TAIL,TAILN,[0,.822,-.57],.088,.092), flange=loop([.2,1.125,-.045],[1,.2,0],[0,1,0],.133,.104);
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
/* eyes: a ball sunk into the head, turned half way to the side */
const eyeAt=S.on('front',[[.112,1.55]],{part:'Head'})[0], EN=norm([.68,0,.73]), EC=add(eyeAt,EN,-.046), ER=.061;
const onEye=(a,y)=>{ const d=norm([Math.sin(a)*Math.cos(y),Math.sin(y),Math.cos(a)*Math.cos(y)]); return add(EC,d,ER); };
const headF=field(shapeList(headShapes.filter(s=>!s.cut),'h'),.045);
// The lid line runs where the eyeball leaves the skin.
const lid=steps(0,40,1).map(i=>{ const t=i/40*2*Math.PI, w=norm(cross([0,1,0],EN)); let lo=0,hi=1.5; for(let k=0;k<24;k++){ const m=(lo+hi)/2, d=norm(add(add(EN.map(v=>v*Math.cos(m)),[0,1,0],Math.sin(m)*Math.cos(t)),w,Math.sin(m)*Math.sin(t))), q=add(EC,d,ER); headF(q)>0?lo=m:hi=m; } const m=lo, d=norm(add(add(EN.map(v=>v*Math.cos(m)),[0,1,0],Math.sin(m)*Math.cos(t)),w,Math.sin(m)*Math.sin(t))); return add(EC,d,ER+.0005); });
const LOOK=.6, brow=S.on('front',curve([[.082,1.634],[.108,1.641],[.13,1.628],[.146,1.607]],4),{part:'Head',lift:.001});
const nostril=S.on('front',[[.027,1.457]],{part:'Head'})[0], blow=S.on('top',[[0,.128]],{part:'Head'})[0];

/* ---- arms ---- x, bottom, top, half depth, middle z */
const ARM=[[.2,1.09,1.214,.062,-.05],[.31,1.098,1.214,.063,-.05],[.381,1.107,1.212,.07,-.05],[.449,1.115,1.213,.074,-.054],[.519,1.124,1.208,.068,-.062],[.59,1.127,1.194,.052,-.074],[.645,1.13,1.178,.034,-.086],[.684,1.14,1.162,.016,-.094]];
const arm=loft(steps(.262,.6,.033).map(x=>{ const [b,t,d,z]=lookup(ARM,x); return {c:[x,(b+t)/2,z],h:[(t-b)/2,d]}; }),{axis:'x',thick:.07,blend:.045,mirror:true}); arm.push(ell([.605,1.157,-.077],[.07,.031,.047],{...M,blend:.04}),ell([.655,1.151,-.089],[.043,.015,.027],{...M,blend:.03}));
const CUP=[[.15,.99,1.235,.1,-.047],[.205,.995,1.236,.1,-.048],[.225,1.02,1.231,.09,-.049],[.245,1.048,1.228,.082,-.05],[.268,1.073,1.228,.077,-.05],[.285,1.079,1.225,.075,-.05]];
const cup=steps(.16,.284,.0085).map(x=>{ const [b,t,d,z]=lookup(CUP,x); return ell([x,(b+t)/2,z],[.021,(t-b)/2*1.02,d*1.02],{...M,blend:.018}); });
const cuff=[]; for(let i=0;i<=32;i++){ const t=i/32*2*Math.PI; cuff.push([.282,1.152+Math.cos(t)*.072,-.05+Math.sin(t)*.074]); }

/* ---- legs ---- y, inner x, outer x, back z, front z */
const LEG=[[.74,.1,.2,-.11,.085],[.64,.09,.216,-.11,.095],[.577,.076,.227,-.104,.106],[.521,.058,.232,-.093,.112],[.467,.059,.234,-.083,.111],[.413,.068,.23,-.077,.104],[.359,.078,.224,-.082,.088],[.306,.087,.214,-.09,.063],[.252,.095,.204,-.096,.043],[.198,.098,.192,-.098,.031],[.144,.094,.187,-.098,.027],[.09,.096,.188,-.1,.035],[.07,.1,.186,-.098,.04]].reverse();
const leg=loft(steps(.076,.74,.0332).map(y=>{ const [a,b,k,f]=lookup(LEG,y); return {c:[(a+b)/2,y,(k+f)/2],h:[(b-a)/2,(f-k)/2]}; }),{thick:.072,blend:.045});
const foot=[ell([.147,.042,-.045],[.05,.041,.055],{blend:.03}),cap([.155,.06,-.01],[.19,.043,.075],.05,.043,{blend:.035}),ell([.212,.034,.112],[.066,.034,.062],{blend:.03}),ell([.165,.03,.06],[.05,.03,.06],{blend:.03})];
/* ---- tail ---- */
const spine=curve([[0,.72,-.115],[0,.628,-.163],[0,.522,-.22],[0,.43,-.302],[0,.366,-.402],[0,.338,-.495]],8), TR=[.09,.088,.079,.066,.05,.034];
const tail=tube(spine,spine.map((_,i)=>{ const t=i/(spine.length-1)*5, k=Math.min(4,t|0); return TR[k]+(TR[k+1]-TR[k])*(t-k); }));
// Flukes tilt with the tail: each station is a bar from the front edge to the back edge.
// x, front y, z, back y, z, thickness
const FL=[[0,.355,-.45,.292,-.548,.025],[.04,.355,-.465,.262,-.592,.019],[.08,.345,-.492,.246,-.618,.015],[.12,.327,-.525,.238,-.633,.012],[.16,.3,-.56,.233,-.642,.01],[.2,.266,-.6,.229,-.65,.008],[.228,.238,-.632,.228,-.654,.006]];
const flukes=steps(0,.228,.0095).map(x=>{ const [y,z,Y,Z,r]=lookup(FL,x); return cap([x,y,z],[x,Y,Z],r*1.15,r*.6,{...(x?M:{}),blend:.012}); });

const on=(joint,L)=>L.map(s=>s.cut?s:{...s,joint}), NECK=['Body','Neck','Head'], TL=['Body','Tail 1','Tail 2','Tail 3','Flukes'];
const back=(p)=>norm([p[0],0,p[2]]).map(v=>v*.0145), brass={color:BRASS,shine:.66,metal:.85,joint:'Body'};
const parts=[
  {name:'Head',color:RED,detail:.0046,blend:.045,shine:.5,shapes:[...on(NECK,headShapes.filter(s=>!s.cut)),{...tube(mouth,.0035),cut:true,blend:.004},{...ell(add(blow,[0,.002,0]),[.012,.012,.007]),cut:true,blend:.004},flat([0,1.262,0],[0,.988,.153])],
    paint:[{color:PINK,shapes:pale,soft:.012},{color:'#8d3535',shapes:[tube(mouth,.0048)],soft:.002},{color:'#8d3535',shapes:[ell(nostril,[.0055,.0035,.006],M)],soft:.002},{color:'#5c2322',shapes:[ell(blow,[.0135,.012,.0085])],soft:.003}]},
  {name:'Glass belly',color:'#cfe4ee',opacity:.2,shine:.96,metal:0,detail:.011,joint:'Body',...glass},
  {name:'Eyes',color:'#fbfaf6',detail:.0032,shine:.85,joint:'Head',shapes:[ball(EC,ER,M)],
    paint:[{color:'#33393c',shapes:[ell(onEye(LOOK,-.04),[.027,.037,.027],M)],soft:.002},{color:'#0b0c0d',shapes:[ell(onEye(LOOK,-.01),[.021,.029,.021],M)],soft:.002},{color:'#ffffff',shapes:[ball(onEye(LOOK-.13,.17),.007),ball(flip(onEye(LOOK+.1,.17)),.007)],soft:.002}]},
  {name:'Lids and brows',color:'#4a2423',detail:.003,blend:.004,joint:'Head',shapes:[tube(lid,.0036,M),tube(brow,[...brow.keys()].map(i=>{ const t=i/(brow.length-1); return .0022+.0046*Math.sin(Math.PI*Math.min(1,t*1.15+.05))**.8; }).map(r=>Math.max(.002,r||.002)),M)]},
  {name:'Arms',color:RED,detail:.007,shine:.5,shapes:on(['Shoulder','Elbow','Wrist'],arm),blend:.045},
  // Two objects: one leg's flat cut would reach across into the other.
  ...['L','R'].map(k=>{ const o=p=>k==='L'?p:flip(p), sh=s=>Object.fromEntries(Object.entries(s).map(([n,v])=>[n,['at','from','to'].includes(n)?o(v):v]));
    return {name:k==='L'?'Left leg':'Right leg',color:RED,detail:.007,shine:.5,shapes:[...on(['Body','Hip '+k,'Knee '+k,'Ankle '+k],[...leg,...foot].map(sh)),sh(flat(mean(legRing),HIPN))],blend:.045}; }),
  {name:'Tail',color:RED,detail:.0062,shine:.5,shapes:[...on(TL,[tail]),...on(TL,flukes),flat(mean(tailRing),TAILN)],blend:.045,
    paint:[{color:PINK,shapes:[tube(spine.slice(9,36).map((p,i)=>add(p,[0,-.066+i*.001,.052-i*.0013])),spine.slice(9,36).map((_,i)=>.052-i*.001))],soft:.03}]},
  {name:'Shoulder cups',...brass,detail:.0062,blend:.012,shapes:[...cup,tube(cuff,.0075,{...M,blend:.006}),...inner]},
  {name:'Brass bands',...brass,layerOf:'Glass belly',thick:.0075,lift:.004,detail:.0055,blend:.004,shapes:[tube(legRing,.0165,M),tube(tailRing,.0165),tube(flange,.0135,M),ell([0,.553,.035],[.085,.045,.115]),ell(mean(flange),[.12,.128,.1],M)]},
  {name:'Collar',...brass,detail:.0055,blend:.006,shapes:[tube(collar.map(p=>add(p,[0,.013,0])),.014),tube(collar,.0145),tube(collar.map(p=>add(p,[0,-.013,0])),.014)]},
  {name:'Rivets',...brass,color:'#c29a50',detail:.0036,blend:.001,shapes:[...studs(collar,12,p=>back(p)),...mirrored(studs(legRing,10,()=>norm(HIPN).map(v=>v*.01))),...studs(tailRing,8,()=>norm(TAILN).map(v=>v*.01)),...mirrored(studs(flange,10,()=>[.01,.002,0])),...mirrored(studs(cuff.map(p=>[p[0]-.022,1.152+(p[1]-1.152)*1.06,-.05+(p[2]+.05)*1.06]),8))]},
];
const J=(name,at,parent,bend,m)=>({name,at,...(parent?{parent}:{}),...(bend?{bend}:{}),...(m?M:{})});
const joints=[J('Body',[0,.9,0]),J('Neck',[0,1.32,0],'Body',.07),J('Head',[0,1.41,.01],'Neck',.09),J('Head top',[0,1.7,.03],'Head'),
  J('Shoulder',[.255,1.152,-.05],'Body',.05,1),J('Elbow',[.42,1.163,-.052],'Shoulder',.13,1),J('Wrist',[.56,1.163,-.068],'Elbow',.12,1),J('Flipper tip',[.69,1.151,-.095],'Wrist',0,1),
  J('Hip',[.135,.6,-.002],'Body',.09,1),J('Knee',[.15,.4,.012],'Hip',.12,1),J('Ankle',[.143,.11,-.035],'Knee',.08,1),J('Toes',[.215,.03,.14],'Ankle',0,1),
  J('Tail 1',[0,.62,-.17],'Body',.08),J('Tail 2',[0,.505,-.243],'Tail 1',.14),J('Tail 3',[0,.4,-.365],'Tail 2',.13),J('Flukes',[0,.352,-.485],'Tail 3',.08),J('Fluke tip',[0,.32,-.6],'Flukes')];
save(process.argv[2]||'dolphin.json',{name:'Dolphin',detail:.007,joints,parts});
