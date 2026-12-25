// Dalmatian on all fours: adds a Dog body slider, a Paws slider, a knuckle joint and poses.
//   node tools/examples/dalmatian-dog.mjs ../../examples/dalmatian-open.json ../../examples/dalmatian-dog.json
// Runs after dalmatian-skin.mjs. Same skin throughout: the sliders only move it, and the joints with it.
// At rest he stands in a T-pose, so on all fours +y is forwards, +z (his belly) is down and -z is up.
import fs from 'fs'; import * as THREE from 'three'; import {save} from '../kit.mjs'; import {build} from '../../js/maths.js'; import {buildSkinned} from '../../js/rig.js'; import {measure,roundSpots} from './spots.mjs';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), part=n=>R.parts.find(p=>p.name===n);
R.name='Dalmatian, dog body'; R.about+=' The Dog body slider turns his body into a real dalmatian\'s and Paws does his hands; both work in any pose.';

/* ---- a joint at the knuckles, so toes can lie flat with the wrist up ---- */
const K=[.655,1.24,-.0145], mid=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from);
R.joints.splice(R.joints.findIndex(j=>j.name==='Wrist')+1,0,{name:'Knuckles',at:K,parent:'Wrist',mirror:true,bend:.035}); R.joints.find(j=>j.name==='Fingers').parent='Knuckles';
const digit=s=>mid(s)[0]>.67&&mid(s)[1]>1&&!(mid(s)[2]>.036&&mid(s)[1]<1.222), HAND=['Shoulder','Elbow','Wrist','Knuckles'];
for(const s of part('Hands').shapes) if(s.type==='tube'&&s.points[0][1]>1.235) s.joint=HAND;
for(const n of ['Hand pads','Claws']) for(const s of part(n).shapes) if(!s.cut&&digit(s)&&(s.type==='tube')) s.joint='Knuckles';

// The same at the ball of the foot: sitting, the foot lies along the floor and the toes stay flat.
R.joints.splice(R.joints.findIndex(j=>j.name==='Hock')+1,0,{name:'Ball',at:[.155,.04,.04],parent:'Hock',mirror:true,bend:.05}); R.joints.find(j=>j.name==='Toes').parent='Ball';
for(const s of part('Feet').shapes) if(s.type==='tube') s.joint=['Hock','Ball'];
for(const n of ['Foot pads','Claws']) for(const s of part(n).shapes) if(!s.cut&&mid(s)[1]<.5&&mid(s)[2]>.045) s.joint='Ball';

// A collar (shoulder blade) between chest and arm. It takes part of the arm's swing, so the bend is spread
// over two joints, and lets the shoulder itself slide down and back.
R.joints.splice(R.joints.findIndex(j=>j.name==='Shoulder'),0,{name:'Collar',at:[.06,1.285,-.01],parent:'Chest',mirror:true}); R.joints.find(j=>j.name==='Shoulder').parent='Collar';
for(const p of R.parts) for(const s of p.shapes||[]) if(Array.isArray(s.joint)&&s.joint[0]==='Shoulder') s.joint=['Collar',...s.joint];

// Skin between the legs and at the shoulders is shared more evenly, so it doesn't tear when they swing right round.
part('Body').softenNear={times:300,soft:.09,within:[{type:'ellipsoid',at:[0,.63,-.03],size:[.12,.1,.17]},{type:'ellipsoid',at:[.16,1.27,0],size:[.17,.18,.2],mirror:true}]};

