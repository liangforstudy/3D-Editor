// Two characters on one body, side by side: node tools/examples/merge.mjs [out.json] [cat-dalmatian | two-cats]
// Takes two finished recipes, keeps one arm, leg and tail and the whole head of each, lines the bodies up (`fit`) and
// joins them with the builder's `split`. A new pair needs a new entry in PAIRS: where each character's joints should go.
import fs from 'fs'; import {field,shapeList,splitBody,splitTop} from '../../js/maths.js'; import {save} from '../kit.mjs'; import * as THREE from 'three'; import {aim} from './aim.mjs'; import {ownSides} from './thin-cat-sides.mjs'; import {secondSpots} from './second-dog-spots.mjs'; import {secondThin,secondMedium} from './second-cats.mjs';
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), len=a=>Math.hypot(...a), lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), r4=x=>Math.round(x*1e4)/1e4, clone=o=>JSON.parse(JSON.stringify(o));
const GROUP=n=>/^(Shoulder|Elbow|Wrist|Knuckle|Finger|Index|Middle|Ring|Pinky|Little|Thumb)/.test(n)?'arm':/^(Hip|Thigh|Knee|Hock|Ankle|Toe)(?!s$)/.test(n)||n==='Toes'?'leg':/^Tail/.test(n)?'tail':/^(Head|Jaw|Ear)/.test(n)?'head':'trunk';

// Every length in a recipe times k.
const LENGTHS=new Set(['at','from','to','points','size','r','r2','round','blend','bend','detail','soft','length','width','thick','reach','limit','outside','tuck','by','puff']);
const scaled=(o,k,key)=>Array.isArray(o)?o.map(v=>scaled(v,k,key)):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).map(([n,v])=>[n,n==='turn'||n==='scale'?v:scaled(v,k,n)])):typeof o==='number'&&LENGTHS.has(key)?o*k:o;
// Mirrored entries written out one by one.
const flip=s=>{ const o={...s}; delete o.mirror; for(const k of ['at','from','to','dir','by']) if(o[k]) o[k]=[-o[k][0],o[k][1],o[k][2]]; if(o.points) o.points=o.points.map(p=>[-p[0],p[1],p[2]]); if(o.twist) o.twist=-o.twist; if(o.sway) o.sway=-o.sway; return o; };
const expand=l=>l.flatMap(s=>{ const o={...s}; delete o.mirror; return s.mirror?[{s:o,side:'L'},{s:flip(s),side:'R'}]:[{s:o,side:''}]; });
const POINTS=s=>s.points||(s.from&&s.to?[s.from,s.to]:[s.at||s.from]), setPoints=(s,P)=>{ if(s.points) s.points=P; else if(s.from&&s.to) [s.from,s.to]=P; else if(s.at) s.at=P[0]; else s.from=P[0]; return s; };
const mean=P=>mul(P.reduce(add),1/P.length);

// A T-pose arm let down to his side: a quarter turn, so round shapes stay exact (their sizes swap).
function armsDown(R){ const J=Object.fromEntries(R.joints.map(j=>[j.name,j])), c=[...J.Shoulder.at], X=c[0]+.012, turn=p=>{ const m=p[0]<0?-1:1, x=Math.abs(p[0]); return [m*(c[0]+p[1]-c[1]),c[1]-(x-c[0]),p[2]]; };
  const fix=s=>{ const P=POINTS(s); if(s.joint&&GROUP([s.joint].flat()[0])==='arm'&&Math.abs(mean(P)[0])<X) return {...s,size:mul(s.size,.86),blend:.07};   // the shoulder itself: lower and softer, now nothing pulls it up
    if(Math.abs(mean(P)[0])<X||mean(P)[1]>c[1]+.09||mean(P)[1]<c[1]-.12) return s; const o=setPoints({...s},P.map(turn)); if(o.size) o.size=[o.size[1],o.size[0],o.size[2]]; return o; };
  for(const p of R.parts){ if(/^(Eyes|Glasses|Ears|Nose|Eyebrows|Tail)$/.test(p.name)) continue; if(p.shapes) p.shapes=p.shapes.map(fix); for(const l of p.paint||[]) l.shapes=l.shapes.map(fix); }
  for(const j of R.joints) if(GROUP(j.name)==='arm'&&j.name!=='Shoulder') j.at=turn(j.at); return R; }

// A second bone at the top of each thigh. Folded right up, a leg turns so far at the hip that its skin shrinks to a point; two bones share the turn.
export function thigh(R){ const find=n=>R.joints.find(j=>j.name===n), h=find('Hip'), k=find('Knee'), i=R.joints.indexOf(k); h.bend=.12; k.parent='Thigh'; R.joints.splice(i,0,{name:'Thigh',at:lerp(h.at,k.at,THIGH),parent:'Hip',mirror:true,bend:.12});
  for(const p of R.parts) for(const s of p.shapes||[]) if(Array.isArray(s.joint)&&s.joint.includes('Knee')) s.joint=s.joint.flatMap(n=>n==='Knee'?['Thigh','Knee']:[n]); return R; }
const THIGH=.33;

