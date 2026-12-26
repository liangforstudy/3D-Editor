// Reverse catdog: the Dalmatian's lower half joined at the waist to the lower half of his twin. Four legs, two tails, no heads.
//   node tools/examples/reverse-catdog.mjs out.json   (from examples/dalmatian-dog.json)
// The twin is the same half turned upside down, so the two waists are one outline and nothing has to be blended. He gets his own spots.
import fs from 'fs'; import * as THREE from 'three'; import {save} from '../kit.mjs'; import {build} from '../../js/maths.js'; import {buildSkinned} from '../../js/rig.js'; import {measure,roundSpots} from './spots.mjs'; import {aim} from './aim.mjs';
const OUT=process.argv[2], D=JSON.parse(fs.readFileSync(new URL('../../examples/dalmatian-dog.json',import.meta.url))), part=n=>D.parts.find(p=>p.name===n), copy=x=>JSON.parse(JSON.stringify(x));
const H=.98;   // the waist: where he is cut
const THIGH=.33;   // a second bone this far down each thigh shares the turn, so the skin at the hip never folds to a point
const mid=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from.map((x,i)=>(x+s.to[i])/2)), up=p=>[p[0],+(2*H-p[1]).toFixed(4),p[2]], lerp=(a,b,t)=>a.map((x,i)=>+(x+(b[i]-x)*t).toFixed(4));
// Turned half round, left becomes right. His shape is the same on both sides, so only the spots need `turn`.
const flip=(s,turn)=>{ s=copy(s); for(const k of ['at','from','to']) if(s[k]) s[k]=up(s[k]).map((x,i)=>turn&&!i?-x:x); if(s.points) s.points=s.points.map(up); if(s.joint) s.joint=[s.joint].flat().map(n=>TWIN(n)); if(s.joint?.length===1) s.joint=s.joint[0]; return s; };
const TWIN=n=>n==='Waist'?n:'Twin '+n.toLowerCase();

/* ---- bones ---- the waist is the middle; two more joints on each side of it share the fold */
const at=n=>D.joints.find(j=>j.name===n).at, J1=[{name:'Belly',at:[0,.9,.06],parent:'Waist',bend:.12},{name:'Hips',at:[0,.8,.045],parent:'Belly',bend:.13},
 {name:'Hip',at:at('Hip'),parent:'Hips',mirror:true,bend:.12},{name:'Thigh',at:lerp(at('Hip'),at('Knee'),THIGH),parent:'Hip',mirror:true,bend:.12},
 ...['Knee','Hock','Ball','Toes','Tail 1','Tail 2','Tail 3','Tail tip'].map(n=>copy(D.joints.find(j=>j.name===n))).map(j=>j.name==='Knee'?{...j,parent:'Thigh'}:j)];
const joints=[{name:'Waist',at:[0,H,.06],bend:.12},...J1,...J1.map(j=>({...copy(j),name:TWIN(j.name),at:up(j.at),parent:TWIN(j.parent)}))];

