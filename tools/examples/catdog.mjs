// Catdog: the Dalmatian's upper half joined at the waist to the upper half of his twin. A head at each end, four arms, no legs, no tails.
//   node tools/examples/catdog.mjs out.json   (from examples/dalmatian-dog.json)
// It is what reverse-catdog.mjs leaves over, made the same way: the twin is the same half turned upside down, so the two waists are one outline.
// His arms are longer, so that he can stand and walk on two hands with the head between them upside down and clear of the floor.
import fs from 'fs'; import * as THREE from 'three'; import {save} from '../kit.mjs'; import {build} from '../../js/maths.js'; import {buildSkinned} from '../../js/rig.js'; import {measure,roundSpots} from './spots.mjs'; import {aim} from './aim.mjs'; import {secondSpots} from './second-dog-spots.mjs'; import {onFour,onTwo} from '../../experiments/catdog/pose.js';
const OUT=process.argv[2], copy=x=>JSON.parse(JSON.stringify(x)), D=JSON.parse(fs.readFileSync(new URL('../../examples/dalmatian-dog.json',import.meta.url)));
const H=.93;       // the waist: .05 below the lower pair's, so this body too is a little longer than half a dog
const ARM=.6;      // how much longer the arms are, shoulder to wrist
const mid=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from.map((x,i)=>(x+s.to[i])/2)), r4=x=>+x.toFixed(4);

/* ---- longer arms ---- the shapes themselves are spread out, not stretched skin, so spots and hands keep their shape */
const A0=.2, A1=.585, along=x=>{ const a=Math.abs(x), t=Math.max(0,Math.min(1,(a-A0)/(A1-A0))), e=t+(Math.sin(2*Math.PI*t)/(2*Math.PI))*-.35; return Math.sign(x)*(a+(A1-A0)*ARM*e); };
const girth=x=>{ const t=(Math.abs(x)-.17)/(.62-.17); return t<=0||t>=1?1:1+.13*Math.sin(Math.PI*t)**2; };
const isArm=p=>Math.abs(p[0])>A0-.03&&p[1]>1.08&&p[1]<1.34;
const armPt=p=>{ if(!isArm(p)) return p; const g=girth(p[0]), c=1.238; return [r4(along(p[0])),r4(c+(p[1]-c)*g),r4(-.014+(p[2]+.014)*g)]; };
const armShape=s=>{ const m=mid(s); if(!isArm(m)) return s; const g=girth(m[0]), d=.01, k=(along(Math.abs(m[0])+d)-along(Math.abs(m[0])-d))/(2*d); s=copy(s);
  if(s.points||s.from){ const n=armPt(m), mv=p=>p.map((x,i)=>r4(x+n[i]-m[i])); for(const q of ['from','to']) if(s[q]) s[q]=mv(s[q]); if(s.points) s.points=s.points.map(mv); return s; }   // fingers, claws, spots: moved whole
  s.at=armPt(s.at); if(s.size) s.size=[r4(s.size[0]*Math.max(1,k*1.02)),r4(s.size[1]*g),r4(s.size[2]*g)]; return s; };
const longer=R=>{ R=copy(R); for(const p of R.parts){ if(!['Body','Hands','Hand pads','Claws'].includes(p.name)) continue; p.shapes=p.shapes.map(armShape); for(const l of p.paint||[]) l.shapes=l.shapes.map(armShape); } return R; };

/* ---- the two dogs ---- the twin wears the second dog's own spots on his head, neck and ears (version 2, the user's pick) */
const SEED=2, HIS=longer(D), HERS=longer(secondSpots(JSON.parse(fs.readFileSync(new URL('../../examples/dalmatian-open.json',import.meta.url))),SEED));
const TWIN=n=>n==='Waist'?n:'Twin '+n.toLowerCase(), up=p=>[p[0],r4(2*H-p[1]),p[2]];
// Turned half round: left becomes right and up becomes down. A mirrored pair stays a mirrored pair.
const flip=s=>{ s=copy(s); const m=s.mirror?1:-1, f=p=>[r4(m*p[0]),...up(p).slice(1)]; for(const k of ['at','from','to']) if(Array.isArray(s[k])) s[k]=f(s[k]); if(s.points) s.points=s.points.map(f); if(s.joint) s.joint=Array.isArray(s.joint)?s.joint.map(TWIN):TWIN(s.joint); return s; };
const TRUNK=['Waist','Spine','Chest','Neck','Head'], fixJoint=s=>{ s=copy(s); if(Array.isArray(s.joint)&&s.joint[0]==='Hips') s.joint=TRUNK; return s; };

