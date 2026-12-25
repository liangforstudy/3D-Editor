// Keeps a character on the floor while a slider changes its body, so longer legs lift it
// instead of sinking through the floor.
// A character may carry `ground`: {front:[joint ids], back:[joint ids]}, the hands and feet it
// stands on. Whatever touches the floor when the drag starts (hands, feet, bottom) stays on it:
//  - feet and hands: the back tips, while head, arms, legs and tail keep their directions
//  - sitting on its bottom: the lower legs swing until the feet are down as well
//  - then the whole character moves up or down
// Every step is worked out from the pose at the start, so dragging back returns exactly.
import * as THREE from 'three';
import {amount,restOf} from './morph.js';
export function cleanGround(g,joints){ const ids=a=>(Array.isArray(a)?a:[]).filter(i=>joints.some(j=>j.id===i)), front=ids(g?.front), back=ids(g?.back); return back.length?{front,back}:null; }
const Q=()=>new THREE.Quaternion(), V=()=>new THREE.Vector3(), SAMPLES=2500;

// skin: from buildSkinned. joints, shapes: as they are when the drag starts.
export function createFloor(skin,joints,shapes,ground){
  const at=id=>joints.findIndex(j=>j.id===id||j.was?.includes(id)), root=joints.findIndex(j=>j.parent<0), front=ground.front.map(at).filter(i=>i>=0), back=ground.back.map(at).filter(i=>i>=0); if(!back.length||root<0) return null;
  const under=(i,k)=>{ while(i>=0&&i!==k) i=joints[i].parent; return i===k; }, path=i=>{ const r=[]; for(;i>=0;i=joints[i].parent) r.unshift(i); return r; };
  // The trunk: from the root to where the arms branch off. Everything else hangs from it.
  const trunk=new Set(front.length>1?path(front[0]).filter(i=>path(front[1]).includes(i)):[root]), limbs=[...front,...back].flatMap(i=>path(i).filter(k=>!trunk.has(k)));
  const branch=joints.map((j,i)=>i).filter(i=>!trunk.has(i)&&trunk.has(joints[i].parent));
  const group=i=>front.some(k=>under(i,k))?'front':back.some(k=>under(i,k))?'back':trunk.has(i)||limbs.includes(i)&&![...front,...back].some(k=>joints[k].parent===i)?'body':null;   // not forearms and shins: they end at a paw
  // A spread of skin points for each of the three.
  const pts={front:[],back:[],body:[]}, all={front:[],back:[],body:[]};
  skin.parts.forEach(({mesh},m)=>{ const a=mesh.geometry.attributes; for(let v=0;v<a.position.count;v++){ let k=0; for(let c=1;c<4;c++) if(a.skinWeight.getComponent(v,c)>a.skinWeight.getComponent(v,k)) k=c; const g=group(a.skinIndex.getComponent(v,k)); if(g) all[g].push(m,v); } });
  for(const g in all){ const n=all[g].length/2, step=Math.max(1,Math.floor(n/SAMPLES)); for(let i=0;i<n;i+=step){ const {mesh,shapes:own}=skin.parts[all[g][i*2]], v=all[g][i*2+1], a=mesh.geometry.attributes, w=[]; for(let c=0;c<4;c++){ const x=a.skinWeight.getComponent(v,c); if(x) w.push(a.skinIndex.getComponent(v,c),x); }
      pts[g].push({p:[a.position.getX(v),a.position.getY(v),a.position.getZ(v)],w,d:own.map((s,k)=>{ const m=mesh.geometry.morphAttributes.position[k]; return [s.id,m.getX(v),m.getY(v),m.getZ(v)]; }).filter(d=>d[1]||d[2]||d[3])}); } }
  // World turns, joint places and the lowest skin of each group.
  const world=q=>{ const W=[]; joints.forEach((j,i)=>{ const r=q[i].clone(); W.push(j.parent>=0?W[j.parent].clone().multiply(r):r); }); return W; };
  const lay=(W,R,o)=>{ const X=[]; joints.forEach((j,i)=>{ if(j.parent<0) return X.push(V().fromArray(R[i]).add(V().fromArray(j.o?(i===root&&o||j.o):i===root&&o||[0,0,0]))); X.push(V().fromArray(R[i]).sub(V().fromArray(R[j.parent])).applyQuaternion(W[j.parent]).add(X[j.parent])); }); return X; };
  const shaped=(list,J)=>{ const by=new Map(list.map(s=>[s.id,amount(s,J,list)])), r={}; for(const g in pts) r[g]=pts[g].map(o=>{ const p=[...o.p]; for(const [id,x,y,z] of o.d){ const a=by.get(id)||0; if(a){ p[0]+=x*a; p[1]+=y*a; p[2]+=z*a; } } return p; }); return r; };
  const low=(P,W,X,R)=>{ const M=W.map((w,i)=>{ const e=new THREE.Matrix4().makeRotationFromQuaternion(w).elements, r=[e[1],e[5],e[9]]; return [...r,X[i].y-r[0]*R[i][0]-r[1]*R[i][1]-r[2]*R[i][2]]; }), out={}; for(const g in pts){ let y=Infinity; pts[g].forEach((o,n)=>{ const p=P[g][n]; let h=0; for(let c=0;c<o.w.length;c+=2){ const m=M[o.w[c]]; h+=o.w[c+1]*(m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3]); } if(h<y) y=h; }); out[g]=y; } return out; };
  const q0=joints.map(j=>Q().fromArray(j.q)), o0=joints[root].o||[0,0,0], W0=world(q0), R0=restOf(joints,shapes), X0=lay(W0,R0,o0), L0=low(shaped(shapes,joints),W0,X0,R0);
  const size=Math.max(...R0.map(r=>r[1]))-Math.min(...R0.map(r=>r[1])), floor=Math.min(L0.front,L0.back,L0.body), touch=g=>L0[g]-floor<size*.03, on={front:touch('front'),back:touch('back'),body:touch('body')};
  const mean=(l,X)=>l.reduce((s,i)=>s.add(X[i]),V()).multiplyScalar(1/l.length), top=l=>l.map(i=>path(i).find(k=>!trunk.has(k))), hips=top(back);
  const side=V().set(1,0,0); if(hips.length>1){ const d=X0[hips[0]].clone().sub(X0[hips[1]]); if(d.lengthSq()>1e-8) side.copy(d.x<0?d.negate():d).normalize(); }
  // Above a foot: the joint that swings to bring it down.
  const shin=back.map(i=>joints[i].parent).filter(i=>i>=0&&!trunk.has(i));
  function pose(list){
    const R=restOf(joints,list), P=shaped(list,joints); let tip=0, swing=0, W, X, L;
    const go=()=>{ const T=Q().setFromAxisAngle(side,tip), S=Q().setFromAxisAngle(side,swing), q=q0.map(x=>x.clone()); W=[]; joints.forEach((j,i)=>{ let w;
        if(trunk.has(i)) w=T.clone().multiply(W0[i]); else if(branch.includes(i)||back.includes(i)) w=W0[i].clone(); else if(shin.includes(i)) w=S.clone().multiply(W0[i]); else w=W[j.parent].clone().multiply(q0[i]);
        W.push(w); q[i]=j.parent>=0?W[j.parent].clone().invert().multiply(w).normalize():w; }); X=lay(W,R,o0); L=low(P,W,X,R); return q; };
    let q=go(); const seat=on.body?'body':'back', gap=(a,b)=>(L[a]-L[b])-(L0[a]-L0[b]), clamp=(x,m)=>Math.min(m,Math.max(-m,x));
    // Newton steps: how far each thing sinks for a small turn is its reach forwards from the joint it turns on.
    for(let k=0;k<14;k++){ let e=0; if(on.front&&(on.back||on.body)&&front.length){ const g=gap('front',seat), arm=mean(top(front),X).sub(X[root]), r=V().crossVectors(side,arm).y; e=Math.abs(g); if(Math.abs(r)>size*.05) tip=clamp(tip-clamp(g/r,.25),1.2); else tip=clamp(tip+Math.sign(g)*.1,1.2); }
      if(on.body&&on.back&&shin.length){ const g=gap('back','body'), r=V().crossVectors(side,mean(back,X).sub(mean(shin,X))).y; e=Math.max(e,Math.abs(g)); if(Math.abs(r)>size*.02) swing=clamp(swing-clamp(g/r,.25),1.4); }
      if(e<size*2e-4) break; q=go(); }
    const y=Math.min(...['front','back','body'].filter(g=>on[g]).map(g=>L[g]-(L0[g]-floor)),Infinity), o=[o0[0],o0[1]+floor-y,o0[2]];
    return joints.map((j,i)=>({...j,q:q[i].toArray(),...(i===root?{o}:{})})); }
  return {pose,on}; }
