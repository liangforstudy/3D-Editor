// Spots that stay round. Skin stretches when he changes pose or a slider changes his body, and a spot
// painted round at rest turns into a streak. For each spot this measures the stretch in every pose, then
// draws it at rest slightly squashed the other way, and nudges it off a crease, so its worst pose is as round as possible.
const sub=(a,b)=>a.map((x,i)=>x-b[i]), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.sqrt(dot(a,a)), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], unit=a=>{ const l=len(a)||1; return a.map(x=>x/l); };
const mid=s=>s.at||s.from.map((v,i)=>(v+s.to[i])/2);
// How long against how wide a 2x2 form [a,b,c] (axx, axy, ayy) is.
const long=([a,b,c])=>{ const m=(a+c)/2, d=Math.hypot((a-c)/2,b); return Math.sqrt((m+d)/Math.max(1e-12,m-d)); };
// M (stretch, measured on the skin) applied to an ellipse: k times as long as wide, at angle t.
const shown=([a,b,c],k,t)=>{ const x=[Math.cos(t),Math.sin(t)], y=[-x[1],x[0]], q=(u,v)=>a*u[0]*v[0]+b*(u[0]*v[1]+u[1]*v[0])+c*u[1]*v[1], r=Math.sqrt(k); return long([q(x,x)*r*r,q(x,y),q(y,y)/r/r]); };
// P: points at rest, F: triangles, poses: the same points in each pose.
export function measure(P,F,poses){ const n=F.length/3, C=new Float64Array(n*3), N=new Float64Array(n*3), A=new Float64Array(n), at=(Q,i)=>[Q[i*3],Q[i*3+1],Q[i*3+2]];
  for(let f=0;f<n;f++){ const a=at(P,F[f*3]),b=at(P,F[f*3+1]),c=at(P,F[f*3+2]), x=cross(sub(b,a),sub(c,a)), l=len(x); A[f]=l/2; for(let i=0;i<3;i++){ C[f*3+i]=(a[i]+b[i]+c[i])/3; N[f*3+i]=l?x[i]/l:0; } }
  const near=(p,r)=>{ const o=[]; for(let f=0;f<n;f++){ const x=C[f*3]-p[0],y=C[f*3+1]-p[1],z=C[f*3+2]-p[2]; if(x*x+y*y+z*z<r*r) o.push(f); } return o; };
  const closest=p=>{ let b=0,m=1e9; for(let f=0;f<n;f++){ const d=(C[f*3]-p[0])**2+(C[f*3+1]-p[1])**2+(C[f*3+2]-p[2])**2; if(d<m&&A[f]>1e-12) m=d,b=f; } return b; };
  return {closest,point:f=>at(C,f),
    // The average stretch of the skin around p in every pose, in the flat plane (u,v) of the skin there.
    patch(p,r){ const T=near(p,Math.max(r,.012)), c=closest(p), nc=at(N,c); let m=[0,0,0]; const use=(T.length?T:[c]).filter(f=>dot(at(N,f),nc)>.3); for(const f of use) for(let i=0;i<3;i++) m[i]+=N[f*3+i]*A[f]; m=unit(m); const u=unit(cross(Math.abs(m[1])<.9?[0,1,0]:[1,0,0],m)), v=cross(m,u);
      return {u,v,M:poses.map(Q=>{ const S=[0,0,0]; let w=0; for(const f of use){ const i=[F[f*3],F[f*3+1],F[f*3+2]], a=at(P,i[0]), e=sub(at(P,i[1]),a), g=sub(at(P,i[2]),a), a2=at(Q,i[0]), E=sub(at(Q,i[1]),a2), G=sub(at(Q,i[2]),a2), ex=dot(e,u),ey=dot(e,v),gx=dot(g,u),gy=dot(g,v), D=ex*gy-gx*ey; if(Math.abs(D)<1e-14) continue;
          const jx=E.map((x,k)=>(x*gy-G[k]*ey)/D), jy=E.map((x,k)=>(G[k]*ex-x*gx)/D); S[0]+=dot(jx,jx)*A[f]; S[1]+=dot(jx,jy)*A[f]; S[2]+=dot(jy,jy)*A[f]; w+=A[f]; } return S.map(x=>x/(w||1)); })}; }}; }
