// Works out how he stands from the sliders: which way every joint turns, and where the floor is.
// J: the joints where they rest now (arms and necks already at their length), as [{name, at, parent}]. Lengths are in metres, him being 1.8 tall.
import * as THREE from 'three'; import {aim} from '../../tools/examples/aim.mjs';
const V=a=>new THREE.Vector3(...a), rad=Math.PI/180, E=a=>new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.map(x=>x*rad),'YXZ')), basis=(x,y,z)=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)), Q=a=>new THREE.Quaternion(...a);
export const N=(n,t,s)=>(t?'Twin '+n.toLowerCase():n)+(s?s>0?' L':' R':'');
export const ARMS=[[0,1],[0,-1],[1,1],[1,-1]];   // [twin?, side]
// At rest the twin's crown and his palms point the other way up.
const head=(look,crown,t)=>{ const z=V(look).normalize(), y=V(crown).addScaledVector(z,-V(crown).dot(z)).normalize().multiplyScalar(t?-1:1); return basis(y.clone().cross(z),y,z); };
const palm=(way,t,s)=>{ const y=V([0,t?-1:1,0]), f=V(way); f.y=0; f.normalize(); const x=f.multiplyScalar(s); return basis(x,y,x.clone().cross(y)); };
const reachOf=(J,t,s)=>{ const p=n=>V(J.find(j=>j.name===N(n,t,s)).at); return p('Shoulder').distanceTo(p('Elbow'))+p('Elbow').distanceTo(p('Wrist')); };
function pose(J,trunk,heads,arms){ const S={}; for(const [n,q] of Object.entries(trunk)) S[n]={q:q.toArray()};
  heads.forEach((h,t)=>{ const q=head(h.look,h.crown,t), c=Q(aim(J,S).world[N('Chest',t)]); S[N('Neck',t)]={q:c.slerp(q,.45).toArray()}; S[N('Head',t)]={q:q.toArray()}; });
  for(let pass=0;pass<2;pass++) for(const [t,s] of ARMS){ const a=arms(t,s), h=aim(J,{...S,[N('Shoulder',t,s)]:undefined,[N('Elbow',t,s)]:undefined}).at[N('Shoulder',t,s)];
    S[N('Shoulder',t,s)]={reach:a.hand||h.map((x,i)=>x+a.from[i]),pole:a.elbow,fold:true,front:[0,0,-1]};
    if(!pass){ const w=aim(J,S).world; S[N('Collar',t,s)]={q:Q(w[N('Chest',t)]).slerp(Q(w[N('Shoulder',t,s)]),.3).toArray()}; }
    if(a.palm){ const q=palm(a.palm,t,s); if(a.dip) q.premultiply(new THREE.Quaternion().setFromAxisAngle(V([0,1,0]).cross(V(a.palm)).normalize(),a.dip*rad)); S[N('Wrist',t,s)]={q:q.toArray()}; } else { S[N('Wrist',t,s)]=undefined; S[N('Wrist',t,s)]={q:Q(aim(J,S).world[N('Elbow',t,s)]).multiply(E([0,0,14])).toArray()}; } }
  return {...aim(J,S),S}; }
const straight=b=>1-.006-.22*b;   // how much of an arm's length it stands at, for an elbow bend of 0 to 1
// How far down an arm reaches when its hand is `out` away from right below the shoulder.
const down=(len,b,out)=>{ const r=len*straight(b); return Math.sqrt(Math.max(.05*.05,r*r-Math.min(out,r*.9)**2)); };