/* ---- the body, one skin ---- */
const B=part('Body'), low=B.shapes.filter(s=>mid(s)[1]<H-.005&&!(mid(s)[0]>.3)).map(copy);
for(const s of low) s.joint=mid(s)[0]<.01?['Waist','Belly','Hips']:['Hip','Thigh','Knee','Hock'];
// Skin that shares the bones more evenly: between the legs, and where a thigh meets the rump.
const crotch=B.softenNear.within[0], seat={type:'ellipsoid',at:[.12,.7,-.04],size:[.09,.1,.13],mirror:true}, body={name:'Body',color:B.color,blend:B.blend,smooth:B.smooth,detail:B.detail,soften:B.soften,softenNear:{times:260,soft:.07,within:[crotch,flip(crotch),seat,flip(seat)]},shapes:[...low,...low.map(s=>flip(s))]};
const legs=p=>p.shapes.filter(s=>mid(s)[1]<.95).map(s=>{ s=copy(s); if(Array.isArray(s.joint)) s.joint=s.joint.flatMap(n=>n==='Knee'?['Thigh','Knee']:[n]); return s; });
const small=(n,name)=>{ const p=part(n), {shapes,paint,...rest}=p, L=legs(p), P=(paint||[]).map(q=>({...copy(q),shapes:q.shapes.filter(s=>mid(s)[1]<.95).map(copy)})).filter(q=>q.shapes.length); return [{...copy(rest),name,shapes:L,paint:P},{...copy(rest),name:'Twin '+name.toLowerCase(),shapes:L.map(s=>flip(s)),paint:P.map(q=>({...q,shapes:q.shapes.map(s=>flip(s,true))}))}]; };
const parts=[body,...['Feet','Foot pads','Claws','Tail'].flatMap(n=>small(n,n==='Foot pads'?'Pads':n))];
const R={name:'Reverse catdog',about:'Two copies of the Dalmatian, conjoined at the waist: his lower half and his twin\'s, from the user\'s drawings. The rest of them came out somewhere else.',detail:D.detail,parts,joints};
// A slider that makes the back longer, so he can curl right round. The legs and tails go along with the hips.
const LONG=.1, longer=(j,k)=>{ const n=j.name.replace(/^Twin /,'').toLowerCase(), t=/^belly/.test(n)?.45:n==='waist'?0:1; return [j.at[0],+(j.at[1]+(/^Twin/.test(j.name)?1:-1)*t*LONG*k).toFixed(4),j.at[2]]; };
R.shapes=[{name:'Long back',value:0,joints:Object.fromEntries(joints.filter(j=>/^(Twin )?(belly|hips)$/i.test(j.name)).map(j=>[j.name,{at:longer(j,1)}]))}];

