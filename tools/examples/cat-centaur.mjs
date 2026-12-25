// Cat centaur: Chonk cat on all fours, with Thin cat from the waist up growing out of his neck.
//   node tools/examples/cat-centaur.mjs [out.json]
// Made from the two finished recipes, so it follows them when they change:
// - Chonk cat's trunk is tipped forward a quarter turn (his shapes stay exact, their sizes swap). His legs only slide along under it.
//   His sleeves become the front legs and stand on copies of his own feet. His head is left out.
// - Thin cat keeps his place and size, a little higher up. Everything below his waist is left out. His arms are held away from the body in the model,
//   so they stay clear of the big shoulders below; the poses bring them in.
// - One skin, blended at the waist, with the colours changing on one clean line round it (LINE).
// Needs nothing new in the app. Joint names below the waist are the snow leopard taur's.
import fs from 'fs'; import * as THREE from 'three'; import {field,shapeList} from '../../js/maths.js'; import {ell,ball,cap,tube,lookup,steps,solid,save} from '../kit.mjs'; import {aim} from './aim.mjs';
const load=n=>JSON.parse(fs.readFileSync(new URL(`../../examples/${n}.json`,import.meta.url))), M={mirror:true}, V=a=>new THREE.Vector3(...a), rad=Math.PI/180;
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), len=a=>Math.hypot(...a), norm=a=>{ const l=len(a)||1; return a.map(v=>v/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const POINTS=s=>s.points||(s.from&&s.to?[s.from,s.to]:[s.at||s.from]), setPoints=(s,P)=>{ if(s.points) s.points=P; else if(s.from&&s.to) [s.from,s.to]=P; else if(s.at) s.at=P[0]; else s.from=P[0]; return s; }, mean=P=>P.reduce((a,b)=>add(a,b)).map(v=>v/P.length);
const move=(s,f)=>setPoints({...s},POINTS(s).map(f)), by=d=>s=>move(s,p=>add(p,d)), first=s=>[s.joint].flat()[0], strip=({joint,reach,...s})=>s;
const chonk=load('chonk-cat'), thin=load('thin-cat-open'), part=(R,n)=>R.parts.find(p=>p.name===n);

/* ---- Chonk cat on all fours ---- */
const YC=.665, LONG=1.14, MID=1.33, ZF=-.064, along=y=>(y-MID)*LONG+ZF;                        // height of his middle; how much longer he is; which height of his goes under Thin cat's waist
const tip=s=>{ const o=move(s,([x,y,z])=>[x,YC-z,along(y)]); if(o.size) o.size=[o.size[0],o.size[2],o.size[1]*LONG]; return o; };
const F_=along(1.285), H_=along(.6), hind=by([0,0,H_]);
// The front of him is smaller than the back (asked for by the user): the trunk narrows and tucks up towards the chest with his back still level, on slimmer front legs and smaller paws.
const SLIM={wide:.76,deep:.8,leg:.86,paw:.88,foot:.185}, ease=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, slim=(s,y)=>{ const t=ease((y-.86)/.36), k=1+(SLIM.deep-1)*t, h=s.size[1]; return {...s,at:[s.at[0],s.at[1]+h*(1-k),s.at[2]],size:[s.size[0]*(1+(SLIM.wide-1)*t),h*k,s.size[2]]}; };
const foreFoot=s=>{ const k=SLIM.paw, o=move(s,([x,y,z])=>[SLIM.foot+(x-.216)*k,y*k,F_+z*k]); if(o.size) o.size=o.size.map(v=>v*k); for(const n of ['r','r2']) if(o[n]!==undefined) o[n]=Array.isArray(o[n])?o[n].map(v=>v*k):o[n]*k; return o; };
const CB=part(chonk,'Body').shapes, solidPart=l=>l.filter(s=>!s.cut), is=(...n)=>s=>s.joint&&n.includes(JSON.stringify(s.joint));
const TRUNK=['Front','Back','Hips'], LEGF=['Front leg','Front elbow','Front wrist'], LEGH=['Hip','Knee','Hock'], on=(joint,l,o={})=>l.map(s=>s.cut?s:{...strip(s),joint,...o});
const trunk=CB.filter(is('["Hips","Spine","Chest","Neck"]')).filter(s=>s.at[1]<1.38), butt=CB.filter(is('["Hips","Hip"]')), leg=CB.filter(is('["Hip","Knee","Ankle"]')), sleeve=CB.filter(is('["Shoulder","Elbow","Wrist"]')), tailShape=CB.find(s=>first(s)==='Hips'&&s.type==='tube');
const cuff=CB.find(s=>s.cut&&s.r===1.5), folds=CB.filter(s=>s.cut&&s.type==='tube'&&POINTS(s)[0][1]<.45), onLeg=q=>s=>s.type!=='sphere'||s.r<1?q(s):{...move(s,p=>[p[0],p[1],p[2]+(q===hind?H_:F_)])};
// A sleeve slice, moved under the shoulder: straight down, with the elbow a little back.
const down=y=>.118+(y-.68)*(.7-.118)/(1.275-.68), foreX=y=>lookup([[.1,.188],[.4,.193],[.72,.2]],y)[0], foreZ=y=>F_+lookup([[.1,.004],[.25,-.004],[.42,-.022],[.6,-.004],[.75,0]],y)[0];
const fore=sleeve.map(s=>{ const y=down(s.at[1]), low=lookup([[.1,1.16],[.2,1.12],[.4,1.08],[.7,1.08]],y)[0]; return {...s,at:[foreX(y),y,foreZ(y)],size:[s.size[0]*low*SLIM.leg,s.size[1],s.size[2]*SLIM.leg]}; });
const footer=(l,q,names)=>l.map(s=>s.cut?q(s):({...strip(q(s)),joint:[s.joint].flat().map(n=>names[n])})), HN={Knee:'Knee',Ankle:'Hock',Toes:'Back toes'}, FNm={Knee:'Front elbow',Ankle:'Front wrist',Toes:'Front toes'}, one=l=>l.map(s=>Array.isArray(s.joint)&&s.joint.length===1?{...s,joint:s.joint[0]}:s);
// The tail stands out further from his rump than when he is upright, or lifting it would drag the skin under it along.
const ROOT=[0,.65,-.24], TILT=36*rad, tailBy=s=>move(s,p=>{ const [x,y,z]=sub(p,ROOT); return add([x,y*Math.cos(TILT)-z*Math.sin(TILT),y*Math.sin(TILT)+z*Math.cos(TILT)],[0,.825,along(.5)+.01]); }), TAILJ=['Hips','Tail 1','Tail 2','Tail 3','Tail 4','Tail 5'];
// His chest: rounded off in front, and sloping up into Thin cat's belly instead of making a ledge.
const chest=[ell([0,.7,along(1.41)],[.168,.2,.13],{blend:.09}),ell([0,.68,along(1.47)],[.11,.14,.1],{blend:.08}),ell([0,.87,along(1.4)],[.115,.16,.12],{blend:.1}),ell([.09,.86,along(1.3)],[.1,.11,.15],{...M,blend:.1})];
const lower=[...on(LEGF,fore),onLeg(foreFoot)({...cuff}),
  ...on(LEGH,leg.map(hind)),...on(['Hips','Hip'],[ell([.2,.585,H_+.005],[.15,.17,.205],{...M,blend:.07})]),onLeg(hind)({...cuff}),...folds.map(hind),
  ...on(TRUNK,trunk.map(s=>slim(tip(s),s.at[1])),{reach:.03}),...on(['Front','Front leg'],[ell([.172,YC+.005,F_],[.112,.18,.15],{...M,blend:.085})]),...on('Front',chest),...on(['Hips','Hip'],butt.map(tip)),...on(TAILJ,[tailBy(tailShape)])];

/* ---- Thin cat from the waist up ---- */
const UP=.07, WAIST=.93, TB=part(thin,'Body'), lift=by([0,UP,0]), J0=Object.fromEntries(thin.joints.map(j=>[j.name,j.at])), SH=J0.Shoulder;
// The arms held out: turned about the shoulder, forwards and outwards.
const OUT=new THREE.Quaternion().setFromEuler(new THREE.Euler(-14*rad,0,34*rad,'ZXY')), turn=v=>V(v).applyQuaternion(OUT).toArray(), sideways=f=>p=>p[0]<0?(([x,y,z])=>[-x,y,z])(f([-p[0],p[1],p[2]])):f(p), armOut=sideways(p=>add(SH,turn(sub(p,SH)))), dirOut=(d,x)=>x<0?(([a,b,c])=>[-a,b,c])(turn([-d[0],d[1],d[2]])):turn(d);
const RM=new THREE.Matrix4().makeRotationFromQuaternion(OUT).elements, wide=z=>[0,1,2].map(i=>Math.hypot(RM[i]*z[0],RM[4+i]*z[1],RM[8+i]*z[2])), swing=s=>{ const o=lift(move(s,armOut)); if(o.size) o.size=wide(o.size); return o; };
const isArm=s=>/Shoulder|Elbow|Wrist/.test([s.joint].flat().join())&&s.joint[1]!=='Shoulder'||first(s)==='Chest'&&s.type==='tube', catSolid=TB.shapes.filter(s=>!s.cut&&!/^Hip$|Tail/.test([s.joint].flat()[1]||''));
const rename=n=>n==='Hips'?'Front':n==='Spine'?'Waist':n;
const upper=TB.shapes.filter(s=>s.cut?mean(POINTS(s))[1]>1.2:catSolid.includes(s)).map(s=>{ const o=isArm(s)?swing(s):lift(s); if(o.joint) o.joint=Array.isArray(o.joint)?o.joint.map(rename):rename(o.joint); return o; }).filter(s=>s.cut||POINTS(s).some(p=>p[1]>WAIST-.06));
upper.forEach(s=>{ if(!s.cut&&first(s)==='Front'&&s.type==='ellipsoid'){ const y=s.at[1]; s.blend=Math.max(s.blend??.02,lookup([[.95,.1],[1.08,.075],[1.17,.03]],y)[0]); } });
const shapes=[...lower,...upper], FL=field(shapeList(shapes.map(strip),'centaur'),.02,true), WAS=field(shapeList(TB.shapes.filter(s=>!s.cut).map(strip),'was'),.02,true);
const armF=field(shapeList(catSolid.filter(isArm).map(strip),'arm'),.02,true), restF=field(shapeList(catSolid.filter(s=>!isArm(s)).map(strip),'rest'),.02,true), onArm=p=>armF(p)<restF(p)-.001;

/* ---- the clean line ---- where the colours change: a plane round the waist, a touch lower in front. Big balls stand in for its two sides. */
const LN=norm([0,1,.1]), LAT=[0,1.0,-.07], BIG=8, above=p=>dot(sub(p,LAT),LN), UPPER=ball(add(LAT,LN,BIG),BIG), notUpper={...UPPER,cut:true,blend:0}, notLower={...ball(add(LAT,LN,-BIG),BIG),cut:true,blend:0};

/* ---- moving Thin cat's fur and markings ---- */
const grad=(f,p)=>norm([0,1,2].map(k=>{ const u=[...p],w=[...p]; u[k]+=.002; w[k]-=.002; return f(u)-f(w); }));
const seat=(p,d)=>{ for(let i=0;i<8;i++){ const e=FL(p)-d; if(Math.abs(e)<2e-4) break; p=add(p,grad(FL,p),-Math.max(-.02,Math.min(.02,e))); } return p; };
const go=(p,arm)=>{ const q=add(arm?armOut(p):p,[0,UP,0]); return p[1]>1.5||Math.abs(WAS(p))>.03?q:seat(q,WAS(p)); }, kept=p=>onArm(p)||p[1]+UP>WAIST+.02;
// A feather's flat side is a turn about its own direction, measured from "up": work it out again for a new direction.
const frame=d=>{ const Y=norm(d), ref=Math.abs(Y[1])<.9?[0,1,0]:[0,0,1], X=norm(cross(ref,Y)); return [X,cross(X,Y)]; };
const lock=f=>{ const arm=onArm(f.from), L=f.length, d=norm(f.dir), a=(f.twist||0)*rad, [X,Z]=frame(d), W=add(X.map(v=>v*Math.cos(a)),Z,Math.sin(a)), from=go(f.from,arm), q=arm?dirOut(W,f.from[0]):W; let dir=arm?dirOut(d,f.from[0]):d;
  if(!arm&&f.from[1]<1.3) dir=norm(sub(go(add(f.from,d,L*.6),false),from)); let length=L; const h=above(from), e=above(add(from,dir,L)); if(!arm){ if(h<.012) return null; if(e<.004){ length=L*(h-.004)/(h-e); if(length<L*.85) return null; } } const [X2,Z2]=frame(dir);
  return {...f,from,dir,length,width:f.width*Math.sqrt(length/L),twist:Math.atan2(dot(q,Z2),dot(q,X2))/rad}; };
const NAME={'Brown patches':'Dark patches','Yellow bands':'Bands','Dark paws':'Green','Green mask':'Green'};   // seven paint layers at most, so some share
const marks=l=>{ const L=l.shapes.flatMap(s=>{ const P=POINTS(s), m=mean(P), arm=onArm(m)||s.size&&m[0]>.25; if(!kept(m)) return []; const small=Math.max(...[s.r??1].flat())<.05, o=setPoints({...s},P.map(p=>small?go(p,arm):add(arm?armOut(p):p,[0,UP,0]))); if(arm&&o.size) o.size=wide(o.size); return [o]; }); return L.length?{...l,...(l.layer?{layer:NAME[l.layer]||l.layer}:{}),shapes:[...L,notLower]}:null; };
const thinPaint=p=>(p.paint||[]).map(marks).filter(Boolean), catBase=thinPaint(TB).filter(l=>!l.layer), catLayers=thinPaint(TB).filter(l=>l.layer);

/* ---- Chonk cat's colours ---- */
const CP=part(chonk,'Body').paint, plain=CP.filter(l=>!l.layer), find=c=>plain.find(l=>l.color===c), LOW=find('#cf9836').shapes[1], KNEE=find('#ecc05a').shapes[1], tailPaint=['#4b4037','#a89882'].map(find);
const slab=(y,slope,h,x0,x1)=>steps(-.2,.2,.004).map(z=>({type:'box',at:[(x0+x1)/2,+(y+slope*z).toFixed(4),+(F_+z).toFixed(4)],size:[(x1-x0)/2,h,.0085],mirror:true}));
const bandsOn=h=>[...slab(.4,-.08,h*.85,.07,.4),...slab(.232,.06,h*.75,.03,.4)];
const stripe=(color,h)=>({color,layer:'Bands',soft:.008,shapes:[...CP.find(l=>l.layer==='Reflective stripes'&&l.color===color).shapes.filter(s=>s.type==='box'&&!s.mirror).map(tip).map(by([0,0,-.055])),...bandsOn(h),notUpper]});
// His mane runs down from where the two meet, to a point, like the wedge on his back.
const SK=solid({Body:{shapes:lower.map(strip),blend:.05}}), ridge=steps(0,1,.05).map(t=>along(1.24-.52*t)), back=ridge.map(z=>SK.hit('top',0,z).p);
const mane=[{color:'#524437',layer:'Dark patches',soft:.035,shapes:[tube(back,back.map((_,i)=>lookup([[0,.1],[.25,.085],[.6,.045],[1,.008]],i/(back.length-1))[0])),notUpper]}];
const paint=[{...find('#cf9836'),shapes:[tip(find('#cf9836').shapes[0]),hind(LOW),foreFoot(LOW)]},{...find('#ecc05a'),shapes:[tip(find('#ecc05a').shapes[0]),hind(KNEE),move(KNEE,([x,y,z])=>[foreX(.4)+.03,.36,F_+.13])]},
  {...find('#e3c995'),shapes:[...find('#e3c995').shapes.map(tip),cap([0,1.04,along(1.45)],[0,.7,along(1.52)],.125,.12,{blend:.045}),cap([0,.5,along(1.42)],[0,.36,along(.75)],.1,.16,{blend:.045})]},{...find('#ad8e5f'),shapes:find('#ad8e5f').shapes.map(tip)},...tailPaint.map(l=>({...l,shapes:l.shapes.map(tailBy)})),
  {color:TB.color,soft:.01,shapes:[UPPER]},...catBase,...catLayers.filter(l=>l.layer==='Belly'),...mane,...catLayers.filter(l=>l.layer==='Dark patches'),stripe('#f1f345',.0515),stripe('#bcbdac',.0165),...catLayers.filter(l=>!['Belly','Dark patches'].includes(l.layer))];

/* ---- parts ---- */
const thinPart=(n,o={})=>{ const p=part(thin,n); return {...p,...(p.shapes?{shapes:p.shapes.map(lift)}:{}),...(p.feathers?{feathers:p.feathers.map(f=>({...f,from:add(f.from,[0,UP,0])}))}:{}),...(p.paint?{paint:p.paint.map(l=>({...l,shapes:l.shapes.map(lift)}))}:{}),...o}; };
const furIn=n=>{ const p=part(thin,n); return {...p,feathers:p.feathers.map(f=>f.joint?{...f,from:add(f.from,[0,UP,0])}:lock(f)).filter(Boolean),paint:thinPaint(p)}; };
const paws=part(chonk,'Feet'), cutAt=paws.shapes.findIndex(s=>s.cut), sole={over:paws.shapes.slice(0,cutAt),under:paws.shapes.slice(cutAt+1)}, pawClaws=part(chonk,'Claws').shapes.filter(s=>s.joint==='Toes'), both=l=>[...l.map(foreFoot),...l.map(hind)], hands=part(thin,'Hands');
const parts=[thinPart('Whiskers'),
  {name:'Body',color:'#e0ab42',detail:.0102,blend:.02,smooth:3,shine:.25,reach:.035,soften:10,fine:{detail:.0046,smooth:3,from:add(TB.fine.from,[0,UP,0]),to:add(TB.fine.to,[0,UP,0])},shapes,paint},
  {...hands,detail:.005,shapes:hands.shapes.map(swing),paint:hands.paint.map(l=>({...l,shapes:l.shapes.map(swing)}))},
  {...paws,name:'Paws',detail:.0082,shapes:one([...footer(sole.over,foreFoot,FNm),...footer(sole.over,hind,HN),{type:'box',at:[0,-.1,0],size:[1.5,.1,2],cut:true,blend:.006},...footer(sole.under,foreFoot,FNm),...footer(sole.under,hind,HN)]),paint:paws.paint.map(l=>({...l,shapes:both(l.shapes)}))},
  thinPart('Eyes',{detail:.0037}),thinPart('Eye lines',{detail:.0023}),thinPart('Nose',{detail:.0025}),
  {...part(thin,'Claws'),detail:.0033,shapes:part(thin,'Claws').shapes.filter(s=>/mid$/.test(s.joint)).map(swing)},
  {...part(chonk,'Claws'),name:'Paw claws',detail:.0046,shapes:[...pawClaws.map(s=>({...foreFoot(s),joint:'Front toes'})),...pawClaws.map(s=>({...hind(s),joint:'Back toes'}))]},
  {...part(chonk,'Twigs'),detail:.0046,shapes:part(chonk,'Twigs').shapes.map(tailBy)},
  thinPart('Tongue',{detail:.0038}),thinPart('Upper teeth',{detail:.0027}),thinPart('Lower teeth',{detail:.0027}),furIn('Fur'),thinPart('Crest'),thinPart('Ear tufts')];

/* ---- bones ---- 62: two are left for later */
const J=(name,at,parent,bend,m)=>({name,at,...(parent?{parent}:{}),...(bend?{bend}:{}),...(m?M:{})}), cj=n=>{ const j=chonk.joints.find(j=>j.name===n); return tailBy({at:j.at}).at; };
const catJoint=j=>{ const arm=/^(Shoulder|Elbow|Wrist|Index|Middle|Ring|Pinky|Thumb)/.test(j.name); return {...j,at:add(arm?armOut(j.at):j.at,[0,UP,0])}; }, keep=thin.joints.filter(j=>/^(Chest|Neck|Head|Jaw|Ear|Shoulder|Elbow|Wrist|Index|Middle|Ring|Pinky|Thumb)/.test(j.name)&&!/^(Index|Middle|Ring|Pinky|Thumb) tip$/.test(j.name)).map(catJoint);
keep.find(j=>j.name==='Chest').parent='Waist';
const joints=[J('Front',[0,YC+.03,F_]),J('Waist',[0,1.12,-.07],'Front',.22),...keep,
  J('Front leg',[.205,.63,F_],'Front',.15,1),J('Front elbow',[foreX(.42),.42,F_-.02],'Front leg',.13,1),J('Front wrist',[.186,.105,F_-.01],'Front elbow',.08,1),J('Front toes',[.215,.04,F_+.105],'Front wrist',.06,1),
  J('Back',[0,YC+.05,along(.95)],'Front',.26),J('Hips',[0,YC+.03,along(.64)],'Back',.22),J('Hip',[.185,.6,H_],'Hips',.16,1),J('Knee',[.212,.36,H_+.06],'Hip',.13,1),J('Hock',[.212,.11,H_-.01],'Knee',.08,1),J('Back toes',[.248,.045,H_+.12],'Hock',.06,1),
  ...[1,2,3,4,5].map(n=>J('Tail '+n,cj('Tail '+n),n>1?'Tail '+(n-1):'Hips',n>1?.12:.1)),J('Tail tip',cj('Tail tip'),'Tail 5')];

/* ---- shapes and poses ---- */
const shiftAll=(o,d)=>Array.isArray(o)?o.map(v=>shiftAll(v,d)):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([k,v])=>[k,k==='at'||k==='from'||k==='to'?add(v,d):k==='points'?v.map(p=>add(p,d)):typeof v==='object'?shiftAll(v,d):v])):o;
const JJ=joints.flatMap(j=>j.mirror?['L','R'].map(s=>({...j,name:j.name+' '+s,at:s==='R'?[-j.at[0],j.at[1],j.at[2]]:j.at,parent:joints.find(k=>k.name===j.parent)?.mirror?j.parent+' '+s:j.parent})):[j]);
const SHUT={Jaw:[-34,0,0]}, was=n=>thin.poses.find(p=>p.name===n), two=f=>Object.assign({},...[['L',1],['R',-1]].map(([n,s])=>f(n,s)));
// World directions for the bones, x outwards: 'Hip' sets both sides alike, 'Hip L' just one. `plant` names a foot that stays where it stands.
const pose=(name,S,{jaw=-34,plant='Front wrist L',snarl=0}={})=>{ const T={}, has=n=>joints.find(j=>j.name===n)?.mirror, put=(n,v,q)=>{ const k=q==='R'?-1:1, f=a=>[a[0]*k,a[1],a[2]]; T[n+' '+q]={...v,...(v.to?{to:f(v.to)}:{}),...(v.reach?{reach:f(v.reach),pole:f(v.pole)}:{}),...(v.face?{face:v.face.map(f)}:{}),...(v.twist?{twist:v.twist*k}:{}),...(v.turn?{turn:[v.turn[0],v.turn[1]*k,v.turn[2]*k]}:{})}; };
  for(const [n,v] of Object.entries(S)) if(has(n)) for(const q of ['L','R']) put(n,v,q); else if(!/ [LR]$/.test(n)) T[n]=v; for(const [n,v] of Object.entries(S)) if(/ [LR]$/.test(n)) put(n.slice(0,-2),v,n.at(-1));
  const a=aim(JJ,T), off=sub(JJ.find(j=>j.name===plant).at,a.at[plant]); return {name,joints:{...a.joints,...(jaw?{Jaw:[jaw,0,0]}:{})},...(len(off)>1e-3?{move:off}:{}),shapes:{Snarl:snarl}}; };
