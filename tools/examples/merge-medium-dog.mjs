// Medium sized cat + Dalmatian on one body: node tools/examples/merge-medium-dog.mjs [out.json]
// Built with the same pieces as Thin cat + Dalmatian (merge.mjs); only where the joints go and the numbers in the poses are its own.
import {splitBody} from '../../js/maths.js'; import {save} from '../kit.mjs'; import {aim} from './aim.mjs'; import {half,thigh,flop,grip,load,catTrunk,sideBySide,share,held,TAPER} from './merge.mjs';
// He is straightened up a little and his head comes back, or it sticks out far in front of the dog's.
// His head sits between his shoulders: everything in front of the neck, the ears and the hair on top go along with it as one.
const ramp=(v,a,b)=>{ v=Math.min(1,Math.max(0,(v-a)/(b-a))); return v*v*(3-2*v); }, FACE=([x,y,z])=>ramp(z+.35*(y-1.5),.12,.22)*ramp(y+.25*(z-.3),1.27,1.34);
const CAT=o=>half(thigh(load('medium-sized-cat')),{scale:1.06,face:FACE,heavy:{Body:1.1,fine:1.3,rest:1.4,Eyes:1.2,Eyelids:1.2},fit:{Hips:[.05,0,.06],Spine:[.05,0,.065],Chest:[.05,0,.03],Neck:[.1,.02,-.03],Head:[.222,.05,-.1],Shoulder:[.05,0,.02],Hip:[.0,0,.06],Thigh:[0,0,.05],Knee:[0,0,.03],Hock:[0,0,.02],Toes:[0,0,.02],'Ear tip in':[.3,.055,-.2],'Tail 1':[.07,0,.06],'Tail 3':[.1,0,.05],'Tail tip':[.14,0,.05]},...o});
// The cat's barrel chest was too big on the dog (the user, 2026-12-25), so the dog's side of it is shallower front to back and a little narrower. Belly and hips stay the cat's, and at the line both still meet halfway.
const SLIM={deep:.72,wide:.9}, slender=h=>{ for(const s of h.parts.find(p=>p.name===h.name+' body').shapes) if(s.type==='ellipsoid'&&!s.cut&&Array.isArray(s.joint)&&s.joint[0]==='Hips'){ const w=ramp(s.at[1],1,1.2); s.size=[s.size[0]*(1-(1-SLIM.wide)*w),s.size[1],s.size[2]]; } return h; };
// Conjoined, the dog has the cat's chest, belly and hips here too.
// His thigh starts wider, to grow out of the broader hips without a step.
function broad(R){ R.parts.find(p=>p.name==='Body').shapes.push({type:'capsule',from:[.112,.735,0],to:[.118,.585,.008],r:.088,r2:.066,blend:.07,mirror:true,joint:['Hips','Hip','Thigh','Knee']}); return R; }
const DOG=o=>catTrunk(half(broad(thigh(flop(grip(load('dalmatian-open'))))),{spots:'Spots',stiff:1.7,heavy:{Body:1.2,fine:1.3,Claws:2.2,Glasses:1.35,rest:1.5},scale:1.04,down:true,fit:{Hips:[.05,.02,-.05],Spine:[.05,.05,-.06],Chest:[.05,.09,-.06],Neck:[.13,.09,-.02],Head:[.215,.08,0],Shoulder:[.14,.1,-.03],Elbow:[.21,.09,-.03],Wrist:[.24,.08,0],Hip:[.075,.0,-.05],Thigh:[.07,0,-.045],Knee:[.06,0,-.03],Hock:[.055,0,0],Toes:[.05,0,0],'Tail 1':[.07,.02,-.1],'Tail tip':[.14,.02,-.1]},...o}),slender(CAT({...o,name:o.name,slim:[1.0,1.5,SLIM.deep]})));
export const HALF={CAT,DOG};
// The inner side of his thick neck is new skin (it was inside him), so it has no fur of its own: fill it with locks lying down and back, like those around it.
function fillFur(R){ const f=splitBody(R,R.parts.find(p=>p.name==='Cat body'),'fur').at, F=R.parts.find(p=>p.name==='Cat fur').feathers, roots=R.parts.filter(p=>/^Cat (fur|mane)$/.test(p.name)).flatMap(p=>p.feathers.map(q=>q.from)), r4=v=>v.map(x=>+x.toFixed(4)); let seed=11; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), norm=a=>a.map(v=>v/(Math.hypot(...a)||1)), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], grad=p=>norm([0,1,2].map(k=>{ const u=[...p],w=[...p]; u[k]+=.003; w[k]-=.003; return f(u)-f(w); }));
  for(let i=0;i<6000;i++){ let p=[-.05+rnd()*.22,1.5+rnd()*.24,-.18+rnd()*.36]; for(let k=0;k<12;k++) p=add(p,grad(p),-Math.max(-.03,Math.min(.03,f(p)))); if(Math.abs(f(p))>.002||p[1]<1.5) continue; const n=grad(p); if(n[0]<.25||roots.some(q=>Math.hypot(...add(p,q,-1))<.024)) continue;
    const flow=norm([.1+(rnd()-.5)*.4,-.75,-.6+(rnd()-.5)*.4]), t=norm(add(flow,n,-dot(flow,n))), a=.33, dir=norm(add(t.map(v=>v*Math.cos(a)),n,Math.sin(a))), Z=norm(add(n,dir,-dot(n,dir))), X0=norm(cross([0,1,0],dir)), Z0=cross(X0,dir), L=.075+rnd()*.035; roots.push(p);
    F.push({from:r4(add(add(p,n,-.008),dir,-L*.1)),dir:r4(dir),length:+L.toFixed(4),width:.018,thick:.0075,twist:+(Math.atan2(-dot(Z,X0),dot(Z,Z0))*180/Math.PI).toFixed(1),curl:-.05,sway:+((rnd()-.5)*.4).toFixed(3),lock:true,rows:5,sides:4}); }
  return R; }
