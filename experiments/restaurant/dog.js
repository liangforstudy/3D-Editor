// dog: the app's own Dalmatian, sitting in his chair and calling a waiter. The model is never changed, only its bones are turned.
// Finished poses are plain numbers in dog-poses.js. RECIPES below is how they were made: change one, run app.parts.dog.bake() and paste the answer into dog-poses.js.
import * as THREE from 'three';
import {DOG} from './layout.js';
import {POSES} from './dog-poses.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion(), rad=Math.PI/180, SHUT=31, r5=x=>+x.toFixed(5);
const turn=([x,y,z],order='YXZ')=>Q().setFromEuler(new THREE.Euler(x*rad,y*rad,z*rad,order));       // degrees: x nods, y turns, z leans
const frame=(d,up)=>{ const a=d.clone().normalize(), c=V().crossVectors(a,up).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a,V().crossVectors(c,a),c)); };
// The turn that brings one pair of directions onto another: d exactly, up as near as it goes.
const match=(d0,up0,d,up)=>frame(d,up).multiply(frame(d0,up0).invert());

// Everything in a recipe is measured from the chair: origin on the floor under the seat, +z out over the table, +x the dog's left. Metres and degrees.
// arm: to = wrist, pole = the way the elbow points, fingers/palm = the way they face, share = how much of the hand's twist the forearm takes.
const LEGS={L:{to:[.115,.262,.3],pole:[.12,.5,1],foot:[.02,-1,.16],toes:10},R:{to:[-.12,.262,.3],pole:[-.12,.5,1],foot:[-.02,-1,.16],toes:10}};
export const RECIPES={
  other:{root:[0,-.12,.006],turn:{Hips:[-15,0,0],Spine:[13,-4,-4],Chest:[0,-6,-5],Neck:[8,-16,4],Head:[-16,-18,2],Ear_L:[0,0,4],Ear_R:[0,0,-4]},mouth:.5,
    arms:{R:{collar:[0,-4,-28],to:[-.36,1.5,.02],pole:[-1,-.25,-.3],fingers:[.1,1,.05],palm:[.1,0,1],curl:-6,share:.5},
          L:{collar:[0,-6,-3],to:[.10,.90,.29],pole:[1,-.35,-.3],fingers:[-.85,.55,.2],palm:[-.1,-.1,-1],curl:-11.4,share:.5}},
    legs:LEGS,tail:[[15,8,0],[43,12,0],[30,10,0]],menu:{hand:'L',at:[.1047,-.0021,.0856],spine:[.7,0,.7],out:[.2212,-1,-.0224],open:150,tassel:null}},
};
RECIPES.raised={...RECIPES.other,arms:{R:{...RECIPES.other.arms.R,fingers:[-.35,1,.05],curl:-22},L:{collar:[0,-14,-6],to:[.17,.795,.31],pole:[1,-.1,-.4],fingers:[-.12,-.05,1],palm:[0,-1,-.05],curl:0,share:.5}},menu:{hand:'R',at:[.1571,-.0024,.048],spine:[.7,0,.7],out:[-.7,0,.7],open:6,tassel:42}};

// His face while he calls, from the app's face sliders (0 to 1): hopeful, one brow higher than the other. Same in every pose. A slider used here must also be in the list in tools/make-characters.mjs.
const FACE={'Smile':.7,'Eyes wide':.45,'Brow up L':.6,'Brow up R':1};