/* ---- the twin's own spots ---- */
let seed=20261225; const rnd=()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const INK={color:'#1d1b1c',layer:'Spots',soft:.006,grow:true}, dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), size=s=>s.at?s.r:s.r+dist(s.from,s.to)/2, both=s=>s.mirror?[mid(s),[-mid(s)[0],...mid(s).slice(1)]]:[mid(s)];
// Skin deep between the legs stretches the most, and a spot there smears.
const clear=p=>Math.abs(p[0])<.075&&Math.min(p[1],2*H-p[1])<.7&&p[2]>-.1;
const his=B.paint.find(p=>p.layer==='Spots').shapes.filter(s=>mid(s)[1]<H&&Math.abs(mid(s)[0])<.3&&!clear(mid(s))).map(copy), G=copy(B.spots[0]), mine=G.shapes.filter(s=>mid(s)[1]<H&&!clear(mid(s))), hisGrow=mine.map(s=>flip(s,true));
{ const o=build({...R,format:'3d-editor-maths',version:1}).find(o=>o.name==='Body'), P=o.P, F=o.F, n=F.length/3, cum=new Float64Array(n), V=i=>[P[i*3],P[i*3+1],P[i*3+2]]; let sum=0;
  // build() centres and scales the model, so go back to recipe units: his lowest skin is the ankle, his highest the twin's.
  const K=o.unit||(()=>{ let lo=9,hi=-9,L=9,Hh=-9; for(let i=0;i<P.length;i+=3){ lo=Math.min(lo,P[i+1]); hi=Math.max(hi,P[i+1]); L=Math.min(L,P[i]); Hh=Math.max(Hh,P[i]); } return {lo,hi,L,Hh}; })(); console.log('body in the build',K);
  for(let f=0;f<n;f++){ const [a,b,c]=[V(F[f*3]),V(F[f*3+1]),V(F[f*3+2])], u=b.map((x,i)=>x-a[i]), w=c.map((x,i)=>x-a[i]); sum+=(a[1]+b[1]+c[1])/3>H+.02?Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]):0; cum[f]=sum; }
  const taken=[...his.flatMap(s=>both(s).map(m=>[m,size(s)])),...hisGrow.map(s=>[mid(s),size(s)])], radii=his.flatMap(s=>both(s).map(()=>Math.sqrt(s.r*size(s)))).sort((a,b)=>b-a), out=[];
  for(const r of radii) for(let k=0;k<400;k++){ const t=rnd()*sum; let a=0,b=n-1; while(a<b){ const m=a+b>>1; cum[m]<t?a=m+1:b=m; } const p=V(F[a*3]); if(p[1]-r<H||clear(p)||p[1]>2*H-.24||taken.some(([q,s])=>dist(p,q)<s+r+.013+.03*(1-k/400))) continue; taken.push([p,r]); out.push({type:'sphere',at:p.map(x=>+x.toFixed(4)),r:+r.toFixed(4)}); break; }
  console.log('his spots',radii.length,'twin\'s own',out.length); body.paint=[{...INK,shapes:[...his,...out]}]; }
{ const f=parts.find(p=>p.name==='Twin feet').paint[0], q=f.shapes.flatMap(s=>s.mirror?[{...s,mirror:undefined},{...copy(s),mirror:undefined,...Object.fromEntries(['at','from','to'].filter(k=>s[k]).map(k=>[k,[-s[k][0],s[k][1],s[k][2]]]))}]:[s]); f.shapes=q.filter((_,i)=>i%3!==1).map(copy); }
/* ---- ankles (the user, 2026-12-27) ---- a slimmer tendon above the heel, and a soft ankle bone on each side: the inner one sits a little higher. Made after the spots, so his spots stay where they were. */
{ const slim=l=>{ for(const s of l) if(s.at&&s.size&&s.mirror){ const y=Math.min(s.at[1],2*H-s.at[1]); if(y>.24&&y<.31) s.size=[+(s.size[0]*(y<.29?.85:.93)).toFixed(4),s.size[1],s.size[2]]; } };
  const J=['Hip','Thigh','Knee','Hock'], bone=(at,size)=>({type:'ellipsoid',at,size,blend:.018,mirror:true,joint:J,reach:.06}), ankle=[bone([.1525,.212,-.064],[.0125,.021,.018]),bone([.0865,.226,-.06],[.0125,.021,.018])];
  // the paw's own skin swells a little too, just below, so there is no step where it begins
  const under=ankle.map(s=>({type:s.type,at:[+(s.at[0]+(s.at[0]>.12?-.0015:.0015)).toFixed(4),+(s.at[1]-.014).toFixed(4),s.at[2]],size:[.0125,.026,.019],blend:.018,mirror:true,joint:J}));
  slim(body.shapes); for(const n of ['Feet','Twin feet']) slim(parts.find(p=>p.name===n).shapes); body.shapes.push(...ankle,...ankle.map(s=>flip(s))); parts.find(p=>p.name==='Feet').shapes.push(...under); parts.find(p=>p.name==='Twin feet').shapes.push(...under.map(s=>flip(s))); }
body.spots=[{...G,turn:[-55,0,0],shapes:mine},{...copy(G),joint:'Twin hip',turn:[55,0,0],shapes:hisGrow}];

