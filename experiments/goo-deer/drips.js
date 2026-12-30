// drips: he sweats goo. A bead runs down his skin the steepest way, hangs where it can't go lower, stretches, and falls. Each lands with a ring.
import {toneOf} from './goo.js';
const mix=(a,b,k)=>a+(b-a)*k;
export function createDrips(D,sk,goo,{seed=3,max=60}={}){
  const n=D.verts, F=D.idx, count=new Uint32Array(n+1); let rnd=seed; const rand=()=>{ rnd=(rnd*1103515245+12345)&0x7fffffff; return rnd/0x7fffffff; };
  for(let i=0;i<F.length;i++) count[F[i]+1]+=2; for(let i=0;i<n;i++) count[i+1]+=count[i]; const fill=count.slice(), near=new Uint32Array(F.length*2); for(let i=0;i<F.length;i+=3) for(let k=0;k<3;k++){ const v=F[i+k]; near[fill[v]++]=F[i+(k+1)%3]; near[fill[v]++]=F[i+(k+2)%3]; }
  let hold=null, onSkin=null; const one=[0], out=[0,0,0], list=[], rings=[...Array(10)].map(()=>[0,0,-1,0]); let next=0, wait=0, ring=0;
  // where a point of his skin is right now, and how melted
  const spot=v=>{ one[0]=v; sk.carry(D.pos,D.si,D.sw,out,one); let a=out[0],b=out[1],c=out[2],m=0; for(let q=v*4;q<v*4+4;q++){ const w=hold.dw[q]/255, i=hold.di[q]; a+=w*(goo.x[i*3]-goo.aim[i*3]); b+=w*(goo.x[i*3+1]-goo.aim[i*3+1]); c+=w*(goo.x[i*3+2]-goo.aim[i*3+2]); m+=w*goo.m[i]; } return [a,b,c,m]; };
  function trace(v){ const path=[], at=[]; let p=spot(v); if(p[3]>.4) return null; path.push(v); at.push(p); let l=0; for(let k=0;k<90;k++){ let best=-1, bp=null, bs=.12; for(let q=count[v];q<count[v+1];q++){ const u=near[q]; if(D.kind[u]!==D.kind[v]&&D.kind[u]!==1) continue; const s=spot(u), d=Math.hypot(s[0]-p[0],s[1]-p[1],s[2]-p[2])||1e-6, down=(p[1]-s[1])/d; if(down>bs){ bs=down; best=u; bp=s; } } if(best<0) break; l+=Math.hypot(bp[0]-p[0],bp[1]-p[1],bp[2]-p[2]); v=best; p=bp; path.push(v); at.push(p); if(p[3]>.5||p[1]<.05) break; } return l>.035?{path,l}:null; }
  const colour=v=>toneOf(D.col[v*4],D.col[v*4+1],D.col[v*4+2]);
  const begin=(t,c,r)=>list.push({...t,s:0,r,grow:0,pace:.045+.075*rand(),c,hang:0,stay:1.2+2*rand(),on:true});
  function start(){ for(let k=0;k<30;k++){ const v=rand()*n|0; if(D.kind[v]===4||D.kind[v]===2) continue; const y=D.pos[v*3+1], c=colour(v); if(c===0&&rand()>.3) continue; if(rand()>(y>1.02?.8:y>.6?.8:.1)) continue; const t=trace(v); if(!t) continue; const r=.0085+.0085*rand()*rand()+.001+(t.l>.12?.002:0); begin(t,c,r); return; } }
  // the point `s` metres along a path as his skin is now
  function along(d,P,s){ let l=0; for(let i=1;i<P.length;i++){ const a=P[i-1],b=P[i], q=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]); if(l+q>=s){ const k=(s-l)/(q||1); return [mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)]; } l+=q; } return P.at(-1).slice(0,3); }
  const splash=(x,z,a)=>{ rings[ring]=[x,z,0,a]; ring=(ring+1)%rings.length; };
  function step(sun,dt=1/60){ for(const r of rings) if(r[2]>=0&&(r[2]+=dt)>2.6) r[2]=-1; const T=goo.melted, rate=goo.time<3?0:sun*Math.min(1,(goo.time-3)/9)*13*(T>.9?0:1-T*.5); wait-=dt*rate; if(wait<0){ wait+=1; if(list.filter(d=>d.on).length<max) start(); }
    for(const d of list){ d.grow=Math.min(1,d.grow+dt*1.6);
      if(d.on){ d.P=d.path.map(spot); let l=0; for(let i=1;i<d.P.length;i++) l+=Math.hypot(d.P[i][0]-d.P[i-1][0],d.P[i][1]-d.P[i-1][1],d.P[i][2]-d.P[i-1][2]); d.len=l; if(d.P[0][3]>.6&&d.s<.01){ d.on=false; d.gone=true; continue; }
        if(d.s<l){ d.s=Math.min(l,d.s+dt*d.pace*d.grow*(.45+.9*Math.abs(Math.sin(d.s*90+d.pace*900)))*(.6+.6*Math.min(sun,1.5))); } else{ if(d.P.at(-1)[3]>.45){ d.gone=true; d.on=false; continue; } d.hang+=dt/d.stay; if(d.hang>1){ d.on=false; const e=d.P.at(-1); d.at=[e[0],e[1]-d.r*3.2,e[2]]; d.from=e.slice(0,3); d.v=0; d.t=0; } } }
      else{ d.v+=5.5*dt; d.at[1]-=d.v*dt; d.t+=dt;
        // landing on himself (his fringe drips on his face): it runs on from there in its own colour
        if(d.t>.06&&list.length<max+20){ let hit=-1, near=(goo.S*.8)**2; for(let i=0;i<goo.n0;i++) if(!goo.free[i]&&onSkin[i]>=0){ const q=(goo.x[i*3]-d.at[0])**2+(goo.x[i*3+1]-d.at[1])**2+(goo.x[i*3+2]-d.at[2])**2; if(q<near){ near=q; hit=i; } } if(hit>=0){ const t=trace(onSkin[hit]); d.gone=true; if(t) begin(t,d.c,d.r); continue; } }
        let top=0; for(let i=0;i<goo.n;i++) if(goo.free[i]&&goo.x[i*3+1]<.2&&Math.abs(goo.x[i*3]-d.at[0])<.04&&Math.abs(goo.x[i*3+2]-d.at[2])<.04) top=Math.max(top,goo.x[i*3+1]+goo.S*.6); if(d.at[1]<top+d.r*.6){ d.gone=true; if(top) splash(d.at[0],d.at[2],1); goo.add([d.at[0],Math.max(goo.LOW*.5,d.at[1]),d.at[2]],[0,-.4,0],d.c,d.r*1.15/goo.S); } } }
    for(let i=list.length-1;i>=0;i--) if(list[i].gone) list.splice(i,1); }
  // the beads to draw: [x,y,z,size,which of his colours]
  function beads(){ const o=[]; for(const d of list){ if(d.gone) continue; const r=d.r*d.grow, put=(p,s)=>o.push([p[0],p[1],p[2],s,d.c]);
      if(d.on){ if(!d.P) continue; const e=along(d,d.P,d.s); const h=d.hang, low=h>0?r*(.6+2.6*h*h*h):0; if(h>0){ put([e[0],e[1]-low,e[2]],r*(1+.15*h)); for(let k=1;k<5;k++) put([e[0],e[1]-low*k/5,e[2]],r*mix(.75,mix(.8,.42,h),k/5)); } else put(e,r); const tail=Math.min(d.s,.34), K=Math.min(40,Math.ceil(tail/(r*.42))); for(let k=1;k<=K;k++){ const s=d.s-tail*k/K; if(s<0) break; put(along(d,d.P,s),r*(k<4?.95-.07*k:.7-.22*k/K)); } }
      else{ put(d.at,r*1.12); put([d.at[0],d.at[1]+r*.8,d.at[2]],r*.62); put([d.at[0],d.at[1]+r*1.4,d.at[2]],r*.3); if(d.t<.18) put([d.from[0],d.from[1]-r*.5*(1-d.t/.18),d.from[2]],r*.55*(1-d.t/.18)); } } return o; }
  return {step,beads,rings,splash,list,hold(h){ hold=h; onSkin=new Int32Array(goo.n0).fill(-1); const most=new Uint8Array(goo.n0); for(let v=0;v<n;v++) if(D.kind[v]===1&&hold.dw[v*4]>most[hold.di[v*4]]){ most[hold.di[v*4]]=hold.dw[v*4]; onSkin[hold.di[v*4]]=v; } },reset(){ list.length=0; rnd=seed; wait=0; for(const r of rings) r[2]=-1; void next; }}; }