export async function make(app){
  const {scene:group}=await app.model('dog'), bone={}, mouths=[];
  group.traverse(o=>{ if(o.isBone) bone[o.name]=o; if(o.isMesh){ o.castShadow=o.receiveShadow=true; o.frustumCulled=false; for(const n in FACE){ const i=o.morphTargetDictionary?.[n]; if(i!==undefined) o.morphTargetInfluences[i]=FACE[n]; } if(o.morphTargetDictionary?.['Mouth shut']!==undefined) mouths.push(o); } });
  const seat=turn([0,DOG.turn/rad,0]), names=Object.keys(bone), rest={}, at={};
  group.updateMatrixWorld(true); for(const n of names){ rest[n]=bone[n].quaternion.clone(); at[n]=bone[n].getWorldPosition(V()); }   // at rest every bone's own axes are the world's

  // Helpers for posing, also handy for animating. They work in whatever space the group stands in.
  const where=n=>bone[n].getWorldPosition(V()), facing=n=>bone[n].getWorldQuaternion(Q());
  const face=(n,q)=>{ const b=bone[n]; b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q)); b.updateMatrixWorld(true); };
  // Two bones that reach for a point, the middle joint pushed towards pole. back = where that joint points at rest.
  function ik(a,b,c,to,pole,back){ const S=where(a), l1=at[a].distanceTo(at[b]), l2=at[b].distanceTo(at[c]), d=to.clone().sub(S), far=d.length(), l=Math.min(far,(l1+l2)*.998); d.normalize();
    const p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(), x=(l*l+l1*l1-l2*l2)/(2*l), mid=S.clone().addScaledVector(d,x).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-x*x)));
    face(a,match(at[b].clone().sub(at[a]),back,mid.clone().sub(S),pole)); face(b,match(at[c].clone().sub(at[b]),back,S.clone().addScaledVector(d,l).sub(mid),pole));
    return {short:far-l,bend:Math.acos(THREE.MathUtils.clamp((l1*l1+l2*l2-l*l)/(2*l1*l2),-1,1))/rad}; }
  function solve(r){ const say={}, home=[group.position.clone(),group.quaternion.clone(),group.parent]; group.removeFromParent(); group.position.set(...r.root); group.quaternion.identity();
    for(const n of names) bone[n].quaternion.copy(rest[n]); for(const n in r.turn) bone[n].quaternion.copy(turn(r.turn[n])); bone.Jaw.quaternion.copy(turn([-SHUT*r.mouth,0,0])); r.tail.forEach((e,i)=>bone['Tail_'+(i+1)].quaternion.copy(turn(e))); group.updateMatrixWorld(true);
    for(const s of ['L','R']){ const side=V(s==='L'?1:-1), A=r.arms[s], G=r.legs[s], v=k=>V(...k);
      bone['Collar_'+s].quaternion.copy(turn(A.collar)); bone['Collar_'+s].updateMatrixWorld(true);
      say['arm '+s]=ik('Shoulder_'+s,'Elbow_'+s,'Wrist_'+s,v(A.to),v(A.pole),V(0,0,-1));
      const hand=match(side,V(0,-1,0),v(A.fingers),v(A.palm)), rel=facing('Elbow_'+s).invert().multiply(hand), axis=at['Wrist_'+s].clone().sub(at['Elbow_'+s]).normalize(), t=2*Math.atan2(V(rel.x,rel.y,rel.z).dot(axis),rel.w), tw=Math.atan2(Math.sin(t),Math.cos(t));
      bone['Elbow_'+s].quaternion.multiply(Q().setFromAxisAngle(axis,tw*A.share)); bone['Elbow_'+s].updateMatrixWorld(true); face('Wrist_'+s,hand); bone['Knuckles_'+s].quaternion.copy(turn([0,0,-side.x*A.curl])); bone['Fingers_'+s].quaternion.identity();
      Object.assign(say['arm '+s],{twist:tw/rad,wrist:2*Math.acos(Math.min(1,Math.abs(bone['Wrist_'+s].quaternion.w)))/rad});
      say['leg '+s]=ik('Hip_'+s,'Knee_'+s,'Hock_'+s,v(G.to),v(G.pole),V(0,0,1)); face('Hock_'+s,match(at['Ball_'+s].clone().sub(at['Hock_'+s]),V(0,0,1),v(G.foot),V(0,0,1))); face('Ball_'+s,turn([G.toes||0,side.x*8,0])); }
    const m=r.menu, side=m.hand==='L'?1:-1, flip=([x,y,z])=>V(x*side,y,z), q=frame(flip(m.spine),flip(m.out)).multiply(frame(V(0,1,0),V(0,0,1)).invert());
    const pose={root:r.root,mouth:r.mouth,menu:{hand:m.hand,at:flip(m.at).toArray().map(r5),turn:q.toArray().map(r5),open:m.open,tassel:m.tassel},bones:Object.fromEntries(names.map(n=>[n,bone[n].quaternion.toArray().map(r5)]))};
    for(const n of ['Shoulder_R','Shoulder_L','Elbow_R','Wrist_R','Hip_L','Head']) say[n]=where(n).toArray().map(x=>+x.toFixed(3));
    group.position.copy(home[0]); group.quaternion.copy(home[1]); home[2]?.add(group); return {pose,say}; }

  let menu=app.parts.menu; if(!menu){ const b=new THREE.Mesh(new THREE.BoxGeometry(.15,.23,.012).translate(.075,0,0),new THREE.MeshStandardMaterial({color:'#7a1420'})); b.castShadow=true; menu={group:new THREE.Group().add(b)}; }
  const poses={...POSES}, api={group,bone,poses,menu,now:null};
  // Put him in a pose, or part of the way (blend 0 to 1) from where he is now. The menu changes hands once he is more than half way.
  api.setPose=(name,blend=1)=>{ const p=typeof name==='string'?poses[name]:name, k=blend; if(!p) throw Error('dog: no pose '+name); if(typeof name==='string') api.now=name;
    for(const n in p.bones) bone[n]?.quaternion.slerp(Q().fromArray(p.bones[n]),k);
    group.position.lerp(V(...p.root).applyQuaternion(seat).add(V(DOG.x,0,DOG.z)),k); group.quaternion.slerp(seat,k);
    for(const m of mouths){ const i=m.morphTargetDictionary['Mouth shut']; m.morphTargetInfluences[i]+=(p.mouth-m.morphTargetInfluences[i])*k; }
    const g=menu.group, w=bone['Wrist_'+p.menu.hand], here=g.parent===w, j=here?k:1; if(here||k>=.5){ if(!here) w.add(g); g.position.lerp(V(...p.menu.at),j); g.quaternion.slerp(Q().fromArray(p.menu.turn),j); menu.setOpen?.(menu.open+(p.menu.open-menu.open)*k); } group.updateMatrixWorld(true); if(g.parent===w) tassel(p.menu); };
  // The menu's tassel hangs down, leaning a few degrees off the palm. null: it is tucked between the pages, because the hand is where it would hang.
  function tassel({hand,tassel:lean}){ const t=menu.tassel; if(!t) return; t.visible=lean!==null; if(lean===null) return; const palm=V(0,-1,0).applyQuaternion(facing('Wrist_'+hand)).setY(0).normalize();
    t.quaternion.setFromUnitVectors(V(0,-1,0),V(0,-1,0).addScaledVector(palm,Math.tan(lean*rad)).normalize()).premultiply(menu.group.getWorldQuaternion(Q()).invert()); }
  // His legs and lap as simple round shapes in the room, for the cloth to lie on: cloth.setCapsules(dog.capsules()).
  api.capsules=()=>{ group.updateWorldMatrix(true,true); return ['L','R'].flatMap(s=>[['Hip_','Knee_',.118],['Knee_','Hock_',.075],['Hock_','Ball_',.045]].map(([a,b,r])=>({a:where(a+s).toArray(),b:where(b+s).toArray(),r}))); };
  api.bake=(which=RECIPES)=>{ const o={poses:{},say:{}}; for(const n in which){ const {pose,say}=solve(which[n]); poses[n]=o.poses[n]=pose; o.say[n]=say; } api.setPose(api.now||'other'); return o; };
  Object.assign(api,{ik,face,recipes:RECIPES});
  if(!poses.other) api.bake(); api.setPose('other'); return api;
}
