// Dalmatian, step 4: gives him a skeleton, and says which joints each shape follows.
//   node tools/examples/dalmatian-rig.mjs in.json out.json [closed.json]
// With the closed-mouth recipe as well, adds a shape that makes the shut mouth match it.
// Works with or without the open mouth. A joint turns the bone that starts at it. Shapes that meet
// at a seam (neck, wrist, shin) use the same chain in both parts, so the seam bends as one.
import fs from 'fs'; import {save} from '../kit.mjs';
const [,,IN,OUT,CLOSED]=process.argv, R=JSON.parse(fs.readFileSync(IN)), part=n=>R.parts.find(p=>p.name===n), open=!!part('Tongue');
const J=(name,at,parent,o={})=>({name,at,...(parent?{parent}:{}),...o}), S={mirror:true};
R.joints=[J('Hips',[0,.78,.0]),J('Spine',[0,.93,.015],'Hips',{bend:.2}),J('Chest',[0,1.12,.015],'Spine',{bend:.2}),J('Neck',[0,1.33,0],'Chest',{bend:.13}),J('Head',[0,1.5,.005],'Neck',{bend:.1}),J('Head top',[0,1.77,.05],'Head'),
  ...(open?[J('Jaw',[0,1.525,.085],'Head',{bend:.06}),J('Jaw tip',[0,1.4,.262],'Jaw')]:[]),
  J('Ear',[.112,1.752,.055],'Head',S),J('Ear tip',[.2,1.53,.03],'Ear',S),
  J('Shoulder',[.165,1.25,-.008],'Chest',{...S,bend:.1}),J('Elbow',[.375,1.239,-.02],'Shoulder',{...S,bend:.09}),J('Wrist',[.585,1.234,-.0145],'Elbow',{...S,bend:.07}),J('Fingers',[.76,1.225,-.012],'Wrist',S),
  J('Hip',[.095,.72,.004],'Hips',{...S,bend:.12}),J('Knee',[.128,.46,.018],'Hip',{...S,bend:.12}),J('Hock',[.121,.215,-.072],'Knee',{...S,bend:.08}),J('Toes',[.16,.035,.11],'Hock',S),
  J('Tail 1',[0,.744,-.1],'Hips'),J('Tail 2',[0,.62,-.24],'Tail 1',{bend:.12}),J('Tail 3',[0,.586,-.385],'Tail 2',{bend:.1}),J('Tail tip',[0,.636,-.51],'Tail 3')];
const TORSO=['Hips','Spine','Chest','Neck','Head'], ARM=['Shoulder','Elbow','Wrist'], LEG=['Hip','Knee','Hock'];
const mid=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from.map((v,i)=>(v+s.to[i])/2)), each=(n,f)=>{ for(const s of part(n)?.shapes||[]) if(!s.cut) s.joint=f(mid(s),s); };
each('Body',([x,y])=>x<.03?TORSO:y>1.1?ARM:LEG); part('Body').reach=.06;
each('Hands',()=>ARM); each('Feet',([,y],s)=>s.size?.[1]===.042?LEG:'Hock');
each('Hand pads',()=>'Wrist'); each('Foot pads',()=>'Hock'); each('Claws',([,y])=>y>.5?'Wrist':'Hock');
const neck=s=>s.type==='ellipsoid'&&s.at[0]===0&&s.at[1]<1.53&&s.at[2]<.03;
each('Head',([x,y,z],s)=>neck(s)?['Neck','Head']:open&&jaw(s)?['Head','Jaw']:'Head'); part('Head').reach=.035;
function jaw(s){ return s.type==='tube'&&s.points[0][1]<1.4||s.type==='capsule'&&s.from[1]===1.392; }
each('Ears',()=>'Ear'); each('Tail',()=>['Tail 1','Tail 2','Tail 3']);
for(const n of ['Nose','Eyes','Eyebrows','Glasses','Upper teeth']) if(part(n)) part(n).joint='Head'; for(const n of ['Tongue','Lower teeth']) if(part(n)) part(n).joint='Jaw';
if(open&&CLOSED){ const closed=JSON.parse(fs.readFileSync(CLOSED)).parts, head=closed.find(p=>p.name==='Head'), neckOf=closed.find(p=>p.name==='Body').shapes.filter(s=>s.type==='ellipsoid'&&s.at[0]===0&&s.at[1]>1.2);
    // The neck part of the target sits further back, so spare skin tucks in under the Body's neck. The Body's
  // neck has a hollow for the open throat, which fills up again.
  const to=head.shapes.map(s=>s.type==='ellipsoid'&&neck(s)?{...s,at:[0,s.at[1],+(s.at[2]-.024).toFixed(4)],size:[+(s.size[0]-.006).toFixed(4),s.size[1],+(s.size[2]-.008).toFixed(4)]}:s);
  R.shapes=[{name:'Mouth shut',joint:'Jaw',turn:[-31,0,0],parts:{Head:{match:to,blend:head.blend,limit:.03,outside:.1,soft:.06,tuck:.004,within:[{type:'ellipsoid',at:[0,1.41,.16],size:[.17,.14,.2]}]},
    Body:{match:neckOf,blend:closed.find(p=>p.name==='Body').blend,along:[0,-.15,1],soft:.02,within:[{type:'ellipsoid',at:[0,1.46,.05],size:[.11,.13,.12]}]}}}]; }
const {format,version,...rest}=R; save(OUT,rest);
