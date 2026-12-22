// Tree frog: gives it a skeleton, and says which joints each shape follows.
//   node tools/examples/frog-rig.mjs in.json out.json
// Its arms hang by its hips, so each limb has its own chain and only near neighbours share.
import fs from 'fs'; import {save} from '../kit.mjs';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), body=R.parts.find(p=>p.name==='Body'), S={mirror:true}, J=(name,at,parent,o={})=>({name,at,...(parent?{parent}:{}),...o});
R.joints=[J('Hips',[0,.95,-.01]),J('Spine',[0,1.08,0],'Hips',{bend:.16}),J('Chest',[0,1.23,0],'Spine',{bend:.16}),J('Neck',[0,1.42,-.012],'Chest',{bend:.1}),J('Head',[0,1.52,0],'Neck',{bend:.08}),J('Head top',[0,1.7,.02],'Head'),
  J('Shoulder',[.145,1.345,-.018],'Chest',{...S,bend:.08}),J('Elbow',[.213,1.085,-.024],'Shoulder',{...S,bend:.08}),J('Wrist',[.243,.835,.011],'Elbow',{...S,bend:.05}),J('Fingers',[.225,.65,.02],'Wrist',S),
  J('Hip',[.084,.89,-.014],'Hips',{...S,bend:.12}),J('Knee',[.081,.5,.008],'Hip',{...S,bend:.09}),J('Ankle',[.055,.075,-.036],'Knee',{...S,bend:.06}),J('Toes',[.19,.017,.15],'Ankle',S)];
const TORSO=['Hips','Spine','Chest','Neck','Head'], ARM=['Shoulder','Elbow','Wrist'], LEG=['Hip','Knee','Ankle'], mid=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from.map((v,i)=>(v+s.to[i])/2));
for(const s of body.shapes) if(!s.cut){ const [x,y]=mid(s); s.joint=y>1.4?(s.type==='tube'||s.type==='capsule'?TORSO:'Head'):x>.18&&y>.6?ARM:s.mirror&&y<.6?LEG:TORSO; }
body.reach=.03; for(const p of R.parts) if(p!==body) p.joint='Head';
const {format,version,...rest}=R; save(OUT,rest);
