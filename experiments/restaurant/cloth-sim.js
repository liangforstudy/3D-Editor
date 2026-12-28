// The tablecloth's movement: position based dynamics (XPBD) with small substeps, in typed arrays. No drawing in here.
// The cloth is rings of points round the middle, more points on the outer rings, so the folds that hang are the finest part.
// Runs in fixed 1/60 s steps with no chance in it: the same calls always give the same cloth.
import {TABLE} from './layout.js';
const TAU=Math.PI*2, STEP=1/60, G=9.81;
// o: {r, top, rim: rounding of the table's edge, gap: cloth's middle above the wood, sectors, hem(angle)->how far the cloth reaches from the middle,
//     skirt(y)->radius of the under-skirt, substeps}
export function clothSim(o){ const {r,top,rim=.018,gap=.005,sectors=160,hem,skirt,substeps=8}=o, rc=r-rim, yc=top-rim, R=rim+gap;
  // --- points
  const inner=[[0,1],[.1,sectors/16],[.2,sectors/8],[.3,sectors/4],[.42,sectors/4],[.54,sectors/2],[.64,sectors/2],[.71,sectors],[.76,sectors]], HANG=11, rings=[];
  let N=0; for(const [s,n] of inner){ rings.push({start:N,n,s}); N+=n; } for(let i=0;i<=HANG;i++){ rings.push({start:N,n:sectors,t:i/HANG}); N+=sectors; }
  const x=new Float32Array(N*3), p=new Float32Array(N*3), v=new Float32Array(N*3), nr=new Float32Array(N*3), rest=new Float32Array(N*2), dist=new Float32Array(N), before=new Float32Array(N*3), from=new Float32Array(N*3);
  const first=rings[inner.length].start; // the first point of the part that can hang
  for(const g of rings) for(let i=0;i<g.n;i++){ const k=g.start+i,a=i/g.n*TAU,s=g.t===undefined?g.s:.792+(hem(a)-.792)*g.t; dist[k]=s; rest[2*k]=Math.sin(a)*s; rest[2*k+1]=Math.cos(a)*s; }
  // --- links: pairs that keep their distance, and triples that want to be straight
  const pa=[],pb=[],pc=[],bend=[],bc=[]; const link=(a,b,c)=>{ pa.push(a); pb.push(b); pc.push(c); };
  // Every n-th first, then the ones between: working round a ring in order would make the cloth creep round the table. The order must stay the same each time, or it shakes.
  const every=(n,g,f)=>{ for(let k=0;k<n;k++) for(let i=k;i<g.n;i+=n) f(i); };
  rings.forEach((g,j)=>{ const h=rings[j+1], at=(q,i)=>q.start+(i+q.n)%q.n; if(g.n>1) every(2,g,i=>link(at(g,i),at(g,i+1),0));
    if(g.n===sectors) every(4,g,i=>{ bend.push(at(g,i-1),at(g,i),at(g,i+1)); bc.push(0); });
    if(!h) return; if(g.n===1) for(let i=0;i<h.n;i++) link(g.start,h.start+i,0);
    else if(g.n===h.n) every(2,g,i=>{ link(at(g,i),at(h,i),0); link(at(g,i),at(h,i+1),1); link(at(g,i+1),at(h,i),1); });
    else for(let i=0;i<g.n;i++){ link(at(g,i),at(h,2*i),0); link(at(g,i),at(h,2*i+1),1); link(at(g,i+1),at(h,2*i+1),1); }
    const f=rings[j-1]; if(f&&g.t!==undefined&&f.n===g.n) for(let i=0;i<g.n;i++){ bend.push(at(f,i),at(g,i),at(h,i)); bc.push(1); } });
  const M=pa.length, A=Uint16Array.from(pa), B=Uint16Array.from(pb), L=new Float32Array(M), K=new Float32Array(M), T=Uint16Array.from(bend), Q=new Float32Array(bc.length), h=STEP/substeps;
  // softness: threads hardly stretch, the weave shears a little, and the fabric bends as a heavy one does
  for(let i=0;i<M;i++){ L[i]=Math.hypot(rest[2*A[i]]-rest[2*B[i]],rest[2*A[i]+1]-rest[2*B[i]+1]); K[i]=(pc[i]?2e-5:1e-7)/(h*h); }
  for(let i=0;i<Q.length;i++) Q[i]=(bc[i]?o.bendDown??4e-3:o.bendRound??7e-3)/(h*h);
  // left and right, in and out: used for the way the cloth faces
  const nb=new Uint16Array(N*4); rings.forEach((g,j)=>{ const u=rings[Math.max(0,j-1)],d=rings[Math.min(rings.length-1,j+1)]; for(let i=0;i<g.n;i++){ const k=4*(g.start+i), to=q=>q.start+Math.round(i*q.n/g.n)%q.n; nb[k]=g.start+(i+g.n-1)%g.n; nb[k+1]=g.start+(i+1)%g.n; nb[k+2]=to(u); nb[k+3]=to(d); } });
  let caps=new Float32Array(0), quiet=0, awakeFor=0, lift=-1, left=0, wind=0, clock=0, held=null;
  const S={x,before,rings,count:N,rest,dist,first,awake:false,alpha:1,speed:0};
  function face(){ for(let i=0;i<N;i++){ const a=3*nb[4*i],b=3*nb[4*i+1],c=3*nb[4*i+2],d=3*nb[4*i+3], ux=x[b]-x[a],uy=x[b+1]-x[a+1],uz=x[b+2]-x[a+2],wx=x[d]-x[c],wy=x[d+1]-x[c+1],wz=x[d+2]-x[c+2];
      let X=wy*uz-wz*uy,Y=wz*ux-wx*uz,Z=wx*uy-wy*ux; const l=Math.sqrt(X*X+Y*Y+Z*Z); if(l>1e-12){ X/=l;Y/=l;Z/=l; } else { X=0;Y=1;Z=0; } nr[3*i]=X; nr[3*i+1]=Y; nr[3*i+2]=Z; } }
  function links(){ for(let i=0;i<M;i++){ const a=3*A[i],b=3*B[i]; const X=x[a]-x[b],Y=x[a+1]-x[b+1],Z=x[a+2]-x[b+2],l=Math.sqrt(X*X+Y*Y+Z*Z); if(l<1e-9) continue;
      const s=(l-L[i])/((2+K[i])*l), dx=X*s,dy=Y*s,dz=Z*s; x[a]-=dx;x[a+1]-=dy;x[a+2]-=dz;x[b]+=dx;x[b+1]+=dy;x[b+2]+=dz; } }
  function bends(){ for(let i=0,n=Q.length;i<n;i++){ const a=3*T[3*i],b=3*T[3*i+1],c=3*T[3*i+2],w=1/(6+Q[i]), X=(x[a]+x[c]-2*x[b])*w,Y=(x[a+1]+x[c+1]-2*x[b+1])*w,Z=(x[a+2]+x[c+2]-2*x[b+2])*w;
      x[a]-=X;x[a+1]-=Y;x[a+2]-=Z;x[c]-=X;x[c+1]-=Y;x[c+2]-=Z;x[b]+=2*X;x[b+1]+=2*Y;x[b+2]+=2*Z; } }
  // Rubbing: the slide along the surface since the last substep is stopped, or shortened by mu times how deep the point was pushed in.
  function rub(k,nx,ny,nz,depth,mu){ let X=x[k]-p[k],Y=x[k+1]-p[k+1],Z=x[k+2]-p[k+2]; const d=X*nx+Y*ny+Z*nz; X-=d*nx;Y-=d*ny;Z-=d*nz; const l=Math.sqrt(X*X+Y*Y+Z*Z); if(l<1e-12) return; const f=Math.min(1,mu*depth/l); x[k]-=X*f;x[k+1]-=Y*f;x[k+2]-=Z*f; }
  function capsules(){ for(let c=0;c<caps.length;c+=8){ const ax=caps[c],ay=caps[c+1],az=caps[c+2],bx=caps[c+3],by=caps[c+4],bz=caps[c+5],rr=caps[c+6],ll=caps[c+7]; const x0=Math.min(ax,ax+bx)-rr,x1=Math.max(ax,ax+bx)+rr,z0=Math.min(az,az+bz)-rr,z1=Math.max(az,az+bz)+rr;
      for(let k=0;k<3*N;k+=3){ const X=x[k],Z=x[k+2]; if(X<x0||X>x1||Z<z0||Z>z1) continue; let dx=X-ax,dy=x[k+1]-ay,dz=Z-az; const t=Math.max(0,Math.min(1,(dx*bx+dy*by+dz*bz)/ll)); dx-=t*bx;dy-=t*by;dz-=t*bz; const d2=dx*dx+dy*dy+dz*dz; if(d2>=rr*rr||d2<1e-12) continue;
        const d=Math.sqrt(d2),e=(rr-d)*Math.min(1,.0025/(rr-d)); dx/=d;dy/=d;dz/=d; x[k]+=dx*e;x[k+1]+=dy*e;x[k+2]+=dz*e; rub(k,dx,dy,dz,e,.3); } } } // at most 2.5 mm a substep: a limb that starts inside the cloth eases it out
  function table(){ for(let k=0;k<3*N;k+=3){ const X=x[k],Y=x[k+1],Z=x[k+2]; if(Y>yc+R) continue; const q=Math.sqrt(X*X+Z*Z);
      if(q<=rc&&Y>yc-.06){ const e=yc+R-Y; x[k+1]=yc+R; rub(k,0,1,0,e+2e-5,1.2); continue; }
      const nx=X/q,nz=Z/q; if(q<rc+R){ const a=q-rc,b=Y-yc; if(b>0){ const d=Math.sqrt(a*a+b*b); if(d<R&&d>1e-9){ const e=R-d,n=a/d,m=b/d; x[k]+=nx*n*e;x[k+2]+=nz*n*e;x[k+1]+=m*e; rub(k,nx*n,m,nz*n,e,.7); } continue; } }
      const s=Y>yc-.02?rc+R:skirt(Y)+gap; if(q<s){ const e=s-q; x[k]+=nx*e;x[k+2]+=nz*e; rub(k,nx,0,nz,e,.35); } } }
  function substep(damp,air){ const keep=Math.exp(-damp*h);
    for(let i=0;i<N;i++){ const k=3*i; let X=v[k]*keep,Y=v[k+1]*keep,Z=v[k+2]*keep; const nx=nr[k],ny=nr[k+1],nz=nr[k+2]; let d=X*nx+Y*ny+Z*nz; d*=1-Math.exp(-air*h); X-=nx*d;Y-=ny*d;Z-=nz*d; Y-=G*h;
      if(wind&&i>=first){ const w=wind*h*(Math.sin(clock*1.7+rest[2*i]*4)+Math.sin(clock*2.9+rest[2*i+1]*5+1)); X+=w*nx;Z+=w*nz; }
      p[k]=x[k];p[k+1]=x[k+1];p[k+2]=x[k+2]; x[k]+=X*h;x[k+1]+=Y*h;x[k+2]+=Z*h; }
    // The part lying on the table creeps back to its own place, so the cloth never wanders off.
    for(let i=0;i<first;i++){ const k=3*i; x[k]+=(rest[2*i]-x[k])*.004; x[k+2]+=(rest[2*i+1]-x[k+2])*.004; }
    links(); bends(); if(held) pull(); if(caps.length) capsules(); table();
    const lim=6*h; for(let i=0;i<3*N;i+=3){ let X=x[i]-p[i],Y=x[i+1]-p[i+1],Z=x[i+2]-p[i+2]; const l=Math.sqrt(X*X+Y*Y+Z*Z); if(l>lim){ const s=lim/l; X*=s;Y*=s;Z*=s; } v[i]=X/h;v[i+1]=Y/h;v[i+2]=Z/h; } }
  function pull(){ for(const [i,w,ox,oy,oz] of held.points){ const k=3*i,s=.12*w; x[k]+=(held.to[0]+ox-x[k])*s; x[k+1]+=(held.to[1]+oy-x[k+1])*s; x[k+2]+=(held.to[2]+oz-x[k+2])*s; } }
  // Lifting for drop(): not simulated. The middle goes up first and the edge follows, spreading out nearly flat.
  const RISE=.5, LAG=.18, ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
  function rise(){ lift+=STEP; const wave=o.wave||(()=>0); for(let i=0;i<N;i++){ const k=3*i,s=dist[i],e=ease((lift-LAG*s*s)/RISE),a=Math.atan2(rest[2*i],rest[2*i+1]),out=Math.max(0,s-.55),w=wave(a)*out*.08, m=1-.03*out-.05*s*s;
      const X=rest[2*i]*m,Y=top+S.height-.2*s*s+w,Z=rest[2*i+1]*m, f=Math.sin(e*Math.PI)*.05*s; x[k]=from[k]+(X-from[k])*e; x[k+1]=from[k+1]+(Y-from[k+1])*e-f; x[k+2]=from[k+2]+(Z-from[k+2])*e; }
    if(lift>=RISE+LAG*1.35){ lift=-1; v.fill(0); awakeFor=0; } }
  function step(){ before.set(x); clock+=STEP; if(lift>=0) return rise(); awakeFor+=STEP; const t=awakeFor, slow=held||wind?0:Math.max(0,t-2.2)*2.5; // tires after a while, so that it always comes to rest
    face(); for(let s=0;s<substeps;s++) substep(.9+slow,7); let m=0; for(let i=0;i<3*N;i++){ const a=v[i]<0?-v[i]:v[i]; if(a>m) m=a; } S.speed=m; quiet=m<.02+slow*.01&&!held&&!wind?quiet+1:0; if(quiet>20){ S.awake=false; quiet=0; v.fill(0); before.set(x); } }
  // Someone sat down: where a thigh goes through the hanging part, start the cloth lying over it. Pushing alone would leave it caught between the thigh and the skirt.
  function laps(){ for(let i=0;i<sectors;i++){ const a=i/sectors*TAU,sx=Math.sin(a),sz=Math.cos(a); let H=-1; for(let c=0;c<caps.length;c+=8) for(let q=r;q<r+.16;q+=.02){ const X=sx*q-caps[c],Z=sz*q-caps[c+2],bx=caps[c+3],by=caps[c+4],bz=caps[c+5],m=bx*bx+bz*bz; if(m<by*by) continue; const t=Math.max(0,Math.min(1,(X*bx+Z*bz)/m)),d2=(X-t*bx)**2+(Z-t*bz)**2,R2=caps[c+6]**2; if(d2<R2) H=Math.max(H,caps[c+1]+t*by+Math.sqrt(R2-d2)); }
      if(H<0||H>yc-.02||x[3*(N-sectors+i)+1]>H) continue; const down=yc-H-.004; for(let k=first+i;k<N;k+=sectors){ const l=dist[k]-.82; if(l<=down) continue; const q=r+gap+.004+l-down; x[3*k]=sx*q; x[3*k+1]=H+.004; x[3*k+2]=sz*q; v[3*k]=v[3*k+1]=v[3*k+2]=0; } } }
  const wake=S.wake=()=>{ S.awake=true; quiet=0; awakeFor=0; };
  S.height=.5; S.step=()=>{ if(S.awake) step(); };
  S.advance=dt=>{ if(!S.awake) return false; left=Math.min(left+dt,3*STEP); while(left>=STEP&&S.awake){ step(); left-=STEP; } S.alpha=S.awake?left/STEP:1; if(!S.awake) left=0; return true; };
  S.drop=(height=.5)=>{ held=null; S.height=height; from.set(x); lift=0; wake(); };
  S.set=a=>{ x.set(a); before.set(a); v.fill(0); };
  S.flat=height=>{ S.height=height; from.set(x); lift=10; rise(); lift=-1; wake(); };
  S.setCapsules=list=>{ caps=new Float32Array(list.flatMap(({a,b,r})=>{ const g=q=>Array.isArray(q)?q:[q.x,q.y,q.z],[ax,ay,az]=g(a),[bx,by,bz]=g(b),d=[bx-ax,by-ay,bz-az]; return [ax,ay,az,...d,r+gap,Math.max(1e-9,d[0]**2+d[1]**2+d[2]**2)]; })); laps(); wake(); };
  S.breeze=a=>{ wind=a*.8; if(a) wake(); else if(S.awake) wake(); };
  // Grab the points near q. The hand can only go as far as the cloth reaches from the table's edge, so nothing is pulled off the table.
  S.grab=(q,size=.07)=>{ const points=[]; let near=-1,best=9; for(let i=first+sectors;i<N;i++){ const k=3*i,d=Math.hypot(x[k]-q[0],x[k+1]-q[1],x[k+2]-q[2]); if(d<best){ best=d; near=i; } if(d<size) points.push([i,(1-(d/size)**2)**2,x[k]-q[0],x[k+1]-q[1],x[k+2]-q[2]]); }
    if(!points.length){ const k=3*near; points.push([near,1,x[k]-q[0],x[k+1]-q[1],x[k+2]-q[2]]); } const a=Math.atan2(x[3*near],x[3*near+2]); held={points,to:[...q],edge:[Math.sin(a)*(r+gap),yc,Math.cos(a)*(r+gap)],reach:Math.max(.05,(dist[near]-r)*1.02)}; wake(); };
  // It also stays below the table's edge and near the place it was taken, or the cloth would crumple through itself.
  S.moveTo=q=>{ if(!held) return; const e=held.edge,c=r+gap,ox=e[0]/c,oz=e[2]/c,X=q[0]-e[0],Z=q[2]-e[2],side=Math.max(-.06,Math.min(.06,X*oz-Z*ox)),out=Math.max(0,X*ox+Z*oz),d=[ox*out+oz*side,Math.min(-.07,q[1]-e[1]),oz*out-ox*side],l=Math.hypot(...d),s=Math.min(1,held.reach/l); held.to=[e[0]+d[0]*s,e[1]+d[1]*s,e[2]+d[2]*s]; };
  S.release=()=>{ held=null; wake(); };
  S.push=(q,dir,speed=1.6,size=.2)=>{ for(let i=first;i<N;i++){ const k=3*i,d=Math.hypot(x[k]-q[0],x[k+1]-q[1],x[k+2]-q[2]); if(d<size){ const w=speed*(1-(d/size)**2)**2; v[k]+=dir[0]*w; v[k+1]+=dir[1]*w; v[k+2]+=dir[2]*w; } } wake(); };
  for(let i=0;i<N;i++){ x[3*i]=rest[2*i]; x[3*i+1]=yc+R; x[3*i+2]=rest[2*i+1]; } before.set(x); return S; }