// On four hands: he tips until both ends are as high as their arms. At each end the shorter arm decides, and the longer one bends its elbow.
export function onFour(J,o){ const side=E([0,90,0]).multiply(E([90,0,0])), L=(t,s)=>reachOf(J,t,s); let f=0, tip=0, R=null;
  const spot=(t,s)=>{ const g=t?-1:1, far=s>0?.03:-.05; return [g*(.1+far*g*.4), (s>0?-1:1)*.045*o.wide]; };   // a hand's place, from its shoulder: forwards, and out to the side
  let at=null; for(let k=0;k<14;k++){ const q=new THREE.Quaternion().setFromAxisAngle(V([0,0,1]),tip).multiply(side), trunk=Object.fromEntries(['Waist','Spine','Chest','Twin spine','Twin chest'].map(n=>[n,q]));
    R=pose(J,trunk,[{look:[1,.02,.12],crown:[-.1,1,0]},{look:[-1,-.02,.2],crown:[.1,1,0]}],(t,s)=>{ const [x,z]=spot(t,s), g=t?-1:1, h=at?at[N('Shoulder',t,s)]:[g*.3,.9,(s>0?-1:1)*.17]; return {hand:[h[0]+x*.45,f+o.wrist,h[2]+z],elbow:[-g*.6,0,s>0?-1:1],palm:[g,0,(s>0?-1:1)*.18]}; });
    at=R.at; const end=t=>{ const l=[1,-1].map(s=>{ const h=at[N('Shoulder',t,s)], [x,z]=spot(t,s); return [h[1]-down(L(t,s),o.bend,Math.hypot(x*.45,z)),h[0],h[1]]; }); const m=l[0][0]>l[1][0]?l[0]:l[1]; return {need:m[0],x:(l[0][1]+l[1][1])/2}; };
    const A=end(0), B=end(1), slope=(A.need-B.need)/(A.x-B.x); tip=Math.max(-.7,Math.min(.7,tip-Math.atan(slope)*.9)); f=(A.need+B.need)/2-o.wrist; if(k>5&&Math.abs(A.need-B.need)<.0004) break; }
  R.joints['Twin jaw']=E([29,0,0]).toArray(); return {...R,root:[0,-f,0],floor:f,tip:tip/rad}; }

// On two hands: the twin stands on his hands, his head upside down between them. Dog 1 waves on top.
// o.hands: {L,R}, each {turn: 0 fingers towards his back, 1 fingers inwards; lift: 0 on the floor, 1 as high as a step goes}.
// o.sway: -1 to 1, the weight over his R or L hand. Both dogs lean for it, so that the other hand can be lifted.
const PALM=.075, STEP=.13;   // from the wrist to the middle of the palm; how high a hand goes in a step
export const wayOf=(s,turn)=>{ const a=17*rad*(1-turn)-76*rad*turn; return [s*Math.sin(a),0,-Math.cos(a)]; };
export function onTwo(J,o){ const air=reachOf(J,0,1)/.65, sway=o.sway||0, H={1:{turn:0,lift:0,...o.hands?.L},[-1]:{turn:0,lift:0,...o.hands?.R}}, lean=-sway*19;   // the bodies tip over the hand that stays
  const trunk={Waist:E([-3,0,lean]),Spine:E([-5,0,-2+lean*1.1]),Chest:E([-2,0,-3+lean*1.15]),'Twin spine':E([3,0,1+lean*.8]),'Twin chest':E([8,0,lean*.55])};
  // Where the hands are on the floor doesn't depend on the lean: a paw that is down stays where it is.
  const spot=s=>{ const h=H[s], d=wayOf(s,h.turn), cx=.17+.2*o.wide+PALM*.29-.07*h.turn, cz=(s>0?.06:.12)-PALM*.95; return [s*cx-d[0]*PALM,o.wrist+STEP*h.lift,cz-d[2]*PALM]; };
  let root=[0,0,0], R=null, at=null; const mid=()=>[0,1,2].map(i=>(at[N('Shoulder',1,1)][i]+at[N('Shoulder',1,-1)][i])/2);
  for(let k=0;k<9;k++){ R=pose(J,trunk,[{look:[.12,0,1],crown:[-.08+sway*.1,1,0]},{look:[-.1,-.05,1],crown:[0,-1,0]}],(t,s)=>{ if(!t) return {from:[(s>0?.5:-.47)+sway*.12,(s>0?-.12:.1)+sway*s*-.16,.16].map(x=>x*air),elbow:[s*.1,-1,-.4]};
      const p=spot(s), h=H[s], back=.15-.95*h.turn; return {hand:p.map((x,i)=>x-root[i]),elbow:[s,0,back],palm:wayOf(s,h.turn),dip:h.lift*25}; });
    at=R.at; const m=mid(), dx=sway*.19, z=0; let top=9; for(const s of [1,-1]){ const h=at[N('Shoulder',1,s)], p=spot(s), out=(sw,b)=>down(reachOf(J,1,s),b,Math.hypot(p[0]-(h[0]-m[0]+sw),p[2]-(h[2]-m[2]+z)))-(h[1]-m[1])+o.wrist; top=Math.min(top,out(0,o.bend)); if(H[s].lift<.02) top=Math.min(top,out(dx,0)); else top=Math.min(top,out(dx,0)+STEP*H[s].lift); }
    root=[dx-m[0],top-m[1],z-m[2]]; }
  R.joints['Twin jaw']=E([20,0,0]).toArray(); R.joints['Twin ear L']=E([0,0,14]).toArray(); R.joints['Twin ear R']=E([0,0,-14]).toArray(); return {...R,root,floor:-root[1],tip:0}; }