const PALM=turn([-.69,0,-.72]);                                                             // which way his left palm faces in the model
const HANG={Shoulder:{to:[.42,-.86,.1]},Elbow:{to:[.16,-.72,.6]}}, FLAT={turn:[0,0,0]}, CLAWS={Shoulder:{to:[.62,-.68,.2]},Elbow:{to:[.1,-.42,.85]},Wrist:{turn:[-55,0,0]}};
const poses=[pose('Standing',HANG),pose('Snarl',{...CLAWS,Chest:{turn:[6,0,0]},Neck:{turn:[6,0,0]},Head:{turn:[8,0,0]}},{jaw:0,snarl:1}),
  // one front paw lifted, the others mid-stride
  pose('Prowl',{Front:{turn:[3,0,0]},Waist:{turn:[12,6,0]},Chest:{turn:[16,8,0]},Neck:{turn:[10,6,0]},Head:{turn:[4,4,0]},...CLAWS,'Shoulder R':{to:[.5,-.8,-.25]},'Elbow R':{to:[.2,-.6,.7]},'Shoulder L':{to:[.5,-.55,.6]},
    'Front leg L':{to:[.05,-.2,.97]},'Front elbow L':{to:[0,-.97,.02]},'Front wrist L':{turn:[34,0,0]},'Front toes L':{turn:[46,0,0]},'Front leg R':{to:[-.05,-.98,-.12]},'Front elbow R':{to:[-.05,-.99,-.1]},'Front wrist R':FLAT,
    'Hip L':{to:[.05,-.96,-.2]},'Knee L':{to:[0,-.86,-.5]},'Hock L':{turn:[14,0,0]},'Back toes L':FLAT,'Hip R':{to:[.1,-.8,.6]},'Knee R':{to:[0,-.98,-.12]},'Hock R':FLAT,'Tail 1':{to:[.03,-.4,-.92]},'Tail 2':{to:[.1,-.25,-.95]},'Tail 3':{to:[.2,.05,-1]},'Tail 4':{to:[.3,.5,-.8]},'Tail 5':{to:[.3,.9,-.3]}},{plant:'Front wrist R'}),
  pose('Sitting',{...HANG,Front:{turn:[-23,0,0]},Back:{turn:[-29,0,0]},Hips:{turn:[-32,0,0]},Waist:{turn:[-4,0,0]},Chest:{turn:[0,0,0]},Neck:{turn:[0,0,0]},Head:{turn:[0,0,0]},'Front leg':{to:[-.05,-.97,.02]},'Front elbow':{to:[-.04,-.98,.04]},'Front wrist':FLAT,
    Hip:{to:[.42,.24,.88]},Knee:{to:[.05,-.8,-.52]},Hock:FLAT,'Tail 1':{to:[.15,-.62,-.78]},'Tail 2':{to:[.6,-.36,-.62]},'Tail 3':{to:[1,-.1,-.1]},'Tail 4':{to:[.85,0,.5]},'Tail 5':{to:[.6,.1,.8]}}),
  pose('Rearing up',{Front:{turn:[-46,0,0]},Back:{turn:[-38,0,0]},Hips:{turn:[-28,0,0]},Waist:{turn:[-36,0,0]},Chest:{turn:[-20,0,0]},Neck:{turn:[-10,0,0]},Head:{turn:[-2,0,0]},Shoulder:{to:[.85,.15,.45]},Elbow:{to:[.35,.75,.55]},Wrist:{turn:[-60,0,0]},
    'Front leg L':{to:[.05,-.3,.95]},'Front elbow L':{to:[0,-.9,.25]},'Front wrist L':{turn:[50,0,0]},'Front leg R':{to:[.05,-.55,.8]},'Front elbow R':{to:[0,-.98,-.15]},'Front wrist R':{turn:[62,0,0]},Hip:{to:[.12,-.85,.35]},Knee:{to:[0,-.95,-.3]},Hock:FLAT,'Tail 1':{to:[.05,-.62,-.78]},'Tail 2':{to:[.15,-.35,-.92]},'Tail 3':{to:[.35,.02,-.95]},'Tail 4':{to:[.5,.4,-.75]},'Tail 5':{to:[.5,.8,-.3]}},{jaw:0,snarl:1,plant:'Hock L'}),
  pose('Look back',{...HANG,Waist:{turn:[0,34,0]},Chest:{turn:[0,66,0]},Neck:{turn:[0,88,0]},Head:{turn:[0,112,0]},Shoulder:{to:[.5,-.85,.1]},'Shoulder L':{reach:[.15,1.1,along(1.0)],pole:[1,.1,.2]},'Wrist L':{to:[-.1,-.2,-1],face:[PALM,[0,-1,0]]},'Shoulder R':{to:[-.1,-.85,.5]},'Elbow R':{to:[-.55,-.7,.45]}})];

const Z0=-(along(.6)+F_)/2, d=[0,0,Z0], tidy=o=>Array.isArray(o)?o.map(tidy):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined).map(([k,v])=>[k,tidy(v)])):typeof o==='number'?Math.round(o*1e4)/1e4:o;
save(process.argv[2]||'cat-centaur.json',tidy({name:'Cat centaur',detail:.0068,joints:shiftAll(joints,d),parts:shiftAll(parts,d),shapes:shiftAll(thin.shapes,[0,UP,Z0]),poses}));
