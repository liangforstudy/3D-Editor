// Takes an example's picture for the Examples menu, in the real app, from its saved camera.
//   node tools/thumb.mjs dolphin [out.jpg] [size]
// size: picture width in pixels (default 320). The README's pictures are 720, with front as the last word, except the dolphin's: node tools/thumb.mjs dolphin-v3 docs/images/dolphin.jpg 720
// The snow leopard's is a first guess: change it freely.
// The dolphin's camera is the angle and place in the frame the user chose (2026-12-23). Don't change it unless asked.
// theta, phi, radius, target: the app's own camera. fov: narrower than the app's 45, as the picture is a crop. shift: moves the frame down, as a share of its height.
// centre: aims at the middle of the posed model instead of target (needs a rigged example).
// pose: one of the example's saved poses, set before the picture (joints hidden).
// even: lights every object alike. In Sculpt the app dims the ones that aren't selected, which shows up where hands meet arms.
import {open,ROOT} from './lib.mjs'; import path from 'path';
const CAMS={dolphin:{theta:.59483,phi:1.27748,radius:5.26001,target:[-.02585,.24792,.01749],fov:22.4887,shift:.12871},'chonk-cat':{theta:.55,phi:1.36,radius:5.26,target:[.12,0,0],fov:26,shift:0},
  'thin-cat-open':{lit:true,theta:.6,phi:1.42,radius:4.45,target:[0,.03,.05],fov:26,shift:0},
  'thin-cat':{lit:true,theta:.6,phi:1.42,radius:4.45,target:[0,.03,.05],fov:26,shift:0},
  'medium-sized-cat':{theta:.55,phi:1.36,radius:5.2,target:[-.02,0,0],fov:23.5,shift:0,even:true},
  'snow-leopard':{theta:.8,phi:1.33,radius:5.2,target:[0,.02,-.02],fov:23.5,shift:0,even:true}};