// The dog's shut mouth moves the skin around his jaw only: down here it would crease the chest beside the line.
function calm(R){ for(const s of R.shapes) for(const h of Object.values(s.parts)) if(h.match) for(const w of h.within){ w.at[1]+=.03; w.size=[w.size[0]*.85,w.size[1]*.85,w.size[2]]; } return R; }
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), add=(a,b)=>a.map((v,i)=>v+b[i]), shut={'Dog jaw':[-31,0,0]};
// The two sitting poses of Thin cat and the Dalmatian (merge.mjs has what each number means), measured again for these two.
export const legsOut=J=>{ const S={Hips:{turn:[-2,0,0]},Spine:{turn:[8,0,0]},Chest:{turn:[12,0,0]},'Cat neck':{turn:[2,0,0]},'Cat head':{turn:[-4,0,-3]},'Dog neck':{turn:[6,0,0]},'Dog head':{turn:[0,0,3]},
    'Cat tail 2':{to:[-.4,-.08,-.9]},'Cat tail 3':{to:[-.7,0,-.7]},'Cat tail 4':{to:[-.95,.03,-.3]},'Dog tail 2':{to:[.3,.05,-.95]},'Dog tail 3':{to:[.3,.5,-.8]}}, X=Math.sin(38*Math.PI/180), Z=Math.cos(38*Math.PI/180), down=.59;
  const each=f=>{ f('Cat',-1,{hip:-.02,shin:-.2,tail:-.3,along:.62,out:.03,over:.165,hand:[-.25,-.3],palm:[.65,0,-.76]}); f('Dog',1,{hip:-.02,shin:-.39,tail:-.92,along:.62,out:.03,over:.135,hand:[-.25,-.3],palm:[-1,0,0]}); };
  each((n,s,o)=>{ S[n+' hip']={to:[s*X,o.hip,Z]}; S[n+' knee']={to:[s*X,o.shin,Z]}; S[n+' hock']={to:[s*X*.85,.42,Z*.85]}; S[n+' tail 1']={to:[s*.25,o.tail,-.95]}; }); const {at}=aim(J,S);
  each((n,s,o)=>{ const m=lerp(at[n+' hip'],at[n+' knee'],o.along); S[n+' shoulder']={reach:[m[0]+s*o.out,m[1]+o.over,m[2]-.05],pole:[s*.8,0,-1]}; S[n+' elbow']={twist:s*45}; S[n+' wrist']={to:[s*o.hand[0],o.hand[1],1],face:[o.palm,[-s*.1,-1,0]]}; });
  return {name:'Sit, legs out',joints:{...aim(J,S).joints,...shut},move:[0,-down,0]}; };
