// The fold, step 2 (quick): the move from "Sit, legs out" to "Sit, knees out" and back.  node tools/catdog/fold/move.mjs  -> out/<pair>/fold.json. Run skin.mjs first.
// Both ends are exactly the page's own two poses. In between the legs and arms are worked out joint by joint, for each half on its own skeleton:
//  - the heel stays on the floor and is drawn in (its height is measured on the skin of the foot), the knee comes up and then falls outwards
//  - the hand lets go of the thigh, lifts over the leg, takes the ankle and goes with it; on the way back it pushes the foot out before it lets go
//  - back, neck and head bend down to reach, the tail follows late
// The two sides don't move at quite the same moment. Right is always right and left always left, so the cat and the dog on one side still move alike and the line can slide during the move.
import fs from 'fs'; import zlib from 'zlib'; import * as THREE from 'three'; import {OUT,WHO} from '../pairs.mjs';
const V=(...a)=>new THREE.Vector3(...a), Q=()=>new THREE.Quaternion(), rad=Math.PI/180, clamp=x=>Math.max(0,Math.min(1,x)), ss=x=>{ x=clamp(x); return x*x*(3-2*x); }, soft=x=>{ x=clamp(x); return x*x*x*(x*(6*x-15)+10); }, mix=(a,b,t)=>a+(b-a)*t, hump=x=>Math.sin(Math.PI*clamp(x))**2;
export const FRAMES=60, LONG=[2.1,2]; // seconds: folding, unfolding
const LATE=.13;                   // seconds the second side is behind
// When each thing happens, in seconds from the start (0 is legs out, 1 is knees out). Folding: the right side starts; unfolding: the left.
const CLOCK=[(s,t)=>{ const l=t-(s>0?LATE:0), k=(a,b,x=t)=>ss((x-a)/(b-a)); return {leg:k(.22,1.72,l), knee:k(.62,1.78,l), hand:soft((l-.1)/.95), back:k(.45,1.85), lean:hump(t/1.95), head:k(.6,1.95), nod:hump((t-.05)/1.6), tail:i=>k(.35+i*.06,1.6+i*.09)}; },
 (s,t)=>{ const l=t-(s<0?LATE:0), k=(a,b,x=t)=>1-ss((x-a)/(b-a)); return {leg:k(.08,1.55,l), knee:k(.02,1.2,l), hand:1-soft((l-.75)/.95), back:k(.15,1.6), lean:hump(t/1.95), head:k(.05,1.3), nod:hump((t-.1)/1.6), tail:i=>k(.15+i*.05,1.45+i*.09)}; }];
const LEAN={Spine:9,Chest:10}, NOD={neck:4,head:6}, EAR=50;

export const load=h=>{ const d=JSON.parse(fs.readFileSync(new URL(`skin-${h}.json`,OUT))), B=fs.readFileSync(new URL(`skin-${h}.bin`,OUT)), b=B.buffer.slice(B.byteOffset,B.byteOffset+B.length), n=d.n; Object.assign(d,{P:new Float32Array(b,0,n*3),W:new Float32Array(b,n*12,n*4),I:new Uint8Array(b,n*28,n*4),is:Object.fromEntries(d.joints.map((j,i)=>[j.name,i])),s:h.endsWith('R')?-1:1}); return d; };
export const fk=(d,T,move)=>{ const q=[],p=[]; d.joints.forEach((j,i)=>{ const l=T[j.name]?new THREE.Quaternion(...T[j.name]).normalize():Q(); if(j.parent<0){ q.push(l); p.push(V(...j.p).add(V(...move))); } else { const u=d.joints[j.parent].p; q.push(q[j.parent].clone().multiply(l)); p.push(V(j.p[0]-u[0],j.p[1]-u[1],j.p[2]-u[2]).applyQuaternion(q[j.parent]).add(p[j.parent])); } }); return {q,p}; };
// a point of the skin, posed
export const posed=(d,{q,p},v,o=V())=>{ o.set(0,0,0); const x=V(); for(let k=v*4;k<v*4+4;k++) if(d.W[k]){ const j=d.I[k], b=d.joints[j].p; x.set(d.P[v*3]-b[0],d.P[v*3+1]-b[1],d.P[v*3+2]-b[2]).applyQuaternion(q[j]).add(p[j]); o.addScaledVector(x,d.W[k]); } return o; };