/* ---- sliders ---- */
const thumb=[{type:'capsule',from:[.628,1.221,.032],to:[.71,1.195,.075],r:.024}], toes=[{type:'box',at:[.75,1.235,-.0145],size:[.085,.06,.075],round:.01}];
const dew={within:thumb,soft:.02,at:[.62,1.224,.024],scale:.66,by:[-.022,.006,.006],mirror:true};
R.shapes=[...R.shapes||[],
// Sizes and joint places are measured from the turnaround sheets (all fours, sitting).
 {name:'Dog body',value:0,joints:{Hips:{at:[0,.8,0],scale:[.95,1,1.05]},Spine:{at:[0,.965,.012],scale:[.92,1,1.08]},Chest:{at:[0,1.16,.05],scale:[.84,1,1.32]},Neck:{at:[0,1.37,.035],scale:[1,1,1.25]},Head:{at:[0,1.615,.02]},
   Collar:{at:[.05,1.35,.0]},Shoulder:{at:[.118,1.36,.075],scale:[1,1.35,1.05]},Elbow:{at:[.335,1.35,.065],scale:[1,1.3,1.3]},Wrist:{at:[.665,1.34,.065]},
   Hip:{at:[.095,.745,.01],scale:[.95,1,1.05]},Knee:{at:[.115,.512,.024],scale:[.95,1,1.1]},Hock:{at:[.112,.27,-.066]}},
  relax:{times:250,soft:.09,within:[{type:'ellipsoid',at:[0,1.18,.02],size:[.34,.27,.26]}]},
  parts:{Body:[{at:[0,1.1,.16],r:.25,by:[0,0,.02]},{at:[.21,1.3,-.01],r:.12,by:[-.04,-.035,0],mirror:true},{at:[.095,1.36,-.01],r:.11,by:[.03,.015,0],mirror:true}]}},
 {name:'Paws',value:0,joints:{Wrist:{at:[.585,1.234,-.0145],scale:[1,1.6,1.05]},Knuckles:{at:[.65,1.24,-.0145],scale:[1,1.35,1.12]},Fingers:{at:[.728,1.226,-.012]}},
  parts:{Hands:[{within:toes,soft:.03,puff:.007},dew],'Hand pads':[{within:toes,soft:.03,puff:.002},dew],Claws:[dew]}}];

/* ---- poses ---- each bone's direction in the world, in degrees around x (then y), turned into joint turns */
const X=(d,yaw=0)=>new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw*Math.PI/180).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),d*Math.PI/180));
const v=(x,y,z)=>new THREE.Vector3(x,y,z), HANG=s=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(0,-s,0),v(0,0,1),v(-s,0,0)));   // arm straight down, palm back
const POSES=[
 {name:'Standing',Hips:0,Shoulder:-4,Elbow:-14,Wrist:-8,Knuckles:-2,out:9},
 {name:'All fours',Hips:98,Spine:104,Chest:104,Neck:45,Head:0,Hip:-32,Knee:30,Hock:5,Shoulder:6,Elbow:-4,Wrist:-90,'Tail 1':58,level:'Hips'},
 {name:'Real dog',Hips:86,Spine:86,Chest:84,Neck:17,Head:0,Jaw:-31,Hip:-5,Knee:19,Hock:4,Ball:0,Shoulder:18,Elbow:-3,Wrist:-24,Knuckles:-86,out:2,'Tail 1':-18,shapes:{'Dog body':1,Paws:1},level:'Hips'},
 {name:'Puppy sit',Hips:29,Spine:48,Chest:40.5,Neck:20,Head:0,Jaw:-31,Hip:-65.5,Knee:70.5,Hock:-45,Ball:0,yaw:19.5,Collar:.2,Shoulder:36.5,Elbow:-12,Wrist:-28,Knuckles:-86,out:2,'Tail 1':-10,shapes:{'Dog body':1,Paws:1},level:'arms'},
 {name:'Sit, legs out',Hips:-4,Spine:12,Chest:20,Neck:8,Head:0,Hip:-86,Knee:-78,Hock:-74,yaw:38,Shoulder:-14,Elbow:-24,Wrist:-74,Knuckles:-84,out:9,'Tail 1':42}];