/* ---- bones ---- the waist is the middle; two more joints on each side of it share the fold */
const at=n=>D.joints.find(j=>j.name===n).at, KEEP=['Neck','Head','Head top','Jaw','Jaw tip','Ear','Ear tip','Collar','Shoulder','Elbow','Wrist','Knuckles','Fingers'];
const J1=[{name:'Spine',at:[0,1.02,.02],parent:'Waist',bend:.13},{name:'Chest',at:at('Chest'),parent:'Spine',bend:.14},...KEEP.map(n=>{ const j=copy(D.joints.find(j=>j.name===n)); j.at=armPt(j.at); if(n==='Elbow') j.bend=.12; return j; })];
const joints=[{name:'Waist',at:[0,H,.03],bend:.13},...J1,...J1.map(j=>({...copy(j),name:TWIN(j.name),at:up(j.at),parent:TWIN(j.parent)}))];

/* ---- the body, one skin ---- */
const part=(R,n)=>R.parts.find(p=>p.name===n), B=part(HIS,'Body'), half=B.shapes.filter(s=>mid(s)[1]>H-.001).map(fixJoint), atWaist=s=>Math.abs(mid(s)[1]-H)<.002&&!s.mirror;
const zone=B.softenNear.within[1], armpit={...zone,at:[.17,1.25,0],size:[.2,.2,.2]}, f=B.fine;
const body={name:'Body',color:B.color,blend:B.blend,smooth:B.smooth,detail:.0084,soften:B.soften,softenNear:{times:300,soft:.09,within:[armpit,flip(armpit)]},
  fine:{detail:.0051,smooth:f.smooth,from:f.from,to:f.to,also:[{from:[f.from[0],r4(2*H-f.to[1]),f.from[2]],to:[f.to[0],r4(2*H-f.from[1]),f.to[2]]}]},shapes:[...half,...half.filter(s=>!atWaist(s)).map(flip)]};
const upper=l=>l.shapes.filter(s=>mid(s)[1]>H), layers=(R,n)=>(part(R,n).paint||[]).map(l=>({...copy(l),shapes:upper(l).map(copy)})).filter(l=>l.shapes.length), isInk=l=>l.layer==='Spots', turned=l=>({...l,shapes:l.shapes.map(flip)});
// Two heads and four hands in one model: every small part gets a slightly coarser grid, to stay under the app's 480,000 triangles.
const COARSER={Hands:1.24,'Hand pads':1.16,Claws:1.2,Tongue:1.3,'Upper teeth':1.25,'Lower teeth':1.25,Nose:1.35,Eyes:1.35,Eyebrows:1.2,Ears:1.2,Glasses:1.22};
const parts=[body]; for(const n of ['Hands','Hand pads','Claws','Tongue','Upper teeth','Lower teeth','Nose','Eyes','Eyebrows','Ears','Glasses']){ const p=part(HIS,n), {shapes,paint,joint,...rest}=copy(p), name=n==='Hand pads'?'Pads':n, S=upper({shapes}); rest.detail=+(rest.detail*COARSER[n]).toFixed(5);
  parts.push({...rest,name,...(joint?{joint}:{}),shapes:S,paint:layers(HIS,n)},{...rest,name:TWIN(name),...(joint?{joint:TWIN(joint)}:{}),shapes:S.map(flip),paint:layers(HERS,n).map(turned)}); }
for(const p of parts) if(!p.paint?.length) delete p.paint;
const R={name:'Catdog',about:'Two copies of the Dalmatian, conjoined at the waist: his upper half and his twin\'s, a head at each end. The other half of Reverse catdog. Long arms, so he can walk on two hands with the other head upside down.',detail:D.detail,parts,joints};