/* ---- poses ---- from the user's three drawings. The viewer is at +z, so the viewer's left is -x. */
const J=joints.flatMap(j=>j.mirror?[1,-1].map(s=>({...j,name:j.name+(s>0?' L':' R'),at:[j.at[0]*s,j.at[1],j.at[2]],parent:joints.find(p=>p.name===j.parent).mirror?j.parent+(s>0?' L':' R'):j.parent})):[j]), q3=(x,y,z)=>new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)), v=a=>new THREE.Vector3(...a);
// A paw on the floor: toes that way, sole down. The twin's paws are upside down at rest.
const paw=(toe,twin,lift=0,up=[0,1,0])=>{ const u=v(up).normalize(), z=v(toe); z.addScaledVector(u,-z.dot(u)).normalize(); const y=u.multiplyScalar(twin?-1:1), x=y.clone().cross(z).normalize(), q=q3(x,y,z); return (lift?new THREE.Quaternion().setFromAxisAngle(x,(twin?1:-1)*lift*Math.PI/180).multiply(q):q).toArray(); };
// Each leg: where its hock goes (`hock`, or `from` the hip), where the knee points, and what the paw does.
const pose=(name,trunk,legsAt,tails,part=.5,J0=J)=>{ const J=J0; const S={}; for(const [n,t] of Object.entries(trunk)) S[n]=t.length===4?{q:t}:{turn:t}; const base=aim(J,S).at;
  for(const [n,l] of Object.entries(legsAt)){ const [tw,s]=[n.startsWith('Twin'),n.slice(-1)], N=k=>(tw?'Twin '+k.toLowerCase():k)+' '+s, h=base[N('Hip')]; S[N('Thigh')]={reach:l.hock||h.map((x,i)=>x+l.from[i]),pole:l.knee,fold:true,twist:l.twist}; S[N('Hock')]=l.paw?{q:l.paw}:{to:l.foot[0],face:[[0,0,1],l.foot[1]]}; if(l.toes) S[N('Ball')]={q:l.toes}; }
  for(let i=0;i<8;i++){ const {world}=aim(J,S); for(const n of Object.keys(legsAt)){ const tw=n.startsWith('Twin'), s=n.slice(-1), N=k=>(tw?'Twin '+k.toLowerCase():k); S[N('Hip')+' '+s]={q:new THREE.Quaternion(...world[N('Hips')]).slerp(new THREE.Quaternion(...world[N('Thigh')+' '+s]),part).toArray()}; } }
  for(const [n,dirs] of Object.entries(tails)) dirs.forEach((d,i)=>S[n+' '+(i+1)]={to:d}); return {name,spec:S}; };
// Sit and rest, from the user's fourth sketch: a side view. One sits with his knees up, his long back curls up and over, and the other stands on his feet (the user's idea).
// `fit`: how far each standing paw moves up, and the floor. Made facing +z, then turned so his side faces the viewer.
const JL=J.map(j=>({...j,at:longer(j,1)}));
const rest=(fit={up:[0,0],floor:.5})=>{ const trunk={Hips:[-40,0,0],Belly:[-4,0,0],Waist:[42,0,0],'Twin belly':[88,0,0],'Twin hips':[124,0,0]}, tails={Tail:[[.05,.15,-1],[.05,.5,-1],[0,1,-.6]],'Twin tail':[[0,.75,.65],[0,1,.1],[0,1,-.15]]}, legsAt={}, f=fit.floor;
  for(const [i,[n,s]] of [['L',1],['R',-1]].entries()){ const out=[s*.25,0,1], back=[-s*.25,0,-1];
    legsAt['Hip '+n]={hock:[s*.2,f+.055,.25],knee:[s*.35,1,.1],paw:paw(out,0,48),toes:paw(out,0,0)};
    legsAt['Twin hip '+n]={hock:[s*.29,f+.32+fit.up[i],.53],knee:[s*.8,.1,-.6],paw:paw(back,1)}; }
  return {...pose('Sit and rest',trunk,legsAt,tails,.5,JL),yaw:-90,long:1}; };