// The Dalmatian's ears bend halfway down, so one can lie over the other head: the ear tip joint sits in the middle of the ear, and the lower half follows it.
export function flop(R){ const t=R.joints.find(j=>j.name==='Ear tip'), e=R.parts.find(p=>p.name==='Ears'); Object.assign(t,{at:[.186,1.662,.018],bend:.07}); e.shapes.slice(1).forEach(s=>{ s.joint=['Ear','Ear tip']; }); e.soften=10; return R; }
// The Dalmatian's hands are stiff from the wrist on. To hold something they get knuckles, bending fingers (all four together) and a thumb.
export function grip(R){ const i=R.joints.findIndex(j=>j.name==='Fingers'); R.joints.splice(i,1,{name:'Knuckles',at:[.65,1.241,-.0145],parent:'Wrist',mirror:true,bend:.03},{name:'Fingers',at:[.703,1.2445,-.016],parent:'Knuckles',mirror:true,bend:.025},{name:'Thumb',at:[.622,1.2225,.027],parent:'Wrist',mirror:true,bend:.025});
  const first=s=>s.at||s.points?.[0]||s.from, C=['Shoulder','Elbow','Wrist']; for(const s of R.parts.find(p=>p.name==='Hands').shapes) if(s.type==='tube') s.joint=first(s)[1]>1.235?[...C,'Knuckles','Fingers']:[...C,'Thumb'];
  for(const n of ['Hand pads','Claws']) for(const s of R.parts.find(p=>p.name===n).shapes) if(s.type==='tube'&&first(s)[1]>1) s.joint=first(s)[0]>.7?'Fingers':'Thumb'; return R; }

