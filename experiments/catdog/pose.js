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
    if(a.palm) S[N('Wrist',t,s)]={q:palm(a.palm,t,s).toArray()}; else { S[N('Wrist',t,s)]=undefined; S[N('Wrist',t,s)]={q:Q(aim(J,S).world[N('Elbow',t,s)]).multiply(E([0,0,14])).toArray()}; } }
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
  R.joints['Twin jaw']=E([29,0,0]).toArray(); return {...R,floor:f,tip:tip/rad}; }

// On two hands: the twin stands on his hands, his head upside down between them. Dog 1 waves on top.
export function onTwo(J,o){ const trunk={Waist:E([-3,0,0]),Spine:E([-5,0,-2]),Chest:E([-2,0,-3]),'Twin spine':E([3,0,1]),'Twin chest':E([8,0,0])}; let f=0, at=null, R=null; const air=reachOf(J,0,1)/.65;
  for(let k=0;k<8;k++){ R=pose(J,trunk,[{look:[.12,0,1],crown:[-.08,1,0]},{look:[-.1,-.05,1],crown:[0,-1,0]}],(t,s)=>t?{hand:[s*(at?Math.abs(at[N('Shoulder',1,s)][0]):.17)+s*.2*o.wide,f+o.wrist,s>0?.06:.12],elbow:[s,0,.15],palm:[s*.3,0,-1]}
      :{from:(s>0?[.5,-.12,.16]:[-.47,.1,.16]).map(x=>x*air),elbow:[s*.1,-1,-.4]});
    at=R.at; f=Math.max(...[1,-1].map(s=>{ const h=at[N('Shoulder',1,s)]; return h[1]-down(reachOf(J,1,s),o.bend,Math.hypot(.2*o.wide,(s>0?.06:.12)-h[2])); }))-o.wrist; }
  R.joints['Twin jaw']=E([20,0,0]).toArray(); R.joints['Twin ear L']=E([0,0,14]).toArray(); R.joints['Twin ear R']=E([0,0,-14]).toArray(); return {...R,floor:f,tip:0}; }
