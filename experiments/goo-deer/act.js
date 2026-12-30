// act: what he does while he melts, and how his skeleton comes down with him. He stands, squints up at the sun, and is not impressed.
import {skeleton} from './deer.js';
const mix=(a,b,k)=>a+(b-a)*k, ease=(a,b,x)=>{ x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); }, FRONT=.17, HIND=-.27;
export function createActor(D){ const sk=skeleton(D), A={sk,face:{fed:0,shut:0}}; let front,hind,vf,vh,t,blink,wait;
  const idle=(name,time)=>{ const l=D.idle.joints[name]; if(!l) return null; const f=(time/D.idle.length%1)*l.length, i=Math.floor(f), k=f-i, a=l[i%l.length], b=l[(i+1)%l.length]; return [0,1,2].map(c=>mix(a[c],b[c],k)); };
  const names=[...new Set([...Object.keys(D.idle.joints),...Object.keys(D.stand)])], legs=/Shoulder|Knee|Fetlock|Hip|Stifle|Hock|fetlock/;
  function pose(goo){ const T=goo.melted, up=ease(1.6,2.6,t)*(1-ease(4.4,5.4,t)), fed=ease(4.6,5.6,t), tired=ease(.05,.6,T), E={}, add=(n,x,y=0,z=0)=>{ const e=E[n]||=[0,0,0]; e[0]+=x; e[1]+=y; e[2]+=z; };
    for(const n of names){ const q=idle(n,t), s=D.stand[n]; if(legs.test(n)) E[n]=[...(s||[0,0,0])]; else if(q) E[n]=q.map(x=>x*(1-.6*tired)); }
    const drop=front-hind, pitch=-Math.atan2(drop,FRONT-HIND)*180/Math.PI;   // hind end lower: he sits
    add('Neck',-9*up+10*tired-pitch*.55,0,0); add('Neck 2',-6*up+4*tired-pitch*.25); add('Head',-17*up+9*tired-pitch*.2+3*fed,16*fed*(1-.4*tired),5*fed+9*tired);
    for(const [s,g] of [[' L',1],[' R',-1]]){ add('Ear'+s,-6*tired,0,g*(-14*fed-26*tired)); add('Ear mid'+s,0,0,g*(-10*tired)); } const sit=ease(.012,.1,T), low=ease(.55,.8,T); for(const s of [' L',' R']){ add('Hip'+s,-60*sit); add('Stifle'+s,112*sit); add('Hock'+s,-98*sit); } add('Head',-26*low,-6*low); add('Neck 2',-8*low); add('Tail',-18*fed-46*tired); add('Tail 2',-10*fed-20*tired);
    A.face.fed=fed; A.face.shut=Math.max(.75*up,.13*fed+.17*tired,blink>0?Math.sin(Math.min(1,blink/.2)*Math.PI):0);
    // The hips are the root: turn about them, then move so that both ends are at their own height.
    const mid=(front*-HIND+hind*FRONT)/(FRONT-HIND); const roll=5*tired; sk.set(E,{at:[0,mid,0],pitch,roll,hinge:.5}); A.pitch=pitch; }
  const place=goo=>out=>{ sk.carry(D.dpos,D.dsi,D.dsw,out); };
  // The lowest solid bit at each end stands on the floor. When it melts, that end comes down to the next.
  function stand(goo,dt){ let lf=9,lh=9; const {m,aim,free}=goo; for(let i=0;i<D.drops;i++) if(!free[i]&&m[i]<.5){ const y=aim[i*3+1]; if(D.dpos[i*3+2]>-.05){ if(y<lf) lf=y; } else if(y<lh) lh=y; }
    if(lh===9) lh=lf; if(lf===9) lf=lh; if(lf===9) return; const fall=(gap,v)=>{ gap-=goo.LOW; return gap>0?Math.min(v+.9*dt,Math.min(.34,gap*7)):gap*6; }; vf=fall(lf,vf); vh=fall(lh,vh); front-=vf*dt; hind-=vh*dt; const d=front-hind; if(d>.27) front=hind+.27; if(d<-.06) hind=front+.06; }
  A.reset=goo=>{ front=hind=0; vf=vh=0; t=0; blink=0; wait=2; pose(goo); goo.reset(place(goo)); };
  A.step=(goo,sun,dt=1/60)=>{ t+=dt; if(blink>0) blink-=dt; else if((wait-=dt)<0){ blink=.2; wait=2.5+(t*7.3%1)*3; } pose(goo); goo.step(sun,place(goo)); stand(goo,dt); };
  A.info=()=>({front,hind,t,pitch:A.pitch}); return A; }