// The turn that lays a bone, at rest along `r` with its front to `f`, along `d` with its front to `g`
const frame=(d,g)=>{ const x=d.clone().normalize(), y=g.clone().addScaledVector(x,-g.dot(x)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,x.clone().cross(y))); };
const lay=(r,f,d,g)=>frame(d,g).multiply(frame(r,f).invert());
const spin=(q,axis)=>{ const a=2*Math.atan2(V(q.x,q.y,q.z).dot(axis),q.w); return Math.atan2(Math.sin(a),Math.cos(a)); }; // how far a turn goes round an axis
const slerp=(a,b,t)=>a.clone().slerp(b,t);
const towards=(a,b,t)=>a.clone().normalize().multiplyScalar(1-t).addScaledVector(b.clone().normalize(),t).normalize();
const bend=(a,b,c)=>{ const n=c.clone().sub(a).normalize(), k=b.clone().sub(a); return k.addScaledVector(n,-k.dot(n)).normalize(); }; // the way a knee or elbow points
// the front of a bone lying along d, in a limb that runs along n and bends towards pole. Holds even where the bone points right at the pole
const facing=(n,pole,d)=>n.clone().cross(pole).cross(d).normalize();
const two=(a,c,l1,l2,pole)=>{ const n=c.clone().sub(a), L=Math.max(Math.abs(l1-l2)+1e-3,Math.min(l1+l2-1e-7,n.length())); n.normalize(); const x=(l1*l1-l2*l2+L*L)/2/L, p=pole.clone().addScaledVector(n,-pole.dot(n)).normalize(); return [a.clone().addScaledVector(n,x).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-x*x))),a.clone().addScaledVector(n,L)]; };

