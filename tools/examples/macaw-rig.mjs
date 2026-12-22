// Macaws: gives v1 or v2 a skeleton, and says which joints each shape and feather follows.
//   node tools/examples/macaw-rig.mjs in.json out.json
// Feathers follow the wing bones, so nothing stays behind on the hips when a wing lifts.
import fs from 'fs'; import {save} from '../kit.mjs';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), part=n=>R.parts.find(p=>p.name===n), v2=!!part('Upper beak'), S={mirror:true};
const J=(name,at,parent,o={})=>({name,at,...(parent?{parent}:{}),...o});
R.joints=v2?[J('Hips',[0,.82,.01]),J('Spine',[0,1,.03],'Hips',{bend:.2}),J('Chest',[0,1.16,.03],'Spine',{bend:.18}),J('Neck',[0,1.37,.02],'Chest',{bend:.1}),J('Head',[0,1.48,.02],'Neck',{bend:.08}),J('Head top',[0,1.77,.03],'Head'),
  J('Jaw',[0,1.535,.09],'Head'),J('Jaw tip',[0,1.5,.19],'Jaw'),
  J('Shoulder',[.165,1.325,-.015],'Chest',{...S,bend:.1}),J('Elbow',[.249,1.1,-.045],'Shoulder',{...S,bend:.1}),J('Wrist',[.377,.913,.008],'Elbow',{...S,bend:.08}),J('Wing tip',[.472,.815,.03],'Wrist',S),
  J('Hip',[.112,.75,.02],'Hips',{...S,bend:.14}),J('Knee',[.112,.5,.035],'Hip',{...S,bend:.1}),J('Heel',[.103,.355,-.033],'Knee',{...S,bend:.07}),J('Ankle',[.141,.085,.018],'Heel',{...S,bend:.06}),J('Toes',[.16,.035,.16],'Ankle',S),
  J('Tail',[0,.85,-.085],'Hips'),J('Tail tip',[0,.3,-.36],'Tail')]
 :[J('Hips',[0,.9,0]),J('Spine',[0,1.05,0],'Hips',{bend:.2}),J('Chest',[0,1.22,0],'Spine',{bend:.18}),J('Neck',[0,1.43,.005],'Chest',{bend:.1}),J('Head',[0,1.56,.015],'Neck',{bend:.1}),J('Head top',[0,1.8,.02],'Head'),
  J('Jaw',[0,1.545,.07],'Head'),J('Jaw tip',[0,1.525,.155],'Jaw'),
  J('Shoulder',[.17,1.42,-.008],'Chest',{...S,bend:.1}),J('Elbow',[.285,1.18,-.03],'Shoulder',{...S,bend:.1}),J('Wrist',[.395,.99,-.01],'Elbow',{...S,bend:.08}),J('Wing tip',[.465,.875,.005],'Wrist',S),
  J('Hip',[.112,.87,.002],'Hips',{...S,bend:.14}),J('Knee',[.12,.56,.02],'Hip',{...S,bend:.1}),J('Ankle',[.12,.07,0],'Knee',{...S,bend:.06}),J('Toes',[.125,.025,.15],'Ankle',S),
  J('Tail',[0,.93,-.12],'Hips'),J('Tail tip',[0,.25,-.55],'Tail')];
const TORSO=['Hips','Spine','Chest','Neck','Head'], ARM=['Shoulder','Elbow','Wrist'], LEG=v2?['Hip','Knee','Heel','Ankle']:['Hip','Knee','Ankle'];
const mid=s=>s.at||(s.points?s.points[s.points.length>>1]:s.from.map((v,i)=>(v+s.to[i])/2)), each=(n,f)=>{ for(const s of part(n)?.shapes||[]) if(!s.cut) s.joint=f(mid(s),s); }, all=(names,j)=>{ for(const n of names) if(part(n)) part(n).joint=j; };
const thigh=v2?.79:.8;   // mirrored shapes below this are legs
each('Body',([x,y],s)=>s.type==='tube'||s.type==='capsule'&&s.mirror&&y>.9?ARM:s.mirror&&y<thigh?LEG:TORSO); part('Body').reach=.045;
each('Body tufts',([x,y])=>y>1.2?ARM:y>.6?['Hips','Hip']:LEG); each('Chest tufts',()=>TORSO);
for(const n of ['Legs','Claws']) each(n,([x,y,z])=>v2&&y<.1?'Ankle':LEG);
all(['Face','Eyes','Eyelashes','Hair','Head plumage','Upper beak','Chin feathers'],'Head'); all(['Lower beak','Tongue'],'Jaw');
if(!v2) each('Beak',(p,s)=>s.type==='ellipsoid'&&s.at[1]<1.55?'Jaw':'Head');
for(const p of R.parts) for(const f of p.feathers||[]){ const r=f.row||f, a=r.from||r.path[0]; r.joint=Math.abs(a[0])>.15?ARM:'Tail'; }
const {format,version,...rest}=R; save(OUT,rest);