/* ---- sliders ---- shutting each mouth by turning its jaw; Long back, like the lower pair's; and his own shorter arms */
const shut=copy(D.shapes.find(s=>s.name==='Mouth shut')), how=shut.parts.Body, his={...how,match:how.match.map(armShape)}, hers={...his}; for(const k of ['match','within','even']) if(his[k]) hers[k]=his[k].map(flip);
const LONG=.1, tw=n=>/^Twin/.test(n), back={}, arms={}; for(const j of joints){ const b=j.name.replace(/^Twin /,'').toLowerCase(), s=tw(j.name)?-1:1; if(b==='spine'||b==='chest') back[j.name]={at:[j.at[0],r4(j.at[1]+s*LONG*(b==='spine'?.45:1)),j.at[2]]};
  if(b==='elbow'||b==='wrist'){ const o=at(b==='elbow'?'Elbow':'Wrist'); arms[j.name]={at:s<0?up(o):o}; } }
R.shapes=[{name:'Mouth shut',joint:'Jaw',turn:shut.turn,parts:{Body:his}},{name:'Twin mouth shut',joint:'Twin jaw',turn:shut.turn.map((x,i)=>i<2?-x||0:x),parts:{Body:hers}},{name:'Long back',value:0,joints:back},{name:'Short arms',value:0,joints:arms}];
// His head sinks into his shoulders like a turtle's, and the neck stretches out when he looks around (the user, 2026-12-28).
const NECK={'neck in':{Neck:[-.04,0],Head:[-.125,.035]},'neck out':{Neck:[.03,0],Head:[.16,0]}}, throat={type:'ellipsoid',at:[0,1.37,.05],size:[.2,.13,.2]};
for(const [n,m] of Object.entries(NECK)) for(const t of [0,1]) R.shapes.push({name:t?'Twin '+n:n[0].toUpperCase()+n.slice(1),value:0,joints:Object.fromEntries(Object.entries(m).map(([k,d])=>{ const p=[...at(k)]; p[1]=r4(p[1]+d[0]); p[2]=r4(p[2]+d[1]); return [t?TWIN(k):k,{at:t?up(p):p,...(k==='Neck'&&d[0]<0?{scale:[1.08,1,1.05]}:{})}]; })),...(m.Head[0]<0?{relax:{times:200,soft:.08,within:[t?flip(throat):throat]}}:{})});
R.ground={front:'Wrist',back:'Twin wrist'};