// `stiff`: how much of the top of the neck goes along with the head as one, so a shut jaw still meets it (1 = none, 2 = half).
// `face(point)`, 0 to 1 at a point of the recipe before scaling: how far it goes along with the head in one piece. For a head sunk between the shoulders, where the nearest bone alone would pull the face out of shape.
// One character, moved into place: his joints go where `fit` says and everything around them goes along.
// `chin`: below this height nothing loose goes with the head. `throat`: [y, z], below and behind which the skin of the neck stays with the neck, however near the jaw is. `snout`: [y, z], above and in front of which everything goes with the head alone, or the marks on a muzzle slip sideways.
// `wide` is how much of its outward shift each joint keeps, {Hips:0,Spine:.4}: 1 (or left out) is the shared body wider than one character, 0 as wide as one.
// `both`: nothing is left out: both arms, both legs and both sides of the skin, for the full body merge (tools/catdog/full). His limb bones are then called '... shoulder L', '... shoulder R'.
// `after`: his other half ('L' or 'R') is built already and beside this one. A spot near the middle that shows on that half goes where it is there, or it would be seen twice, once on each side of the line.
export function half(R,{name,side,scale=1,wide=1,down,fit,heavy={},belly,reach=1.5,slim,stiff=1,spots,face,chin,throat,snout,after,both}){ const across=new Set(); const sgn=side==='L'?1:-1; if(wide!==1) fit=Object.fromEntries(Object.entries(fit).map(([n,d])=>[n,[d[0]*(wide[n.replace(/ .*/,'')]??1),d[1],d[2]]])); R=scaled(clone(R),scale); if(down) armsDown(R);
  const J=[]; for(const j of R.joints) for(const s of j.mirror?['L','R']:['']) J.push({...j,side:s,at:s==='R'?[-j.at[0],j.at[1],j.at[2]]:j.at,g:GROUP(j.name)});
  const find=(n,s)=>J.find(j=>j.name===n&&(j.side===s||!j.side)), limb=j=>j.g==='arm'||j.g==='leg', mine=j=>both||!limb(j)||j.side===side;
  for(const j of J){ let k=j; while(k&&!fit[k.name]&&!(k===j&&j.side!==side&&fit[k.name+' in'])) k=k.parent&&find(k.parent,k.side||j.side); const inner=s=>s&&s!==side?' in':'', f=(k===j&&fit[k.name+inner(j.side)])||fit[k.name], m=j.side==='R'?-1:1; j.d=[limb(j)?sgn*f[0]*(j.side===side?1:-1):sgn*f[0],f[1],f[2]]; }
  // How far a point goes: with the bones near it, or only with those of its own group if its shape names one.
  const BONES=J.filter(j=>j.parent).map(j=>({a:find(j.parent,j.side),b:j,g:j.g==='leg'&&j.name==='Hip'?'leg':j.g})).filter(b=>!(b.b.name==='Shoulder'||b.b.name==='Hip'||b.b.name==='Tail 1'));
  chin??=(find('Jaw tip')||find('Head')).at[1];   // below it, nothing goes with the head: not the fur on a chest right under it
  const S=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, front=p=>Math.max(1e-6,1-S((p[1]-snout[0])/.04)*S((p[2]-snout[1])/.08)), low=p=>Math.max(1e-6,S((p[1]-throat[0])/.08),S((p[2]-throat[1])/.06));
  const near=(p,groups)=>{ if(!p.every(Number.isFinite)) throw Error('bad point '+p); let W=0, d=[0,0,0], best=null, bd=1e9; for(const b of BONES){ if(groups?!groups.includes(b.g):b.g==='head'&&p[1]<chin) continue; const ab=sub(b.b.at,b.a.at), t=Math.min(1,Math.max(0,dot(sub(p,b.a.at),ab)/(dot(ab,ab)||1))), q=len(sub(p,add(b.a.at,mul(ab,t)))), f=(b.g==='head'?throat&&groups?.[0]!=='head'&&low(p):snout&&front(p))||1, w=f/(q*q+4e-4)**3; W+=w; d=add(d,mul(lerp(b.a.d,b.b.d,b.b.name==='Head'?Math.min(1,t*stiff):t),w)); if(q<bd&&f>.5){ bd=q; best=b; } } d=mul(d,1/W); const f=face&&!(groups&&/arm|leg|tail/.test(groups[0]))?face(mul(p,1/scale)):0; if(f) d=lerp(d,find('Head').d,f); return {d,bone:f>.5?BONES.find(b=>b.b.name==='Head top'):best}; };
  const groupsOf=n=>{ const g=new Set((Array.isArray(n)?n:[n]).map(GROUP)); if(g.has('arm')) return ['arm']; if(g.has('leg')) return ['leg']; if(g.has('tail')) return ['tail','trunk']; if([...g].every(x=>x==='head')) return ['head']; return ['trunk','head']; };
  const label=(n,s)=>{ const j=find(n,s); if(!j) throw Error(`${name}: no joint ${n}`); return ['Hips','Spine','Chest'].includes(n)?n:`${name} ${n.toLowerCase()}`+((j.g==='head'||both)&&j.side?' '+j.side:''); };
  const names=(n,s)=>{ const l=(Array.isArray(n)?n:[n]).filter(x=>{ const j=find(x,s||side); return j&&mine(j); }).map(x=>label(x,s||side)); return l.length>1?l:l[0]; };
  const crotch=find('Hip',side).at[1]-.02*scale, B=R.parts.find(p=>p.name==='Body'), was=field(shapeList(B.shapes,'was'),B.blend??.03,true), move=(p,g)=>add(p,near(p,g).d);
  // Solid shapes: drop the arm and leg he hasn't got (the top of that leg stays, to shape the middle).
  const solid=(l,pj,on)=>expand(l).flatMap(({s,side:q})=>{ const jn=s.joint??pj, g=jn!==undefined?groupsOf(jn):on||null, P=POINTS(s), b=near(mean(P),g).bone, lim=g?g[0]==='arm'||g[0]==='leg':limb(b.b), sd=q||(limb(b.b)?b.b.side:'');
    if(!lim&&b.b.name==='Spine'&&mean(P)[1]<find('Hips').at[1]-.1*scale&&!s.points) return []; if(!both&&lim&&sd!==side){ if((g?g[0]:b.b.g)!=='leg'||mean(P)[1]<crotch) return []; } const o=setPoints({...s},P.map(p=>move(p,g||(limb(b.b)?[b.b.g]:null)))); if(slim&&o.size&&g?.[0]==='trunk'){ const [lo,hi,k]=slim, y=o.at[1], w=Math.min(1,Math.max(0,Math.min(y-lo,hi-y)/.12)); o.size=[o.size[0],o.size[1],o.size[2]*(1-(1-k)*w*w*(3-2*w))]; }
    if(s.joint!==undefined){ o.joint=names(s.joint,sd); if(!o.joint) o.joint='Hips'; } return [o]; });
  const heady=b=>b.b.g==='head'||b.b.name==='Head', parts=[], pushes=l=>expand(l).map(({s})=>{ const o={...s}; if(o.at) o.at=move(o.at,['head','trunk']); if(o.within) o.within=pushes(o.within); return o.type?setPoints(o,POINTS(s).map(p=>move(p,['head','trunk']))):o; });
  for(const p of R.parts){ const o={...p,name:`${name} ${p.name.toLowerCase()}`}; parts.push(o); if(p.joint!==undefined) o.joint=label(p.joint,side); for(const k of ['attach','layerOf']) if(p[k]) o[k]=`${name} ${p[k].toLowerCase()}`; if(p.detail) o.detail=p.detail*(heavy[p.name]||heavy.rest||1);
    if(p.shapes) o.shapes=solid(p.shapes,p.joint); if(p.fine) o.fine={...p.fine,detail:p.fine.detail*(heavy.fine||1),from:move(p.fine.from,['head']),to:move(p.fine.to,['head'])};
    if(p.feathers) o.feathers=expand(p.feathers).flatMap(({s,side:q})=>{ let {bone,d}=near(s.from,s.joint!==undefined?groupsOf(s.joint):p.joint!==undefined?groupsOf(p.joint):null); if(face&&s.joint===undefined&&bone.b.name==='Elbow'&&bone.b.side!==side&&Math.abs(s.from[0])<Math.abs(bone.a.at[0])*.75) ({bone,d}=near(s.from,['trunk','head'])); if(!both&&limb(bone.b)&&bone.b.side!==side) return []; const f={...s,from:add(s.from,d),_was:s.from,_head:heady(bone)&&!(face&&face(mul(s.from,1/scale))<.98)}; if(s.joint!==undefined) f.joint=names(s.joint,q||side); else if(p.joint!==undefined&&find(p.joint,'L').side) f.joint=names(p.joint,q); return [f]; });
    if(o.feathers?.some(f=>f.joint!==undefined)&&o.joint!==undefined) delete o.joint;
    if(p.paint) o.paint=p.paint.map(l=>({...l,shapes:expand(l.shapes).flatMap(({s})=>{ const P=POINTS(s).filter(q=>len(q)<9), m=mean(P), big=belly&&l.layer===belly&&s.type==='box', {bone}=near(m,big?['trunk','head']:null); if(!both&&limb(bone.b)&&bone.b.side!==side) return []; const M=big?[add(m,near([0,m[1],0],['trunk']).d)]:P.map(q=>move(q,limb(bone.b)?[bone.b.g]:null)), h=heady(bone); if(s.own&&!h&&bone.b.g==='trunk'&&M.some(q=>q[0]*sgn<s.r+.012)) return []; if(s.old&&(h||bone.b.g!=='trunk')) return []; if(after&&after!==side&&l.layer===spots&&p.name==='Body'&&!h){ const r=Math.max(...[s.r??s.size??0].flat()), there=P.map(q=>{ const o=[-q[0],q[1],q[2]], {bone:b}=near(m.map((v,k)=>k?v:-v),null), e=near(o,limb(b.b)?[b.b.g]:null).d; return [q[0]-e[0],q[1]+e[1],q[2]+e[2]]; }); if(there.some(q=>q[0]*sgn<r)&&(!limb(bone.b)||Math.abs(m[0])<.05)) { if(there.every(q=>q[0]*sgn<-r)) return []; there.forEach((q,i)=>{ M[i]=q; }); across.add(s); } else if(s.old) return []; } if(!both&&!h&&bone.b.g!=='tail'&&M.every(q=>q[0]*sgn<-.05-(s.r||Math.max(...(s.size||[0]))))) return [];
      if(big&&!h){ const c=[...M[0]], z=[...s.size]; z[2]+=.08; c[2]+=.08; if(slim){ const w=.045*Math.min(1,Math.max(0,(m[1]-1.2)/.1)); z[2]+=w; c[2]-=w; } if(both){ if(c[1]<reach) z[0]=Math.max(z[0],.1); } else if(c[1]<reach) { const far=Math.max(c[0]*sgn+z[0],0), edge=-.05; z[0]=(far-edge)/2; c[0]=(far+edge)/2*sgn; } return [{...s,at:c,size:z}]; }
      return [Object.assign(setPoints((({own,old,...q})=>q)(s),M),Math.max(...[s.r??1].flat())<.05&&!h&&(p.name==='Body')?{_was:P,...(across.has(s)?{_x:true}:{})}:{})]; })})).filter(l=>l.shapes.length); }
  if(spots){ const from=parts.find(p=>p.name===name+' body').paint.find(l=>l.layer===spots); for(const [n,j] of [['hands','Wrist'],['feet','Hock']]){ const near2=(both?['L','R']:[side]).map(q=>{ const w=find(j,q); return add(w.at,w.d); }), l=from.shapes.filter(s=>near2.some(at=>len(sub(POINTS(s)[0],at))<.13)); if(l.length) (parts.find(p=>p.name===name+' '+n).paint||=[]).push({color:from.color,soft:from.soft,shapes:clone(l)}); } }
  const joints=J.filter(j=>mine(j)&&!['Hips','Spine','Chest'].includes(j.name)).map(j=>({name:label(j.name,j.side),at:add(j.at,j.d),parent:label(j.parent,j.side),...(j.bend?{bend:j.bend}:{})}));
  const shapes=(R.shapes||[]).map(s=>({...s,name:`${name} ${s.name.toLowerCase()}`,...(s.joint?{joint:label(s.joint,side)}:{}),parts:Object.fromEntries(Object.entries(s.parts).map(([n,h])=>[`${name} ${n.toLowerCase()}`,Array.isArray(h)?pushes(h):{...h,match:solid(h.match,undefined,['trunk','head']).map(q=>{ delete q.joint; return q; }),within:pushes(h.within),...(h.even?{even:pushes(h.even)}:{})}]))}));
  return {name,sgn,second:!!(after&&after!==side),parts:parts.filter(p=>(p.shapes||p.feathers).length),joints,shapes,trunk:['Hips','Spine','Chest'].map(n=>{ const j=find(n); return {name:n,at:add(j.at,j.d),bend:j.bend}; }),was}; }