// The main table's cloth: a square with very round corners, a corner to the front right, so that the hem rises and dips. wave: where drop() starts the folds.
export const underSkirt=y=>.775+(TABLE.top-y)*.03;
export const MAIN={r:TABLE.r,top:TABLE.top,hem:a=>1.1+.045*Math.cos(4*(a-.45))+.012*Math.sin(3*a+1),skirt:underSkirt,wave:a=>Math.sin(17*a+.8*Math.sin(2*a+1)+.5*Math.sin(5*a))+.4*Math.sin(11*a+2)};
// cloth-rest.js holds the settled cloth, so nothing has to be worked out when the page opens. After changing anything here, write it again:
// node -e "import('./cloth-sim.js').then(m=>fs.writeFileSync('cloth-rest.js',m.bake()))"
export const FINE=20000;
export function bake(){ const s=clothSim(MAIN); s.flat(.5); for(let i=0;i<900&&s.awake;i++) s.step(); const q=Int16Array.from(s.x,a=>Math.round(a*FINE)); let t=''; for(const b of new Uint8Array(q.buffer)) t+=String.fromCharCode(b); return `// The settled tablecloth, made by bake() in cloth-sim.js. Whole numbers of 1/${FINE} m.\nexport default '${btoa(t)}';\n`; }
