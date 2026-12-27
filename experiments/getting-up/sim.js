// Two dogs joined at the waist, getting up out of a heap. Physics: MuJoCo. Both dogs use the same trained brain, each for his own two legs.
// They feel their joints, paws, what they lie on and the tug at the waist, and tell each other everything. Neither knows which way is up. Nothing lifts them.
export const DT=.02;
export const ROOM=250e6, CHUNK=1500;      // the recording may take 250 MB, so the whole page stays well under 512 MB; then the oldest goes first
// One recording for everything that happens on the page, whichever attempt it is. marks: where something changed.
export const TAPE={chunks:[],marks:[],from:0,n:0,bytes:0};
export const mark=(kind,label)=>TAPE.marks.push({i:TAPE.n,kind,label});
const where=(i,T=TAPE)=>{ i=clamp(i,T.from,T.n-1); let a=0, b=T.chunks.length-1; while(a<b){ const m=(a+b+1)>>1; if(T.chunks[m].from<=i) a=m; else b=m-1; } const c=T.chunks[a]; return [c,clamp(i-c.from,0,c.used-1)]; };
export const kept=(i,T)=>{ const [c,k]=where(i,T); return c.sim.past(c.d.subarray(c.W*k,c.W*k+c.W),(T?.id||'')+':'+i); };
export const keptTail=(i,back,w,T)=>{ const [c,k]=where(i,T), j=Math.max(0,k-back); return c.sim.tail(c.d.subarray(c.W*j,c.W*j+c.W),w); };
// the numbers of one kept pose, and how the tails stood a moment before (they whip)
export const keptRow=(i,T)=>{ const [c,k]=where(i,T); return {row:Array.from(c.d.subarray(c.W*k,c.W*k+c.W)),whip:[3,6,9].map(b=>[0,1].map(w=>Array.from(keptTail(i,b,w,T)))),sim:c.sim}; };
export const keptSim=(i,T)=>where(i,T)[0].sim;
// a stretch of the recording, copied out: one piece for each attempt it runs through
export const cut=(a,b,T=TAPE)=>{ const out=[]; for(const c of T.chunks){ const s=Math.max(a,c.from), e=Math.min(b,c.from+c.used-1); if(e<s) continue; const d=c.d.slice(c.W*(s-c.from),c.W*(e-c.from+1)), l=out[out.length-1]; if(l&&l.way===c.sim.way){ const j=new Float64Array(l.d.length+d.length); j.set(l.d); j.set(d,l.d.length); l.d=j; } else out.push({way:c.sim.way,W:c.W,d}); } return out; };
const VIEW=[[0,1,2,3,4,5,6,7,8,9],[10,11,16,17,18,19,12,13,14,15]], LAG=[0,2,5,12], FR=48, SIZE=[386,160,96,10], clamp=(x,a,b)=>x<a?a:x>b?b:x;
const UPK=[.25,.13,.35,.5,1.1,.5,.35,.5,1.1,.5], DNK=[.25,.13,.35,1.02,.17,.5,.35,1.02,.17,.5];      // how far an order can move each joint
function net(c){ const un=({s,d})=>{ const b=atob(d), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return Float32Array.from(new Int16Array(u.buffer),v=>v*s/32767); }, L=[0,1,2].map(l=>({w:un(c.layers[2*l]),b:un(c.layers[2*l+1]),y:new Float32Array(SIZE[l+1])}));
  return x=>{ L.forEach(({w,b,y},l)=>{ const n=x.length; for(let i=0,k=0;i<y.length;i++){ let s=b[i]; for(let j=0;j<n;j++) s+=w[k++]*x[j]; y[i]=l<2?Math.tanh(s):s; } x=y; }); return x; }; }
