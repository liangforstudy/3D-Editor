// cat: the app's own model, asleep in his chair on folded arms. The model is never changed, only its joints are turned.
// Finished poses are plain joint turns in cat-poses.js. solve() is the workshop that makes them: arms and legs that reach a point, hands that lie flat.
import * as THREE from 'three';
import {CAT,CAT_LOW} from './layout.js';
import {POSES} from './cat-poses.js';
const V=(x=0,y=0,z=0)=>Array.isArray(x)?new THREE.Vector3(...x):new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion(), D=Math.PI/180, SIDES=['L','R'], FINGERS=['Index','Middle','Ring','Pinky'];
const turn=(x=0,y=0,z=0,order='YXZ')=>Q().setFromEuler(new THREE.Euler(x*D,y*D,z*D,order)), about=(axis,a)=>Q().setFromAxisAngle(axis,a*D);
// The turn that takes direction a0 to a, and n0 as near to n as it can.
function basis(a0,n0,a,n){ const m=(a,n)=>{ const x=a.clone().normalize(), z=x.clone().cross(n).normalize(), y=z.clone().cross(x); return new THREE.Matrix4().makeBasis(x,y,z); }; return Q().setFromRotationMatrix(m(a,n).multiply(m(a0,n0).transpose())); }
// How far q turns round an axis, in degrees.
const twistOf=(q,axis)=>{ const t=2*Math.atan2(V(q.x,q.y,q.z).dot(axis),q.w)/D; return ((t+540)%360)-180; };

// A recipe is in the cat's own space: metres from the floor under his chair, +z forward, his left is +x. Every joint is at zero turn when he stands, so turns read directly.
// hips: place. turns: {joint:[x,y,z]} degrees on top of the parent. head: turn in the cat's space.
// armL/armR: {to: wrist, pole: point the elbow leans to, fingers: direction, palm: direction the palm faces, share: how much hand twist the forearm takes, curl:[knuckle,finger], spread}
// legL/legR: {to: hock, pole, toes: direction, tips}. tail: a direction for each piece.
export function solve(bone,rest,r){ const W={}, P={}, name=Object.keys(rest), out={}, r0=(a,b)=>rest[b].at.clone().sub(rest[a].at);
  const put=(n,w)=>{ const p=rest[n].up, up=W[p]||Q(); W[n]=w; P[n]=p?P[p].clone().add(r0(p,n).applyQuaternion(up)):V(r.hips); out[n]=up.clone().invert().multiply(w); };
  const add=(n,q=Q())=>put(n,(W[rest[n].up]||Q()).clone().multiply(q)), t=n=>r.turns?.[n]?turn(...r.turns[n]):Q();
  const reach=(a,b,c,o,extra=0)=>{ const S=P[rest[a].up].clone().add(r0(rest[a].up,a).applyQuaternion(W[rest[a].up])), u0=r0(a,b), f0=r0(b,c), n0=u0.clone().cross(f0), A=u0.length(), B=f0.length(), to=V(o.to), d=to.clone().sub(S), L=Math.min(d.length(),(A+B)*.998); if(d.length()>L+.002) (r.notes??=[]).push(`${c} is ${((d.length()-L)*100).toFixed(1)} cm out of reach`); d.normalize();
    const pole=V(o.pole).sub(S); pole.addScaledVector(d,-pole.dot(d)).normalize(); const x=(A*A-B*B+L*L)/(2*L), h=Math.sqrt(Math.max(0,A*A-x*x)), u=d.clone().multiplyScalar(x).addScaledVector(pole,h), f=d.clone().multiplyScalar(L).sub(u), n=u.clone().cross(f);
    put(a,about(u.clone().normalize(),extra).multiply(basis(u0,n0,u,n))); put(b,basis(f0,n0,f,n)); return f.normalize(); };
  put('Hips',t('Hips')); for(const n of ['Spine','Chest','Neck']) add(n,t(n)); put('Head',turn(...r.head)); add('Jaw',about(V(1,0,0),-34*(r.shut??1)));
  for(const s of SIDES){ add('Ear_'+s,t('Ear_'+s));
    const a=r['arm'+s], f=reach('Shoulder_'+s,'Elbow_'+s,'Wrist_'+s,a,a.roll), F0=r0('Wrist_'+s,'Middle_'+s), across=r0('Pinky_'+s,'Index_'+s), palm0=F0.clone().cross(across).multiplyScalar(s==='L'?1:-1).normalize();
    const hand=basis(F0,palm0,V(a.fingers),V(a.palm)), fore=W['Elbow_'+s], tw=twistOf(hand.clone().multiply(fore.clone().invert()),f); put('Elbow_'+s,about(f,tw*(a.share??.5)).multiply(fore)); put('Wrist_'+s,hand);
    (r.twist??={})[s]=Math.round(tw);
    const axis=across.clone().normalize().multiplyScalar(s==='L'?1:-1); FINGERS.forEach((n,i)=>{ const c=a.curls?.[i]??a.curl??[0,0], k=(a.spread??0)*(1.5-i)*(s==='L'?1:-1); add(`${n}_${s}`,about(palm0,k).multiply(about(axis,c[0]))); add(`${n}_mid_${s}`,about(axis,c[1])); }); add('Thumb_'+s,a.thumb?turn(...a.thumb):Q()); add('Thumb_mid_'+s);
    const l=r['leg'+s]; reach('Hip_'+s,'Knee_'+s,'Hock_'+s,l,l.roll); const h0=r0('Hock_'+s,'Toes_'+s), side=V(1,0,0); put('Hock_'+s,basis(h0,side,V(l.foot),V(l.side??[1,0,0]))); put('Toes_'+s,l.toes?turn(...l.toes):W['Hock_'+s].clone()); }
  let side=V(1,0,0); r.tail.forEach((d,i)=>{ const n='Tail_'+(i+1), next=i<4?'Tail_'+(i+2):'Tail_tip'; put(n,basis(r0(n,next),V(1,0,0),V(d),side)); });
  for(const n of name) if(!out[n]&&rest[n].up) add(n);
  const q={}; for(const n of name) q[n]=out[n].normalize().toArray().map(x=>+x.toFixed(4)); r.places=P; return {root:[...r.hips],shut:r.shut??1,q}; }

