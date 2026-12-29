import fs from 'fs';
const G='/home/claude/3d-editor/experiments/getting-up/', J=f=>JSON.parse(fs.readFileSync(G+f));
const {createSim}=await import('./sim/sim.js'); const load=(await import('./shared/mujoco.js')).default;
const mj=await load({wasmBinary:new Uint8Array(fs.readFileSync(G+'../shared/mujoco.wasm'))});
const [,,mode,n0,secs,out]=process.argv; let seed=1; const rand=()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const s=await createSim({mj,xml:fs.readFileSync(G+'body-round-a.xml','utf8'),brains:J('copies-calmer.json').slice(-1),way:'two',first:J('copies-bow.json').at(-1),ease:.88,two:J('two-feet.json'),knee:J('knee.json'),rand});
const rows=[], end=Date.now()+secs*1000; let h=+n0;
for(;Date.now()<end;h++){ seed=5000+h*77; const pw=mode==='mix'?.8+.35*rand():1, fl=mode==='mix'?.6+.7*rand():1; Object.assign(s.S,{power:pw,floor:fl,again:false,sore:false}); s.drop();
 for(let i=0;i<1100;i++){ s.step(); if(s.S.state!=='try'||s.S.t<.1||s.S.part!==2) continue;      // now in the movement: wait for its end
  let last; for(;i<1100&&s.S.part===2;i++){ last=null; const V=s.V,d=s.dbg(); last=[pw,fl,...V.q,...V.v,...d.soft[0],...d.soft[1],...d.order[0],...d.order[1],...d.hist[0].flatMap(f=>[...f]),...d.hist[1].flatMap(f=>[...f]),...d.T.flatMap(t=>[t.hz,t.amp,t.lift,t.ph]),d.clock]; s.step(); }
  if(s.S.part===3) rows.push(last); break; } }
const f=new Float64Array(rows.length*rows[0].length); rows.forEach((r,i)=>f.set(r,i*r.length)); fs.writeFileSync(out,Buffer.from(f.buffer)); console.log(mode,'heaps',h-n0,'arrivals',rows.length,'numbers each',rows[0].length); process.exit(0);