/* ---- spots ---- his own; the twin's head has the second dog's, and the rest of him gets new ones at random */
let seed=20261228; const rnd=()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), size=s=>s.at?s.r:s.r+dist(s.from,s.to)/2, both=s=>s.mirror?[mid(s),[-mid(s)[0],...mid(s).slice(1)]]:[mid(s)];
const inkOf=R=>part(R,'Body').paint.filter(isInk).flatMap(l=>l.shapes), INK={...copy(part(HIS,'Body').paint.find(isInk)),shapes:[]};
const hisInk=inkOf(HIS).filter(s=>mid(s)[1]>H).map(copy), headInk=inkOf(HERS).filter(s=>s.own).map(s=>{ s=flip(s); delete s.own; return s; });
const wrist=along(A1), other=l=>!isInk(l);
{ body.paint=[...layers(HIS,'Body').filter(other),...layers(HERS,'Body').filter(other).map(turned)];
  const bare={format:'3d-editor-maths',version:1,name:'x',detail:.012,parts:[{...copy(body),fine:undefined,detail:.012,paint:undefined,softenNear:undefined}]}; for(const s of bare.parts[0].shapes) delete s.joint;
  const o=build(bare)[0], P=o.P, F=o.F, n=F.length/3, cum=new Float64Array(n), V=i=>[P[i*3],P[i*3+1],P[i*3+2]]; let sum=0, lo=9, hi=-9; for(let i=1;i<P.length;i+=3) lo=Math.min(lo,P[i]), hi=Math.max(hi,P[i]); console.log('body from',lo.toFixed(3),'to',hi.toFixed(3));
  const zoneOf=p=>Math.abs(p[0])>.2?1:0, NK=2*H-1.39; for(let q=0;q<n;q++){ const [a,b,c]=[V(F[q*3]),V(F[q*3+1]),V(F[q*3+2])], u=b.map((x,i)=>x-a[i]), w=c.map((x,i)=>x-a[i]), y=(a[1]+b[1]+c[1])/3; sum+=y<H-.02&&y>NK?Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]):0; cum[q]=sum; }
  const taken=[...hisInk,...headInk].flatMap(s=>both(s).map(m=>[m,size(s)])), radii=hisInk.filter(s=>mid(s)[1]<1.39).flatMap(s=>both(s).map(()=>Math.sqrt(s.r*size(s)))).sort((a,b)=>b-a), own=[];
  const drop=(list,r,ok,tries=500)=>{ for(let k=0;k<tries;k++){ const t=rnd()*sum; let a=0,b=n-1; while(a<b){ const m=a+b>>1; cum[m]<t?a=m+1:b=m; } const p=V(F[a*3]); if(!ok(p,r)||taken.some(([q,s])=>dist(p,q)<s+r+.012+.034*(1-k/tries))) continue; taken.push([p,r]); list.push({type:'sphere',at:p.map(r4),r:r4(r)}); return true; } };
  for(const r of radii) drop(own,r,(p,r)=>p[1]+r<H&&Math.abs(p[0])<wrist-.03);
  // His arms are longer now: a few more spots for the new skin, the same for both.
  const more=[.021,.018,.017,.015,.014,.013,.012,.011,.01,.009,.009,.008]; for(const r of more) for(const g of [1,-1]) drop(own,r,p=>p[0]*g>.24&&p[0]*g<wrist-.05);
  const hisMore=[]; for(const r of more) for(const g of [1,-1]){ const l=[]; if(drop(l,r,p=>{ const q=up(p); return p[0]*g>.24&&p[0]*g<wrist-.05&&!hisInk.some(s=>both(s).some(m=>dist(m,q)<size(s)+r+.014))&&!hisMore.some(s=>dist(s.at,q)<s.r+r+.014); })){ l[0].at=up(l[0].at).map(r4); hisMore.push(l[0]); taken.pop(); } }
  console.log('spots: his',hisInk.length,'+',hisMore.length,' twin head',headInk.length,'twin body',own.length,'of',radii.length);
  hisInk.push(...hisMore); body.paint.push({...INK,grow:true,shapes:[...hisInk,...headInk,...own]});
  // Spots that run over the edge of a hand are painted on both parts. The twin's hands get two thirds of his, so they aren't copies.
  const H1=parts.find(p=>p.name==='Hands').paint.find(isInk), H2=parts.find(p=>p.name==='Twin hands').paint.find(isInk), near=s=>Math.abs(mid(s)[0])+size(s)>along(.46)-.06&&Math.abs(mid(s)[0])<wrist+.02;
  const one=s=>s.mirror?[1,-1].map(g=>{ const c=copy(s); delete c.mirror; for(const k of ['at','from','to']) if(c[k]) c[k][0]*=g; return c; }):[s];
  H1.shapes=[...H1.shapes.filter(s=>mid(s)[0]>wrist-.02),...hisInk.filter(near)]; H2.shapes=[...H2.shapes.filter(s=>mid(s)[0]>wrist-.02).flatMap(one).filter((_,i)=>i%3!==1),...own.filter(near)]; }