// What he stands on. The app keeps whatever touches the floor there while a slider changes his body.
R.ground={front:'Wrist',back:'Hock'};
R.poses=[]; const B=build(R), J=B.joints, rad=d=>d*Math.PI/180;
const arm=(p,n,s)=>new THREE.Quaternion().setFromAxisAngle(v(0,0,1),rad((n==='Shoulder'||n==='Elbow'?p.out||0:0)*s)).multiply(X(p[n]||0)).multiply(HANG(s));
const turns=p=>{ const W=[], q=[]; J.forEach((j,i)=>{ const s=/ L$/.test(j.name)?1:/ R$/.test(j.name)?-1:0, n=j.name.replace(/ [LR]$/,''), P=j.parent>=0?W[j.parent]:new THREE.Quaternion(), d=p[n]; let w=null;
   if(n==='Collar') w=P.clone().slerp(arm(p,'Shoulder',s),p.Collar||0);   // Collar: how much of the arm's swing it takes, 0 to 1
   else if(d!==undefined) w=['Shoulder','Elbow','Wrist','Knuckles'].includes(n)?arm(p,n,s):['Hip','Knee','Hock','Ball'].includes(n)?X(d,(p.yaw||0)*s):X(d);
   W[i]=w||P.clone(); q[i]=P.clone().invert().multiply(W[i]).normalize(); }); return q; };
// Lowest skin of each part and joint group, to rest him on the floor.
const FLOOR=Math.min(...B.flatMap(o=>{ let y=9; for(let i=1;i<o.P.length;i+=3) y=Math.min(y,o.P[i]); return y; }));
const parts=B.map((o,i)=>({id:i,name:o.name,m:o,follow:o.follow??'auto',skin:o.skin&&{P:Float32Array.from(o.skin.P),j:o.skin.j,w:o.skin.w},morph:o.morph})).filter(o=>['Body','Hands','Feet','Hand pads','Foot pads','Claws'].includes(o.name));
const low=p=>{ const S=B.shapes.map(s=>({...s,value:p.shapes?.[s.name]||0})), q=turns(p), k=buildSkinned(parts,J.map((j,i)=>({...j,q:q[i].toArray()})),true,S), r={hands:9,feet:9,body:9}, a=new THREE.Vector3(); k.root.updateMatrixWorld(true); k.skeleton.update();
  for(const {id,mesh} of k.parts){ const n=B[id].name, P=mesh.geometry.attributes.position; for(let i=0;i<P.count;i+=3){ mesh.getVertexPosition(i,a); const g=n==='Body'?'body':n==='Claws'?null:n.startsWith('Hand')?'hands':'feet'; if(g) r[g]=Math.min(r[g],a.y); } } return r; };
for(const p of POSES){ let r=low(p);
  // Tip him until his front paws and whatever carries his back end are both on the floor.
  if(p.level&&p.level!=='arms') for(let k=0;k<8;k++){ const e=r.hands-(p.level==='Hips'?r.feet:Math.min(r.body,r.feet)); if(Math.abs(e)<.002) break; const d=Math.max(-12,Math.min(12,e/(p.level==='Hips'?.5:.3)/rad(1))); for(const n of ['Hips','Spine','Chest']) p[n]+=d; r=low(p); }
  // Sitting: swing the shins until the back feet are down too.
  // The front paws come down by folding the upper arms, so his chest keeps its lean.
  if(p.level==='arms') for(let k=0;k<12;k++){ const e=r.feet-r.body, h=r.hands-r.body; if(Math.abs(e)<.002&&Math.abs(h)<.002) break; p.Knee-=Math.max(-12,Math.min(12,e/.22/rad(1))); p.Shoulder-=Math.max(-10,Math.min(10,h/.2/rad(1))); r=low(p); }
  console.log(p.name,'chest',p.Chest?.toFixed(1),'arm',p.Shoulder.toFixed(1),Object.fromEntries(Object.entries(r).map(([k,x])=>[k,+(x-Math.min(...Object.values(r))).toFixed(3)])));
  const q=turns(p), joints={}; J.forEach((j,i)=>{ if(Math.abs(q[i].w)<.99999) joints[j.name]=q[i].toArray().map(x=>+x.toFixed(4)); });
  R.poses.push({name:p.name,joints,move:[0,+(FLOOR-Math.min(...Object.values(r))).toFixed(4),0],shapes:{'Dog body':0,Paws:0,...p.shapes}}); }

