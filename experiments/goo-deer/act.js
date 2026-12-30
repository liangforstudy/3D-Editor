// act: what the deer does, and how the skeleton comes down as it melts. Stands, squints up at the sun, is not impressed, and goes where you steer.
// On legs it walks with the walk from the recipe. The shorter the legs get, the shorter the steps. With no legs left it inches along like a slug, until there is nothing left.
import {skeleton} from './deer.js'; import {createHooves,STRIDE} from './hooves.js';
const mix=(a,b,k)=>a+(b-a)*k, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), ease=(a,b,x)=>{ x=clamp((x-a)/(b-a),0,1); return x*x*(3-2*x); }, FRONT=.17, HIND=-.27, LEG=.62, PACE=1.2, CRAWL=.17, HOME=2.6, CURVE=.42;   // LEG: how far it sinks until the legs are gone. PACE: steps are a bit quicker than the recipe's. CRAWL: metres a second as a slug. HOME: how far out it may go. CURVE: the tightest curve it walks, in metres; tighter than that it stops and turns with small steps
export function createActor(D){ const sk=skeleton(D), hooves=createHooves(D,sk), A={sk,face:{fed:0,shut:0},x:0,z:0,steer:null,wander:false}; let front,hind,vf,vh,t,blink,wait,yaw,speed,step,go,inch,aim,rest,rnd,spin; const rand=()=>{ rnd=(rnd*1103515245+12345)&0x7fffffff; return rnd/0x7fffffff; };
  const at=(l,f)=>{ f=(f%1+1)%1*l.length; const i=Math.floor(f), k=f-i, a=l[i%l.length], b=l[(i+1)%l.length]; return [0,1,2].map(c=>mix(a[c],b[c],k)); };
  const names=[...new Set([...Object.keys(D.idle.joints),...Object.keys(D.stand),...Object.keys(D.walk.joints)])], legs=/Shoulder|Knee|Fetlock|Hip |Stifle|Hock|fetlock/;
  const left=()=>clamp(1+(front+hind)/2/LEG,0,1), slug=()=>1-ease(.1,.3,left());
  function pose(goo,dt){ const T=goo.melted, sl=slug(), w=go*(1-sl), still=1-go, up=ease(1.6,2.6,t)*(1-ease(4.4,5.4,t))*still, fed=ease(4.6,5.6,t), tired=ease(.05,.6,T), sit=ease(.012,.1,T)*(1-w), low=ease(.55,.8,T), E={}, add=(n,x,y=0,z=0)=>{ const e=E[n]||=[0,0,0]; e[0]+=x; e[1]+=y; e[2]+=z; };
    for(const n of names){ const i=D.idle.joints[n], leg=legs.test(n), a=leg?(D.stand[n]||[0,0,0]):i?at(i,t/D.idle.length).map(x=>x*(1-.6*tired)):[0,0,0], b=D.walk.joints[n]; E[n]=b&&w>0?at(b,step).map((x,c)=>mix(a[c],x,w)):[...a]; }
    for(const s of [' L',' R']){ add('Hip'+s,-60*sit); add('Stifle'+s,112*sit); add('Hock'+s,-98*sit); }
    const pitch=-Math.atan2(front-hind,FRONT-HIND)*180/Math.PI;   // hind end lower: it sits
    add('Neck',-9*up+10*tired-pitch*.55); add('Neck 2',-6*up+4*tired-pitch*.25-8*low); add('Head',-17*up+9*tired-pitch*.2+3*fed-26*low,(16*fed*(1-.4*tired)-6*low)*(1-.7*go),(5*fed+9*tired)*(1-.5*go));
    for(const [s,g] of [[' L',1],[' R',-1]]){ add('Ear'+s,-6*tired,0,g*(-14*fed-26*tired)); add('Ear mid'+s,0,0,g*(-10*tired)); } add('Tail',-18*fed-46*tired); add('Tail 2',-10*fed-20*tired);
    if(sl>0&&go>0){ const a=Math.sin(inch*2*Math.PI)*sl*go, b=Math.sin(inch*2*Math.PI-1.1)*sl*go; add('Spine',11*a); add('Chest',-9*a+6*b); add('Neck',13*b+8*sl*go); add('Neck 2',-7*a); add('Head',-12*b-8*sl*go); }   // inching: a wave from back to front
    // The lids never come further down than this except to blink, so the eyes can always be seen.
    A.face.fed=fed; A.face.shut=Math.max(.2*up,.06*fed+.07*tired,blink>0?Math.sin(Math.min(1,blink/.2)*Math.PI):0);
    // The whole deer is turned and tipped, then moved so that both ends are at their own height.
    const mid=(front*-HIND+hind*FRONT)/(FRONT-HIND); sk.set(E,{at:[A.x,mid,A.z],pitch,yaw:yaw*180/Math.PI,roll:5*tired*(1-go),hinge:.5}); A.pitch=pitch; hooves.plant(goo,dt,{walk:w,round:step,yaw,moving:spin>.15,hold:{front:1-sl,hind:(1-sl)*(1-sit)}}); }
  const place=goo=>out=>{ sk.carry(D.dpos,D.dsi,D.dsw,out); };
  // The lowest solid bit at each end stands on the floor. When it melts, that end comes down to the next.
  function stand(goo,dt){ let lf=9,lh=9; const {m,aim,free}=goo; for(let i=0;i<D.drops;i++) if(!free[i]&&m[i]<.5){ const y=aim[i*3+1]; if(D.dpos[i*3+2]>-.05){ if(y<lf) lf=y; } else if(y<lh) lh=y; }
    if(lh===9) lh=lf; if(lf===9) lf=lh; if(lf===9) return; const fall=(gap,v)=>{ gap-=goo.LOW; return gap>0?Math.min(v+.9*dt,Math.min(.34,gap*7)):gap*6; }; vf=fall(lf,vf); vh=fall(lh,vh); front-=vf*dt; hind-=vh*dt; const d=front-hind; if(d>.27) front=hind+.27; if(d<-.06) hind=front+.06; }
  // Where to: your steering first, then wandering from place to place with a rest in between.
  function will(dt){ if(A.steer) return A.steer; if(!A.wander) return null; if(rest>0){ rest-=dt; return null; } if(!aim||Math.hypot(aim[0]-A.x,aim[1]-A.z)<.25){ if(aim&&rand()<.5) rest=.6+1.4*rand(); const a=rand()*6.283, r=.7+1.3*rand(); aim=[Math.sin(a)*r,Math.cos(a)*r]; } const x=aim[0]-A.x, z=aim[1]-A.z, l=Math.hypot(x,z)||1; return [x/l*.85,z/l*.85]; }
  function move(goo,dt){ let w=goo.melted>=.97?null:will(dt); const L=left(), sl=slug(), most=mix(STRIDE/D.walk.length*PACE*(.3+.7*L),CRAWL,sl), head=goo.melted>.8?.6:1;
    // Near the edge of the world only the part of your push that leads along it counts, so it stops there instead of walking on the spot.
    if(w){ const near=(p,d)=>d*p>0?d*clamp((HOME-Math.abs(p))/.12,0,1):d; w=[near(A.x,w[0]),near(A.z,w[1])]; } const pull=w?Math.min(1,Math.hypot(w[0],w[1])):0; spin=0;
    if(pull>.12){ let d=Math.atan2(w[0],w[1])-yaw; d=Math.atan2(Math.sin(d),Math.cos(d)); const away=Math.abs(d)>1.15, r=mix(Math.max(away||speed<.12?1.5:0,Math.min(2.2,speed/CURVE)),1.5,sl)*dt, t=clamp(d*5*dt,-r,r); yaw+=t; spin=Math.abs(t)/dt; speed+=clamp(pull*most*head*(away?mix(0,.15,sl):Math.cos(d))-speed,-1.2*dt,.8*dt); } else speed=Math.max(0,speed-1.1*dt);
    go+=clamp((speed>.05?1:0)-go,-3.2*dt,4*dt); step+=speed*dt/(STRIDE*Math.max(.3,L)); inch+=dt*.95*(speed/CRAWL)*sl; const v=speed*mix(1,.25+1.5*Math.max(0,Math.sin(inch*2*Math.PI+.6)),sl);
    A.x=clamp(A.x+Math.sin(yaw)*v*dt,-HOME,HOME); A.z=clamp(A.z+Math.cos(yaw)*v*dt,-HOME,HOME); A.speed=v; }
  A.reset=goo=>{ front=hind=0; vf=vh=0; t=0; blink=0; wait=2; A.x=A.z=yaw=speed=step=go=inch=0; aim=null; rest=0; rnd=11; A.speed=0; spin=0; hooves.reset(); pose(goo,0); goo.reset(place(goo)); };
  A.step=(goo,sun,dt=1/60)=>{ t+=dt; if(blink>0) blink-=dt; else if((wait-=dt)<0){ blink=.2; wait=2.5+(t*7.3%1)*3; } move(goo,dt); pose(goo,dt); goo.step(sun,place(goo),1-.55*go*(1-slug())); stand(goo,dt); };
  A.info=()=>({front,hind,t,pitch:A.pitch,legs:left(),slug:slug(),yaw,hooves:hooves.legs.map(l=>({down:l.down&&!l.gone,at:l.at,end:l.end}))}); return A; }
