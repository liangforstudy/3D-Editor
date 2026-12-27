// The Reverse catdog's body and mind. Physics: MuJoCo. Balance: the trained brains. Moods, patience, stamina, tails: the plain rules below.
// Two dogs, 0 = blue (starts at the bottom), 1 = yellow. Legs: 0 blue left, 1 blue right, 2 yellow left, 3 yellow right.
// Each dog moves his own two legs and only feels them: his joints, his paws, how hard he works and the tug at the waist.
const VIEW=[[0,1,2,3,4,5,6,7,8,9],[10,11,16,17,18,19,12,13,14,15]];       // the yellow dog is the blue one turned over, so his left and right swap
const REACH=[.5,.3,.3,.6,.6,.6,.3,.6,.6,.6], LAG=[0,2,5,10], FR=40, clamp=(x,a,b)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, ease=t=>{ t=clamp(t,0,1); return t*t*(3-2*t); };
export const DT=.02;

function net(buf,inputs){ const f=new Float32Array(buf), n=[inputs,96,64,10], L=[]; let o=0; for(let l=0;l<3;l++){ const w=f.subarray(o,o+=n[l]*n[l+1]), b=f.subarray(o,o+=n[l+1]); L.push({w,b,c:n[l],r:n[l+1],y:new Float32Array(n[l+1])}); }
  return x=>{ L.forEach(({w,b,c,r,y},l)=>{ for(let i=0,k=0;i<r;i++){ let s=b[i]; for(let j=0;j<c;j++) s+=w[k++]*x[j]; y[i]=l<2?Math.tanh(s):s; } x=y; }); return x; }; }