export async function make(app){
  const {scene:group}=await app.model('cat'), bone={}, api={}, morphs=[], mouth=[], rest={};
  group.updateMatrixWorld(true);
  group.traverse(o=>{ if(o.isBone){ bone[o.name]=o; rest[o.name]={at:o.getWorldPosition(V()),up:o.parent.isBone?o.parent.name:null}; } if(o.isMesh){ o.castShadow=o.receiveShadow=true; o.frustumCulled=false; const at=o.morphTargetDictionary||{}; if('Mouth shut' in at) morphs.push(o); if('Eyes closed' in at) o.morphTargetInfluences[at['Eyes closed']]=1; /* asleep: his own eyelids, from the app's face sliders */ if(/teeth|Tongue/.test(o.name)) mouth.push(o); } });
  group.position.set(CAT.x,0,CAT.z); group.rotation.y=CAT.turn;
  const to=Q(), at=V(), shift=bone.Hips.position.clone().sub(rest.Hips.at);
  // With his mouth shut the tongue and teeth can't be seen, but their tips come through under the chin (the app's own shape), so they are switched off then.
  // blend 1 goes all the way; less goes part of the way from the pose he is in now.
  const apply=(p,blend=1)=>{ for(const n in p.q) if(bone[n]) bone[n].quaternion.slerp(to.fromArray(p.q[n]),blend); bone.Hips.position.lerp(at.fromArray(p.root).add(shift),blend); for(const m of morphs){ const i=m.morphTargetDictionary['Mouth shut']; m.morphTargetInfluences[i]+=(Math.min(1,p.shut)-m.morphTargetInfluences[i])*blend; } for(const m of mouth) m.visible=m.morphTargetInfluences[m.morphTargetDictionary['Mouth shut']]<.97; };
  // The low poses are measured from another place for his chair, so the chair goes with him.
  const sit=low=>{ const s=api.seat=low?CAT_LOW:CAT; for(const o of [group,app.parts.chairs?.catChair]) if(o){ o.position.set(s.x,0,s.z); o.rotation.y=s.turn; } };
  const setPose=(name,blend=1)=>{ if(!POSES[name]) throw Error('No cat pose called '+name); sit(!!POSES[name].low); apply(POSES[name],blend); };
  Object.assign(api,{group,bone,setPose,poses:POSES,rest,apply}); setPose('showing'); return api;
}