// The spot as it is now, as [k, t] in a patch: how long, which way, and its half sizes.
const drawn=(s,q)=>{ if(s.at) return {k:1,t:0,R:s.r}; const d=sub(s.to,s.from), x=dot(d,q.u), y=dot(d,q.v), h=Math.hypot(x,y)/2; return {k:(s.r+h)/s.r,t:Math.atan2(y,x),R:Math.sqrt(s.r*(s.r+h))}; };
export const worst=(s,g)=>{ const q=g.patch(mid(s),(s.r||0)*1.1), o=drawn(s,q); return Math.max(...q.M.map(M=>shown(M,o.k,o.t))); };
export function roundSpots(shapes,g,{limit=1.45,most=2,move=.045,gap=.008,from=0,loose=[]}={}){ // starts at spot number `from`; `loose`: how much longer than wide is fine in each pose, where it matters less
  const f3=a=>a.map(x=>+x.toFixed(4)), out=[...shapes], log=[]; const size=s=>s.at?s.r:s.r+len(sub(s.to,s.from))/2;
  const both=s=>s.mirror?[mid(s),[-mid(s)[0],...mid(s).slice(1)]]:[mid(s)];
  shapes.forEach((s,i)=>{ if(i<from||(!s.at&&s.type!=='capsule')||s.type==='ellipsoid') return; const L=loose, top=loose.length?most*1.25:most, before=worst(s,g); if(before<limit) return; const q0=g.patch(mid(s),s.r*1.1), o=drawn(s,q0), p0=mid(s); let best=null;
    const tryAt=p=>{ const q=g.patch(p,o.R*1.1); const away=len(sub(p,p0)); let mine=null; for(let k=1;k<=top+1e-6;k+=.1) for(let a=0;a<(k===1?1:18);a++){ const t=a*Math.PI/18, w=Math.max(...q.M.map((M,p)=>shown(M,k,t)/(L[p]||1))), score=w+(k-1)*.12+away*4; if(!mine||score<mine.score) mine={score,w,k,t,q,p}; } if(!best||mine.score<best.score-1e-9) best=mine; };
    tryAt(p0);
    if(best.w>1.4&&move) for(const r of [.5,1]) for(let a=0;a<10;a++){ const t=a*Math.PI/5, p=g.point(g.closest(p0.map((x,j)=>x+(q0.u[j]*Math.cos(t)+q0.v[j]*Math.sin(t))*move*r))); if(out.some((z,j)=>j!==i&&both(z).some(m=>len(sub(m,p))<size(z)+o.R*1.15+gap))||(s.mirror&&Math.abs(p[0])<o.R+gap)) continue; tryAt(p); }
    // Same size on average: skin that grows in some pose starts with a slightly smaller spot.
    const grow=best.q.M.map(M=>Math.sqrt(Math.sqrt(Math.max(1e-9,M[0]*M[2]-M[1]**2)))), R=o.R*Math.min(1.15,Math.max(.75,1/Math.sqrt(Math.max(...grow)*Math.min(...grow)))), r=R/Math.sqrt(best.k), h=r*(best.k-1), d=best.q.u.map((x,j)=>x*Math.cos(best.t)+best.q.v[j]*Math.sin(best.t));
    const c=h<.001?{type:'sphere',at:f3(best.p),r:+r.toFixed(4)}:{type:'capsule',from:f3(best.p.map((x,j)=>x-d[j]*h)),to:f3(best.p.map((x,j)=>x+d[j]*h)),r:+r.toFixed(4)}; if(s.mirror) c.mirror=true;
    const after=worst(c,g); if(after<before-.05){ out[i]=c; log.push([before,after,len(sub(best.p,p0)),mid(s)]); } });
  return {shapes:out,log}; }
