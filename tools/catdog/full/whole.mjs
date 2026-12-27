// The Thin cat and the Dalmatian as whole characters, both arms, both legs, standing straight on x = 0, for the full body merge.
// They are the busts' bodies (../../squish/bust.mjs) with everything the busts leave out. When merged, the movement in scene.js brings them to the shape of the posed pair.
import {half,catTrunk,thigh,flop,grip,load} from '../../examples/merge.mjs'; import {field,shapeList} from '../../../js/maths.js';
const add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]), mul=(a,k)=>a.map(v=>v*k), len=a=>Math.hypot(...a), r4=x=>Math.round(x*1e4)/1e4;
const POINTS=s=>s.points||(s.from&&s.to?[s.from,s.to]:[s.at||s.from]), setPoints=(s,P)=>{ if(s.points) s.points=P; else if(s.from&&s.to) [s.from,s.to]=P; else if(s.at) s.at=P[0]; else s.from=P[0]; return s; };
// As in merge.mjs, but nothing goes outwards: that is for two heads on one body, and comes with the merge.
const CATFIT={Hips:[0,-.05,.06],Spine:[0,-.05,.075],Chest:[0,-.05,-.03],Neck:[0,-.05,-.1],Head:[0,.03,-.186],Shoulder:[0,-.05,-.1],Hip:[0,-.045,.055],Thigh:[0,-.04,.0435],Knee:[0,-.03,.02],Hock:[0,-.01,0],Toes:[0,0,0],'Tail 1':[0,-.05,.06],'Tail 3':[0,-.03,.05],'Tail tip':[0,-.01,.05]};
const DOGFIT={Hips:[0,.036,0],Neck:[0,.036,0],Head:[0,.036,0],Shoulder:[0,.036,0],Elbow:[.065,.036,0],Wrist:[.125,.036,.02],Hip:[0,.036,0],Thigh:[0,.0307,0],Knee:[0,.02,0],Hock:[0,.006,0],Toes:[0,0,0],'Tail 1':[0,.036,0],'Tail tip':[0,.036,0]};
const CAT=name=>half(thigh(load('thin-cat-open')),{name,side:'R',both:true,belly:'Belly',slim:[1.02,1.56,.8],heavy:{Body:1,fine:1,rest:1},fit:CATFIT});
const DOG=name=>half(thigh(flop(grip(load('dalmatian-open')))),{name,side:'L',both:true,spots:'Spots',stiff:1.7,heavy:{Body:1,fine:1,rest:1},scale:1.05,down:true,fit:DOGFIT});
const TIPS=/ (index|middle|ring|pinky|thumb|toe|jaw) tips?( [LR])?$| head top$/;
const tidy=o=>Array.isArray(o)?o.map(tidy):o&&typeof o==='object'?Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined).map(([k,v])=>[k,tidy(v)])):typeof o==='number'?r4(o):o;
function recipe(h){ const T=h.trunk.map((j,i)=>({name:j.name,at:[0,j.at[1],j.at[2]],...(i?{parent:h.trunk[i-1].name,bend:.2}:{})})), B=h.parts.find(p=>p.name===h.name+' body');
  const f=field(shapeList(B.shapes,'b'),B.blend??.03,true), seat=(p,q)=>{ const d=h.was(q); for(let i=0;i<8;i++){ const e=f(p)-d; if(Math.abs(e)<2e-4) break; const g=[0,1,2].map(k=>{ const u=[...p],w=[...p]; u[k]+=.002; w[k]-=.002; return f(u)-f(w); }), l=len(g)||1; p=sub(p,mul(g,Math.max(-.02,Math.min(.02,e))/l)); } return p; };
  for(const p of h.parts){ if(p.feathers) p.feathers=p.feathers.map(({_was,_head,...q})=>{ if(_head||!p.attach) return q; q.from=seat(q.from,_was); const L=q.length/len(q.dir), tip=seat(add(q.from,mul(q.dir,L)),add(_was,mul(q.dir,L))), d=sub(tip,q.from); q.dir=mul(d,1/(len(d)||1)); return q; });
    for(const l of p.paint||[]) l.shapes=l.shapes.map(({_was,_x,...s})=>_was?setPoints(s,POINTS(s).map((v,i)=>seat(v,_was[i]))):s); }
  return tidy({format:'3d-editor-maths',version:1,name:h.name,detail:.0055,joints:[...T,...h.joints].filter(j=>!TIPS.test(j.name)),parts:h.parts,shapes:h.shapes.filter(s=>/mouth shut/.test(s.name))}); }
// The trunk alone, for the melting: no arms and legs, but the round tops of both.
const isLimb=s=>{ const j=[s.joint||[]].flat(); return j.some(n=>/ (shoulder|elbow|wrist|hip|thigh|knee|hock)( [LR])?$/.test(n)); }, isTail=s=>/ tail/.test([s.joint||[]].flat().join());
export const trunkField=(R,name)=>{ const B=R.parts.find(p=>p.name===name+' body'), at=n=>R.joints.find(j=>j.name===name+' '+n).at; const keep=B.shapes.filter(s=>{ if(isTail(s)) return false; if(!isLimb(s)) return true; const P=POINTS(s), m=mul(P.reduce(add),1/P.length), sd=m[0]>0?'L':'R', leg=/ (hip|thigh|knee|hock)/.test([s.joint].flat().join()); return leg?m[1]>at('hip '+sd)[1]-.04:len(sub(m,at('shoulder '+sd)))<.085; }); return field(shapeList(keep,'t'),B.blend??.03,true); };
export const wholes=()=>{ const own=recipe(DOG('Dog')); return {cat:recipe(CAT('Cat')),dog:recipe(catTrunk(DOG('Dog'),CAT('Dog'))),own}; };
