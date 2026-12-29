// node measure.mjs mode(two|knee) heaps seed [catcher.json] [handover-out]
import fs from 'fs';
const G='/home/claude/work/page/getting-up/', S='/home/claude/work/page/shared/';
const [,,mode,NH,seed,cat,dump]=process.argv;
const load=(await import(S+'mujoco.js')).default; const mj=await load({wasmBinary:fs.readFileSync(S+'mujoco.wasm')});
const {createSim}=await import(process.env.SIM||G+'sim.js'); const J=n=>JSON.parse(fs.readFileSync(G+n));
function rng(s){ return ()=>{ s|=0; s=s+0x6D2B79F5|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const two=J(process.env.TWO||'two-feet.json'); if(cat&&cat!=='-') two.catcher=JSON.parse(fs.readFileSync(cat)).catcher, two.older=JSON.parse(fs.readFileSync(cat)).older;
const k=mode==='knee'; let b=J(k?'copies-calmer.json':'copies-two-feet.json'); b=b.slice(-1);
const s=await createSim({mj,xml:fs.readFileSync(process.env.XML||G+'body-round-a.xml','utf8'),brains:b,way:'two',first:k?J('copies-bow.json').at(-1):undefined,ease:k?.88:undefined,two,knee:k&&J('knee.json'),rand:rng(+seed)});
s.S.power=1; s.S.again=false; s.S.idle=false;
const gb=Array.from(s.M.geom_bodyid), gs=Array.from(s.M.geom_size), gt=Array.from(s.M.geom_type);
const P=['BL','BR'].map(l=>{ const own=[s.bodies[l[0]+'foot'+l[1]],s.bodies[l[0]+'toe'+l[1]]],g=[]; gb.forEach((b,i)=>{ if(own.includes(b)&&gt[i]===2&&Math.abs(gs[3*i]-.035)<1e-6) g.push(i); }); return g; });
const mk=()=>({n:[0,0,0,0,0],side:0,tilt:[]}), all=mk(), byG=[mk(),mk(),mk()]; let hs=0,hl=0,cT=-1,ups=0,at10=0,took=0,steps=0,hops=0,secs=0,falls=0; const H=[]; const LIM=k?1000:500, MAXUP=k?1500:1500;
for(let r=0;r<+NH;r++){ s.drop(); cT=-1; let i=0; while(s.S.state==='drop') s.step(); let up=-1,t=0,was=false; const air=[0,0],last=[null,null];
 for(;t<Math.max(LIM,up<0?MAXUP:Math.min(MAXUP+550,up+550));t++){ s.step(); const c=!!s.S.catching; if(dump&&c&&(k?s.mind.since===100:!was)){ const q=s.mind; H.push([...s.D.qpos,...s.D.qvel,...q.hist.flatMap(h=>h.flatMap(f=>[...f])),...q.order.flatMap(f=>[...f]),...q.soft.flatMap(f=>[...f]),q.reflex.g,+q.reflex.hold,q.reflex.V]); } if(c&&!was) cT=0; if(cT>=0&&++cT===500){ hl++; hs++; cT=-1; } if(was&&!c&&cT>=0){ hl++; cT=-1; } if(was&&!c&&up>=0) falls++; was=c; if(up<0&&s.S.up){ up=t; ups++; took+=t*.02; } if(t===LIM-1&&s.S.up) at10++;
  if(up<0||t-up<50||t-up>=400||!s.S.up) continue; const z=Array.from(s.D.geom_xpos), sd=s.V.s; secs+=.02;
  for(const w of [0,1]){ const h=P[w].map(g=>z[3*g+2]-.035), lo=Math.min(...h), x=P[w].reduce((a,g)=>a+z[3*g]/4,0), y=P[w].reduce((a,g)=>a+z[3*g+1]/4,0); if(lo>.015) air[w]++; else if(lo<.008){ if(air[w]>=2&&last[w]){ steps++; if(Math.hypot(x-last[w][0],y-last[w][1])<.12) hops++; } air[w]=0; last[w]=[x,y]; }
   if(sd[2*w]+sd[2*w+1]<60) continue; const on=h.map(v=>v<.004), n=on.filter(Boolean).length, sh=s.flatShape(w?'BR':'BL'), m=h.reduce((a,b)=>a+b)/4, sl=sh.reduce((a,p,i)=>a+p[1]*(h[i]-m),0)/sh.reduce((a,p)=>a+p[1]**2,0), ti=Math.abs(Math.atan(sl))*57.3; let sd2=0; if(n===2){ const [a,b]=on.map((v,i)=>v?i:-1).filter(i=>i>=0); sd2=+(Math.sign(sh[a][1])===Math.sign(sh[b][1])); }
   const g=s.S.g??0; for(const A of [all,byG[g<.05?0:g<.95?1:2]]){ A.n[n]++; A.side+=sd2; A.tilt.push(ti); } } } }
const show=(n,A)=>{ const N=A.tilt.length||1; A.tilt.sort((a,b)=>a-b); const p=v=>(100*v/N).toFixed(0)+'%'; console.log(n.padEnd(16),'N',String(N).padEnd(6),'flat',p(A.n[4]),'3',p(A.n[3]),'side',p(A.side),'other2',p(A.n[2]-A.side),'one',p(A.n[1]),'tilt',A.tilt[N>>1]?.toFixed(0),A.tilt[Math.floor(N*.9)]?.toFixed(0)); };
console.log(`== ${mode} ${cat||'-'} seed ${seed}: up ${ups}/${NH} in ${(took/ups).toFixed(1)} s, standing at ${LIM/50} s ${at10}, falls ${falls}, handovers held 10 s ${hs}/${hl}, per 10 s: steps ${(10*steps/secs).toFixed(1)} hops ${(10*hops/secs).toFixed(1)}`); show('all',all); ['brain alone','blend','formula alone'].forEach((n,i)=>show(n,byG[i]));
if(dump) fs.writeFileSync(dump,Buffer.from(new Float64Array(H.flat()).buffer)), console.log('handovers',H.length);
