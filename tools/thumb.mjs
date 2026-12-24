// Takes an example's picture for the Examples menu, in the real app, from its saved camera.
//   node tools/thumb.mjs dolphin [out.jpg]
// The snow leopard's is a first guess: change it freely.
// The dolphin's camera is the angle and place in the frame the user chose (2026-12-23). Don't change it unless asked.
// theta, phi, radius, target: the app's own camera. fov: narrower than the app's 45, as the picture is a crop. shift: moves the frame down, as a share of its height.
import {open,ROOT} from './lib.mjs'; import path from 'path';
const CAMS={dolphin:{theta:.59483,phi:1.27748,radius:5.26001,target:[-.02585,.24792,.01749],fov:22.4887,shift:.12871},
  'snow-leopard':{theta:.8,phi:1.33,radius:5.2,target:[0,.02,-.02],fov:23.5,shift:0}};
const [,,name,out]=process.argv, cam=CAMS[name==='snow-leopard-arms'?'snow-leopard':name]; if(!cam) throw Error('No saved camera for '+name+'. Saved: '+Object.keys(CAMS).join(', '));
const W=320, a=await open({width:W,height:W}), p=a.page;
try{ await p.goto(a.url); await p.waitForFunction(()=>window.__app); await p.evaluate(()=>__app.O.clear());
  await p.setInputFiles('#fMaths',path.join(ROOT,'examples',name+'.json')); await p.waitForFunction(()=>__app.O.list.length>1&&!__app.Play.on,null,{timeout:200000});
  await p.addStyleTag({content:'body>*:not(canvas):not(:has(canvas)){display:none!important}'});
  await p.evaluate(({c,W})=>{ const A=__app; A.sph.set(c.radius,c.phi,c.theta); A.target.set(...c.target); A.camera.fov=c.fov; A.camera.setViewOffset(W,W,0,c.shift*W,W,W); A.placeCam(); },{c:cam,W});
  await p.waitForTimeout(3000); await p.screenshot({path:out||path.join(ROOT,'examples',name+'.jpg'),type:'jpeg',quality:90}); }
finally{ await a.close(); }
