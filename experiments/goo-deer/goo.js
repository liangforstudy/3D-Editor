// goo: he is filled with drops. Cool ones are carried by his bones, warm ones follow loosely, hot ones let go and are goo.
// No drawing in here, so it also runs in the tests. Metres, seconds, heat from 0 (solid) to 1 (goo).
const STEP=1/60, HEAVY=2.8, GRIP=.6, LETGO=.62, SPARE=900, WIDE=3.1, DOZE=50, smooth=(a,b,x)=>{ x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); };
// His five colours. Every drop is one of them and stays so: his patches move and stretch but never mix, as in the drawing.
export const TONES=[[83,48,95],[251,141,136],[181,77,112],[167,243,229],[241,239,232]];   // purple, coral, magenta, mint, white
export const toneOf=(r,g,b)=>{ let best=0,bd=1e9; TONES.forEach((t,i)=>{ const d=(t[0]-r)**2+(t[1]-g)**2+(t[2]-b)**2; if(d<bd){ bd=d; best=i; } }); return best; };
export function createGoo(D,{seed=7}={}){
  const n0=D.drops, N=n0+SPARE, S=D.spacing, h=S*2, h1=1/h, LOW=S*.42; let n=n0, rnd=seed; const rand=()=>{ rnd=(rnd*1103515245+12345)&0x7fffffff; return rnd/0x7fffffff; };
  const x=new Float32Array(N*3), p=new Float32Array(N*3), v=new Float32Array(N*3), aim=new Float32Array(N*3), m=new Float32Array(N), near=new Float32Array(N), size=new Float32Array(N).fill(1), tone=new Uint8Array(N), quick=new Float32Array(N), free=new Uint8Array(N), taken=new Uint8Array(N), wasAim=new Float32Array(N*3);
  // the grid: every step the drops are sorted into boxes as wide as they can feel each other
  const X0=-WIDE,Z0=-WIDE,GX=Math.ceil(2*WIDE*h1)+2,GZ=GX,GY=Math.ceil(1.75*h1)+2, start=new Int32Array(GX*GY*GZ+1), order=new Int32Array(N), box=new Int32Array(N), MAXP=150000; let I=new Int32Array(MAXP), K=new Int32Array(MAXP), G=new Float32Array(MAXP), pairs=0;
  const rho=new Float32Array(N), close=new Float32Array(N), loose=new Float32Array(N), kept=new Float32Array(N), kept2=new Float32Array(N), calm=new Uint8Array(N), spotX=new Float32Array(N), spotZ=new Float32Array(N), state=new Uint8Array(N); let full=0, awake=0, since=0;   // state: 0 solid and still, 1 solid and moving, 2 goo asleep, 3 goo awake. Goo that hasn't moved for DOZE steps sleeps, and costs almost nothing, until something moves through it
  const cellOf=i=>{ const a=Math.min(GX-2,Math.max(1,(x[i*3]-X0)*h1|0)), b=Math.min(GY-2,Math.max(1,(x[i*3+1]*h1|0)+1)), c=Math.min(GZ-2,Math.max(1,(x[i*3+2]-Z0)*h1|0)); return a+GX*(c+GZ*b); };
  const HALF=[]; for(let b=0;b<=1;b++) for(let c=-1;c<=1;c++) for(let a=-1;a<=1;a++) if(b>0||c>0||(c===0&&a>0)) HALF.push(a+GX*(c+GZ*b));
  function findPairs(all){ start.fill(0); let on=0; for(let i=0;i<n;i++){ if(taken[i]) continue; on++; const c=box[i]=cellOf(i); start[c+1]++; } for(let c=0;c<start.length-1;c++) start[c+1]+=start[c]; const fill=findPairs.f||=new Int32Array(start.length); fill.set(start); for(let i=0;i<n;i++) if(!taken[i]) order[fill[box[i]]++]=i; pairs=0; const hh=h*h;
    const test=(i,j)=>{ if(!all){ const s=state[i],t=state[j]; if(s!==3&&t!==3&&s+t!==3) return; } const a=x[i*3]-x[j*3],b=x[i*3+1]-x[j*3+1],c=x[i*3+2]-x[j*3+2], d=a*a+b*b+c*c; if(d<hh&&pairs<MAXP){ I[pairs]=i; K[pairs]=j; G[pairs++]=1-Math.sqrt(d)*h1; } };
    for(let s=0;s<on;s++){ const i=order[s], c=box[i]; for(let t=s+1;t<start[c+1];t++) test(i,order[t]); for(const o of HALF){ const e=start[c+o+1]; for(let t=start[c+o];t<e;t++) test(i,order[t]); } } }
  function density(){ rho.fill(0); close.fill(0); for(let k=0;k<pairs;k++){ const g=G[k],i=I[k],j=K[k],a=g*g,b=a*g; rho[i]+=a; rho[j]+=a; close[i]+=b; close[j]+=b; } for(let i=0;i<n;i++) if(state[i]===2){ if(rho[i]<kept[i]) rho[i]=kept[i]; if(close[i]<kept2[i]) close[i]=kept2[i]; } }
  for(let i=0;i<n0;i++) tone[i]=toneOf(D.dcol[i*4],D.dcol[i*4+1],D.dcol[i*4+2]);
  const rests=D.dpos, headish=new Float32Array(N);
  function reset(place){ n=n0; rnd=seed; for(let i=0;i<n0;i++) tone[i]=toneOf(D.dcol[i*4],D.dcol[i*4+1],D.dcol[i*4+2]); place(aim); x.fill(0); x.set(aim.subarray(0,n0*3)); p.set(x); wasAim.set(aim); v.fill(0); m.fill(0); near.fill(0); free.fill(0); taken.fill(0); goo.taken=0; size.fill(1); calm.fill(0); state.fill(0); for(let i=0;i<n0;i++){ const y=rests[i*3+1]; headish[i]=smooth(rests[i*3+2]>.02?.84:.98,1.14,y);   // down the front of the neck it changes slowly, or it would tear off under the chin
      { const a=rests[i*3]*16,b=y*13,c=rests[i*3+2]*15; quick[i]=1+.34*Math.sin(a+Math.sin(b*.7)*2)*Math.sin(c+Math.sin(a*.6+1)*2)*Math.sin(b+1.7)*2+.1*(rand()-.5); } quick[i]*=(rests[i*3+2]<-.05&&y<.8?2.1:rests[i*3+2]>.05&&y<.7?.75:1); } goo.time=0; goo.melted=0; if(!full){ loose.fill(1); findPairs(true); density(); full=[...rho.subarray(0,n0)].sort((a,b)=>a-b)[n0*.72|0]; } }
  // a small drop from outside: a drip that has let go
  function add(at,speed,c,r){ if(n>=N) return -1; const i=n++; for(let k=0;k<3;k++){ x[i*3+k]=p[i*3+k]=aim[i*3+k]=at[k]; v[i*3+k]=speed[k]; } tone[i]=c; m[i]=1; free[i]=1; size[i]=r; quick[i]=1; near[i]=1; calm[i]=0; headish[i]=0; return i; }
  // a drop that something has soaked up or carried off. It waits far above, where nothing meets it
  function take(i){ if(taken[i]) return; taken[i]=1; goo.taken++; size[i]=0; calm[i]=DOZE; free[i]=1; const k=i*3; x[k]=p[k]=0; x[k+1]=p[k+1]=50; x[k+2]=p[k+2]=0; v[k]=v[k+1]=v[k+2]=0; }
  // All melted: the paint as it lies now, and laying it down again
  const keep=()=>({n,x:x.slice(0,n*3),size:size.slice(0,n),tone:tone.slice(0,n)});
  function lay(s){ n=Math.min(N,s.n); x.set(s.x.subarray(0,n*3)); p.set(x); v.fill(0); size.set(s.size.subarray(0,n)); tone.set(s.tone.subarray(0,n)); taken.fill(0); goo.taken=0; for(let i=0;i<n;i++){ m[i]=near[i]=free[i]=1; calm[i]=0; kept[i]=kept2[i]=0; } goo.melted=1; since=3; }
  const wake=i=>{ if(!taken[i]) calm[i]=0; };
  const wave=(a,b)=>Math.sin(a*7.1+Math.sin(b*4.3)*1.7)*Math.sin(b*6.3+1.3+Math.sin(a*5.1)*1.4);   // some of the floor is stickier, so the puddle gets an uneven edge
  const fast=k=>Math.abs(v[k])+Math.abs(v[k+2])>.09||Math.abs(v[k+1])>.2;   // fast enough to wake paint that sleeps
  // sun: 0 to 1 and more. place(aim) puts every drop where the bones want it. ground: how much of the pavement's heat gets in, less while it keeps walking
  function step(sun,place,ground=1){ const dt=STEP; goo.time+=dt; const all=goo.melted>=1; if(!all) since=0; else{ since+=dt; awake=0; for(let i=0;i<n&&!awake;i++) if(!taken[i]&&calm[i]<DOZE) awake=1; if(!awake) return; }   // she is all paint and it lies still: nothing to work out
    if(!all){ wasAim.set(aim); place(aim); } const T=goo.melted, set=all?.8*smooth(.4,3,since):0, head=smooth(.52,.8,T);
    let sum=0; for(let i=0;i<n0;i++){ if(m[i]<1){ const y=x[i*3+1], top=headish[i], late=(1-top)+top*(.16+1.25*head), skin=1-D.dcol[i*4+3]/255*2.2, warm=.006+.055*Math.max(0,skin)+.05*T*T, floor=Math.max(0,1-(y-LOW)/.075); m[i]=Math.min(1,m[i]+dt*sun*quick[i]*(late*warm+.3*ground*floor*(.35+.65*late)+(m[i]>.42?.16*(m[i]-.42):0))); } if(m[i]>LETGO) free[i]=1; else if(m[i]>.22&&!free[i]){ const k=i*3, a=x[k]-aim[k],b=x[k+1]-aim[k+1],c=x[k+2]-aim[k+2]; if(a*a+b*b+c*c>.0196) free[i]=1; }   // left too far behind: it stays there
      if(free[i]&&m[i]<1) m[i]=Math.min(1,m[i]+dt*.35); sum+=free[i]; } goo.melted=sum/n0;
    p.set(x); awake=0; for(let i=0;i<n;i++){ if(taken[i]){ state[i]=2; continue; } if(free[i]&&calm[i]>=DOZE){ loose[i]=0; state[i]=2; continue; } const w=loose[i]=free[i]?1:m[i]<.1?0:smooth(.1,.6,m[i]); if(w<=0){ const k=i*3; x[k]=aim[k]; x[k+1]=aim[k+1]; x[k+2]=aim[k+2]; state[i]=x[k+1]<.3&&Math.abs(x[k]-p[k])+Math.abs(x[k+2]-p[k+2])>.0009?1:0; continue; } state[i]=3; awake++; v[i*3+1]-=HEAVY*dt*(.25+.75*w); for(let k=i*3;k<i*3+3;k++) x[k]+=v[k]*dt; if(!free[i]) for(let k=i*3;k<i*3+3;k++){ const d=aim[k]-wasAim[k]; x[k]+=d; p[k]+=d; } }   // what still holds on goes along with the body
    findPairs(false); density(); near.fill(0);
    const push=.0011*S/.03, far=.0012*S/.03, most=.0032*S/.03, warmth=.5*dt*sun; for(let k=0;k<pairs;k++){ const i=I[k],j=K[k],i3=i*3,j3=j*3,g=G[k]; let a=x[i3]-x[j3],b=x[i3+1]-x[j3+1],c=x[i3+2]-x[j3+2]; const r=(1-g)*h||1e-6; if(m[i]>near[j]) near[j]=m[i]; if(m[j]>near[i]) near[i]=m[j];
      const si=state[i],sj=state[j]; if(si===2&&g>.2&&(sj===1||fast(j3))) calm[i]=0; if(sj===2&&g>.2&&(si===1||fast(i3))) calm[j]=0;
      const dm=i<n0&&j<n0?(m[i]-m[j])*g*warmth:0; if(dm>0){ if(!headish[j]||head>0) m[j]=Math.min(1,m[j]+dm*.55); } else if(!headish[i]||head>0) m[i]=Math.min(1,m[i]-dm*.55);
      const wi=loose[i],wj=loose[j],W=wi+wj; if(W<=0) continue; let d=(push*.82*((rho[i]+rho[j])*.5-full*.92)*2*g+push*(close[i]+close[j])*g*g)*.5; d=d<-far?-far:d>most?most:d; const q=d/r, vis=.075*g, fi=2*wi/W*Math.min(1,W), fj=2*wj/W*Math.min(1,W);
      const da=((x[i3]-p[i3])-(x[j3]-p[j3]))*vis, db=((x[i3+1]-p[i3+1])-(x[j3+1]-p[j3+1]))*vis, dc=((x[i3+2]-p[i3+2])-(x[j3+2]-p[j3+2]))*vis; a=a*q-da; b=b*q-db; c=c*q-dc; if(b>0?wj<.5&&free[i]:wi<.5&&free[j]) b=0;   // goo is pushed aside by the solid deer, never up through him
      x[i3]+=a*fi; x[i3+1]+=b*fi; x[i3+2]+=c*fi; x[j3]-=a*fj; x[j3+1]-=b*fj; x[j3+2]-=c*fj; }
    for(let i=0;i<n;i++){ const i3=i*3; if(state[i]===2){ v[i3]=v[i3+1]=v[i3+2]=0; continue; } if(loose[i]<=0){ for(let k=i3;k<i3+3;k++) v[k]=(aim[k]-wasAim[k])/dt; continue; } if(!free[i]){ const s=1-m[i]/LETGO, k0=.005+.995*s*s*s*s; for(let k=i3;k<i3+3;k++) x[k]+=(aim[k]-x[k])*k0; }
      if(x[i3+1]<LOW*size[i]){ const y=LOW*size[i]; x[i3+1]=y; const s=Math.abs(x[i3]-p[i3])+Math.abs(x[i3+2]-p[i3+2])<.00016?1:GRIP+.12+.26*wave(x[i3],x[i3+2]); x[i3]+=(p[i3]-x[i3])*s; x[i3+2]+=(p[i3+2]-x[i3+2])*s; }
      if(set>0) for(let k=i3;k<i3+3;k++) x[k]+=(p[k]-x[k])*(k===i3+1&&x[k]<p[k]?set*.4:set);   // all melted: it sets, like thick paint, instead of trembling on
      for(let k=i3;k<i3+3;k++){ const u=(x[k]-p[k])/dt; v[k]=k===i3+1?(u>.6?.6:u<-2.6?-2.6:u*.994):u>1.4?1.4:u<-1.4?-1.4:u*.994; }
      // goo that barely got anywhere in DOZE steps goes to sleep
      if(free[i]){ if(!calm[i]){ spotX[i]=x[i3]; spotZ[i]=x[i3+2]; } if(x[i3+1]>.13) calm[i]=0; else if((calm[i]+=all?3:1)>=DOZE){ if(Math.abs(x[i3]-spotX[i])+Math.abs(x[i3+2]-spotZ[i])>(all?.007:.005)) calm[i]=0; else{ kept[i]=rho[i]; kept2[i]=close[i]; } } }
      } }
  const goo={x,p,m,near,size,tone,free,isTaken:taken,taken:0,take,wake,state,aim,S,n0,time:0,melted:0,get n(){ return n; },get pairs(){ return pairs; },get awake(){ return awake; },crowd(i){ return Math.min(1,rho[i]/(full*.62)); },reset,add,keep,lay,step,LOW,smooth}; return goo; }