// Bones that move no skin, left out to stay within the 64 the app allows.
const SPARE=/^Cat (ring|pinky) tip$|^(Thin|Medium) (index tip|middle tip|ring tip|pinky tip|thumb tip|toe tips?|head top)$/;

// `loose`: bones whose skin the shared spine must let go of, even close to the middle. With slim legs that means the shins and feet too, or a heel stays behind when the leg moves.
const SEAM=.03;   // how far past the line a second half still has fur
export function sideBySide(a,b,{top,slope,fade=.06,ease=.1,over=.012,clear=0,loose=/ tail (?!tip)/,name,poses}){ const T=a.trunk.map((j,i)=>({name:j.name,at:[0,(j.at[1]+b.trunk[i].at[1])/2,(j.at[2]+b.trunk[i].at[2])/2],...(i?{parent:a.trunk[i-1].name,bend:.2}:{})}));
  const recipe={name,detail:.0055,joints:[...T,...a.joints,...b.joints].filter(j=>!SPARE.test(j.name)),parts:[...a.parts,...b.parts],shapes:[...a.shapes,...b.shapes]}, body=h=>recipe.parts.find(p=>p.name===h.name+' body');
  for(const [h,o] of [[a,b],[b,a]]) body(h).split={with:o.name+' body',side:h.sgn>0?'L':'R',top,...(slope?{slope}:{}),fade,ease,over,joint:T.map(j=>j.name),...(h.joints.some(j=>loose.test(j.name))?{free:h.joints.filter(j=>loose.test(j.name)).map(j=>j.name)}:{})};
  // `clear`: how much of its own width a lock keeps off the line.
  // Fur and small markings back onto the new surface, as deep as they were. No fur reaches over the line, except a second half's: beside it is the same cat, so its locks close the middle
  // (without them there was a parting down the back, seen by the user, 2026-12-26). Past the line they are laid on the skin of his own side, mirrored, as his body ends at the line.
  const topAt=splitTop({top,slope}); for(const h of [a,b]){ const f=splitBody(recipe,body(h),h.name).at, seat=(p,q)=>{ const d=h.was(q); for(let i=0;i<8;i++){ const e=f(p)-d; if(Math.abs(e)<2e-4) break; const g=[0,1,2].map(k=>{ const u=[...p],w=[...p]; u[k]+=.002; w[k]-=.002; return f(u)-f(w); }), l=len(g)||1; p=sub(p,mul(g,Math.max(-.02,Math.min(.02,e))/l)); } return p; };
    for(const p of h.parts){ if(p.feathers) p.feathers=p.feathers.flatMap(({_was,_head,...q})=>{ if(_head||!p.attach) return [q]; const close=h.second&&q.from[1]>T[0].at[1]-.06, lay=(v,w)=>{ if(!close||v[0]*h.sgn>.03) return seat(v,w); const m=seat([h.sgn*Math.max(.004,Math.abs(v[0])),v[1],v[2]],w); return [v[0],m[1],m[2]]; }; q.from=lay(q.from,_was); { const L=q.length/len(q.dir), tip=lay(add(q.from,mul(q.dir,L)),add(_was,mul(q.dir,L))), d=sub(tip,q.from); q.dir=mul(d,1/(len(d)||1)); } const x=q.from[0]*h.sgn; if(q.from[1]<topAt(q.from)){ const c=.006+clear*q.width; if(close) return x<-SEAM?[]:[q];   // below the hips the first rule holds, or a lock hangs loose between the legs
         if(x<Math.max(.014,c)) return []; const L=q.length/len(q.dir), tip=x+q.dir[0]*h.sgn*L; if(tip<c){ q.dir=[h.sgn*(c-x)/L,q.dir[1],q.dir[2]]; q.sway=0; } } return [q]; });
      for(const l of p.paint||[]) l.shapes=l.shapes.map(({_was,_x,...s})=>_was?setPoints(s,POINTS(s).map((v,i)=>{ const q=seat(v,_was[i]); return _x?[v[0],q[1],q[2]]:q; })):s); } }
  if(poses) recipe.poses=typeof poses==='function'?poses(recipe.joints):poses;
  const tidy=o=>Array.isArray(o)?o.map(tidy):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined).map(([k,v])=>[k,tidy(v)])):typeof o==='number'?r4(o):o; return tidy(recipe); }

