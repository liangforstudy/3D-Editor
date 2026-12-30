// cone: a vanilla ice cream. He holds it, lets go of it, it lands in the paint, and goes into the towel with the rest of her. After that it is part of her, and never seen again. No drawing in here.
export const SCOOP=.056, HIGH=.165;   // size of the scoop, height of the wafer
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]], about=(x,y,z,a)=>{ const l=Math.hypot(x,y,z)||1, s=Math.sin(a/2)/l; return [x*s,y*s,z*s,Math.cos(a/2)]; };
export function createCone(goo){ const K={state:'none',at:[0,0,0],q:[0,0,0,1],v:[0,0,0],t:0,splat:0,licked:0};   // at: the tip of the wafer. splat: 0 a round scoop, 1 flat on the ground
  K.reset=()=>Object.assign(K,{state:'none',t:0,splat:0,licked:0});
  K.hold=(at,yaw,tilt)=>{ K.state='held'; K.at=at; K.q=mul([0,Math.sin(yaw/2),0,Math.cos(yaw/2)],about(1,0,0,-tilt)); };
  K.letGo=(vx,vy,vz)=>{ if(K.state!=='held') return; K.state='flying'; K.v=[vx,vy,vz]; K.t=0; K.from=K.q; K.axis=[K.v[2],0,-K.v[0]]; };
  K.step=dt=>{ K.t+=dt; if(K.state==='flying'){ K.v[1]-=7*dt; for(let c=0;c<3;c++) K.at[c]+=K.v[c]*dt; const air=.95, u=Math.min(1,K.t/air); K.q=mul(about(...K.axis,u*Math.PI*3),K.from); const flat=.012; if(K.v[1]<0&&K.at[1]<HIGH+SCOOP*1.1+flat){ K.state='lying'; K.t=0; K.q=mul(about(...K.axis,Math.PI*1.06),[0,0,0,1]); K.at[1]=HIGH+SCOOP*1.1; const [x,,z]=K.at; if(goo) for(let i=0;i<9;i++){ const a=i*.7, r=.035+.03*((i*.618)%1); goo.add([x+Math.cos(a)*r,.03,z+Math.sin(a)*r],[Math.cos(a)*.5,.2,Math.sin(a)*.5],4,.75); } } }
    else if(K.state==='lying'){ K.splat=Math.min(1,K.splat+dt*(K.t<.2?4:.25)); K.at[1]=HIGH*.98+SCOOP*(1.35-.45*K.splat); } };
  return K; }