/* ---- poses ---- standing on all four hands, and on two hands with the other head upside down. More come later (the user, 2026-12-28). */
const JR=joints.flatMap(j=>j.mirror?[1,-1].map(s=>({...j,name:j.name+(s>0?' L':' R'),at:[j.at[0]*s,j.at[1],j.at[2]],parent:joints.find(p=>p.name===j.parent).mirror?j.parent+(s>0?' L':' R'):j.parent})):[j]), v=a=>new THREE.Vector3(...a), basis=(x,y,z)=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
const E=a=>new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.map(x=>x*Math.PI/180),'YXZ'));
// A head that looks that way with its crown that way. At rest the twin's crown points down.
const head=(look,crown,twin)=>{ const z=v(look).normalize(), y=v(crown).addScaledVector(z,-v(crown).dot(z)).normalize().multiplyScalar(twin?-1:1); return basis(y.clone().cross(z),y,z); };
// A hand flat on the floor, fingers that way (upside down, that is towards his back). `s`: 1 for the L side.
const palm=(way,twin,s)=>{ const y=v([0,twin?-1:1,0]), f=v(way); f.y=0; f.normalize(); const x=f.multiplyScalar(s); return basis(x,y,x.clone().cross(y)); };
const N=(n,tw,s)=>(tw?'Twin '+n.toLowerCase():n)+(s?s>0?' L':' R':'');
// hand: where the wrist goes, or `from` the shoulder. elbow: which way it points. palm: fingers' way on the floor; hold: the hand's own turn in the air, else straight on.
const pose=(name,trunk,heads,arm,extra={})=>{ const J=extra.J||JR, S={}; for(const [n,t] of Object.entries(trunk)) S[n]=t.length===4?{q:t}:{turn:t};
  for(const [tw,h] of heads.entries()){ const q=head(h.look,h.crown,tw), {world}=aim(J,S), c=new THREE.Quaternion(...world[N('Chest',tw)]); S[N('Neck',tw)]={q:c.clone().slerp(q,h.neck??.45).toArray()}; S[N('Head',tw)]={q:q.toArray()}; }
  for(const pass of [0,1]) for(const [n,a] of Object.entries(arm)){ const tw=+n.startsWith('Twin'), s=n.endsWith(' L')?1:-1, base=aim(J,{...S,[N('Shoulder',tw,s)]:undefined,[N('Elbow',tw,s)]:undefined}), h=base.at[N('Shoulder',tw,s)], to=a.hand||h.map((x,i)=>x+a.from[i]);
    S[N('Shoulder',tw,s)]={reach:to,pole:a.elbow,fold:true,front:[0,0,-1],twist:a.twist};
    if(!pass){ const w=aim(J,S).world, c=new THREE.Quaternion(...w[N('Chest',tw)]); S[N('Collar',tw,s)]={q:c.slerp(new THREE.Quaternion(...w[N('Shoulder',tw,s)]),a.collar??.3).toArray()}; }
    if(a.palm){ S[N('Wrist',tw,s)]={q:palm(a.palm,tw,s).toArray()}; } else if(a.hold) S[N('Wrist',tw,s)]={hold:a.hold,tw,s}; }
  for(const k of Object.keys(S)) if(S[k].hold){ const n=k.replace(/wrist/i,m=>m[0]==='W'?'Elbow':'elbow'), w=aim(J,{...S,[k]:undefined}).world[n]; S[k]={q:new THREE.Quaternion(...w).multiply(E(S[k].hold)).toArray()}; }
  const out={name,J,spec:S,shapes:extra.shapes||{}}, add=extra.add||{}; out.add=add; return out; };