export async function createSim({load,wasm,xml,brains,roll,poses,rand=Math.random}){
  const mj=await load({wasmBinary:wasm}), M=mj.MjModel.from_xml_string(xml), D=new mj.MjData(M);
  // The engine hands out windows into its memory. They go stale if that memory grows, so ask again then.
  let V; const views=()=>{ if(!V||!V.q.length) V={q:D.qpos,v:D.qvel,c:D.ctrl,s:D.sensordata,x:D.xmat,p:D.xpos,h:D.xquat,g:M.actuator_gainprm,b:M.actuator_biasprm,f:M.actuator_forcerange,w:D.xfrc_applied,af:D.actuator_force}; return V; }; views();
  const nu=M.nu, trn=Array.from(M.actuator_trnid), qa=Array.from(M.jnt_qposadr), va=Array.from(M.jnt_dofadr), jq=[],jv=[]; for(let i=0;i<nu;i++){ jq.push(qa[trn[2*i]]); jv.push(va[trn[2*i]]); }
  const NG=V.g.length/nu, NB=V.b.length/nu, g0=[],f0=[]; for(let i=0;i<nu;i++){ g0.push(V.g[NG*i]); f0.push(V.f[2*i+1]); }
  const think={stand:net(brains.stand,160)};
  const S={mood:[.7,.7,.75,.6],patience:1,close:0,tire:1,wag:true,help:true,   // the sliders
    stamina:[1,1,1,1],strength:[1,1,1,1],load:[0,0,0,0],phi:0,air:[0,0,0,0],state:'stand',bottom:0,fell:0,t:0,since:0,tail:[{},{}],doing:['','','',''],turns:0};
  const hist=[0,1].map(()=>Array.from({length:11},()=>new Float32Array(FR))), last=[new Float32Array(10),new Float32Array(10)], leg=[0,1,2,3].map(()=>({kick:0,k:[0,0,0],rest:0,deaf:0,ph:rand()*6.28})), wagAt=[0,1]; const want=new Float32Array(20), out=new Float32Array(20);
  let lift=null; const up=()=>V.x[9+8];
  function feel(w,f){ const {q,v,s}=V; for(let i=0;i<10;i++){ const a=VIEW[w][i]; f[i]=q[jq[a]]; f[10+i]=.1*v[jv[a]]; f[20+i]=last[w][i]; } const o=10*w; for(let i=0;i<4;i++) f[30+i]=s[o+i]/300; for(let i=0;i<3;i++){ const g=w&&i?-1:1; f[34+i]=g*s[o+4+i]/500; f[37+i]=g*s[o+7+i]/150; } for(let i=0;i<FR;i++) f[i]=clamp(f[i],-5,5); }
  const remember=()=>{ for(const w of [0,1]){ const f=hist[w].pop(); feel(w,f); hist[w].unshift(f); } }, x=new Float32Array(160);
  function brain(kind,w){ LAG.forEach((l,k)=>x.set(hist[w][l],k*FR)); const a=think[kind](x); for(let i=0;i<10;i++){ last[w][i]=clamp(a[i],-2,2); want[VIEW[w][i]]=REACH[i]*last[w][i]; } }
  const quiet=w=>last[w].fill(0);
  function reset(bottom=0){ mj.mj_resetData(M,D); views(); lift=null; S.stay=false; const q=V.q; for(let i=7;i<q.length;i++) q[i]+=(rand()-.5)*.06; q[2]=.985; if(bottom){ q[3]=0; q[4]=1; q[5]=q[6]=0; } S.state='stand'; S.bottom=bottom; S.since=0; S.stamina.fill(1); S.air=[0,0,0,0]; S.turns=0; leg.forEach(l=>{ l.kick=l.deaf=0; }); quiet(0); quiet(1); want.fill(0); out.fill(0); mj.mj_forward(M,D); views(); for(const w of [0,1]) for(const f of hist[w]) feel(w,f); }
  const go=s=>{ if(S.state===s) return; S.state=s; S.since=0; for(const w of [0,1]) quiet(w); };

  // What a leg does when it has no floor: feels about for it, and after a while (patience) gives up and waves or kicks.
  function idle(l){ const a=2+4*(l%2)+10*(l>>1), L=leg[l], m=S.mood[l], s=S.stamina[l], t=S.t; L.ph+=DT*6.28*lerp(.45,1.5,m)*lerp(.5,1,s); const p=L.ph;
    if(S.air[l]<S.patience){ S.doing[l]='looking for the floor'; const r=.5+.5*Math.sin(p*.8); want[a]=.1*Math.sin(p*.5); want[a+1]=-.25+.35*Math.sin(p*.8); want[a+2]=.45*r; want[a+3]=-.25*r; return; }
    const g=clamp((.45-m)/.45,0,1);
    if(L.kick>0){ L.kick-=DT; want[a+1]=L.k[0]; want[a+2]=L.k[1]; want[a+3]=L.k[2]; S.doing[l]='kicking'; return; }
    if(g>0&&s>.08&&rand()<DT*(.5+2.2*g)){ L.kick=.1+rand()*.14; L.k=[-1.25+rand()*1.7,rand()*1.2,(rand()-.5)*1.2]; S.stamina[l]-=.012; return; }
    if(g>0){ S.doing[l]='sulking'; want[a]=.05; want[a+1]=-.35; want[a+2]=.9; want[a+3]=.3; return; }       // coiled up, ready for the next kick
    const amp=lerp(.12,.6,clamp((m-.45)/.55,0,1))*lerp(.35,1,s); S.doing[l]='waving'; want[a]=amp*.35*Math.sin(p*.7+l); want[a+1]=-.1+amp*Math.sin(p); want[a+2]=amp*(.8+.8*Math.sin(p*1.3+1)); want[a+3]=amp*.8*Math.sin(p*1.7); }
  // A grumpy leg on the floor doesn't fully obey: it ignores some orders, and now and then it kicks.
  function obey(l,o){ const L=leg[l], g=(1-S.mood[l])**2, a=2+4*(l%2)+10*(l>>1); if(L.deaf>0){ L.deaf-=DT; for(let i=a;i<a+4;i++) want[i]=o[i]; S.doing[l]='not listening'; }
    else if(rand()<DT*.9*g) L.deaf=.08+rand()*.2;
    if(L.kick>0){ L.kick-=DT; want[a+1]=L.k[0]; want[a+2]=L.k[1]; want[a+3]=L.k[2]; S.doing[l]='kicking'; } else if(g>.3&&S.since>1&&rand()<DT*.35*g){ L.kick=.1+rand()*.1; L.k=[-1.1+rand()*1.5,rand(),(rand()-.5)]; } }
  const hold=(pose,k)=>{ for(let i=0;i<20;i++) want[i]=lerp(want[i],pose[i],k); };

  function tails(){ for(const w of [0,1]){ const m=(S.mood[2*w]+S.mood[2*w+1])/2, s=(S.stamina[2*w]+S.stamina[2*w+1])/2, work=clamp((S.load[2*w]+S.load[2*w+1])/500,0,1), T=S.tail[w], scared=S.state==='tumble', tired=ease((.35-s)/.3); let hz,amp,lift,lean=0,how;
      if(scared){ hz=0; amp=0; lift=-.9; how='tucked'; }
      else if(m<.42){ const g=(.42-m)/.42; hz=3+1.6*g+work; amp=.16; lift=.85+.3*g; lean=-.18; how='high and stiff'; }
      else { const j=clamp((m-.42)/.58,0,1); hz=.7+3*j+1.3*work*j; amp=lerp(.25,1,j); lift=lerp(-.1,.35,j); lean=.2*j; how=j>.55?'happy wag':'easy wag'; }
      if(tired>0&&!scared){ hz=lerp(hz,.5,tired); amp=lerp(amp,.12,tired); lift=lerp(lift,-.75,tired); if(tired>.5) how='drooping'; }
      if(sits(S.state)||S.state==='bow'&&sits(S.next)){ lift=0; lean=0; amp*=w===S.bottom?.12:.45; hz*=.6; }
      const k=scared?.25:.06; for(const [n,v] of [['hz',hz],['amp',S.wag?amp:0],['lift',lift],['lean',S.wag?lean:0]]) T[n]=T[n]===undefined?v:lerp(T[n],v,k); T.how=S.wag?how:'still'; } }

  // The two friendly poses, as if blue sits or stands at the back. `sky` is the side of him that points up.
  const R0=q=>{ const n=Math.hypot(...q),[w,a,b,c]=q.map(v=>v/n); return [2*(a*c-w*b),2*(b*c+w*a),1-2*(a*a+b*b)]; }, POSE={four:{t:poses.four,sky:[-1,0,0],z:.67},rest:{t:poses.rest,sky:R0(poses.restRoot),z:poses.restZ},alt:{t:poses.alt,sky:R0(poses.altRoot),z:poses.altZ}}, sits=k=>k==='rest'||k==='alt';
  const aim=(kind,w)=>{ const {t}=POSE[kind], o=new Float32Array(20); for(const d of [0,1]) for(let i=0;i<10;i++) o[VIEW[d^w][i]]=t[VIEW[d][i]]; return o; }, sky=(kind,w)=>{ const [a,b,c]=POSE[kind].sky; return w?[a,-b,-c]:[a,b,c]; };
  const up2=v=>{ const R=V.x; return R[15]*v[0]+R[16]*v[1]+R[17]*v[2]; };      // how far that side of him points at the sky, -1 to 1
  // Falling: which way round he is, seen from the dog who was standing. 0 = standing, growing = tumbling over his own front.
  const pitch=w=>{ const R=V.x, g=w?-1:1; return Math.atan2(-R[15],g*R[17]); }, turning=w=>(w?-1:1)*V.v[4];
  const B1=[[0],[3,7],[4,8],[5,9],[10],[13,17],[14,18],[15,19]], jl=B1.map(I=>[0,1].map(k=>M.jnt_range[2*trn[2*I[0]]+k]));
  function rhythm(){ const w=S.fell, p=S.phi, b=[1,Math.cos(p),Math.sin(p),Math.cos(2*p),Math.sin(2*p)], T=new Float32Array(20); T[2]=.12; T[6]=-.12; T[12]=.12; T[16]=-.12; B1.forEach((I,i)=>{ let v=roll.base[i]; for(let k=0;k<5;k++) v+=roll.x[i*5+k]*b[k]; v=clamp(v,jl[i][0],jl[i][1]); for(const j of I) T[j]=v; }); for(const d of [0,1]) for(let i=0;i<10;i++) want[VIEW[d^w][i]]=T[VIEW[d][i]]; }
  function control(){ views(); S.t+=DT; S.since+=DT; const {q,s,v,x:R}=V, u=up(), z=q[2]; remember();
    // paws and stamina
    for(let l=0;l<4;l++){ const w=l>>1, o=w?(l===3?10:12):(l===0?0:2); const F=s[o]+s[o+1]; S.load[l]=lerp(S.load[l],F,.3); S.air[l]=F>6?0:S.air[l]+DT; let e=0; const a=2+4*(l%2)+10*w; for(let i=a;i<a+4;i++) e+=Math.abs(V.af[i])*Math.min(6,Math.abs(v[jv[i]]));
      const easy=sits(S.state)||S.state==='bow'&&sits(S.next)||S.state==='lift', cost=easy?0:S.load[l]/250/60+Math.min(1,e/900)/45, gain=(S.load[l]<30?1/16:0)+(S.state==='heap'||sits(S.state)?1/9:0); S.stamina[l]=clamp(S.stamina[l]+DT*(gain-cost*S.tire),0,1);
      const st=S.stamina[l], near=ease((S.close-.8)/.2); S.strength[l]=(st>.3?1:lerp(.12,1,ease(st/.3)))*(1+.25*near); if(sits(S.state)) S.strength[l]=1; else if(S.state==='bow') S.strength[l]=Math.max(.9,S.strength[l]); }
    const before=Float32Array.from(want), low=u*(S.bottom?-1:1);
    const wy=R[9+3]*v[3]+R[9+4]*v[4]+R[9+5]*v[5]; S.turns+=wy*DT/6.283;
    // what he is doing
    if(S.state==='stand'&&(z<.62||low<.45)){ S.fell=S.bottom; S.turns=0; S.slow=0; S.phi=pitch(S.fell); go(roll&&turning(S.fell)>.6&&S.stamina.some(s=>s>.05)?'tumble':'heap'); }
    if(S.state==='tumble'){ S.phi+=turning(S.fell)*DT; const move=Math.hypot(v[0],v[1],v[2])+.35*Math.hypot(v[3],v[4],v[5]); S.slow=move<.9?S.slow+DT:Math.max(0,S.slow-DT); if(S.slow>.5||S.stamina.reduce((a,b)=>a+b)<.45||S.since>14) go('heap'); }
    const friends=S.close>=.8;
    if(friends&&!lift){ if(S.state==='stand'&&S.since>.6||S.state==='heap'&&S.since>1.2) toward('four'); if(S.state==='four'&&Math.min(...S.stamina)<.3) toward(rand()<.5?'rest':'alt'); if(sits(S.state)&&S.since>4&&Math.min(...S.stamina)>.97&&!S.stay) toward('four'); }
    if((S.state==='four'||sits(S.state))&&!lift&&(S.close<.7||up2(sky(S.state,S.bottom))<.4)) go('heap');
    if(S.state==='heap'&&!friends&&!lift&&S.help&&S.since>2.2&&Math.min(...S.stamina)>.45) toward('stand');
    if(lift) lift.t+=DT;
    // who moves what
    if(S.state==='stand'){ const b=S.bottom; brain('stand',b); for(const l of [2*b,2*b+1]){ S.doing[l]='standing'; obey(l,before); const st=S.stamina[l]; if(st<.4){ const a=2+4*(l%2)+10*b; for(let i=a;i<a+4;i++) want[i]+=(.4-st)*.5*(rand()-.5); } }
      const o=1-b; want[10*o]=.1*Math.sin(S.t*2.1); want[10*o+1]=.06*Math.sin(S.t*1.3); idle(2*o); idle(2*o+1); quiet(o); }
    else if(S.state==='tumble'){ rhythm(); for(let l=0;l<4;l++){ S.doing[l]='tumbling'; S.strength[l]*=1.35; } }
    else if(S.state==='four'||sits(S.state)){ hold(aim(S.state,S.bottom),.12); for(let l=0;l<4;l++){ S.doing[l]='working together'; obey(l,before); } if(S.state==='four') want[1]+=.03*Math.sin(S.t*1.7); }
    else if(S.state==='heap'){ for(let l=0;l<4;l++){ idle(l); S.doing[l]=S.stamina[l]<.3?'worn out':S.doing[l]; S.strength[l]*=.35; } want[0]=want[1]=want[10]=want[11]=0; }
    else if(lift){ const to=lift.to==='stand'?new Float32Array(20):aim(lift.to,lift.side); hold(to,lift.to==='stand'?1:.1); for(let l=0;l<4;l++) S.doing[l]='getting into place'; }
    if(S.wag&&(S.state==='stand'||S.state==='four')) for(const w of [0,1]){ const j=clamp((S.mood[2*w]+S.mood[2*w+1])/2-.75,0,.25)*4; if(j) want[10*w+1]+=(S.state==='four'?.06:.15)*j*Math.sin(wagAt[w]); }      // so happy that his hips swing along
    // muscles
    for(let i=0;i<20;i++){ const l=i%10<2?-1:(i%10-2>>2)+2*(i/10|0), w=i/10|0, k=l<0?(S.strength[2*w]+S.strength[2*w+1])/2:S.strength[l]; V.g[NG*i]=g0[i]*k; V.b[NB*i+1]=-g0[i]*k; V.f[2*i]=-f0[i]*k; V.f[2*i+1]=f0[i]*k; V.c[i]=want[i]; }
    tails(); }
  // An unseen hand: he can't get up, or change to a friendly pose, by himself yet. It turns the right side of him to the sky, lifts, and lets go.
  const touch=Array.from(M.geom_conaffinity); let through=false; const pass=on=>{ if(on===through) return; through=on; const a=M.geom_conaffinity; for(let i=1;i<a.length;i++) a[i]=on?touch[i]&2:touch[i]; };      // while he folds up, his legs may pass each other
  function toward(to){ const side=to==='stand'?(up()>=0?0:1):S.state==='heap'?(up()>=0?0:1):S.bottom; lift={t:0,to,side}; go(to==='stand'?'lift':'bow'); S.next=to; }
  function hand(){ const f=V.w; pass(!!lift&&sits(lift.to)); if(!lift){ for(let i=6;i<12;i++) f[i]=0; return; } const {q,v,x:R}=V, {to,side}=lift, st=to==='stand', a=st?[0,0,side?-1:1]:sky(to,side), z1=st?.985:POSE[to].z, z0=z1+(sits(to)?.3*(1-ease((lift.t-.9)/.8)):0), k=ease(lift.t/.9), u=[0,1,2].map(i=>R[9+3*i]*a[0]+R[10+3*i]*a[1]+R[11+3*i]*a[2]); let ax=u[1], ay=-u[0], n=Math.hypot(ax,ay); const ang=Math.atan2(n,u[2]); if(n<1e-3){ ax=0; ay=1; n=1; }
    const W=[0,1,2].map(i=>R[9+3*i]*v[3]+R[10+3*i]*v[4]+R[11+3*i]*v[5]), c=st?.97:sits(to)?.35:.6; f[6]=-260*v[0]*k; f[7]=-260*v[1]*k; f[8]=k*(50*9.81*c+1500*clamp(z0-q[2],-.3,.3)-420*v[2]); f[9]=k*(420*ax/n*ang-90*W[0]); f[10]=k*(420*ay/n*ang-90*W[1]); f[11]=-60*k*W[2];
    if(lift.t>(sits(to)?2:1.4)&&ang<(st?.06:sits(to)?.1:.2)&&Math.abs(q[2]-z1)<(st?.05:sits(to)?.03:.09)&&Math.hypot(v[0],v[1],v[2])<.15||lift.t>5){ S.bottom=side; lift=null; go(to); for(let i=6;i<12;i++) f[i]=0; for(const w of [0,1]) for(const h of hist[w]) feel(w,h); } }
  function step(){ control(); for(let k=0;k<5;k++){ for(const w of [0,1]){ const T=S.tail[w]; wagAt[w]+=T.hz*.004*6.283; V.c[20+2*w]=T.lift; V.c[21+2*w]=(w?-1:1)*T.lean+T.amp*Math.sin(wagAt[w]); } hand(); mj.mj_step(M,D); views(); }
    if(!Number.isFinite(V.q[2])||Math.abs(V.v[2])>40) reset(S.bottom); }
  reset();
  return {S,M,D,mj,get V(){ return views(); },step,reset,poses,go,want,names:i=>M.body(i).name,push(dx,dy,hard=.9){ const v=views().v; v[0]+=dx*hard; v[1]+=dy*hard; },help(){ if(S.state==='stand'||lift) return false; S.stamina=S.stamina.map(s=>Math.max(s,.5)); toward('stand'); return true; },trip(){ if(S.state!=='stand') reset(S.bottom); const R=views().x, v=V.v, w=S.bottom; v[0]+=R[9]*1; v[1]+=R[12]*1; v[4]+=(w?-1:1)*2.6; S.fell=w; S.turns=0; S.slow=0; S.phi=pitch(w); go('tumble'); },friends(k){ S.stay=k!=='four'; S.stamina=S.stamina.map(s=>k!=='four'?Math.min(s,.35):Math.max(s,.9)); lift=null; if(S.state!==k) toward(k); } };
}
