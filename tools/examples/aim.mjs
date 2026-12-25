// Poses written as directions: aim(joints, spec) turns "this bone points there" into the joint turns a recipe's `poses` need.
// spec[joint]: {to:[x,y,z]} the way the bone to its first child points, in the world; {turn:[x,y,z]} degrees, in the world;
// {reach:[x,y,z],pole:[x,y,z]} on a shoulder or hip: the end of the second bone lands there, the middle joint bends towards the pole.
// {q:[x,y,z,w]} is the turn itself, in the world.
// {face:[axis,way]} rolls the bone until the side that faced `axis` in the unposed model faces `way`. With `reach`, knees and elbows roll by themselves if you set fold:true (legs).
// Any of them may add twist (degrees round the bone). A joint left out goes along with its parent. Gives {joints, at, world}: the turns, where every joint ends up, and each one's turn in the world.
import * as THREE from 'three'; const V=a=>new THREE.Vector3(...a), Q=()=>new THREE.Quaternion(), rad=Math.PI/180;
export function aim(J,spec){ const by=Object.fromEntries(J.map(j=>[j.name,j])), kid=n=>J.find(j=>j.parent===n), W={}, at={}, joints={}, need={...spec};
  for(const j of J){ const P=j.parent?W[j.parent]:Q(), base=j.parent?at[j.parent].clone().add(V(j.at).sub(V(by[j.parent].at)).applyQuaternion(P)):V(j.at); at[j.name]=base; let w=P.clone(); const s=need[j.name], c=kid(j.name);
    const point=(d,tw,face)=>{ const b=V(c.at).sub(V(j.at)).applyQuaternion(P).normalize(); d=d.clone().normalize(); w=Q().setFromUnitVectors(b,d).multiply(P); if(face){ const a=V(face[0]).applyQuaternion(w), g=V(face[1]); for(const x of [a,g]) x.addScaledVector(d,-x.dot(d)).normalize(); w=Q().setFromUnitVectors(a,g).multiply(w); } if(tw) w=Q().setFromAxisAngle(d,tw*rad).multiply(w); };
    if(s?.turn) w=Q().setFromEuler(new THREE.Euler(...s.turn.map(x=>x*rad),'YXZ')); else if(s?.q) w=new THREE.Quaternion(...s.q); else if(s?.to) point(V(s.to),s.twist,s.face);
    else if(s?.reach){ const e=kid(c.name), a=V(c.at).distanceTo(V(j.at)), b=V(e.at).distanceTo(V(c.at)), g=V(s.reach).sub(base), L=Math.min(a+b-1e-3,g.length()), u=g.clone().normalize(), x=(a*a+L*L-b*b)/2/L, p=V(s.pole); p.addScaledVector(u,-p.dot(u)).normalize(); const el=u.clone().multiplyScalar(x).addScaledVector(p,Math.sqrt(Math.max(0,a*a-x*x))); const lo=u.multiplyScalar(L).sub(el), fd=[0,0,1]; point(el,s.twist,s.fold?[fd,lo.clone().negate().toArray()]:s.face); need[c.name]={...(s.fold?{face:[fd,el.toArray()]}:{}),...need[c.name],to:lo.toArray()}; }
    W[j.name]=w; const q=P.clone().invert().multiply(w).normalize(); if(Math.abs(q.w)<.99999) joints[j.name]=q.toArray().map(x=>+x.toFixed(4)); }
  return {joints,at:Object.fromEntries(Object.entries(at).map(([n,p])=>[n,p.toArray()])),world:Object.fromEntries(Object.entries(W).map(([n,q])=>[n,q.toArray()]))}; }
