import fs from 'fs';
const G='/home/claude/3d-editor/experiments/getting-up/', J=f=>JSON.parse(fs.readFileSync(G+f));
const {createSim}=await import(G+'sim.js'); const load=(await import(G+'../shared/mujoco.js')).default;
const mj=await load({wasmBinary:new Uint8Array(fs.readFileSync(G+'../shared/mujoco.wasm'))}); const [,,N,ages,strolls='0',opt='{}']=process.argv;
let seed=1; const rand=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const s=await createSim({mj,xml:fs.readFileSync(G+'body-round-a.xml','utf8'),brains:J('copies-calmer.json').slice(-1),way:'two',first:J('copies-bow.json').at(-1),ease:.88,two:J('two-feet.json'),knee:J('knee.json'),steady:J('steady.json'),rand});
const M=s.M,pads=['BL','BR'].map(n=>{ const g=[]; for(let i=1;i<M.ngeom;i++){ const nm=M.body(M.geom_bodyid[i]).name; if(nm[0]===n[0]&&nm.endsWith(n[1])&&/foot|toe/.test(nm)&&M.geom_type[i]===2&&Math.abs(M.geom_size[3*i]-.035)<1e-6) g.push(i); } return g; }), waist=s.bodies.waist;
for(const age of ages.split(',').map(Number)) for(const sp of strolls.split(',').map(Number)){ let up=0,never=0,end=0,steps=0,hops=0,secs=0,down=0,flat=0,walked=0,wOK=0,dist=0,back=0,ahead=[0,0],land=[0,0];
 for(let h=0;h<+N;h++){ seed=300000+h*77; Object.assign(s.S,{age,power:1,floor:1,again:false,idle:false,stroll:sp,turn:0,...JSON.parse(opt)}); s.drop(); let u=-1,fell=false,air=[0,0],last=-1,at=-99,w=-1,x0,y0,wf=false;
  for(let i=0;i<1700;i++){ s.step(); if(s.S.state==='drop') continue; if(s.S.up&&u<0) u=i; if(s.S.fell) fell=true; const count=sp?s.S.walking:s.S.part===3; if(sp&&w>=0&&!s.S.walking) { wf=true; break; }
   if(s.S.walking&&w<0){ w=i; x0=s.D.qpos[0]; y0=s.D.qpos[1]; }
   if(count){ secs+=.02; const X=s.D.geom_xpos, R=s.D.xmat, y=Math.atan2(R[9*waist+3],R[9*waist]); for(const k of [0,1]){ const zs=pads[k].map(g=>X[3*g+2]-.035), z=Math.min(...zs); if(z<.004){ down++; flat+=zs.every(v=>v<.004); } if(z>.015) air[k]++; else if(z<.008){ if(air[k]>=2){ steps++; const c=(j,a)=>pads[j].reduce((t,g)=>t+X[3*g+a]/pads[j].length,0); ahead[k]+=Math.cos(y)*(c(k,0)-c(1-k,0))+Math.sin(y)*(c(k,1)-c(1-k,1)); land[k]++; if(last===k&&i-at<60) hops++; last=k; at=i; } air[k]=0; } } }
   if(sp?w>=0&&i-w>=500:u>=0&&i-u>=1000) break; }
  up+=u>=0; never+=u>=0&&!fell; end+=s.S.up; if(w>=0){ walked++; if(!wf){ wOK++; dist+=Math.hypot(s.D.qpos[0]-x0,s.D.qpos[1]-y0); } } }
 console.log(s.brains[age].name.padEnd(12),sp?`walk ${sp}: began ${walked}, still walking at 10 s ${wOK}, ${(10*dist/wOK).toFixed(0)} cm/s, lands ahead L ${(100*ahead[0]/land[0]).toFixed(0)} R ${(100*ahead[1]/land[1]).toFixed(0)} cm`:`stand: up ${up}, never fell ${never}, standing after 20 s ${end}`,`of ${N} | per 10 s: steps ${(10*steps/secs).toFixed(1)} hops ${(10*hops/secs).toFixed(2)} | loaded paw flat ${(100*flat/down).toFixed(0)}%`); }
process.exit(0);