const side=E([0,90,0]).multiply(E([90,0,0])).toArray(), jaw=d=>E([d,0,0]).toArray().map(r4), fold=d=>E([0,0,d]).toArray().map(r4);
// Standing is the Catdog tuner's own (experiments/catdog/pose.js). BEND: the user's height, 2026-12-28: as low as with 142% arms, but with bent elbows instead of shorter arms.
const wristUp=()=>at('Wrist')[1]-Math.min(...O.filter(o=>/^(Pads|Claws)$/.test(o.name)).map(o=>lowest(o.P))), BEND=+(process.env.BEND||.52), fours=()=>{ const wrist=wristUp(), R4=onFour(JR,{bend:BEND,wide:1,wrist}); return {name:'Standing',J:JR,spec:R4.S,shapes:{},add:R4.joints}; };
// The same skeleton with some sliders moved, for working out where the hands go.
const withSliders=o=>{ const l=copy(JR); for(const [n,k] of Object.entries(o)){ const s=R.shapes.find(s=>s.name===n), J0=JR, move=J0.map(()=>null); J0.forEach((j,i)=>{ const b=j.name.replace(/ [LR]$/,''), g=/ R$/.test(j.name)?-1:1, t=s.joints[b]?.at, pi=J0.findIndex(p=>p.name===j.parent); move[i]=t?[t[0]*g-j.at[0],t[1]-j.at[1],t[2]-j.at[2]]:pi<0?[0,0,0]:move[pi]; l[i].at=l[i].at.map((x,a)=>x+move[i][a]*k); }); } return l; };
const twos=(name,shapes,y=-.02,wide=.37)=>pose(name,{Waist:[-3,0,0],Spine:[-5,0,-2],Chest:[-2,0,-3],'Twin spine':[3,0,1],'Twin chest':[8,0,0]},[{look:[.12,.0,1],crown:[-.08,1,0]},{look:[-.1,-.05,1],crown:[0,-1,0]}],{
  'Twin shoulder L':{hand:[wide,y,.06],elbow:[1,0,.15],palm:[.3,0,-1]}, 'Twin shoulder R':{hand:[-wide,y,.12],elbow:[-1,0,.15],palm:[-.3,0,-1]},
  'Shoulder L':{from:[.5,-.12,.16],elbow:[.1,-1,-.4],hold:[0,0,14]}, 'Shoulder R':{from:[-.47,.1,.16],elbow:[-.1,-1,-.4],hold:[0,0,14]}},{add:{'Twin jaw':jaw(20),'Twin ear L':fold(14),'Twin ear R':fold(-14)},shapes,J:withSliders(shapes)});

// On two hands is the tuner's too. His upside down head is sunk in 17% (the user, 2026-12-28).
const hands2=shapes=>{ const J=withSliders(shapes), r=onTwo(J,{bend:.06,wide:1,wrist:wristUp()}); return {name:'On two hands',J,spec:r.S,shapes,add:r.joints}; };
// Only for checking (TRY=1): both necks stretched, heads turned to look behind.
const look=()=>{ const shapes={'Neck out':1,'Twin neck out':1}, p=fours(), J=withSliders(shapes), S=copy(p.spec), q0=[head([-.2,.05,1],[0,1,0]),head([.3,.1,1],[0,1,0],1)]; S.Head={q:q0[0].toArray()}; S['Twin head']={q:q0[1].toArray()}; const w=aim(J,S).world; for(const t of [0,1]) S[N('Neck',t)]={q:new THREE.Quaternion(...w[N('Chest',t)]).slerp(q0[t],.5).toArray()}; return {...p,name:'Look',spec:S,J,shapes}; };

const made=()=>build({...R,format:'3d-editor-maths',version:1}); console.time('build'); const O=made(); console.timeEnd('build'); const JB=O.joints, all=O.map((o,i)=>({id:i,name:o.name,m:o,follow:o.follow??'auto',skin:o.skin&&{P:Float32Array.from(o.skin.P),j:o.skin.j,w:o.skin.w},morph:o.morph}));
const lowest=Q=>{ let y=9; for(let i=1;i<Q.length;i+=3) y=Math.min(y,Q[i]); return y; }, FLOOR=Math.min(...O.map(o=>lowest(o.P))), a=new THREE.Vector3();
const skin=p=>{ const {joints:q}=aim(p.J,p.spec); Object.assign(q,p.add); const k=buildSkinned(all,JB.map(j=>({...j,q:q[j.name]||[0,0,0,1]})),true,O.shapes.map(s=>({...s,value:p.shapes[s.name]||s.value||0}))), out={}; k.root.updateMatrixWorld(true); k.skeleton.update();
  for(const {id,mesh} of k.parts){ const n=mesh.geometry.attributes.position.count, Q=new Float32Array(n*3); for(let i=0;i<n;i++){ mesh.getVertexPosition(i,a); a.toArray(Q,i*3); } out[O[id].name]=Q; } return {q,out}; };
