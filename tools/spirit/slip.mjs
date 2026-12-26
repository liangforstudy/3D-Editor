// Do planted paws slide? Prints the furthest a planted paw moves over the ground in one frame: node tools/spirit/slip.mjs
import fs from 'fs'; import http from 'http'; import {createRequire} from 'module'; const {chromium}=createRequire(import.meta.url)('playwright');
const html=fs.readFileSync('out/spirit/index.html'), srv=http.createServer((q,r)=>{ r.writeHead(200,{'content-type':'text/html'}); r.end(html); }).listen(0);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}), p=await b.newPage({viewport:{width:320,height:450}}); p.on('pageerror',e=>console.log('ERR',e.message));
await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:'node_modules/three/'+r.request().url().split('three@0.170.0/')[1],contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}}));
await p.addInitScript(()=>{ window.__TEST={px:1}; }); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(()=>window.__fx);
for(const move of ['run','run6']) for(const speed of [100,40]) console.log(move,speed+'%',await p.evaluate(([move,speed])=>{ const f=__fx, dt=1/60; f.V[f.S.look].speed=speed; f.S.view='all'; f.S.move=move; f.api.move(); for(let i=0;i<90;i++) f.step(dt); let worst=0, low=9; const was=f.limbs.map(l=>({z:l.x.z,on:l.step}));
  for(let i=0;i<60;i++){ f.step(dt); f.limbs.forEach((l,k)=>{ if((k>1||move==='run6')&&l.step&&was[k].on) worst=Math.max(worst,Math.abs(l.x.z-was[k].z+f.pace*dt*speed/100)); was[k]={z:l.x.z,on:l.step}; }); } return 'slides '+worst.toFixed(4); },[move,speed]));
await b.close(); srv.close();
