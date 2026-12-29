// Standing on two feet. A reflex (worked out, not learned) holds him still while he is nearly balanced. A trained brain catches him when he is knocked off balance.
// The reflex only gives orders to his own muscles, the same way the brain does. Made by ../training/two-feet/standing/stances.py.
const HALF=[0,1,2,3,4,5,12,13,14,15,16,17,6,7,8,9,10,11], clamp=(x,a,b)=>x<a?a:x>b?b:x;      // the other dog is this one turned over, so left and right swap
const mul=([a,b,c,d],[e,f,g,h])=>[a*e-b*f-c*g-d*h,a*f+b*e+c*h-d*g,a*g-b*h+c*e+d*f,a*h+b*g-c*f+d*e];
export function unpackStances(o){ const bin=atob(o.data), u=new Uint8Array(bin.length); for(let i=0;i<u.length;i++) u[i]=bin.charCodeAt(i); const f=new Float32Array(u.buffer), W=f.length/o.count; return Array.from({length:o.count},(_,i)=>{ const r=f.subarray(i*W,i*W+W); return {f:r.subarray(0,2),q:r.subarray(2,45),u:r.subarray(45,55),K:r.subarray(55,895),P:r.subarray(895,4465)}; }); }
export function makeReflex(M,D,ST,UPK,DNK){
  const nb=[...Array(M.nbody).keys()].map(b=>M.body(b).name), id=n=>nb.indexOf(n), waist=id('waist'), feet=['BL','BR','TL','TR'].map(k=>{ const own=[id(k[0]+'foot'+k[1]),id(k[0]+'toe'+k[1])], g=[]; for(let i=1;i<M.ngeom;i++) if(own.includes(M.geom_bodyid[i])&&M.geom_type[i]===2&&Math.abs(M.geom_size[3*i]-.035)<1e-6) g.push([i,M.geom_bodyid[i]===own[1]?1:-1]); return g; });
  const b=new Float64Array(84), R={g:1,V:0,hold:true,st:-1,feet};
  R.reset=()=>{ R.g=0; R.V=9; R.hold=false; R.st=-1; };
  R.take=()=>{ R.g=1; R.V=0; R.hold=true; R.st=-1; };      // he arrives nearly balanced: the reflex holds him straight away
  R.rest=()=>{ R.hold=false; R.st=-1; R.V=9; R.g=Math.max(0,R.g-.34); };      // too far from standing: the reflex lets go
  R.order=(B,soft)=>{ const X=D.geom_xpos, qp=D.qpos, qv=D.qvel, s1=B?-1:1; let q=[qp[3],qp[4],qp[5],qp[6]]; if(B) q=mul(q,[0,1,0,0]); const p=[[0,0],[0,0]]; let hx=0, hy=0; [B?3:0,B?2:1].forEach((f,w)=>{ for(const [g,t] of feet[f]){ p[w][0]+=X[3*g]/4; p[w][1]+=X[3*g+1]/4; hx+=t*X[3*g]; hy+=t*X[3*g+1]; } });
    const y=Math.atan2(hy,hx), c=Math.cos(y), s=Math.sin(y), mx=(p[0][0]+p[1][0])/2, my=(p[0][1]+p[1][1])/2, dx=p[0][0]-p[1][0], dy=p[0][1]-p[1][1], fx=c*dx+s*dy, fy=-s*dx+c*dy, qq=mul([Math.cos(y/2),0,0,-Math.sin(y/2)],q);
    const x0=qp[0]-mx, y0=qp[1]-my; b[0]=c*x0+s*y0; b[1]=-s*x0+c*y0; b[2]=qp[2]; b[42]=c*qv[0]+s*qv[1]; b[43]=-s*qv[0]+c*qv[1]; b[44]=qv[2]; b[45]=qv[3]; b[46]=s1*qv[4]; b[47]=s1*qv[5];
    for(let h=0;h<2;h++) for(let j=0;j<18;j++){ const src=B?18*(1-h)+HALF[j]:18*h+j, g=B&&j===5?-1:1; b[6+18*h+j]=g*qp[7+src]; b[48+18*h+j]=g*qv[6+src]; }
    // the stance nearest to how his feet are; he sticks to it until his feet have really moved
    const far=i=>Math.hypot(ST[i].f[0]-fx,ST[i].f[1]-fy); const n=R.n??ST.length; let near=0; for(let i=1;i<n;i++) if(far(i)<far(near)) near=i; if(R.st<0||far(R.st)>=far(near)+.05) R.st=near; const S=ST[R.st], a=S.q; let d=mul([a[3],-a[4],-a[5],-a[6]],qq); if(d[0]<0) d=d.map(v=>-v); const sn=Math.hypot(d[1],d[2],d[3]), k=sn<1e-9?2:2*Math.atan2(sn,d[0])/sn;
    for(let i=0;i<3;i++){ b[i]-=a[i]; b[3+i]=d[1+i]*k; } for(let i=0;i<36;i++) b[6+i]-=a[7+i]; let v=0; for(let i=0,n=0;i<84;i++) for(let j=i;j<84;j++) v+=(i===j?1:2)*S.P[n++]*b[i]*b[j]; R.V=Math.log(Math.max(v,0)+1e-9);
    if(R.hold?R.V>3.4:R.V<2) R.hold=!R.hold; R.g+=clamp((R.hold?1:0)-R.g,-.34,.2);
    return Array.from({length:10},(_,i)=>{ let u=S.u[i]; for(let j=0;j<84;j++) u-=S.K[84*i+j]*b[j]; u/=u>0?UPK[i]:DNK[i]; return clamp((u-.5*soft[i])/.5,-2,2); }); };
  // R.n: use only the first n stances. The last two stand on the sides of his paws, so the flat-paws brain goes without them.
  R.up=B=>(B?-1:1)*D.xmat[9*waist+8];
  return R; }
