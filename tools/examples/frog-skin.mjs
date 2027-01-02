// Tree frog: skin that stays round when he bends far, and the Dancer pose that shows it.
//   node tools/examples/frog-skin.mjs in.json out.json        (after frog-rig.mjs; running it twice is fine)
// - Joints bend over a longer stretch, and the skin around his hips, shoulders and neck shares its bones evenly.
//   `reach` stays small: his hands hang by his thighs, and with more of it they pull the legs along.
import fs from 'fs'; import * as T from 'three'; import {save} from '../kit.mjs';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), body=R.parts.find(p=>p.name==='Body'), D=Math.PI/180;
const bend={Spine:.2,Chest:.2,Neck:.18,Head:.14,Shoulder:.12,Elbow:.1,Wrist:.07,Hip:.2,Knee:.24,Ankle:.08}; for(const j of R.joints) if(bend[j.name]) j.bend=bend[j.name];
body.reach=.03; body.fadeBones=true;
body.softenNear={times:250,soft:.08,within:[{type:'ellipsoid',at:[0,.9,-.02],size:[.2,.2,.18]},{type:'ellipsoid',at:[.14,1.33,-.018],size:[.11,.13,.12],mirror:true},{type:'ellipsoid',at:[0,1.47,0],size:[.16,.1,.16]},{type:'ellipsoid',at:[.081,.5,.008],size:[.09,.17,.1],mirror:true}]};
// A raised leg used to take the front corner of his hip down with it: a flat underside with a corner on the outside. These lie just
// inside the skin there, so they change nothing to see, but hold that corner to the pelvis. (Pushing the skin after it has bent, with
// `match`, pushes or pins, all creased it at the hip's own pivot.)
body.shapes=body.shapes.filter(s=>s.note!=='holds the hip'); body.shapes.push({type:'ellipsoid',at:[.1,.85,.02],size:[.04,.07,.04],blend:0,mirror:true,joint:['Hips','Spine','Chest','Neck','Head'],note:'holds the hip'});
// --- Dancer: on his right leg, the left one up behind him and over his head, held by the left hand
const r4=a=>a.map(x=>+x.toFixed(4)), at=n=>R.joints.find(j=>j.name===n).at, V=(...a)=>new T.Vector3(...a), Q=(x,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x*D,y*D,z*D)), P=n=>V(...R.joints.find(j=>j.name===n.replace(/ [LR]$/,'')).at.map((v,i)=>i===0&&/ R$/.test(n)?-v:v));
const par={Spine:'Hips',Chest:'Spine',Neck:'Chest',Head:'Neck'}; for(const s of ['L','R']) Object.assign(par,{['Shoulder '+s]:'Chest',['Elbow '+s]:'Shoulder '+s,['Wrist '+s]:'Elbow '+s,['Hip '+s]:'Hips',['Knee '+s]:'Hip '+s,['Ankle '+s]:'Knee '+s});
const q={}, W=n=>par[n]?W(par[n]).multiply(q[n]||Q(0)):(q[n]||Q(0)).clone(), X=n=>par[n]?X(par[n]).add(P(n).sub(P(par[n])).applyQuaternion(W(par[n]))):P(n);
const world=(n,w)=>{ q[n]=W(par[n]).invert().multiply(w); }, swing=(n,to,dir,first=Q(0))=>{ const a=P(to).sub(P(n)).normalize().applyQuaternion(first); world(n,new T.Quaternion().setFromUnitVectors(a,dir.clone().normalize()).multiply(first)); };
const reach=(s,t,pole,first)=>{ const a=X('Shoulder '+s), l1=P('Elbow '+s).distanceTo(P('Shoulder '+s)), l2=P('Wrist '+s).distanceTo(P('Elbow '+s)), d=t.clone().sub(a), L=Math.min(d.length(),(l1+l2)*.998), u=d.normalize(), c=(l1*l1-l2*l2+L*L)/(2*L), p=pole.clone().addScaledVector(u,-pole.dot(u)).normalize(), e=a.clone().addScaledVector(u,c).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-c*c))); swing('Shoulder '+s,'Elbow '+s,e.clone().sub(a),first); swing('Elbow '+s,'Wrist '+s,a.addScaledVector(u,L).sub(X('Elbow '+s)),W('Shoulder '+s)); return d.length(); };
q.Hips=Q(56,0,20); q.Spine=Q(-17,0,-8); q.Chest=Q(-18,0,-8); q.Neck=Q(-13,0,-2); q.Head=Q(-8,0,-2);
world('Hip R',Q(0,0,-3)); world('Knee R',Q(3,0,0)); world('Ankle R',Q(0,-10,0));
world('Hip L',Q(158,0,-4)); world('Knee L',Q(194,0,2)); world('Ankle L',Q(238,0,0));
const ank=X('Ankle L'), shin=ank.clone().sub(X('Knee L')).normalize(), from=X('Shoulder L').sub(ank); from.addScaledVector(shin,-from.dot(shin)).normalize();
reach('L',ank.clone().addScaledVector(shin,-.055).addScaledVector(from,.06),V(.9,.3,0),W('Chest').multiply(Q(0,0,150)));
reach('R',X('Shoulder R').add(V(-.20,.05,.50)),V(-.5,-.6,0),W('Chest').multiply(Q(0,0,-70)));
const foot=X('Ankle R'), pose={name:'Dancer',joints:Object.fromEntries(Object.entries(q).map(([n,v])=>[n,r4(v.toArray())])),move:r4([0,P('Ankle R').y-foot.y,0])};
R.poses=[...(R.poses||[]).filter(p=>p.name!=='Dancer'),pose];
const {format,version,...rest}=R; save(OUT,rest);
