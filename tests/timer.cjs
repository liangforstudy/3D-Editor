// Times every test, and lets a file run only some of its groups: node tests/run.cjs sculpt model
// Each test prints how long it took. At the end: time per group, the 3 slowest tests and the total.
const want=process.argv.slice(2), t0=Date.now(), s=ms=>(ms/1000).toFixed(1)+'s', did=[], groups=new Set(); let group=null, now=null;
// One line under every ok: `if(!T.begin(name)) return;` before the test, `T.end()` in what it prints after.
exports.group=g=>{ group=g; groups.add(g); };
exports.begin=name=>{ if(!group) throw new Error('test in no group: '+name); if(want.length&&!want.includes(group)) return false; now={name,group,at:Date.now()}; return true; };
exports.end=()=>{ now.ms=Date.now()-now.at; did.push(now); now=null; return s(did.at(-1).ms); };
exports.name=n=>{ now.name=n; }; exports.stop=()=>{ now=null; };
process.on('exit',()=>{ if(now) console.log(`FAILED in "${now.name}" after ${s(Date.now()-now.at)}`); const per={}; for(const d of did) per[d.group]=(per[d.group]||0)+d.ms;
  const missing=want.filter(g=>!groups.has(g)); if(missing.length&&!process.exitCode){ console.error('No such group here: '+missing.join(', ')); process.exitCode=1; }
  console.log('Time per group: '+(Object.entries(per).map(([g,ms])=>g+' '+s(ms)).join(', ')||'none')); console.log('Slowest: '+[...did].sort((a,b)=>b.ms-a.ms).slice(0,3).map(d=>s(d.ms)+' '+d.name).join('; ')); console.log(`${did.length} passed, ${(now||process.exitCode)?'1 FAILED':'0 failed'}, total ${s(Date.now()-t0)}`); });