export const kneesOut=J=>{ const roll={Cat:-25,Dog:35}, pole=[1,.2,0], part={Cat:.58,Dog:.62}, down=.588, S={Hips:{turn:[4,0,0]},Spine:{turn:[14,0,0]},Chest:{turn:[20,0,0]},'Cat neck':{turn:[4,0,-9]},'Cat head':{turn:[0,3,11]},'Dog neck':{turn:[10,0,12]},'Dog head':{turn:[2,-3,-12]},
    'Cat tail 1':{to:[-.8,-.42,-.6]},'Cat tail 2':{to:[-1,.05,-.25]},'Cat tail 3':{to:[-.9,.5,.05]},'Cat tail 4':{to:[.1,1,.05]},'Dog tail 1':{to:[.45,-.72,-.9]},'Dog tail 2':{to:[.8,.2,-.6]},'Dog tail 3':{to:[.6,.8,-.2]},'Cat toes':{to:[-.12,-.35,.9],face:[[0,-1,0],[.2,.9,.4]]}};
  const each=f=>{ f('Cat',-1,{ankle:[.11,.2,.26],foot:-.5,hand:[-.012,.125,.075]}); f('Dog',1,{ankle:[.11,.21,.24],foot:-.62,hand:[.01,.13,.04]}); };
  each((n,s,o)=>{ S[n+' thigh']={reach:[s*o.ankle[0],down+o.ankle[1],o.ankle[2]],pole:[s*pole[0],pole[1],pole[2]],fold:true,twist:roll[n]}; S[n+' hock']={to:[s*.2,o.foot,.78],face:[[0,-.4,-.9],[-s*.25,.6,.75]]}; }); for(let i=0;i<6;i++) share(J,S,part); const {at}=aim(J,S);
  each((n,s,o)=>{ S[n+' shoulder']={reach:add(at[n+' hock'],o.hand),pole:[s*.45,0,-1]}; S[n+' wrist']={to:[-s*.05,-1,.35],face:[[-s,0,0],[-s*.25,-.3,-1]]}; });
  // As in the user's drawing, the dog's inner ear lies over the cat's head: on the tips of his hair here, with his own ear laid back under it. Settled by measuring; do it again if either head moves.
  const EARS={'Dog ear R':[0.1024,0.0132,-0.335,0.9365],'Dog ear tip R':[-0.0275,0.0734,-0.0788,0.9938],'Cat ear L':[-0.0397,0.4077,0.2102,0.8877]};
  return {name:'Sit, knees out',joints:{...aim(J,S).joints,...EARS,...shut},move:[0,-down,0]}; };
export const HANDS=new URL('merge-medium-dog-hands.json',import.meta.url);
export const recipe=()=>fillFur(calm(sideBySide(CAT({name:'Cat',side:'R',wide:TAPER}),DOG({name:'Dog',side:'L',wide:TAPER}),{name:'Medium sized cat and Dalmatian',top:1.52,loose:/ tail (?!tip)| (knee|hock|toes)$/,poses:J=>[
  {name:'Standing',joints:shut},{name:'Mouth open',joints:{}},
  {name:'Cheek to cheek',joints:{'Cat neck':[0,0,-3],'Cat head':[2,0,-9],'Cat ear L':[-20,45,35],'Dog neck':[0,0,3],'Dog head':[4,0,12],...shut}},
  {name:'Look apart',joints:{'Cat neck':[0,-8,0],'Cat head':[0,-24,0],'Dog neck':[0,8,0],'Dog head':[0,26,0],...shut}},
  {name:'Bow',joints:{Hips:[14,0,0],Spine:[20,0,0],Chest:[14,0,0],'Cat hip':[-14,0,0],'Dog hip':[-14,0,0],'Cat head':[-14,0,0],'Dog head':[-16,0,0],'Cat shoulder':[-42,0,0],'Dog shoulder':[-42,0,0],...shut}},
  {name:'Lean and twist',joints:{Hips:[0,0,-4],Spine:[0,16,10],Chest:[0,16,10],'Cat hip':[0,0,4],'Dog hip':[0,0,4],'Cat shoulder':[0,0,-20],'Dog shoulder':[0,0,-14],...shut}},...[legsOut(J),kneesOut(J)].map(p=>held(p,HANDS))]})));
if(process.argv[1]?.endsWith('merge-medium-dog.mjs')) save(process.argv[2]||new URL('../../examples/medium-dalmatian.json',import.meta.url).pathname,recipe());