export function mover(d){ const {is,joints:J,s}=d, rest=n=>V(...J[is[n]].p), off=(a,b)=>rest(b).sub(rest(a)), FWD=V(0,0,1), A=fk(d,d.poses[1],d.moves[1]), B=fk(d,d.poses[2],d.moves[2]), E=[A,B], at=(K,n)=>K.p[is[n]], turn=(K,n)=>K.q[is[n]], loc=(T,n)=>T[n]?new THREE.Quaternion(...T[n]).normalize():Q();
  // two-bone chains: at both ends, which way the joint in the middle points and how far each bone is rolled away from that
  const chain=(a,b,c,front)=>{ const r1=off(a,b), r2=off(b,c), ends=E.map(K=>{ const pole=bend(at(K,a),at(K,b),at(K,c)), d1=at(K,b).clone().sub(at(K,a)).normalize(), d2=at(K,c).clone().sub(at(K,b)).normalize(), n=at(K,c).clone().sub(at(K,a)); return {pole,roll:[spin(turn(K,a).clone().multiply(lay(r1,front,d1,facing(n,pole,d1)).invert()),d1),spin(turn(K,b).clone().multiply(lay(r2,front,d2,facing(n,pole,d2)).invert()),d2)]}; });
    ends[1].roll=ends[1].roll.map((v,i)=>{ let w=v; while(w-ends[0].roll[i]>Math.PI) w-=2*Math.PI; while(w-ends[0].roll[i]<-Math.PI) w+=2*Math.PI; return w; });
    return (from,to,pole,t)=>{ const [m,e]=two(from,to,r1.length(),r2.length(),pole), d1=m.clone().sub(from).normalize(), d2=e.clone().sub(m).normalize(), n=e.clone().sub(from), z=[[r1,d1],[r2,d2]].map(([r,dd],i)=>Q().setFromAxisAngle(dd,mix(ends[0].roll[i],ends[1].roll[i],t)).multiply(lay(r,front,dd,facing(n,pole,dd)))); return {m,e,q1:z[0],q2:z[1]}; }; };
  const LEG=chain('thigh','knee','hock',FWD), ARM=chain('shoulder','elbow','wrist',V(0,0,-1)), poles=['thigh knee hock','shoulder elbow wrist'].map(l=>{ const [a,b,c]=l.split(' '); return E.map(K=>bend(at(K,a),at(K,b),at(K,c))); });
  // skin that may touch the floor: the foot with the shin
  const names=J.map(j=>j.name), hang=re=>{ const l=[]; for(let v=0;v<d.n;v++){ let w=0; for(let k=v*4;k<v*4+4;k++) if(d.W[k]&&re.test(names[d.I[k]])) w+=d.W[k]; if(w>.6) l.push(v); } return l; }, FOOT=hang(/^(hock|toes)$/).filter((v,i)=>i%2===0), TAIL=hang(/^tail/).filter((v,i)=>i%3===0), low=(K,l)=>{ let m=9; const o=V(); for(const v of l) m=Math.min(m,posed(d,K,v,o).y); return m; }, lowA=low(A,FOOT), lowB=low(B,FOOT), tailLow=Math.min(low(A,TAIL),low(B,TAIL));
  // where the wrist is, seen from the leg: on the thigh, then on the shin near the ankle
  const seen=(K,b)=>({p:at(K,'wrist').clone().sub(at(K,b)).applyQuaternion(turn(K,b).clone().invert()),q:turn(K,b).clone().invert().multiply(turn(K,'wrist'))}), hold=[seen(A,'thigh'),seen(B,'knee')];
  const SHORT=off('shoulder','elbow').length()+off('elbow','wrist').length()<.5; // the dog's arms: his hand slides down the shin, and only takes the ankle once that is near
  const frameAt=(c,note={})=>{ const T={}, a=d.poses[1], b=d.poses[2], X=new THREE.Vector3(1,0,0), put=(n,q)=>{ T[n]=q.toArray(); };
    for(const {name:n} of J){ let t=c.leg; if(/^(Hips|Spine|Chest)$/.test(n)) t=c.back; else if(/^(neck|head|ear|jaw)/.test(n)) t=c.head; else if(/^tail/.test(n)) t=c.tail(+(n.match(/\d/)||[6])[0]); else if(!/^(hip|thigh|knee|hock|toes)$/.test(n)) t=c.hand; let q=slerp(loc(a,n),loc(b,n),t);
      if(LEAN[n]) q.multiply(Q().setFromAxisAngle(X,LEAN[n]*rad*c.lean)); if(NOD[n]) q.multiply(Q().setFromAxisAngle(X,NOD[n]*rad*c.nod));
      if(n===(s>0?'ear R':'ear L')&&WHO!=='two-cats'&&d.joints.length<30) q.premultiply(Q().setFromAxisAngle(V(0,0,1),-s*EAR*rad*hump(c.head))); // the dog's inner ear goes over the cat's head, not through it
      if(/^(knuckles|fingers|index|middle|ring|pinky|thumb)/.test(n)) q.slerp(Q(),.75*hump(c.hand)); put(n,q); }   // the hand opens on the way
    const move=[0,1,2].map(k=>mix(d.moves[1][k],d.moves[2][k],c.back)); let K=fk(d,T,move); const set=(n,q)=>{ const p=J[is[n]].parent; T[n]=K.q[p].clone().invert().multiply(q).toArray(); K=fk(d,T,move); };
    // the leg
    const foot=slerp(turn(A,'hock'),turn(B,'hock'),c.leg), ank=at(A,'hock').clone().lerp(at(B,'hock'),c.leg), pole=towards(poles[0][0],poles[0][1],c.knee), floor=mix(lowA,lowB,c.leg);
    // the hip goes evenly from one end to the other. Leaning it after the thigh crumpled the groin (strain.mjs)
    const hip0=turn(K,'Hips').clone().multiply(slerp(loc(a,'hip'),loc(b,'hip'),c.leg));
    const legs=y=>{ const goal=ank.clone(); goal.y=y; set('hip',hip0); const L=LEG(at(K,'thigh'),goal,pole,c.leg); set('thigh',L.q1); set('knee',L.q2); set('hock',slerp(foot,turn(K,'knee').clone().multiply(slerp(loc(a,'hock'),loc(b,'hock'),c.leg)),hump(c.leg))); };
    if(c.leg>0&&c.leg<1){ let y=ank.y; for(let i=0;i<4;i++){ legs(y); y+=floor-low(K,FOOT); } legs(y); } else legs(ank.y);
    // the arm
    { const [h0,h1]=hold, p0=h0.p.clone().applyQuaternion(turn(K,'thigh')).add(at(K,'thigh')), p1=h1.p.clone().applyQuaternion(turn(K,'knee')).add(at(K,'knee')), sh=at(K,'shoulder'), far=(off('shoulder','elbow').length()+off('elbow','wrist').length())*.97, shin=at(K,'knee').clone().sub(at(K,'hock')); if(c.leg<1&&p1.distanceTo(sh)>far){ let lo=0,hi=1; for(let i=0;i<14;i++){ const m=(lo+hi)/2; if(p1.clone().addScaledVector(shin,m).distanceTo(sh)>far) lo=m; else hi=m; } p1.addScaledVector(shin,hi); } /* as far down the shin as the arm gets */ const w=p0.lerp(p1,c.hand), up=hump(c.hand); w.add(V(s*.03,.1,.02).multiplyScalar(up)); const L=ARM(at(K,'shoulder'),w,towards(poles[1][0],poles[1][1],c.hand),c.hand); note.miss=L.e.distanceTo(w); set('shoulder',L.q1); set('elbow',L.q2); 
      // the hand: turning at the wrist on the way, lying on the leg at both ends
      const free=turn(K,'elbow').clone().multiply(slerp(loc(a,'wrist'),loc(b,'wrist'),c.hand)); set('wrist',free.slerp(turn(K,'thigh').clone().multiply(h0.q),1-ss(c.hand/.45)).slerp(turn(K,'knee').clone().multiply(h1.q),ss((c.hand-.55)/.45)*(SHORT?ss((c.leg-.45)/.55):1))); }
    // no tail through the floor
    for(let i=0;i<12&&low(K,TAIL)<tailLow-.002;i++){ T['tail 1']=slerp(K.q[is.Hips],Q(),0).invert().multiply(Q().setFromAxisAngle(X,2*rad)).multiply(K.q[is['tail 1']]).toArray(); K=fk(d,T,move); }
    return {T,K,move}; };
  return {frameAt,A,B}; }