CAMS.frog={lit:true,theta:.45,phi:1.4,radius:5.2,target:[0,0,0],fov:24,shift:0}; CAMS['macaw-v2']={lit:true,theta:.45,phi:1.4,radius:5.2,target:[0,0,0],fov:24,shift:0}; CAMS.dalmatian={lit:true,theta:.6,phi:1.38,radius:5.2,target:[0,0,0],fov:24,shift:0}; CAMS['dalmatian-dog']={lit:true,pose:'Real dog',centre:true,theta:1.0,phi:1.3,radius:2.6,target:[0,0,0],fov:21,shift:0};
CAMS['frog-dancer']={file:'frog.json',lit:true,pose:'Dancer',centre:true,theta:.62,phi:1.42,radius:5.2,target:[0,0,0],fov:25.5,shift:0};
CAMS['dalmatian-face']={lit:true,pose:'Happy',theta:.42,phi:1.46,radius:3,target:[0,.74,.08],fov:16.5,shift:0};
CAMS['dalmatian-explorer']={lit:true,pose:'Standing',theta:.5,phi:1.4,radius:4.2,target:[0,.36,.02],fov:21,shift:0};
CAMS['medium-sized-cat-open']=CAMS['medium-sized-cat-open-bald']={lit:true,pose:'Hissing',theta:.5,phi:1.44,radius:3,target:[0,.56,.12],fov:20,shift:0};
CAMS.deer={lit:true,pose:'Standing',centre:true,theta:.72,phi:1.36,radius:5.2,target:[0,0,0],fov:22.5,shift:0}; CAMS['deer-bald']=CAMS.deer;
CAMS['dolphin-v2']=CAMS['dolphin-v3']=CAMS.dolphin; CAMS['cat-dalmatian']={lit:true,pose:'Sit, knees out',centre:true,theta:.12,phi:1.36,radius:4.3,target:[0,0,0],fov:21,shift:0};
CAMS['medium-dalmatian']={lit:true,pose:'Standing',centre:true,theta:.42,phi:1.4,radius:5.2,target:[0,0,0],fov:23,shift:0};
CAMS['dalmatian-opus-4.8']=CAMS.dalmatian;
CAMS['soda-cup']=CAMS['coffee-cup']={lit:true,theta:.12,phi:1.3,radius:5.2,target:[.03,0,0],fov:23,shift:0};
CAMS['reverse-catdog']={lit:true,pose:'All fours',centre:true,theta:.35,phi:1.4,radius:4.9,target:[0,0,0],fov:23,shift:0};
CAMS.catdog={lit:true,pose:'On two hands',centre:true,theta:.35,phi:1.4,radius:4.9,target:[0,0,0],fov:25,shift:0};
CAMS['snow-leopard-arms']=CAMS['snow-leopard']; CAMS['medium-sized-cat-bald']=CAMS['medium-sized-cat']; CAMS['thin-cat-open-bald']=CAMS['thin-cat-open'];
// All three from the same place, to compare them.
for(const v of [1,2,3]) CAMS['cat-centaur-v'+v]={lit:true,pose:'Standing',theta:.62,phi:1.4,radius:5.2,target:[0,0,0],fov:23.5,shift:0};
// Front page pictures ("front" as the last word): everyone at the dolphin's scale, standing on the same line, so their sizes can be compared (the user, 2026-12-26).
// big: how much larger than his model he really is. The app builds everyone about 2 units tall, which made the snow leopard look too small; 1.15 is Claude's guess.
//   node tools/thumb.mjs dalmatian-dog docs/images/dalmatian-dog.jpg 720 front
const BIG={'snow-leopard-arms':1.15}, UP={'snow-leopard-arms':.4};   // UP: his front paws are nearer the camera, so he sits a little higher in the frame
const [,,name,out,size,front]=process.argv, cam=CAMS[name]&&{...CAMS[name]}; if(!cam) throw Error('No saved camera for '+name+'. Saved: '+Object.keys(CAMS).join(', '));
if(front){ const k=BIG[name]||1; Object.assign(cam,{centre:true,stand:true,radius:5.26,fov:2*Math.atan(Math.tan(22.4887*Math.PI/360)/k)*180/Math.PI,shift:0,tall:2.09/k,up:UP[name]}); }
const W=+size||320, a=await open({width:W,height:W}), p=a.page;
try{ await p.goto(a.url); await p.waitForFunction(()=>window.__app); await p.evaluate(()=>{ __app.Lively.on=__app.Swing.on=false; __app.O.clear(); });
  await p.setInputFiles(name.endsWith('-cup')?'#fImport':'#fMaths',path.join(ROOT,'examples',cam.file||name+(name.endsWith('-cup')?'.glb':'.json'))); await p.waitForFunction(()=>__app.O.list.length>1&&!__app.Play.on,null,{timeout:200000});
  if(cam.even){ await p.evaluate(()=>__app.setMode('rig')); await p.locator('button',{hasText:/^Pose$/}).first().click(); await p.locator('button',{hasText:/Hide joints/}).first().click(); }
  if(cam.pose) await p.evaluate(n=>{ __app.setMode('rig'); __app.R.setTool('pose'); __app.O.usePose(n); __app.R.st.hide=true; },cam.pose);
  if(front&&!cam.pose) await p.evaluate(()=>{ __app.setMode('rig'); __app.R.setTool('pose'); __app.R.st.hide=true; });
  if(front) await p.waitForTimeout(1500);   // sliders and joints settle before he is measured
  await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){display:none!important}'});
  await p.evaluate(({c,W})=>{ const A=__app; A.sph.set(c.radius,c.phi,c.theta); A.target.set(...c.target); if(c.centre){ const R=A.R,v=new A.E.THREE.Vector3(),lo=[9,9,9],hi=[-9,-9,-9]; R.skin.root.updateMatrixWorld(true); R.skin.skeleton.update(); for(const {mesh} of R.skin.parts){ const g=mesh.geometry.attributes.position; for(let i=0;i<g.count;i+=7){ mesh.getVertexPosition(i,v); v.toArray().forEach((x,k)=>{ lo[k]=Math.min(lo[k],x); hi[k]=Math.max(hi[k],x); }); } } A.target.set(...lo.map((x,k)=>(x+hi[k])/2)); if(c.stand) A.target.y=lo[1]+c.tall*(c.up||.43); } A.camera.fov=c.fov; A.camera.setViewOffset(W,W,0,c.shift*W,W,W); A.placeCam(); },{c:cam,W});
  if(cam.lit) await p.evaluate(()=>__app.O.group.children.forEach(m=>m.material?.color.setHex(0xffffff)));   // every part at full brightness, not just the selected one
  await p.waitForTimeout(3000); await p.screenshot({path:out||path.join(ROOT,'examples',name+'.jpg'),type:'jpeg',quality:90}); }
finally{ await a.close(); }