const POSED=[]; R.poses=[]; for(const p of [fours(),hands2({'Twin neck in':.17}),twos('On two hands, short arms',{'Twin neck in':1,'Short arms':1},.2,.37),...(process.env.TRY?[look()]:[])]){ const {q,out}=skin(p), lo=Math.min(...Object.values(out).map(lowest));
  console.log(p.name,'above the floor:',Object.entries(out).filter(([n])=>/Body|ands|ads|ears|eyebrows|glasses/.test(n)).map(([n,Q])=>n+' '+(lowest(Q)-lo).toFixed(3)).join(', ')); console.log('  biggest turns',JB.map(j=>[j.name,q[j.name]?2*Math.acos(Math.min(1,Math.abs(q[j.name][3])))*180/Math.PI:0]).sort((x,y)=>y[1]-x[1]).slice(0,8).map(([n,d])=>n+' '+d.toFixed(0)).join(', '));
  POSED.push(out); R.poses.push({name:p.name,joints:q,move:[0,r4(FLOOR-lo),0],shapes:{...Object.fromEntries(R.shapes.filter(s=>!s.joint).map(s=>[s.name,0])),...p.shapes}}); }

/* ---- does anything poke through? ---- each part against the arm bones' skin: how far inside (+) or clear (-) its deepest point is */
{ const Bo=O.find(o=>o.name==='Body'), armOf=new Int32Array(Bo.P.length/3); for(let i=0;i<armOf.length;i++){ let b=0,m=-1; for(let k=0;k<4;k++) if(Bo.skin.w[i*4+k]>m) m=Bo.skin.w[i*4+k],b=Bo.skin.j[i*4+k]; const n=JB[b-1].name; armOf[i]=/shoulder|elbow|wrist/i.test(n)?/^Twin/.test(n)?2:1:0; }
  for(const [k,Q] of POSED.entries()){ const B=Q.Body, F=Bo.F, T=[]; for(let f=0;f<F.length;f+=3){ if(!armOf[F[f]]) continue; const [a,b,c]=[0,1,2].map(q=>F[f+q]*3), u=[0,1,2].map(i=>B[b+i]-B[a+i]), w=[0,1,2].map(i=>B[c+i]-B[a+i]), n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]], l=Math.hypot(...n)||1; T.push([(B[a]+B[b]+B[c])/3,(B[a+1]+B[b+1]+B[c+1])/3,(B[a+2]+B[b+2]+B[c+2])/3,n[0]/l,n[1]/l,n[2]/l]); }
    const res=[]; for(const n of ['Ears','Twin ears','Glasses','Twin glasses','Nose','Twin nose']){ let deep=-9; const P=Q[n]; for(let i=0;i<P.length;i+=9){ let m=9,s=0; for(let t=0;t<T.length;t+=2){ const q=T[t], x=P[i]-q[0], y=P[i+1]-q[1], z=P[i+2]-q[2], d=x*x+y*y+z*z; if(d<m) m=d,s=x*q[3]+y*q[4]+z*q[5]; } deep=Math.max(deep,s<0?Math.sqrt(m):-Math.sqrt(m)); } res.push(n+' '+deep.toFixed(3)); } console.log(R.poses[k].name,'into the arms:',res.join(', ')); } }

/* ---- keep every spot round in his poses (see spots.mjs) ---- */
{ const o=O.find(o=>o.name==='Body'), g=measure(o.P,o.F,POSED.map(p=>p.Body)), L=body.paint.find(isInk), old=L.shapes, r=roundSpots(old,g,{most:2}); r.shapes.forEach((s,i)=>{ if(s!==old[i]&&r.shapes.some((q,k)=>k!==i&&both(q).some(m=>both(s).some(n=>dist(m,n)<(size(q)+size(s))*.92)))) r.shapes[i]=old[i]; }); L.shapes=r.shapes; console.log('spots made rounder',r.log.length,'of',old.length);
  for(const n of ['Hands','Twin hands']){ const l=parts.find(p=>p.name===n).paint.find(isInk); l.shapes=l.shapes.map(s=>{ const i=old.findIndex(q=>JSON.stringify(q)===JSON.stringify(s)); return i<0?s:r.shapes[i]; }); } }
console.log(O.map(o=>o.name+' '+(o.F.length/3/1000).toFixed(0)+'k').join(', ')); const TRIS=O.reduce((n,o)=>n+o.F.length/3,0); console.log('bones',JB.length,'triangles',TRIS.toLocaleString('en')); if(TRIS>475000) throw Error('Too many triangles for the app (480,000)'); save(OUT,R);