export const clock=(dir,s,f)=>CLOCK[dir](s,f/(FRAMES-1)*LONG[dir]);
const beside=(d,T)=>{ const o={...T}, mul=(n,e)=>{ if(e) o[n]=new THREE.Quaternion(...(o[n]||[0,0,0,1])).multiply(new THREE.Quaternion(...e)).normalize().toArray(); }; mul('neck',d.twin.neck); mul('head',d.twin.head); for(const n of ['ear L','ear R','ear tip L','ear tip R']){ delete o[n]; if(d.twin[n]) o[n]=d.twin[n]; } return o; };

if(process.argv[1]?.endsWith('move.mjs')){ const res={frames:FRAMES,long:LONG,halves:{}}, only=(process.env.ONLY||'CatR,CatL,DogL,DogR').split(',');
 for(const h of only){ const d=load(h), M=mover(d), clips=[], m=h.endsWith('R')?-1:1; // the page keeps the right halves mirrored (slide.mjs)
   const big={}; let worst=0, miss=0, jump=0;
  for(const dir of [0,1]){ const out=[]; let was; for(let f=0;f<FRAMES;f++){ const note={}, c=clock(dir,d.s,f), {T,K,move}=M.frameAt(c,note); miss=Math.max(miss,note.miss);
     if(f===0||f===FRAMES-1){ const e=(f===0)===(dir===0)?M.A:M.B; K.p.forEach((p,i)=>{ worst=Math.max(worst,p.distanceTo(e.p[i]),K.q[i].angleTo(e.q[i])); }); }
     if(was) K.q.forEach((q,i)=>{ const a=q.angleTo(was.q[i])/rad; const nm=d.joints[i].name; big[nm]=Math.max(big[nm]||0,a); if(a>jump){ jump=a; note.j=d.joints[i].name; res.j=`${note.j} dir ${dir} frame ${f}`; } }); was=K;
     out.push([K,fk(d,beside(d,T),move)].map(k=>k.q.map((q,i)=>[q.x,q.y*m,q.z*m,q.w,k.p[i].x*m,k.p[i].y,k.p[i].z]).flat())); } clips.push(out); }
  console.log(h,'off at the ends',worst.toFixed(5),'| hand misses by at most',(miss*1000).toFixed(0)+' mm','| most a bone turns in one frame',jump.toFixed(1)+' deg,',res.j); delete res.j; if(process.env.TELL) console.log(Object.entries(big).filter(([,a])=>a>9).map(([n,a])=>n+' '+a.toFixed(0)).join(', '));
  const i16=a=>Buffer.from(Int16Array.from(a.flat(3),x=>Math.round(x*16000)).buffer), W=new Uint16Array(d.n*4); for(let i=0;i<d.n*4;i++) W[i]=Math.round(d.W[i]*65535);
  res.halves[h]={n:d.n,joints:d.joints.map(j=>j.p.map((x,k)=>+(k?x:x*m).toFixed(6))),jaw:d.poses[0].jaw?[d.is.jaw,d.poses[0].jaw.map((x,k)=>+(k===1||k===2?x*m:x).toFixed(6))]:null,z:zlib.gzipSync(Buffer.concat([Buffer.from(W.buffer),i16(clips),Buffer.from(d.I)]),{level:9}).toString('base64')}; }
 const file=new URL('fold.json',OUT); fs.writeFileSync(file,JSON.stringify(res)); console.log((fs.statSync(file).size/1e6).toFixed(1)+' MB'); }