// Sitting with the legs spread, like the Dalmatian's own "Sit, legs out": each has a hand on his thigh and his tail behind him.
// The slopes of the shins and tails and `down` were measured so that seats, heels and tails all rest on the floor.
export const sitLegsOut=J=>{ const S={Hips:{turn:[-2,0,0]},Spine:{turn:[8,0,0]},Chest:{turn:[14,0,0]},'Cat neck':{turn:[6,0,0]},'Cat head':{turn:[0,0,-3]},'Dog neck':{turn:[6,0,0]},'Dog head':{turn:[0,0,3]},'Cat jaw':{turn:[-34,0,0]},'Dog jaw':{turn:[-31,0,0]},
    'Cat tail 2':{to:[-.35,-.05,-.9]},'Cat tail 3':{to:[-.5,0,-.85]},'Cat tail 4':{to:[-.75,.05,-.65]},'Cat tail 5':{to:[-.85,.25,-.4]},'Dog tail 2':{to:[.3,.12,-.95]},'Dog tail 3':{to:[.3,.5,-.8]}}, X=Math.sin(38*Math.PI/180), Z=Math.cos(38*Math.PI/180), down=.672;
  const each=f=>{ f('Cat',-1,{shin:-.245,tail:-.184,along:.6,over:.118,hand:[.45,-.32]}); f('Dog',1,{shin:-.218,tail:-.518,along:.62,over:.13,hand:[.3,-.3]}); };
  each((n,s,o)=>{ S[n+' hip']={to:[s*X,-.02,Z]}; S[n+' knee']={to:[s*X,o.shin,Z]}; S[n+' hock']={to:[s*X*.85,.42,Z*.85]}; S[n+' tail 1']={to:[s*.25,o.tail,-.95]}; }); const {at}=aim(J,S);
  each((n,s,o)=>{ const m=lerp(at[n+' hip'],at[n+' knee'],o.along); S[n+' shoulder']={reach:[m[0]+s*.01,m[1]+o.over,m[2]-.05],pole:[s*.8,0,-1]}; S[n+' elbow']={twist:s*45}; S[n+' wrist']={to:[s*o.hand[0],o.hand[1],1],twist:s*45}; }); for(const f of ['index','middle']) S[`Cat ${f} mid`]={to:[-.4,-.75,.8]};
  return {name:'Sit, legs out',joints:aim(J,S).joints,move:[0,-down,0]}; };