const T=a=>new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.map(x=>x*Math.PI/180),'YXZ')), side=T([0,90,0]).multiply(T([90,0,0])).toArray();
const f1=.09, f2=.6, f3=H-.66;
const POSES=[
 pose('Standing',{Hips:[4,0,-5],Belly:[2,0,-1],Waist:[0,0,3],'Twin belly':[-2,0,3],'Twin hips':[-3,0,0]},{
   'Hip R':{hock:[-.29,f1+.215,.0],knee:[-.75,0,.8],paw:paw([-.6,0,.8])}, 'Hip L':{hock:[.27,f1+.215,.05],knee:[.35,0,1],paw:paw([.22,0,1])},
   'Twin hip R':{from:[-.14,.43,.05],knee:[.8,0,1],foot:[[-.05,1,.18],[0,-.1,1]]}, 'Twin hip L':{from:[.38,.08,.11],knee:[0,1,.35],foot:[[1,.12,.3],[0,.4,1]]}},
   {Tail:[[.7,-.35,-.62],[.85,-.55,-.15],[.95,-.25,.05]],'Twin tail':[[.7,-.25,-.66],[.7,-.7,-.1],[.25,-1,.05]]}),
 pose('Sit and flop',{Hips:[-8,0,0],Belly:[10,0,0],Waist:[34,0,0],'Twin belly':[58,0,0],'Twin hips':[78,0,0]},{
   'Hip R':{hock:[-.34,f2+.055,.14],knee:[-1,1,.4],paw:paw([-1,0,.75],0,48),toes:paw([-1,0,.75])}, 'Hip L':{hock:[.36,f2+.055,.12],knee:[1.1,1,.3],paw:paw([1,0,.75],0,48),toes:paw([1,0,.75])},
   'Twin hip R':{from:[-.42,.06,.14],knee:[-.2,.2,-1],foot:[[-1,-.35,.25],[0,.3,-1]]}, 'Twin hip L':{from:[.03,-.25,.24],knee:[.1,-1,-.3],foot:[[.05,-1,.1],[0,-.1,-1]]}},
   {Tail:[[.7,.0,-.75],[.5,.6,-.45],[.1,1,0]],'Twin tail':[[.05,1,.25],[.35,.9,.1],[.9,.4,0]]}),
 pose('All fours',Object.fromEntries(['Waist','Belly','Hips','Twin belly','Twin hips'].map(n=>[n,side])),{
   'Hip L':{hock:[-.26,f3+.215,-.09],knee:[1,0,0],paw:paw([1,0,.12])}, 'Twin hip L':{hock:[.26,f3+.215,-.09],knee:[-1,0,0],paw:paw([-1,0,.12],1)},
   'Hip R':{from:[-.42,-.19,.12],knee:[.3,-1,.1],foot:[[-.7,-.7,.1],[.7,-.7,0]]}, 'Twin hip R':{from:[.42,-.22,.12],knee:[-.3,-1,.1],foot:[[.75,-.65,.1],[-.65,-.75,0]]}},
   {Tail:[[-.8,.75,0],[-.25,1,0],[.6,.85,0]],'Twin tail':[[.95,-.15,0],[1,-.3,0],[.9,.4,0]]}),
 rest()];

const made=()=>build({...R,format:'3d-editor-maths',version:1}), O=made(), JB=O.joints, all=O.map((o,i)=>({id:i,name:o.name,m:o,follow:o.follow??'auto',skin:o.skin&&{P:Float32Array.from(o.skin.P),j:o.skin.j,w:o.skin.w},morph:o.morph}));
const FLOOR=Math.min(...O.map(o=>{ let y=9; for(let i=1;i<o.P.length;i+=3) y=Math.min(y,o.P[i]); return y; })), POSED=[], a=new THREE.Vector3(); R.poses=[];
const skin=p=>{ const {joints:q}=aim(p.long?JL:J,p.spec); if(p.yaw&&!p.flat) q.Waist=new THREE.Quaternion().setFromAxisAngle(v([0,1,0]),p.yaw*Math.PI/180).multiply(new THREE.Quaternion(...(q.Waist||[0,0,0,1]))).toArray().map(x=>+x.toFixed(4));
  const k=buildSkinned(all,JB.map(j=>({...j,q:q[j.name]||[0,0,0,1]})),true,O.shapes.map(s=>({...s,value:p.long||0}))), out={}; k.root.updateMatrixWorld(true); k.skeleton.update();
  for(const {id,mesh} of k.parts){ const n=mesh.geometry.attributes.position.count, Q=new Float32Array(n*3); for(let i=0;i<n;i++){ mesh.getVertexPosition(i,a); a.toArray(Q,i*3); } out[O[id].name]=Q; } return {q,out}; };