/* ---- spots ---- painted round at rest, they stretched into streaks in his poses (see spots.mjs) */
const all=B.map((o,i)=>({id:i,name:o.name,m:o,follow:o.follow??'auto',skin:o.skin&&{P:Float32Array.from(o.skin.P),j:o.skin.j,w:o.skin.w},morph:o.morph})).filter(o=>['Body','Tail'].includes(o.name));
const POSED=R.poses.map(p=>{ const k=buildSkinned(all,J.map(j=>({...j,q:p.joints[j.name]||[0,0,0,1]})),true,B.shapes.map(s=>({...s,value:p.shapes[s.name]??s.value}))), a=v(0,0,0); k.root.updateMatrixWorld(true); k.skeleton.update();
  return Object.fromEntries(k.parts.map(({id,mesh})=>{ const n=mesh.geometry.attributes.position.count, P=new Float32Array(n*3); for(let i=0;i<n;i++){ mesh.getVertexPosition(i,a); a.toArray(P,i*3); } return [B[id].name,P]; })); });
const ink=n=>part(n).paint.find(p=>p.layer==='Spots');
for(const n of ['Body','Tail']){ const o=B.find(o=>o.name===n), old=ink(n).shapes, {shapes,log}=roundSpots(old,measure(o.P,o.F,POSED.map(p=>p[n]))); ink(n).shapes=shapes; console.log(n,'spots made rounder:',log.length,'of',old.length);
  // A spot that runs over the wrist or ankle is painted on both parts: keep the halves the same.
  if(n==='Body') for(const m of ['Hands','Feet']) ink(m).shapes=ink(m).shapes.map(s=>{ const i=old.findIndex(q=>JSON.stringify(q)===JSON.stringify(s)); return i<0?s:shapes[i]; }); }
