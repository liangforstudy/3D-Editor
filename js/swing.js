// Hair, ears and tails that swing: any joint with `swing` is a spring that pulls back to the pose.
// Intended behaviour:
//  - only what is shown moves. The pose itself never changes, so saving, undo and exports don't see it
//  - standing still, everything is exactly where the pose puts it. Gravity only counts for how far what they sit on
//    (the head, the hips: the first bone up the chain that doesn't swing) has tipped since it was built. So spiky hair doesn't
//    sag by itself, and a tail posed down stays where it was put
//  - it follows whatever moves the bones: a tapped pose, a dragged joint, an animation, a slider
//  - a lock turned by hand keeps still while it is held
//  - it never leans further than its `limit`, and stays out of the `round` balls on other joints (the head)
//  - the switch is Swinging, in Rig > Model poses and in Animate. It is remembered, and starts off on a device set to less motion
// On a joint: swing {hz: how fast it springs back (higher is stiffer), damp: 0 keeps swinging, 1 never overshoots, hang: how far it
// droops with the head on its side, as a share of its length, limit: degrees, tip: where the last bone of a chain ends}.
import * as THREE from 'three'; import {key} from './site.js';
const KEEP=key('3d-editor-swing'), STEP=1/120, DOWN=new THREE.Vector3(0,-1,0), rad=Math.PI/180;
export function createSwing({O,R,busy}){
  let on=!matchMedia('(prefers-reduced-motion: reduce)').matches; try{ const v=localStorage.getItem(KEEP); if(v) on=v==='on'; }catch{}
  const locks=new Map(); let last=0, who=null, moving=false;   // locks: joint id -> {x: its tip, v: its speed, base, wrote}
  const V=()=>new THREE.Vector3(), Q=()=>new THREE.Quaternion(), par=Q(), all=Q(), turn=Q(), tip=Q(), p=V(), axis=V(), aim=V(), from=V(), to=V(), b=V(), d=V(), pull=V(), c=V(), same=(q,w)=>w&&q.x===w.x&&q.y===w.y&&q.z===w.z&&q.w===w.w;
  // Put every bone back where the pose has it.
  function still(){ const s=R.skin; if(s) R.joints.forEach((j,i)=>{ const m=locks.get(j.id); if(m&&same(s.bones[i].quaternion,m.wrote)) s.bones[i].quaternion.copy(m.base); }); locks.clear(); moving=false; }
  function tick(now){ const gap=(now-last)/1000; last=now; const s=R.skin; if(!on||!s||busy()||!R.joints.some(j=>j.swing)){ if(locks.size) still(); return; }
    if(who!==O.character?.id||gap>.5||gap<0){ locks.clear(); who=O.character?.id; } const dt=Math.min(.05,Math.max(0,gap)), n=Math.max(1,Math.ceil(dt/STEP)), h=dt/n, held=R.turning; moving=false;
    const J=R.joints, balls=[]; s.root.updateMatrixWorld(true); J.forEach((j,i)=>j.round?.forEach(r=>balls.push({at:V().set(r[0]-j.p[0],r[1]-j.p[1],r[2]-j.p[2]).applyMatrix4(s.bones[i].matrixWorld),r:r[3]})));
    J.forEach((j,i)=>{ if(!j.swing) return; const w=j.swing, bone=s.bones[i], kid=J.findIndex(k=>k.parent===i); let m=locks.get(j.id);
      const base=m&&same(bone.quaternion,m.wrote)?m.base:bone.quaternion.clone();   // someone else set it: that is the new pose
      if(kid>=0) axis.copy(s.bones[kid].position); else if(w.tip) axis.set(w.tip[0]-j.p[0],w.tip[1]-j.p[1],w.tip[2]-j.p[2]); else axis.copy(bone.position); const L=axis.length(); if(L<1e-6) return;
      bone.parent.getWorldQuaternion(par); p.setFromMatrixPosition(bone.matrixWorld); all.copy(par).multiply(base); aim.copy(axis).applyQuaternion(all);
      if(!m||held===j.id) m={x:p.clone().add(aim),v:V(),p:p.clone(),aim:aim.clone()}; m.base=base;
      // Gravity, less what it already was when he was built standing up.
      let up=j.parent; while(J[up]?.swing) up=J[up].parent; pull.copy(DOWN).sub(c.copy(DOWN).applyQuaternion(up<0?tip.identity():s.bones[up].getWorldQuaternion(tip))).multiplyScalar(w.hang*L); const o=2*Math.PI*w.hz, most=w.limit*rad;
      for(let k=1;k<=n&&held!==j.id;k++){ b.lerpVectors(m.p,p,k/n); d.lerpVectors(m.aim,aim,k/n).setLength(L); to.copy(b).add(d).add(pull); m.v.addScaledVector(from.copy(to).sub(m.x),o*o*h).multiplyScalar(1/(1+2*w.damp*o*h)); m.x.addScaledVector(m.v,h);
        for(const q of balls){ const free=Math.min(q.r,c.copy(b).add(d).distanceTo(q.at)); c.copy(m.x).sub(q.at); const l=c.length(); if(l<free&&l>1e-6){ c.divideScalar(l); m.x.addScaledVector(c,free-l); const t=m.v.dot(c); if(t<0) m.v.addScaledVector(c,-t); } }   // what is in there as drawn may stay
        from.copy(m.x).sub(b).setLength(L); const a=from.angleTo(d); if(a>most){ turn.setFromUnitVectors(c.copy(d).normalize(),from.clone().normalize()); turn.slerp(Q(),1-most/a); from.copy(d).applyQuaternion(turn); m.v.multiplyScalar(.6); } m.x.copy(b).add(from); from.divideScalar(L); m.v.addScaledVector(from,-m.v.dot(from)); }   // a lock can't stretch, so it only moves sideways
      m.p.copy(p); m.aim.copy(aim); from.copy(m.x).sub(p); if(m.v.length()>4e-3*L) moving=true;
      turn.setFromUnitVectors(c.copy(aim).normalize(),from.normalize()); bone.quaternion.copy(par.invert().multiply(turn).multiply(all)).normalize(); m.wrote=bone.quaternion.clone(); locks.set(j.id,m); bone.updateMatrixWorld(true); });
    if(moving&&!R.st.hide) R.redraw(); }
  return {tick,still,get able(){ return R.joints.some(j=>j.swing); },get on(){ return on; },set on(v){ on=v; if(!v) still(); try{ localStorage.setItem(KEEP,v?'on':'off'); }catch{} },get moving(){ return moving; }};
}
