// bucket: a small blue bucket that stands on the grass. Her colours run into it, her eyes look out of it, and it gets kicked. No drawing in here.
export const TALL=.24, LOW=.098, WIDE=.138, SPOT=[2.86,.35], FULL=.185;   // height, radius at the bottom and at the top, where it stands (x, z), how high the paint gets
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]], turn=(q,v)=>{ const [x,y,z,w]=q, a=2*(y*v[2]-z*v[1]), b=2*(z*v[0]-x*v[2]), c=2*(x*v[1]-y*v[0]); return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]; };
export function createBucket(){ const B={x:0,y:0,z:0,q:[0,0,0,1],level:0,has:[0,0,0,0,0],eyes:0,lids:.5,grab:0,time:0,kicked:null,streams:[]};
  B.reset=()=>{ Object.assign(B,{x:SPOT[0],y:0,z:SPOT[1],q:[0,0,0,1],level:0,eyes:0,lids:.5,grab:0,kicked:null}); B.has.fill(0); B.streams.length=0; };
  // Kicked high on its side: it tips over with its mouth away from him, stays like that while she shoots out and jerks back from it, then drops on its side and rolls aside
  const TIP=57*Math.PI/180;
  B.kick=(dx,dz)=>{ const l=Math.hypot(dx,dz); B.kicked={t:0,x:B.x,z:B.z,dx:dx/l,dz:dz/l}; B.level=0; B.eyes=0; B.has.fill(0); B.streams.length=0; };
  // carried by its handle: `hand` is where the hand is, k how far it has been picked up (0 as it lay, 1 hanging upright)
  B.carry=(hand,k)=>{ if(B.kicked){ B.kicked=null; B.lay=[B.x,B.y,B.z,...B.q]; } const l=B.lay, e=[hand[0],hand[1]-(TALL-.026+(WIDE+.017)*1.02),hand[2]], s=l[6]<0?-1:1, q=[l[3]*(1-k),l[4]*(1-k),l[5]*(1-k),l[6]*(1-k)+s*k], m=Math.hypot(...q)||1; B.q=q.map(v=>v/m); B.x=l[0]+(e[0]-l[0])*k; B.y=l[1]+(e[1]-l[1])*k+.05*Math.sin(Math.PI*k); B.z=l[2]+(e[2]-l[2])*k; B.grab=k; };
  B.mouth=()=>({c:B.at([0,TALL*.98,0]),n:turn(B.q,[0,1,0])});
  B.step=dt=>{ B.time+=dt; const k=B.kicked; if(!k||k.t>2.4) return; k.t+=dt; const t=k.t, S=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); }, shake=t>.14&&t<.6?Math.sin(t*70)*.02:0, a=TIP*S(t/.14)+(Math.PI/2+.12-TIP)*S((t-.64)/.2)+shake, roll=S((t-.8)/1.3), ax=[k.dz,0,-k.dx], s=Math.sin(a/2), y=-roll*.5;
    B.q=mul([0,Math.sin(y/2),0,Math.cos(y/2)],[ax[0]*s,0,ax[2]*s,Math.cos(a/2)]); B.q=mul(B.q,[0,Math.sin(roll*2.4),0,Math.cos(roll*2.4)]);
    let low=9; const m=turn(B.q,[0,TALL/2,0]); for(let i=0;i<20;i++) for(const [r,h] of [[LOW,0],[WIDE+.015,TALL]]) low=Math.min(low,turn(B.q,[Math.cos(i*.314)*r,h,Math.sin(i*.314)*r])[1]);
    const go=.34*S(t/.16)-.2*S((t-.16)/.4), hop=.11*S(t/.12)*(1-S((t-.6)/.22)); B.x=k.x+k.dx*go-m[0]; B.z=k.z+k.dz*go-m[2]+.75*roll; B.y=hop-low; };
  // what is falling into it, as beads of paint: [x,y,z,size,colour]
  B.beads=()=>{ const o=[]; for(const s of B.streams){ const foot=B.y+Math.max(.012,B.level), top=s.y; if(s.drop!==undefined){ o.push([s.x,s.drop,s.z,s.r*1.25,s.tone],[s.x,s.drop+s.r*1.2,s.z,s.r*.7,s.tone]); continue; } const n=Math.min(60,Math.ceil((top-foot)/(s.r*.8))); for(let i=0;i<=n;i++){ const k=i/n, y=top+(foot-top)*k; if(y<s.head) break; const wob=Math.sin(k*9-B.time*17+s.x*90)*.22+Math.sin(k*23-B.time*31)*.12; o.push([s.x+Math.sin(k*5+B.time*3+s.tone)*.003,y,s.z+Math.cos(k*4+B.time*2.3)*.003,s.r*(1.15-.35*k)*(1+wob),s.tone]); } } return o; };
  B.at=v=>{ const p=turn(B.q,v); return [p[0]+B.x,p[1]+B.y,p[2]+B.z]; }; B.reset(); return B; }