// Sitting as in the user's drawing: knees out to the sides and low, ankles together in front with the soles showing, a hand on each ankle,
// cheeks together with the tops of the heads tilted apart, and the cat's tail curling up beside him. Ankle heights measured like the ones above.
// The hip takes `part` of the whole turn from the pelvis to the lower thigh, the thigh bone the rest.
export const share=(J,S,part)=>{ const {world}=aim(J,S); for(const n in part) S[n+' hip']={q:new THREE.Quaternion(...world.Hips).slerp(new THREE.Quaternion(...world[n+' thigh']),part[n]).toArray()}; };
export const sitKneesOut=(J,o={})=>{ const {roll={Cat:-25,Dog:35},pole=[1,.2,0],part={Cat:.58,Dog:.62}}=o, down=.692, S={Hips:{turn:[4,0,0]},Spine:{turn:[14,0,0]},Chest:{turn:[22,0,0]},'Cat neck':{turn:[8,0,-11]},'Cat head':{turn:[0,3,13]},'Dog neck':{turn:[10,0,11]},'Dog head':{turn:[2,-3,-13]},'Cat jaw':{turn:[-34,0,0]},'Dog jaw':{turn:[-31,0,0]},
    'Cat tail 1':{to:[-.8,-.2,-.6]},'Cat tail 2':{to:[-1,.02,-.25]},'Cat tail 3':{to:[-1,.35,.05]},'Cat tail 4':{to:[-.45,1,.05]},'Cat tail 5':{to:[.45,1,.05]},'Dog tail 1':{to:[.45,-.3,-.9]},'Dog tail 2':{to:[.8,.35,-.6]},'Dog tail 3':{to:[.6,.8,-.2]},'Cat toes':{to:[-.12,-.35,.9],face:[[0,-1,0],[.2,.9,.4]]}};
  const each=f=>{ f('Cat',-1,{ankle:[.1,.193,.235],foot:-.5,hand:[-.012,.125,.075]}); f('Dog',1,{ankle:[.1,.21,.225],foot:-.62,hand:[.01,.13,.04]}); };
  each((n,s,o)=>{ S[n+' thigh']={reach:[s*o.ankle[0],down+o.ankle[1],o.ankle[2]],pole:[s*pole[0],pole[1],pole[2]],fold:true,twist:roll[n]}; S[n+' hock']={to:[s*.2,o.foot,.78],face:[[0,-.4,-.9],[-s*.25,.6,.75]]}; }); for(let i=0;i<6;i++) share(J,S,part); const {at}=aim(J,S);
  each((n,s,o)=>{ S[n+' shoulder']={reach:add(at[n+' hock'],o.hand),pole:[s*.45,0,-1]}; S[n+' wrist']={to:[-s*.05,-1,.35],face:[[-s,0,0],[-s*.25,-.3,-1]]}; });
  // The dog's inner ear lies over the top of the cat's head, and the cat's own ear there is laid back under it. Settled by measuring; do it again if either head moves.
  const EARS={'Dog ear R':[-.492,-.0128,-.0177,.8703],'Dog ear tip R':[-.0054,.3136,-.2923,.9034],'Cat ear L':[-.4808,.3519,-.0399,.8022]};
  return {name:'Sit, knees out',joints:{...aim(J,S).joints,...EARS},move:[0,-down,0]}; };

// The same two sitting poses for Thin cat and Medium sized cat. They hunch already, so their backs bend less and their heads lift. The hips stay level: tilted, a twin's half would come apart from its mirror image on the page. Medium's legs are thicker, so his lie a little higher.
const HEADS={'Thin jaw':[-34,0,0]};
export const catsLegsOut=J=>{ const down=.64, S={Hips:{turn:[-8,0,0]},Spine:{turn:[-4,0,0]},Chest:{turn:[2,0,0]},'Thin neck':{turn:[2,0,0]},'Thin head':{turn:[0,0,-3]},'Medium neck':{turn:[0,0,0]},'Medium head':{turn:[-2,0,3]},'Thin jaw':{turn:[-34,0,0]},
    'Thin tail 2':{to:[-.35,-.05,-.9]},'Thin tail 3':{to:[-.5,0,-.85]},'Thin tail 4':{to:[-.75,.05,-.65]},'Thin tail 5':{to:[-.85,.25,-.4]},'Medium tail 2':{to:[.45,.02,-.9]},'Medium tail 3':{to:[.7,.05,-.7]},'Medium tail 4':{to:[.9,.2,-.4]}}, X=Math.sin(38*Math.PI/180), Z=Math.cos(38*Math.PI/180);
  const each=f=>{ f('Thin',-1,{hip:-.12,shin:-.14,foot:.38,tail:-.3,along:.6,over:.118,hand:[.45,-.32]}); f('Medium',1,{hip:.1,shin:-.3,foot:.42,tail:-.25,along:.6,over:.15,hand:[.35,-.3]}); };
  each((n,s,o)=>{ S[n+' hip']={to:[s*X,o.hip,Z]}; S[n+' knee']={to:[s*X,o.shin,Z]}; S[n+' hock']={to:[s*X*.85,o.foot,Z*.85]}; S[n+' tail 1']={to:[s*.25,o.tail,-.95]}; }); const {at}=aim(J,S);
  each((n,s,o)=>{ const m=lerp(at[n+' hip'],at[n+' knee'],o.along); S[n+' shoulder']={reach:[m[0]+s*.01,m[1]+o.over,m[2]-.05],pole:[s*.8,0,-1]}; S[n+' elbow']={twist:s*45}; S[n+' wrist']={to:[s*o.hand[0],o.hand[1],1],twist:s*45}; });
  return {name:'Sit, legs out',joints:aim(J,S).joints,move:[0,-down,0]}; };
export const catsKneesOut=(J,o={})=>{ const {roll={Thin:-25,Medium:15},pole={Thin:[1,.02,0],Medium:[1,.8,0]},part={Thin:.58,Medium:.6}}=o, down=.65, S={Hips:{turn:[-2,0,0]},Spine:{turn:[4,0,0]},Chest:{turn:[8,0,0]},'Thin neck':{turn:[2,0,-11]},'Thin head':{turn:[-4,3,13]},'Medium neck':{turn:[2,0,9]},'Medium head':{turn:[-6,-3,-11]},'Thin jaw':{turn:[-34,0,0]},
    'Thin tail 1':{to:[-.8,-.27,-.6]},'Thin tail 2':{to:[-1,-.06,-.25]},'Thin tail 3':{to:[-1,.35,.05]},'Thin tail 4':{to:[-.45,1,.05]},'Thin tail 5':{to:[.45,1,.05]},'Medium tail 1':{to:[.6,-.25,-.8]},'Medium tail 2':{to:[.95,.05,-.4]},'Medium tail 3':{to:[1,.3,0]},'Medium tail 4':{to:[.6,.9,.1]}};
  const each=f=>{ f('Thin',-1,{ankle:[.1,.226,.235],foot:-.5,hand:[-.012,.125,.075]}); f('Medium',1,{ankle:[.12,.25,.24],foot:-.52,hand:[.01,.14,.06]}); };
  each((n,s,o)=>{ S[n+' thigh']={reach:[s*o.ankle[0],down+o.ankle[1],o.ankle[2]],pole:[s*pole[n][0],pole[n][1],pole[n][2]],fold:true,twist:roll[n]}; S[n+' hock']={to:[s*.2,o.foot,.78],face:[[0,-.4,-.9],[-s*.25,.6,.75]]}; }); for(let i=0;i<6;i++) share(J,S,part); const {at}=aim(J,S);
  each((n,s,o)=>{ S[n+' shoulder']={reach:add(at[n+' hock'],o.hand),pole:[s*.45,0,-1]}; S[n+' wrist']={to:[-s*.05,-1,.35],face:[[-s,0,0],[-s*.25,-.3,-1]]}; });
  return {name:'Sit, knees out',joints:aim(J,S).joints,move:[0,-down,0]}; };

