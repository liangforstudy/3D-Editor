// bucket: a small blue bucket that stands on the grass. Her colours run into it, her eyes look out of it, and it gets kicked. No drawing in here.
export const TALL=.24, LOW=.098, WIDE=.138, SPOT=[2.86,.35], FULL=.185;   // height, radius at the bottom and at the top, where it stands (x, z), how high the paint gets
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]], turn=(q,v)=>{ const [x,y,z,w]=q, a=2*(y*v[2]-z*v[1]), b=2*(z*v[0]-x*v[2]), c=2*(x*v[1]-y*v[0]); return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]; };
export function createBucket(){ const B={x:0,y:0,z:0,q:[0,0,0,1],level:0,has:[0,0,0,0,0],eyes:0,lids:.5,time:0,kicked:null,streams:[]};
  B.reset=()=>{ Object.assign(B,{x:SPOT[0],y:0,z:SPOT[1],q:[0,0,0,1],level:0,eyes:0,lids:.5,kicked:null}); B.has.fill(0); B.streams.length=0; };
  // it tumbles off, turning over once and a bit, and stays on its side
  B.kick=(dx,dz)=>{ B.kicked={t:0,x:B.x,z:B.z,dx,dz}; B.level=0; B.eyes=0; B.has.fill(0); B.streams.length=0; };
  B.step=dt=>{ B.time+=dt; const k=B.kicked; if(!k||k.t>1.7) return; k.t+=dt; const u=Math.min(1,k.t/1.6), go=1-(1-u)**2.2, l=Math.hypot(k.dx,k.dz), a=go*Math.PI*2.5, ax=[k.dz/l,0,-k.dx/l], s=Math.sin(a/2); B.q=mul([0,Math.sin(go*.35),0,Math.cos(go*.35)],[ax[0]*s,0,ax[2]*s,Math.cos(a/2)]);
    let low=9; const mid=[0,TALL/2,0], m=turn(B.q,mid); for(let i=0;i<20;i++) for(const [r,y] of [[LOW,0],[WIDE+.008,TALL]]){ const p=turn(B.q,[Math.cos(i*.314)*r,y,Math.sin(i*.314)*r]); low=Math.min(low,p[1]); }
    const t=k.t, hop=t<.62?.34*4*(t/.62)*(1-t/.62):t<.95?.07*4*((t-.62)/.33)*(1-(t-.62)/.33):0; B.x=k.x+k.dx*go-m[0]; B.z=k.z+k.dz*go-m[2]; B.y=hop-low; };
  // what is falling into it, as beads of paint: [x,y,z,size,colour]
  B.beads=()=>{ const o=[]; for(const s of B.streams){ const foot=B.y+Math.max(.012,B.level), top=s.y; if(s.drop!==undefined){ o.push([s.x,s.drop,s.z,s.r*1.25,s.tone],[s.x,s.drop+s.r*1.2,s.z,s.r*.7,s.tone]); continue; } const n=Math.min(60,Math.ceil((top-foot)/(s.r*.8))); for(let i=0;i<=n;i++){ const k=i/n, y=top+(foot-top)*k; if(y<s.head) break; const wob=Math.sin(k*9-B.time*17+s.x*90)*.22+Math.sin(k*23-B.time*31)*.12; o.push([s.x+Math.sin(k*5+B.time*3+s.tone)*.003,y,s.z+Math.cos(k*4+B.time*2.3)*.003,s.r*(1.15-.35*k)*(1+wob),s.tone]); } } return o; };
  B.at=v=>{ const p=turn(B.q,v); return [p[0]+B.x,p[1]+B.y,p[2]+B.z]; }; B.reset(); return B; }