export async function createSim({mj,xml,brains,way,rand=Math.random}){
  const M=mj.MjModel.from_xml_string(xml), D=new mj.MjData(M), think=brains.map(net), gauss=()=>Math.sqrt(-2*Math.log(rand()+1e-12))*Math.cos(6.283185*rand());
  let V; const views=()=>{ if(!V||!V.q.length) V={q:D.qpos,v:D.qvel,c:D.ctrl,s:D.sensordata,x:D.xmat,p:D.xpos,h:D.xquat,g:M.actuator_gainprm,b:M.actuator_biasprm,f:M.actuator_forcerange,r:M.geom_friction}; return V; }; views();
  const nu=M.nu, trn=Array.from(M.actuator_trnid), jq=[], jv=[], act={}, body={}; for(let i=0;i<nu;i++){ jq.push(M.jnt_qposadr[trn[2*i]]); jv.push(M.jnt_dofadr[trn[2*i]]); act[M.actuator(i).name]=i; } for(let b=0;b<M.nbody;b++) body[M.body(b).name]=b;
  const back=['BbellyP','BbellyR','TbellyP','TbellyR'].map(n=>act[n]), tail=['BtailP','BtailY','TtailP','TtailY'].map(n=>act[n]), limbs=[...Array(20).keys(),...back], NG=V.g.length/nu, NB=V.b.length/nu, g0=Array.from(V.g), f0=Array.from(V.f), range=Array.from(M.jnt_range), r0=Array.from(V.r);
  const S={age:brains.length-1,power:1,floor:1,again:true,state:'drop',t:0,up:false,fell:false,took:0,ups:0,tries:0,good:0,wait:0}, hist=[0,1].map(()=>Array.from({length:13},()=>new Float32Array(FR))), order=[0,1].map(()=>new Float32Array(10)), soft=[0,1].map(()=>new Float32Array(10)), x=new Float32Array(386), T=[{},{}]; let heap=null, limp=null, clock=0;
  const muscles=()=>{ for(const i of limbs){ const k=S.power; V.g[NG*i]=g0[NG*i]*k; V.b[NB*i+1]=-g0[NG*i]*k; V.f[2*i]=f0[2*i]*k; V.f[2*i+1]=f0[2*i+1]*k; } for(let i=0;i<r0.length;i+=3) V.r[i]=r0[i]*S.floor; };      // the floor's grip
  function feel(w,f){ const {q,v,s}=V, o=22*w; for(let i=0;i<10;i++){ const a=VIEW[w][i]; f[i]=q[jq[a]]; f[10+i]=.1*v[jv[a]]; f[20+i]=order[w][i]; } for(let i=0;i<4;i++) f[30+i]=s[o+i]/300; for(let i=0;i<3;i++){ const g=w&&i?-1:1; f[34+i]=g*s[o+4+i]/500; f[37+i]=g*s[o+7+i]/150; } for(let i=0;i<8;i++) f[40+i]=(s[o+10+i]+(i<4?s[o+18+i]:0))/300; for(let i=0;i<FR;i++) f[i]=clamp(f[i],-4,4); }
  function drive(w,a){ for(let i=0;i<10;i++){ const u=order[w][i]=clamp(a[i],-2,2), y=soft[w][i]=.5*soft[w][i]+.5*u; V.c[VIEW[w][i]]=y*(y>0?UPK[i]:DNK[i]); } }
  function run(){ for(const w of [0,1]){ V.c[back[2*w]]=V.c[10*w]; V.c[back[2*w+1]]=V.c[10*w+1]; V.c[tail[2*w]]=T[w].lift; } for(let k=0;k<5;k++){ for(const w of [0,1]) V.c[tail[2*w+1]]=T[w].amp*Math.sin(6.283*T[w].hz*(clock+=.002)+w); mj.mj_step(M,D); views(); } }
  function low(D1=D){ mj.mj_kinematics(M,D1); views(); const z=D1.geom_xpos, R=D1.geom_xmat, s=M.geom_size, t=M.geom_type, c=M.geom_contype; let lo=9; for(let g=1;g<M.ngeom;g++) if(c[g]) lo=Math.min(lo,z[3*g+2]-s[3*g]-(t[g]===3?Math.abs(R[9*g+8])*s[3*g+1]:0)); return lo; }
  const tailGeoms=[]; for(let g=1;g<M.ngeom;g++) if(/tail/.test(M.body(M.geom_bodyid[g]).name)) tailGeoms.push(g);
  const tailDown=()=>{ const z=D.geom_xpos, R=D.geom_xmat, s=M.geom_size; return tailGeoms.some(g=>z[3*g+2]-s[3*g]-Math.abs(R[9*g+8])*s[3*g+1]<.004); };
  // A new heap: any way round, dropped from knee height, thrashing for a moment and then limp.
  function drop(){ mj.mj_resetData(M,D); views(); const q=V.q, r=[gauss(),gauss(),gauss(),gauss()], n=Math.hypot(...r); for(let i=0;i<4;i++) q[3+i]=r[i]/n; for(let i=0;i<20;i++){ const j=trn[2*i], a=range[2*j], b=range[2*j+1]; q[jq[i]]=a+(b-a)*(.2+.6*rand()); } q[2]-=low()-.35; for(const w of [0,1]){ soft[w].fill(0); T[w]={hz:.5+3*rand(),amp:.1+.5*rand(),lift:-.4+.7*rand()}; } limp=[0,1].map(()=>Array.from({length:10},()=>1.1*gauss())); mj.mj_forward(M,D); views(); Object.assign(S,{state:'drop',t:0,up:false,fell:false,good:0}); }
  function begin(){ S.state='try'; S.t=0; S.up=S.fell=false; S.good=0; S.wait=0; S.tries++; const q=V.q; for(const w of [0,1]) for(let i=0;i<10;i++){ const v=q[jq[VIEW[w][i]]]; order[w][i]=soft[w][i]=clamp(v/(v>0?UPK[i]:DNK[i]),-2,2); } for(const w of [0,1]) for(const f of hist[w]) feel(w,f); }
  function same(){ if(!heap) return; mj.mj_resetData(M,D); views(); V.q.set(heap.q); V.v.set(heap.v); mj.mj_forward(M,D); views(); begin(); }
  function step(){ views(); muscles(); S.t+=DT;
    if(S.state==='drop'){ if(S.t>1) limp.forEach(a=>a.forEach((_,i)=>a[i]*=.97)); drive(0,limp[0]); drive(1,limp[1]); run(); if(S.t>2){ heap={q:Array.from(V.q),v:Array.from(V.v)}; begin(); } return; }
    const c=brains[S.age], out=[0,1].map(w=>{ LAG.forEach((l,k)=>{ x.set(hist[w][l],k*FR); x.set(hist[1-w][l],(4+k)*FR); }); x[384]=w?-1:1; x[385]=1; const a=Array.from(think[S.age](x)), wriggle=S.up?.25:1; return a.map((v,i)=>v+wriggle*c.spread[i]*gauss()); });
    drive(0,out[0]); drive(1,out[1]); run(); for(const w of [0,1]){ const f=hist[w].pop(); feel(w,f); hist[w].unshift(f); }
    // What counts: 'back' stands tall on three legs; 'fours' has both hips high and the belly down; 'bow' has one bum up and the other dog flat.
    const hb=V.p[3*body.Bpelvis+2], ht=V.p[3*body.Tpelvis+2], hi=Math.max(hb,ht), lo=Math.min(hb,ht), ok=way==='back'?V.x[9*body.Bpelvis+8]>.6&&V.q[2]>.7:way==='fours'?lo>.5&&V.x[9*body.waist+6]<-.75:way==='tail'?V.q[2]>.4:hi>.33&&lo<.25, down=way==='back'?V.q[2]<.5:way==='fours'?lo<.35:way==='tail'?V.q[2]<.3:hi<.25; if(way==='tail'){ const now=tailDown(); S.tail=now||S.tail&&S.t-S.tailAt<1; if(now) S.tailAt=S.t; } S.good=ok?S.good+1:0; if(!S.up&&S.good>=25){ if(!S.fell) S.ups++; S.up=true; S.took=S.t-.5; S.wait=0; } else if(S.up&&down){ S.up=false; S.fell=true; }
    S.wait+=DT; if(S.again&&(S.up?S.wait>4:S.t>(S.fell?20:12))) drop(); if(!Number.isFinite(V.q[2])||Math.abs(V.v[2])>40) drop(); }
  // The recorder: every step's pose is kept as it was. Going back only puts a kept pose on show, on a second copy of the body: nothing is worked out again, and the live one waits untouched.
  const NQ=M.nq, W=NQ+8+7, D2=new mj.MjData(M), pel=[body.Bpelvis,body.Tpelvis], tl=[body.Btail,body.Ttail], row=new Float64Array(W);
  function keep(){ const q=V.q, h=V.h; for(let i=0;i<NQ;i++) row[i]=q[i];
    for(const w of [0,1]){ const a=4*pel[w], b=4*tl[w], [A,X,Y,Z,B,x,y,z]=[h[a],-h[a+1],-h[a+2],-h[a+3],h[b],h[b+1],h[b+2],h[b+3]]; row[NQ+4*w]=A*B-X*x-Y*y-Z*z; row[NQ+4*w+1]=A*x+X*B+Y*z-Z*y; row[NQ+4*w+2]=A*y-X*z+Y*B+Z*x; row[NQ+4*w+3]=A*z+X*y-Y*x+Z*B; }      // how each tail stands on its hips, for the whip
    row.set([S.state==='drop'?0:1,S.t,+S.up,+S.fell,S.took,+!!S.tail,S.age],NQ+8);
    let c=TAPE.chunks[TAPE.chunks.length-1]; if(!c||c.sim!==api||c.used===CHUNK){ c={sim:api,W,d:new Float64Array(CHUNK*W),used:0,from:TAPE.n}; TAPE.chunks.push(c); TAPE.bytes+=c.d.byteLength;
      while(TAPE.bytes>ROOM&&TAPE.chunks.length>1){ TAPE.bytes-=TAPE.chunks.shift().d.byteLength; TAPE.from=TAPE.chunks[0].from; TAPE.marks=TAPE.marks.filter(m=>m.i>=TAPE.from); } } c.d.set(row,W*c.used++); TAPE.n++; }
  let shown=-1; const past=(r,i)=>{ if(shown!==i){ D2.qpos.set(r.subarray(0,NQ)); mj.mj_kinematics(M,D2); shown=i; } const s=r.subarray(NQ+8); let p=D2.xpos, h=D2.xquat; if(!p.length) p=D2.xpos;      // MuJoCo's memory can grow while asking, which empties the first list
    return {p,h,S:{state:s[0]?'try':'drop',t:s[1],up:!!s[2],fell:!!s[3],took:s[4],tail:!!s[5],age:s[6]}}; };
  // for bending a saved pose by hand: every hinge, where it sits and which way it turns in the pose on show
  const hinges=[]; for(let j=0;j<M.njnt;j++) if(M.jnt_type[j]===3) hinges.push({j,name:M.jnt(j).name,q:M.jnt_qposadr[j],lo:range[2*j],hi:range[2*j+1],body:M.jnt_bodyid[j]});
  const hinge=j=>{ const a=D2.xanchor, x=D2.xaxis; return [a[3*j],a[3*j+1],a[3*j+2],x[3*j],x[3*j+1],x[3*j+2]]; }, floorGap=r=>{ D2.qpos.set(r.subarray(0,NQ)); shown=-1; return low(D2); };
  const liveStep=step, api={S,M,D,past,hinges,hinge,floorGap,tail:(r,w)=>r.subarray(NQ+4*w,NQ+4*w+4),get V(){ return views(); },
    step(){ const before=S.state; liveStep(); if(before!=='drop'&&S.state==='drop') mark('auto','Dropped again'); keep(); },
    drop(){ drop(); keep(); }, same(){ same(); keep(); }, push(dx,dy,h=1){ const v=views().v; v[0]+=dx*h; v[1]+=dy*h; }};
  drop(); return api;
}