// How the hands lie on the legs: worked out by rest-hands.mjs, put over the sitting poses.
export const HANDS=new URL('merge-hands.json',import.meta.url), held=(p,file)=>{ if(!(file instanceof URL)) file=HANDS; const h=fs.existsSync(file)?JSON.parse(fs.readFileSync(file))[p.name]:null; return h?{...p,joints:{...p.joints,...h}}:p; };

// Where each character's joints go, [outwards, up, forward]; joints left out go with the one above.
export const load=n=>JSON.parse(fs.readFileSync(new URL(`../../examples/${n}.json`,import.meta.url)));
// Conjoined, the dog has the cat's chest, belly and hips (the user, 2026-12-25). His head, arms, legs and tail stay his own, and so does his skin: the spots settle onto the new shape.
// `cat` is the cat's half built on the dog's side under the dog's name, so its bones are already the right ones.
export function catTrunk(dog,cat){ const body=h=>h.parts.find(p=>p.name===h.name+' body'), core=s=>s.type==='ellipsoid'&&!s.cut&&Array.isArray(s.joint)&&s.joint[0]==='Hips'&&s.joint.includes(dog.name+' head')&&s.at[1]>.74&&s.at[1]<1.35, B=body(dog), was=B.shapes; B.shapes=[...body(cat).shapes.filter(core).map(clone),...was.filter(s=>!core(s))];
  // The shut mouth lays the skin round the jaw onto a solid that has his chest in it: that chest is the new one too, or it gets dented.
  const trunk=s=>!s.cut&&s.joint&&[s.joint].flat().some(n=>GROUP(n.replace(dog.name+' ','').replace(/^./,c=>c.toUpperCase()))!=='head'), key=s=>s.type+[s.at||s.points||s.from].flat(2).map(r4), old=new Set(was.filter(trunk).map(key));
  for(const s of dog.shapes) for(const [n,h] of Object.entries(s.parts)) if(n===B.name&&h.match) h.match=[...h.match.filter(q=>!old.has(key(q))),...B.shapes.filter(trunk).map(s=>{ const o={blend:B.blend,...clone(s)}; delete o.joint; return o; })];
  return dog; }

// One half of each, on whichever side it is asked for.
// His left half has marks of its own, so his two sides can be told apart; the merged pairs in Examples use his right one.
const CAT=(o)=>half(thigh((o.side==='L'?R=>(o.after?secondThin:R=>R)(ownSides(R)):R=>R)(load('thin-cat-merge'))),{belly:'Belly',slim:[1.02,1.56,.8],heavy:{Body:1.5,fine:1.4,rest:1.5},fit:{Hips:[.05,-.05,.06],Spine:[.05,-.05,.075],Chest:[.05,-.05,-.03],Neck:[.065,-.05,-.1],Head:[.15,.03,-.186],Shoulder:[.05,-.05,-.1],Hip:[.035,-.045,.055],Thigh:[.0334,-.04,.0435],Knee:[.03,-.03,.02],Hock:[.03,-.01,0],Toes:[.03,0,0],'Ear tip in':[.222,.1,-.16],'Tail 1':[.06,-.05,.06],'Tail 3':[.09,-.03,.05],'Tail tip':[.13,-.01,.05]},...o});
// The second dog (`after`) has his own random spots on head, neck, ears and tail. SPOTS=<number> in front of node picks others.
export const SEED=+(process.env.SPOTS||2);
const DOG=(o)=>catTrunk(half(thigh(flop(grip((o.after?R=>secondSpots(R,SEED):R=>R)(load('dalmatian-merge'))))),{spots:'Spots',stiff:1.7,heavy:{Body:1.2,fine:1.3,Claws:2.2,Glasses:1.35,rest:1.5},scale:1.05,down:true,fit:{Hips:[.05,.036,0],Neck:[.09,.036,0],Head:[.15,.036,0],Shoulder:[.075,.036,0],Elbow:[.14,.036,0],Wrist:[.2,.036,.02],Hip:[.035,.036,0],Thigh:[.035,.0307,0],Knee:[.035,.02,0],Hock:[.035,.006,0],Toes:[.03,0,0],'Tail 1':[.05,.036,0],'Tail tip':[.12,.036,0]},...o}),CAT({...o,name:o.name}));
// Two hunched cats: both keep their hunch. Thin moves back and down a little, Medium up. Neither borrows the other's trunk.
export const FITS={THIN:{Hips:[.05,-.06,-.04],Spine:[.05,-.055,-.04],Chest:[.05,-.04,-.065],Neck:[.05,-.035,-.085],Head:[.155,.01,-.08],Shoulder:[.05,-.04,-.085],Hip:[.035,-.055,-.035],Thigh:[.034,-.05,-.035],Knee:[.03,-.035,-.035],Hock:[.03,-.01,-.03],Toes:[.03,0,-.03],'Ear tip in':[.227,.08,-.054],'Tail 1':[.06,-.06,-.04],'Tail 3':[.09,-.04,-.05],'Tail tip':[.15,-.01,-.05]},
  MEDIUM:{Hips:[.05,.05,.02],Spine:[.05,.045,.02],Chest:[.05,.035,.025],Neck:[.09,.03,.02],Head:[.205,.03,-.02],Shoulder:[.05,.035,.02],Hip:[.035,.045,.02],Thigh:[.035,.038,.02],Knee:[.03,.028,.015],Hock:[.03,.01,0],Toes:[.03,0,0],'Ear tip in':[.24,.045,-.03],'Tail 1':[.07,.05,.02],'Tail 3':[.13,.02,0],'Tail tip':[.2,0,0]}};
