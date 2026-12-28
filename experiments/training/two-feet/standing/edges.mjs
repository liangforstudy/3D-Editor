// How he stands on two feet by brain and physics alone (idle off): how many of the 4 balls under each loaded paw touch the floor, and which.
// Run: node edges.mjs
import fs from 'fs'; import {fileURLToPath} from 'url';
const at=p=>fileURLToPath(new URL(p,import.meta.url)), G=at('../../../getting-up/'), S=at('../../../shared/');
const load=(await import(S+'mujoco.js')).default; const mj=await load({wasmBinary:fs.readFileSync(S+'mujoco.wasm')});
const {createSim}=await import(G+'sim.js'); const J=n=>JSON.parse(fs.readFileSync(G+n));
function rng(s){ return ()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const W={two:{copies:'copies-two-feet.json',two:1,power:1},knee:{copies:'copies-calmer.json',best:1,first:'copies-bow.json',ease:.88,two:1,knee:1,power:1}};
async function make(k,seed=1){ const w=W[k]; let b=J(w.copies); if(w.best) b=b.slice(-1); const s=await createSim({mj,xml:fs.readFileSync(G+'body-round-a.xml','utf8'),brains:b,way:w.way||'two',first:w.first&&J(w.first).at(-1),ease:w.ease,two:w.two&&J('two-feet.json'),knee:w.knee&&J('knee.json'),rand:rng(seed)}); s.S.power=w.power; return s; }
for(const k of ['two','knee']){ const s=await make(k,3); s.S.again=false; s.S.idle=false; const n=[0,0,0,0,0], tilt=[], why={side:0,toes:0,heel:0,diag:0}; let N=0; const gb=Array.from(s.M.geom_bodyid), gs=Array.from(s.M.geom_size), gt=Array.from(s.M.geom_type);
 const paw=l=>{ const own=[s.bodies[l[0]+'foot'+l[1]],s.bodies[l[0]+'toe'+l[1]]]; const g=[]; gb.forEach((b,i)=>{ if(own.includes(b)&&gt[i]===2&&Math.abs(gs[3*i]-.035)<1e-6) g.push(i); }); return g; }, P=['BL','BR'].map(paw);
 for(let r=0;r<25;r++){ s.drop(); let i=0; while(!s.S.up&&i++<1500) s.step(); if(!s.S.up) continue; for(let j=0;j<400&&s.S.up;j++){ s.step(); if(j<50) continue; const z=Array.from(s.D.geom_xpos), sd=s.V.s; for(const w of [0,1]){ const load=sd[2*w]+sd[2*w+1]; if(load<60) continue; N++; const h=P[w].map(g=>z[3*g+2]-.035), on=h.map(v=>v<.004), c=on.filter(Boolean).length; n[c]++; const sh=s.flatShape(w?'BR':'BL'); if(c===2){ const [a,b]=on.map((v,i)=>v?i:-1).filter(i=>i>=0); if(Math.sign(sh[a][1])===Math.sign(sh[b][1])) why.side++; else if(sh[a][0]>0&&sh[b][0]>0) why.toes++; else if(sh[a][0]<0&&sh[b][0]<0) why.heel++; else why.diag++; }
  const L=sh.map((p,i)=>[p[1],h[i]]), m=L.reduce((t,p)=>t+p[1],0)/4, sl=L.reduce((t,p)=>t+p[0]*(p[1]-m),0)/L.reduce((t,p)=>t+p[0]**2,0); tilt.push(Math.abs(Math.atan(sl))*57.3); } } }
 tilt.sort((a,b)=>a-b); console.log(k,'loaded paw moments',N,'balls touching 0-4:',n.map(v=>(100*v/N).toFixed(0)+'%').join(' '),'two balls:',JSON.stringify(why),'sideways tilt median',tilt[N>>1].toFixed(0),'90%',tilt[Math.floor(N*.9)].toFixed(0)); }