const lowest=Q=>{ let y=9; for(let i=1;i<Q.length;i+=3) y=Math.min(y,Q[i]); return y; };
// Fit the fourth pose: his bottom and his feet on the floor, and the twin's paws on his feet, measured on the skin.
{ const fit={up:[0,0],floor:.5}, C=.01;
  for(let t=0;t<8;t++){ const {out}=skin({...rest(fit),flat:true}), df=lowest(out.Body)-Math.min(lowest(out.Feet),lowest(out['Foot pads']||out.Pads)), gaps=[1,-1].map(s=>{ const top=new Map(), key=(x,z)=>Math.round(x/C)+','+Math.round(z/C); let gap=9;
      for(const n of ['Feet','Claws']){ const Q=out[n]; for(let i=0;i<Q.length;i+=3) if(Q[i]*s>0){ const c=key(Q[i],Q[i+2]); if(!(top.get(c)>Q[i+1])) top.set(c,Q[i+1]); } }
      for(const n of ['Twin feet','Twin pads','Twin claws']){ const Q=out[n]; for(let i=0;i<Q.length;i+=3) if(Q[i]*s>0){ const h=top.get(key(Q[i],Q[i+2])); if(h!==undefined) gap=Math.min(gap,Q[i+1]-h); } } return gap; });
    console.log('floor',df.toFixed(4),'standing paws above his feet',gaps.map(g=>g.toFixed(4)).join(' ')); if(Math.abs(df)<.002&&gaps.every(g=>Math.abs(g)<.002)) break; fit.floor+=df; gaps.forEach((g,i)=>{ if(g<9) fit.up[i]-=g-.0005; }); }
  POSES[POSES.length-1]=rest(fit); }
for(const p of POSES){ const {q,out}=skin(p), low=Object.fromEntries(Object.entries(out).map(([n,Q])=>[n,lowest(Q)]));
  const lo=Math.min(...Object.values(low)); console.log(p.name,'above the floor:',Object.entries(low).map(([n,y])=>n+' '+(y-lo).toFixed(3)).join(', ')); const most=JB.map(j=>[j.name,q[j.name]?2*Math.acos(Math.min(1,Math.abs(q[j.name][3])))*180/Math.PI:0]).sort((x,y)=>y[1]-x[1]).slice(0,5); console.log('  biggest turns',most.map(([n,d])=>n+' '+d.toFixed(0)).join(', '));
  POSED.push(out); R.poses.push({name:p.name,joints:q,move:[0,+(FLOOR-lo).toFixed(4),0],shapes:{'Long back':p.long||0}}); }

/* ---- keep every spot round in his poses (see spots.mjs) ---- */
{ const o=O.find(o=>o.name==='Body'), g=measure(o.P,o.F,POSED.map(p=>p.Body)), P=body.paint[0], n=P.shapes.length, every=[...P.shapes,...mine,...hisGrow], r=roundSpots(every,g,{most:2.4}); console.log('spots made rounder',r.log.length,'of',every.length); P.shapes=r.shapes.slice(0,n); body.spots[0].shapes=r.shapes.slice(n,n+mine.length); body.spots[1].shapes=r.shapes.slice(n+mine.length); 
  // A spot of the twin's that runs over the ankle is painted on his feet too, or their skin shows through it.
  const f=parts.find(p=>p.name==='Twin feet').paint[0]; f.shapes.push(...P.shapes.filter(s=>mid(s)[1]+size(s)>2*H-.34).map(copy)); }
console.log('bones',JB.length,'triangles',O.reduce((n,o)=>n+o.F.length/3,0).toLocaleString('en')); save(OUT,R);