export const THIN=o=>CAT({slim:undefined,throat:[1.54,.37],snout:[1.4,.36],fit:FITS.THIN,heavy:{Body:1.65,fine:1.5,rest:1.5},...o});
export const MEDIUM=o=>half(thigh((o.after?secondMedium:R=>R)(load('medium-sized-cat'))),{chin:1.31,snout:[1.31,.26],heavy:{Body:.95,fine:1.3,Eyelids:1.4,Ears:1.45,Hands:1.4,Eyes:1.4,rest:1.35},fit:FITS.MEDIUM,...o});
export const HALF={CAT,DOG,THIN,MEDIUM};
// As wide as one character at the hips and legs, flowing smoothly out to the two-headed width at the shoulders (the user, 2026-12-25).
export const TAPER={Hips:0,Hip:0,Thigh:0,Knee:0,Hock:0,Toes:0,Spine:.3,Chest:.85};
// How each pair is joined. The shins and feet are let go of, or a spike of skin stays under a heel when they sit.
const LEGS=/ tail (?!tip)| (knee|hock|toes)$/;
export const CATDOG={top:1.56,loose:/ tail (?!tip)| (thigh|knee|hock|toes)$/};   // the thigh too, or there is a fold under the dog's when he sits
// The two cats: the cut slopes down in front, under Medium's low chin.
export const CATS={top:1.56,slope:[.1,1.35],clear:.6,loose:LEGS};
export const PAIRS={'cat-dalmatian':()=>sideBySide(
  CAT({name:'Cat',side:'R',wide:TAPER}),
  DOG({name:'Dog',side:'L',wide:TAPER}),
  {name:'Cat and Dalmatian',...CATDOG,poses:J=>[
    {name:'Standing',joints:{'Cat jaw':[-34,0,0],'Dog jaw':[-31,0,0]}},{name:'Mouths open',joints:{}},
    {name:'Cheek to cheek',joints:{'Cat neck':[0,0,5],'Cat head':[4,0,-15],'Cat jaw':[-34,0,0],'Dog neck':[0,0,-5],'Dog head':[4,0,15],'Dog jaw':[-31,0,0]}},
    {name:'Look apart',joints:{'Cat neck':[0,-8,0],'Cat head':[0,-26,0],'Cat jaw':[-34,0,0],'Dog neck':[0,8,0],'Dog head':[0,26,0],'Dog jaw':[-31,0,0]}},
    {name:'Bow',joints:{Hips:[14,0,0],Spine:[20,0,0],Chest:[16,0,0],'Cat hip':[-14,0,0],'Dog hip':[-14,0,0],'Cat head':[-16,0,0],'Dog head':[-16,0,0],'Cat jaw':[-34,0,0],'Dog jaw':[-31,0,0]}},
    {name:'Lean and twist',joints:{Hips:[0,0,-4],Spine:[0,16,10],Chest:[0,16,10],'Cat hip':[0,0,4],'Dog hip':[0,0,4],'Cat jaw':[-34,0,0],'Dog jaw':[-31,0,0]}},...[sitLegsOut(J),sitKneesOut(J)].map(p=>held(p))]}),
 'two-cats':()=>sideBySide(THIN({name:'Thin',side:'R',wide:TAPER}),MEDIUM({name:'Medium',side:'L',wide:TAPER}),{name:'Thin cat and Medium sized cat',...CATS,poses:J=>[
    {name:'Standing',joints:HEADS},{name:'Mouth open',joints:{}},
    {name:'Cheek to cheek',joints:{'Thin neck':[0,0,5],'Thin head':[3,0,-13],...HEADS,'Medium neck':[0,0,-4],'Medium head':[3,0,11]}},
    {name:'Look apart',joints:{'Thin neck':[0,-8,0],'Thin head':[0,-26,0],...HEADS,'Medium neck':[0,8,0],'Medium head':[0,24,0]}},
    {name:'Bow',joints:{Hips:[10,0,0],Spine:[14,0,0],Chest:[12,0,0],'Thin hip':[-10,0,0],'Medium hip':[-10,0,0],'Thin head':[-14,0,0],'Medium head':[-14,0,0],...HEADS}},
    {name:'Lean and twist',joints:{Hips:[0,0,-4],Spine:[0,14,9],Chest:[0,14,9],'Thin hip':[0,0,4],'Medium hip':[0,0,4],...HEADS}},...[catsLegsOut(J),catsKneesOut(J)].map(p=>held(p,new URL('merge-hands-cats.json',import.meta.url)))]})};
if(process.argv[1]?.endsWith('merge.mjs')){ const which=process.argv[3]||'cat-dalmatian'; save(process.argv[2]||new URL(`../../examples/${which}.json`,import.meta.url).pathname,PAIRS[which]()); }