// More spots on his rump and the backs of his thighs, which were nearly bare. First the ones on the all-fours
// sheet's back view: [x from his middle, height above the floor, radius], out of a height of 455. Then any big gap left is filled.
const BACK=[[-28,262,10],[42,254,10],[16,283,6],[63,264,6],[10,236,6],[50,218,5],[17,211,5],[-57,193,7],[-37,206,4],[45,155,7],[70,173,6],[63,206,6],[-53,104,8],[42,111,5],[-71,218,6],[-30,170,6],[-45,140,5]];
// They are growing spots: standing, that skin is bunched up and they would crowd, so they come as the hip bends.
{ const dog=R.poses.findIndex(p=>p.name==='Real dog'), o=B.find(o=>o.name==='Body'), P=o.P, Q=POSED[dog].Body, T=POSED[dog].Tail, F=o.F, floor=FLOOR-R.poses[dog].move[1]; let top=-9; for(let i=1;i<Q.length;i+=3) top=Math.max(top,Q[i]); const u=(top-floor)/455, G=(A,i)=>v(A[i*3],A[i*3+1],A[i*3+2]);
  const rest=measure(o.P,o.F,[]), near=p=>{ const f=rest.closest(p); return [0,1,2].reduce((a,k)=>a.add(G(Q,F[f*3+k])),v(0,0,0)).divideScalar(3); };
  // Every spot so far, where it is on the dog and how big.
  const taken=ink('Body').shapes.flatMap(s=>{ const m=s.at||s.from.map((x,i)=>(x+s.to[i])/2), r=s.r+(s.at?0:v(...s.from).distanceTo(v(...s.to))/2); return (s.mirror?[m,[-m[0],m[1],m[2]]]:[m]).map(q=>({p:near(q),r:r*1.35})); }), added=[];
  // How far the skin here stretches one way more than the other, standing to dog.
  const slim=f=>{ const [a,b,c]=[0,1,2].map(k=>G(P,F[f*3+k])), [A,D,E]=[0,1,2].map(k=>G(Q,F[f*3+k])), e=b.clone().sub(a), h=c.clone().sub(a), l=e.length()||1e-9, x=h.dot(e)/l, y=Math.sqrt(Math.max(1e-14,h.lengthSq()-x*x)), U=D.sub(A).divideScalar(l), V=E.sub(A).addScaledVector(U,-x).divideScalar(y), p=U.lengthSq(), q=U.dot(V), w=V.lengthSq(), m=(p+w)/2, d=Math.hypot((p-w)/2,q); return Math.sqrt((m+d)/Math.max(1e-6,m-d)); };
  const tri=[]; for(let f=0;f<F.length/3;f++){ const [a,b,c]=[0,1,2].map(k=>G(Q,F[f*3+k])), n=b.clone().sub(a).cross(c.clone().sub(a)); if(n.length()>1e-12) tri.push({f,a,b,c,n:n.normalize(),long:slim(f),m:a.clone().add(b).add(c).divideScalar(3)}); }
  const hip=near([.12,.78,-.05]), offTail=(p,r)=>{ for(let i=0;i<T.length;i+=9) if(Math.hypot(T[i]-p.x,T[i+1]-p.y,T[i+2]-p.z)<r+.004) return false; return true; }, room=(p,r,gap)=>taken.every(t=>t.p.distanceTo(p)>t.r+r+gap)&&offTail(p,r);
  const onBack=t=>{ const p=rest.point(t.f); return p[1]<.95&&p[2]<.03&&(p[2]<-.05||Math.abs(p[0])>.05); };   // not his belly or chest
  const put=(t,r)=>{ taken.push({p:t.m,r}); added.push({type:'sphere',at:rest.point(t.f).map(x=>+x.toFixed(4)),r:+r.toFixed(4)}); };
  for(const [x,y,r] of BACK){ const p=v(-x*u,floor+y*u,0); let hit=null; for(const t of tri) if(t.n.z<-.1&&(t.m.x-p.x)**2+(t.m.y-p.y)**2<1.6e-5&&(!hit||t.m.z<hit.m.z)) hit=t; if(hit&&onBack(hit)&&room(hit.m,r*u,.012)) put(hit,r*u); }
  const sheet=added.length, area=tri.filter(t=>onBack(t)&&t.m.z<hip.z&&t.m.y>floor+130*u&&t.n.y>-.35&&(t.n.z<-.3||t.n.y>.3)&&(Math.abs(t.m.x)>.03||t.n.y>.2)); console.log('hip z',hip.z.toFixed(2),'rump skin',area.length);
  for(const r of [8,7,5]) for(let k=0;k<12;k++){ let best=null,bd=0; for(const t of area){ let d=9; const less=Math.min(3,t.long-1)*.007; for(const q of taken){ d=Math.min(d,t.m.distanceTo(q.p)-q.r-less); if(d<=bd) break; } if(d>bd&&offTail(t.m,r*u)) bd=d,best=t; } if(!best||bd<r*u+(r===8?.04:.022)) break; put(best,r*u); }
  const all=[...ink('Body').shapes,...added];
  // Not seen standing, so they are shaped for the poses with bent hips.
  part('Body').spots=[{color:'#1d1b1c',soft:.004,joint:'Hip',turn:[-90,0,0],from:.3,to:.75,shapes:roundSpots(all,measure(o.P,o.F,POSED.map(p=>p.Body)),{from:all.length-added.length,move:0,most:2.8,loose:[99,1,1,1,1.15]}).shapes.slice(-added.length)}]; console.log('rump spots: from the sheet',sheet,'filling gaps',added.length-sheet); }
for(const p of R.parts) for(const q of p.paint||[]) if(q.layer==='Spots') q.grow=true;   // his painted spots grow in at the end of the pop-in
const {format,version,...rest}=R; save(OUT,rest);
