// The Dalmatian in his explorer clothes: hat, shirt and vest, from the turnaround sheet. Each comes off.
//   node tools/examples/dalmatian-explorer.mjs ../../examples/dalmatian-face.json ../../examples/dalmatian-explorer.json
// Runs after dalmatian-face.mjs. His body stays whole underneath. The clothes are `sheets` (MATHS.md): the vest is a back and two
// fronts, like a real one, so it can open and its hem is one clean row of points for the cloth simulation to come.
// L is his own left (+x), the right-hand side of the front drawing.
import fs from 'fs'; import {save,ball,cap,tube} from '../kit.mjs'; import {field,shapeList} from '../../js/maths.js';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), part=n=>R.parts.find(p=>p.name===n), {PI,sin,cos,abs,min,max,sign,hypot,exp}=Math;
R.name='Dalmatian, explorer'; R.about='The Dalmatian adventurer in his explorer clothes: fedora, rolled-up shirt and pocket vest. Every piece is its own object and his body is whole underneath. The Vest open slider opens it.';

/* ---- the dog ---- a little coarser, to leave room for the clothes in the 480,000 triangles a scene can hold */
for(const p of R.parts){ const k={Body:1.6,Hands:1.3,Feet:1.3,'Hand pads':1.3,'Foot pads':1.3,Ears:1.35,Tail:1.25,'Upper teeth':1.2,'Lower teeth':1.2,Glasses:1.15,Eyes:1.2,Nose:1.2}[p.name]; if(k) p.detail=+(p.detail*k).toFixed(4); if(p.fine) p.fine.detail=.0053; }
// The clothes don't fit the real dog's body yet, so the two sliders that make it, and the poses that use them, are left out.
R.shapes=R.shapes.filter(s=>!['Dog body','Paws'].includes(s.name)); R.poses=R.poses.filter(p=>!p.shapes['Dog body']); for(const p of R.poses) p.shapes={};

// The hat pushes his ears down a little, or they would stick out through the brim.
{ const D=-.040, down=p=>[p[0],+(p[1]+D).toFixed(4),p[2]], s1=s=>{ for(const k of ['at','from','to']) if(s[k]) s[k]=down(s[k]); if(s.points) s.points=s.points.map(down); }; const e=part('Ears'); e.shapes.forEach(s1); e.paint.forEach(q=>q.shapes.forEach(s1)); for(const j of R.joints) if(/^Ear/.test(j.name)) j.at=down(j.at); }

/* ---- helpers ---- */
const mix=(a,b,t)=>a+(b-a)*t, mixP=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t)), clamp=(x,a=0,b=1)=>min(b,max(a,x)), ease=x=>{ x=clamp(x); return x*x*(3-2*x); }, add=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k), norm=a=>{ const l=hypot(...a)||1; return a.map(x=>x/l); }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], sub=(a,b)=>add(a,b,-1);
const lerpT=(T,y)=>{ if(y<=T[0][0]) return T[0].slice(1); for(let i=1;i<T.length;i++) if(y<=T[i][0]){ const a=T[i-1],b=T[i]; return mixP(a.slice(1),b.slice(1),ease((y-a[0])/(b[0]-a[0]))*.5+.5*(y-a[0])/(b[0]-a[0])); } return T.at(-1).slice(1); };
const range=(n,f)=>Array.from({length:n},(_,i)=>f(n===1?0:i/(n-1),i)), r4=x=>+x.toFixed(4), tidy=G=>G.map(r=>r.map(p=>p.map(r4)));
const skin=field(shapeList(part('Body').shapes.filter(s=>!s.cut),'body'),part('Body').blend), grad=(f,p,e=.002)=>norm([0,1,2].map(k=>{ const a=[...p],b=[...p]; a[k]+=e; b[k]-=e; return f(a)-f(b); }));
// Move a point out until it is `off` from his skin. Cloth never goes inside him.
const clear=(p,off)=>{ for(let i=0;i<6;i++){ const d=skin(p); if(d>=off-1e-4) break; p=add(p,grad(skin,p),(off-d)*.9); } return p; };
// A gentle, fixed crumple: sums of a few slanted waves.
const waves=(L)=>(u,v)=>L.reduce((s,[a,b,c,k])=>s+k*sin(a*u+b*v+c),0);

/* ---- the shape of his torso with clothes on ---- half width, front z, back z at a height */
const FORM=[[.74,.192,.176,-.168],[.80,.193,.180,-.170],[.90,.188,.176,-.160],[1.00,.187,.176,-.156],[1.10,.190,.178,-.156],[1.18,.193,.174,-.150],[1.25,.193,.156,-.143],[1.30,.190,.130,-.136],[1.34,.186,.098,-.125]];
const form=(th,y,out=0)=>{ let [a,f,b]=lerpT(FORM,y); a+=out; f+=out; b-=out; const n=2/2.5, s=sin(th), c=cos(th), zc=.01, X=a*sign(s)*abs(s)**n, Z=c>=0?zc+(f-zc)*c**n:zc-(zc-b)*(-c)**n; return [X,y,Z]; };
const thetaAt=(y,test,lo=0,hi=PI)=>{ for(let i=0;i<40;i++){ const m=(lo+hi)/2; if(test(form(m,y))) hi=m; else lo=m; } return (lo+hi)/2; };   // first angle where test holds
const atX=(x,y)=>thetaAt(y,p=>p[0]>=x,0,PI/2), atZ=(z,y)=>thetaAt(y,p=>p[2]<=z);

// Sleeve rings: x, middle y and z, half height, half depth. The vest's shoulders stay outside them.
const SLEEVE=[[.128,1.260,-.012,.110,.092],[.150,1.260,-.014,.110,.092],[.172,1.257,-.017,.107,.090],[.195,1.257,-.019,.101,.082],[.220,1.2555,-.020,.093,.076],[.250,1.2545,-.0215,.081,.071],[.280,1.255,-.022,.074,.067],[.310,1.256,-.022,.070,.065],[.340,1.256,-.022,.067,.063],[.372,1.255,-.021,.064,.061]];
const overSleeve=p=>{ const x=abs(p[0]); if(x<.12) return p; const [y,z,h,d]=lerpT(SLEEVE,x), e=hypot((p[1]-y)/h,(p[2]-z)/d), to=1+.13*ease((x-.12)/.03); return e<to&&p[1]>1.17?[p[0],y+(p[1]-y)*to/e,z+(p[2]-z)*to/e]:p; };

/* ---- vest ---- */
const ZIP=.0115;
const VT=.0075, VOFF=.0195, crease=waves([[9,21,.4,.0012],[-6,34,2,.0010],[17,-12,1,.0009],[4,58,.8,.0007]]);
// Where the cloth is for an angle and height on the lower part; pockets sit on the same place.
const vestAt=(th,y)=>{ const p=form(th,y), w=crease(th,y*3)+.0035*ease((.86-y)/.12); return clear([p[0]*(1+w/.19),p[1],p[2]+sign(p[2])*w*abs(cos(th))],VOFF); };
const vestN=(th,y)=>{ const e=.012, t=sub(vestAt(th+e,y),vestAt(th-e,y)), u=sub(vestAt(th,y+e),vestAt(th,y-e)); return norm(cross(u,t).map(x=>-x)); };
const hem=z=>mix(.795,.752,ease((z+.15)/.31)), SIDE=-.038, ARM=1.10;   // lower at the front than the back; the side seam's z; the bottom of the armhole
const SH=[[.123,1.392,-.03],[.198,1.362,-.042]];   // shoulder seam, from the neck out
const armFront=[[1.10,.196,-.038],[1.13,.196,.022],[1.18,.1905,.052],[1.24,.186,.062],[1.30,.187,.046],[1.34,.192,.012],[1.362,.198,-.042]], armBack=[[1.10,.196,-.038],[1.13,.196,-.092],[1.18,.192,-.126],[1.24,.189,-.139],[1.30,.190,-.134],[1.34,.194,-.112],[1.362,.198,-.042]];
const neckX=y=>y<1.15?ZIP:ZIP+(.123-ZIP)*((y-1.15)/(1.392-1.15))**.92;
const FCOL=15, BCOL=25, LOW=24, UP=17;
function front(){ const rows=[];
  for(const [i,t] of range(LOW,(t,i)=>[i,t])){ const th1=atZ(SIDE,mix(.775,ARM,t))+.02; rows.push(range(FCOL,u=>{ const yb=(()=>{ const q=form(mix(.045,th1,u),.8); return hem(q[2])+.028*ease(1-u*4.6)**1.6; })(), y=mix(yb,ARM,t), th0=atX(ZIP+.02*ease((.80-y)/.05),y); return vestAt(mix(th0,th1,u),y); })); }
  for(let i=1;i<UP;i++){ const t=i/(UP-1), A=lerpT(armFront,mix(1.10,1.362,t)), yo=mix(1.10,1.362,t), yi=mix(1.10,1.392,t), ni=neckX(yi), zi=yi<1.31?form(atX(ni,yi),yi)[2]:mix(form(atX(ni,1.31),1.31)[2],-.03,ease((yi-1.31)/.082)*.5+.5*(yi-1.31)/.082);
    const I=[ni,yi,zi], O=[A[0],yo,A[1]]; rows.push(range(FCOL,u=>{ const y=mix(yi,yo,u); let p; const th1=atZ(SIDE,1.1)+.02, flat=mixP(I,O,u); if(y<1.31){ const x=mix(vestAt(mix(atX(ZIP,1.1),th1,u),1.1)[0],mix(ni,O[0],u),ease(i/6)), q=form(atX(min(x,.186),y),y), k=ease((u-.62)/.38); p=[x,y,mix(q[2],O[2],k)]; } else { const b=.02*sin(PI*u)*(1-t); p=add(flat,[0,.3*b,b]); } const w=crease(u*2,y*3)*.7; return overSleeve(clear(add(p,[0,0,w]),VOFF)); })); }
  return tidy(rows); }
function back(){ const rows=[], cols=f=>range(BCOL,q=>{ const s=q*2-1; return f(sign(s),abs(s)); });
  for(const t of range(LOW,t=>t)) rows.push(cols((s,u)=>{ const q=form(PI-u*(PI-atZ(SIDE,.8)),.8), y=mix(hem(q[2]),ARM,t), th=PI-u*(PI-atZ(SIDE,y)+.02), p=vestAt(th,y); return [p[0]*s,p[1],p[2]-.0008]; }));
  for(let i=1;i<UP;i++){ const t=i/(UP-1), yo=mix(1.10,1.362,t), A=lerpT(armBack,yo), yc=mix(1.10,1.412,t);
    rows.push(cols((s,u)=>{ const neck=.0+.123/.198, ys=u<neck?mix(yc,mix(1.10,1.392,t),ease(u/neck)):mix(mix(1.10,1.392,t),yo,(u-neck)/(1-neck)), y=ys, top=ease((t-.62)/.38), zMid=y<1.34?form(PI,y)[2]:mix(-.125,-.108,(y-1.34)/.07); const x=A[0]*u, th=PI-atX(min(x,.183),min(y,1.33)), q=form(th,min(y,1.33)); let z=mix(q[2],A[1],ease((u-.62)/.38));
      const seam=u<neck?mix(-.108,-.03,ease(u/neck)**1.5):mix(-.03,-.042,(u-neck)/(1-neck)); z=mix(z,seam-.0008,top**1.6); const w=crease(3+s*u*2,y*3)*.7; return overSleeve(clear([x*s,y,z-w],VOFF-.001)); })); }
  return tidy(rows); }
const F=front(), B=back(), olive='#66673f', OLIVE_D='#3b3c22', EDGE='#424327';
const M={mirror:true};
// Tape: the narrow binding sewn over the edges, and the seams, as strips of their own so the lines stay sharp.
// L: along it, [point on the edge, a point further in, which way is out]. a, b: how far in from the edge it starts and ends.
const out3=p=>norm([p[0],0,p[2]*1.2]), tape=(L,a,b,h=.0012,round=false)=>tidy(L.map(([p,q,o],i)=>{ const A=L[max(0,i-1)][0], B=L[min(L.length-1,i+1)][0], d0=norm(sub(q,p)), t=norm(sub(B,A)); let n=norm(cross(t,d0)); if(n[0]*o[0]+n[1]*o[1]+n[2]*o[2]<0) n=n.map(x=>-x); const d=norm(cross(n,t)), k=d[0]*d0[0]+d[1]*d0[1]+d[2]*d0[2]<0?-1:1, at=(u,v)=>add(add(p,d,u*k),n,v); return round?[at(-.0052,-.001),at(-.0035,VT/2+h),at(b,VT/2+h)]:[at(a,VT/2+h),at((a+b)/2,VT/2+h+.0006),at(b,VT/2+h)]; }));
const up3=p=>norm([p[0]*.4,p[1]>1.33?1:.2,p[2]*3+(p[2]<-.04?-.2:.2)]), col=(G,k,k2,from=0)=>G.slice(from).map(r=>[r[k],r[k2],up3(r[k])]), row=(G,i,j,a=0,b=G[0].length)=>G[i].slice(a,b).map((p,k)=>[p,G[j][k+a],out3(p)]);
const nF=FCOL-1, nB=BCOL-1, side3=(G,k,k2,from)=>G.slice(from).map(r=>[r[k],r[k2],norm([r[k][0]*3,r[k][1]>1.34?.6:0,r[k][2]+.03])]);
const T=(rows,m=true)=>({rows,thick:.0026,steps:2,...(m?M:{})});
// A level seam: where each column of the net passes a height
const level=(G,y)=>G[0].map((_,k)=>{ let i=0; while(G[i+1][k][1]<y) i++; const a=G[i][k], c=G[i+1][k]; return [mixP(a,c,(y-a[1])/(c[1]-a[1])),c,up3(c)]; });
const trim=[T(tape(col(F,0,1),0,.0065,.0012,true)),T(tape(row(F,0,1),0,.0065,.0012,true)),T(tape(side3(F,nF,nF-1,LOW-1),0,.0065,.0012,true)),T(tape(row(B,0,1),0,.0065,.0012,true),false),T(tape(side3(B,nB,nB-1,LOW-1),0,.0065,.0012,true)),
 T(tape(level(F,1.252),-.0016,.0016,.0002)),T(tape(level(B,1.293),-.0016,.0016,.0002),false),T(tape(F.slice(0,LOW).map(r=>[r[nF-1],r[nF-2],out3(r[nF-1])]),-.0015,.0015,.0002))];
const vestPaint=[{color:'#575835',soft:.09,shapes:[ball([0,1.02,-.2],.05),ball([.19,.86,.02],.06,M)]}];

/* ---- pockets ---- pillows on the vest. a, b: angles, or x of the edges; y0, y1: bottom and top */
const pocket=(a,b,y0,y1,{puff=.018,round=.35,lift=.004,n=13,m=11,belly=0}={})=>range(m,v=>range(n,u=>{ let s=u*2-1, t=v*2-1; const c=1-round*.5; const S=s*Math.sqrt(1-round*.42*t**6), T=t*Math.sqrt(1-round*.42*s**6); const th=mix(a,b,(S+1)/2), y=mix(y0,y1,(T+1)/2), h=lift+puff*((1-abs(s)**7)*(1-abs(t)**7))**.8*(1+belly*(-t)); return add(vestAt(th,y),vestN(th,y),h); }));
const pouches=[], flaps=[], pleats=[], studs=[], both=(L,x)=>L.push(x);
const px=(x,y)=>atX(x,y), P1={a:px(.069,1.11),b:px(.166,1.11)}, P2={a:px(.069,.88),b:atZ(.012,.88)}, P3={a:PI-px(.118,.95),b:PI+px(.118,.95)};
const flap=(a,b,y0,y1,out,w=.025)=>{ const k=(b-a)*w; return pocket(a-k,b+k,y0,y1,{puff:.006,round:.55,lift:out,m:7}); };
both(pouches,{g:pocket(P1.a,P1.b,1.060,1.185,{puff:.019,belly:.15}),m:1}); both(flaps,{g:flap(P1.a,P1.b,1.148,1.212,.0225),m:1});
both(pouches,{g:pocket(P2.a,P2.b,.793,.955,{puff:.026,belly:.2,n:17}),m:1}); both(flaps,{g:flap(P2.a,P2.b,.897,.976,.0305),m:1});
both(pouches,{g:pocket(P3.a,P3.b,.853,1.02,{puff:.020,n:19})}); both(flaps,{g:flap(P3.a,P3.b,.972,1.048,.0235)});
const sheetsOf=(L,thick)=>L.map(({g,m})=>({rows:tidy(g),thick,...(m?M:{})})), midLine=(g,k=.5)=>g.map(r=>r[Math.round((r.length-1)*k)]);
const rimOf=g=>[...g[0],...g.map(r=>r.at(-1)),...g.at(-1).slice().reverse(),...g.map(r=>r[0]).reverse()], mm=q=>q.m?M:{};
// Straps and buckles at the back, on each side of the back pocket
const strapA=PI-px(.122,.897), strapB=PI-atX(.183,.897)-.06, strap=pocket(strapA+.03,strapB,.8795,.9145,{puff:.002,lift:.007,round:.1,m:5,n:9});
const bk=PI-px(.158,.897), BUCK=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([s,t])=>add(vestAt(bk+s*.075,.897+t*.0235),vestN(bk,.897),.0155));

/* ---- buttons, zip ---- */
const dot=(g,u,v,r,h=.003)=>{ const i=Math.round((g.length-1)*v), k=Math.round((g[0].length-1)*u), p=g[i][k], n=norm(cross(sub(g[min(i+1,g.length-1)][k],g[max(i-1,0)][k]),sub(g[i][min(k+1,g[0].length-1)],g[i][max(k-1,0)]))), o=n[0]*p[0]+n[2]*p[2]<0?-1:1; const c=add(p,n,o*h); return [ball(c,r),n.map(x=>x*o)]; };
const stud=(p,n,r)=>[cap(add(p,n,.001),add(p,n,.0035),r,r*.8)];
const onVest=(x,y,r,s=1)=>{ const th=px(x,y), p=vestAt(th,y), n=vestN(th,y), f=q=>[q[0]*s,q[1],q[2]]; return stud(add(f(p),f(n),.0035),f(n),r); };
const flapStud=(L,i,u)=>{ const [b,n]=dot(L[i].g,u,.38,.007); return stud(b.at,n,.0088).map(s=>({...s,...M})); };
const brass=[...flapStud(flaps,0,.5),...flapStud(flaps,1,.5),...onVest(.036,1.016,.0095),...onVest(.036,.865,.0095)];
const Y0=.812, Y1=1.146, zipAt=(x,y,o)=>add(vestAt(px(x,y),y),[0,0,1],o);
trim.push({rows:tidy(range(24,t=>[.0024,.008,.016].map(x=>zipAt(x,mix(Y0-.004,Y1,t),.0022)))),thick:.0022,steps:1,...M});   // the zip's cloth tape
const teeth=range(42,t=>{ const y=mix(Y0,Y1,t); return cap(zipAt(.0044,y,.0042),zipAt(.0105,y,.0042),.0026,.0026,M); });
const ring=range(17,t=>{ const p=zipAt(.034,1.014,.012); return [-(p[0]+.0135*cos(t*2*PI)),p[1]-.004+.0145*sin(t*2*PI),p[2]]; });

/* ---- shirt ---- same way: a back and two fronts, closer to him; sleeves are tubes, with a rolled cuff */
const ST=.005, SOFF=.0085, SBACK=.0065, shirtAt=(th,y)=>{ const p=form(th,y,-.0125); return clear(p,SOFF); }, STOP=.812, UPTO=1.175;
const sNeck=y=>y<1.262?-.013:-.013+(.069+.013)*((y-1.262)/(1.372-1.262))**.8;
function shirtFront(s,lift){ const rows=[]; for(const t of range(24,t=>t)){ const y=mix(STOP,UPTO,t); rows.push(range(13,u=>{ const p=form(mix(-atX(.013,y),PI*.54,u),y,-.0125+lift); return clear(p,SOFF+lift); })); }
  for(let i=1;i<18;i++){ const t=i/17, yi=mix(UPTO,1.375,t), yo=mix(UPTO,1.352,t), ni=sNeck(yi); rows.push(range(13,u=>{ const y=mix(yi,yo,u), x=mix(form(mix(-atX(.013,UPTO),PI*.54,u),UPTO,-.0125)[0],mix(ni,.183,u),ease(i/6)), q=form(sign(x)*atX(min(abs(x),.17),min(y,1.33)),min(y,1.33),-.0125+lift), top=ease((t-.72)/.28), z=mix(q[2],mix(-.0,-.03,u),top); return clear([x,y,z],SOFF+lift); })); }
  return tidy(rows.map(r=>r.map(p=>[p[0]*s,p[1],p[2]]))); }
function shirtBack(){ const rows=[]; const cols=f=>range(23,q=>{ const s=q*2-1; return f(sign(s),abs(s)); });
  for(const t of range(20,t=>t)) rows.push(cols((s,u)=>{ const p=shirtAt(PI-u*PI*.5,mix(STOP,UPTO,t)); return [p[0]*s,p[1],p[2]]; }));
  for(let i=1;i<18;i++){ const t=i/17; rows.push(cols((s,u)=>{ const nk=.45, yt=u<nk?mix(1.40,1.375,ease(u/nk)):mix(1.375,1.352,(u-nk)/(1-nk)), y=mix(UPTO,yt,t), x=.183*u, q=form(PI-atX(min(x,.17),min(y,1.33)),min(y,1.33),-.0125), top=ease((t-.72)/.28), z=mix(q[2],mix(-.095,-.03,ease(u/nk)),top); return clear([x*s,y,z],SBACK); })); }
  return tidy(rows); }
const fold=waves([[34,3,.2,.0024],[52,-2,1.4,.0016],[21,5,3,.0018]]);
const ringAt=([x,y,z,h,d],w=()=>0,n=22)=>range(n+1,t=>t).slice(0,n).map(t=>{ const a=t*2*PI, k=w(a); return clear([x,y+(h+k)*cos(a),z+(d+k)*sin(a)],.008); });
const sleeveRows=range(17,t=>{ const q=lerpT(SLEEVE,mix(.128,.372,t)), x=mix(.128,.372,t); return ringAt([x,...q],a=>fold(x*2+.03*a,a*1.0)*ease((x-.18)/.03)*(cos(a)<0?1.25:.8)); });
// Rolled cuff: in under itself, round the fold, back over
const CUFF=[[.374,.0610,.0585],[.398,.0615,.059],[.4045,.0645,.062],[.4065,.068,.0655],[.404,.0715,.069],[.396,.0735,.071],[.380,.0745,.072],[.360,.0755,.0725],[.344,.076,.073],[.338,.0745,.0715],[.337,.071,.068]];
const cuffRows=CUFF.map(([x,h,d],i)=>ringAt([x+.0,1.2545,-.021,h,d],a=>.0009*sin(3*a+i*.5)+.0006*sin(7*a+x*80)));
const placket=(()=>{ const c=shirtFront(1,.0045), rows=[]; for(let i=0;i<41;i++){ const y=mix(STOP+.002,1.262,i/40); rows.push(range(4,u=>{ const x=mix(-.013,.0145,u), p=form(sign(x)*atX(abs(x),y),y,-.0125+.0085); return clear(p,SOFF+.0085); })); } return tidy(rows); })();
/* collar: the fold line round his neck, the leaf that falls from it, and the stand inside */
const COL=[ // t along it from the front edge to the middle of the back: fold line, edge of the leaf
  [0,[.056,1.352,.098],[.092,1.288,.148]],[.12,[.069,1.372,.083],[.1185,1.322,.112]],[.3,[.088,1.405,.052],[.134,1.366,.055]],[.5,[.0985,1.438,.004],[.139,1.392,-.004]],[.68,[.090,1.457,-.050],[.126,1.396,-.070]],[.84,[.055,1.466,-.088],[.080,1.402,-.121]],[1,[0,1.469,-.1005],[0,1.404,-.136]]];
const colAt=t=>{ let i=1; while(i<COL.length-1&&t>COL[i][0]) i++; const g=k=>COL[clamp(k,0,COL.length-1)], a=g(i-2),b=g(i-1),c=g(i),d=g(i+1), u=(t-b[0])/(c[0]-b[0]); return [1,2].map(w=>[0,1,2].map(k=>{ const m0=(c[w][k]-a[w][k])/((c[0]-a[0])||1)*(c[0]-b[0]), m1=(d[w][k]-b[w][k])/((d[0]-b[0])||1)*(c[0]-b[0]); return (2*u**3-3*u*u+1)*b[w][k]+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*c[w][k]+(u**3-u*u)*m1; })); };
const collar=tidy([...[0,1,2,3,4,5,6,7].map(v=>range(37,q=>{ const s=q*2-1, t=1-abs(s), [f,e]=colAt(t), sg=sign(s)||0; let p; const inn=norm([-f[0],0,-(f[2]-.005)]);
  if(v<=2) p=add(add(f,inn,[.011,.0095,.006][v]),[0,1,0],[-.046,-.022,-.004][v]); else if(v===3) p=add(f,[0,1,0],.0012); else { const k=[0,.12,.42,.72,1][v-3]; p=add(mixP(f,e,k),norm([e[0],.4,e[2]]),.007*sin(PI*k)); }
  p=v<=2?clear(p,.005):clear(p,.012); return sg?[p[0]*sg,p[1],p[2]]:[0,p[1],p[2]]; }))]);

/* ---- hat ---- rings from the brim's edge up to the crown, tipped back a little */
const TIP=13*PI/180, HC=[0,1.716,.012], hat=(x,y,z)=>[x,HC[1]+y*cos(TIP)+z*sin(TIP),HC[2]+z*cos(TIP)-y*sin(TIP)];
const BAND=[.1425,.170], N=40, turn=i=>i/N*2*PI;   // half width and half depth where the brim meets the crown
const brim=k=>Array.from({length:N},(_,i)=>{ const a=turn(i), s=sin(a), c=cos(a), rx=mix(BAND[0],.251,k), rz=mix(BAND[1],c>0?.279:.258,k); return hat(rx*s,.003+.026*k*k*s*s-.014*k*k*max(0,c)**2+.007*k*k*max(0,-c)+.002*k*sin(3*a+1),rz*c); });
const crownH=(x,z)=>{ const f=z/.15; return .150+.012*f-.018*max(0,-f)**2-.034*exp(-((x/.034)**2))*exp(-(((z+.005)/.085)**2))-.0*f; };   // the crease along the top
const crown=(h,o=0,dent=1)=>Array.from({length:N},(_,i)=>{ const a=turn(i), s=sin(a), c=cos(a), k=h/.15, sh=1-.13*k-.06*k*k; let x=(BAND[0]*sh+o)*s, z=(BAND[1]*sh+o)*c-.004*k; const pinch=dent*exp(-((((a>PI?2*PI-a:a)-.72)/.30)**2))*ease((h-.035)/.09); x*=1-.20*pinch; z*=1-.13*pinch; return hat(x,h+(.012*z/.15)*k,z); });
const topRing=(q)=>Array.from({length:N},(_,i)=>{ const a=turn(i), s=sin(a), c=cos(a), sh=.81*q; let x=BAND[0]*sh*s, z=BAND[1]*sh*c-.004; const pinch=exp(-((((a>PI?2*PI-a:a)-.72)/.30)**2))*q; x*=1-.20*pinch; z*=1-.13*pinch; return hat(x,crownH(x,z)+.010*(1-q**4),z); });
const hatRows=tidy([...[1,.93,.82,.68,.53,.38,.24,.11,.03].map(brim),...[.012,.026,.042,.060,.078,.096,.112,.126,.138].map(h=>crown(h)),...[.985,.90,.78,.64,.5,.36,.22,.10,.015].map(topRing)]);
const bandRows=tidy([.004,.013,.024,.035,.041].map((h,i)=>crown(h,i===0||i===4?.0035:.0055,1)));
const bowAt=(u,v,h)=>{ const a=PI/2-u, p=hat((BAND[0]*.965+.0065+h)*sin(a),.0225+v,(BAND[1]*.965+.0065+h)*cos(a)); return p; };
const bow=[[-1,.05],[1,.05]].map(([s])=>tidy(range(6,v=>range(9,u=>bowAt(s*mix(.03,.33,u),(v*2-1)*mix(.008,.0175,ease(u*1.6)),.0065*sin(PI*clamp(u*.95+.03))*(1-(v*2-1)**4)+.001)))));
const knot=tidy(range(5,v=>range(6,u=>bowAt(mix(-.052,.052,u),(v*2-1)*.0155,.0085-.004*(u*2-1)**2-.002*(v*2-1)**2))));

/* ---- the parts ---- */
const HAT={joint:'Head tilt'}, W={attach:'Body'}, KHAKI='#b3946b', BRASS={color:'#a8803f',shine:.6,metal:.75};
const hatLine=crown(.0415,.0035).concat([crown(.0415,.0035)[0]]);
R.parts.push(
 {name:'Hat',color:'#7d5438',shine:.15,...HAT,sheets:[{rows:hatRows,thick:.0065,closed:true}],paint:[{color:'#6b452c',soft:.03,shapes:[tube(range(9,t=>hat(0,.118,mix(-.08,.09,t))),.018)]},{color:'#5a3823',soft:.003,shapes:[tube([...hatRows[0],hatRows[0][0]],.0045)]}]},
 {name:'Hat band',color:'#38231a',shine:.4,...HAT,sheets:[{rows:bandRows,thick:.003,closed:true},...bow.map(rows=>({rows,thick:.003})),{rows:knot,thick:.004}]},
 {name:'Shirt',color:KHAKI,shine:.12,...W,sheets:[{rows:shirtBack(),thick:ST},{rows:shirtFront(1,.0035),thick:ST},{rows:shirtFront(-1,0),thick:ST},{rows:placket,thick:.003},{rows:tidy(sleeveRows),thick:ST,closed:true,...M},{rows:tidy(cuffRows),thick:.0045,closed:true,...M}],
  paint:[{color:'#8f7149',soft:.0028,shapes:[tube(placket.map(r=>r[0]),.002),tube(placket.map(r=>r.at(-1)),.002),tube([...cuffRows[9],cuffRows[9][0]],.0035,M),tube([...cuffRows[6],cuffRows[6][0]],.0016,M)]}]},
 {name:'Shirt collar',color:KHAKI,shine:.12,attach:'Shirt',sheets:[{rows:collar,thick:.0055}],paint:[{color:'#8f7149',soft:.0028,shapes:[tube(collar.at(-1),.003),tube(collar.map(r=>r[0]).slice(3),.003),tube(collar.map(r=>r.at(-1)).slice(3),.003)]}]},
 {name:'Shirt buttons',color:'#6f5233',shine:.45,attach:'Shirt',blend:0,smooth:1,detail:.0024,shapes:[1.238,1.165,1.09,1.015,.94,.885].map(y=>{ const p=clear(form(0,y,-.0125+.0085),SOFF+.0085); return cap(add(p,[.001,0,.0005]),add(p,[.001,0,.0026]),.0062,.0052); })},
 {name:'Vest',color:olive,shine:.14,...W,soften:8,sheets:[{rows:B,thick:VT},{rows:F,thick:VT,...M}],paint:vestPaint},
 {name:'Vest trim',color:EDGE,shine:.2,attach:'Vest',sheets:trim},
 {name:'Vest pockets',color:'#6a6b42',shine:.14,attach:'Vest',sheets:[...sheetsOf(pouches,.004),...sheetsOf(flaps,.005),{rows:tidy(strap),thick:.0035,...M}],
  paint:[{color:OLIVE_D,soft:.003,shapes:[...pouches.slice(0,2).map(q=>tube(midLine(q.g).slice(1),.003,mm(q))),...flaps.map(q=>tube(rimOf(q.g.map(r=>r.slice(1,-1)).slice(1,-1)),.0016,mm(q)))]},{color:EDGE,soft:.003,shapes:[...pouches,...flaps].map(q=>tube(rimOf(q.g),.005,mm(q)))}]});
R.parts.push({name:'Vest zip',color:'#8a5a34',shine:.55,metal:.6,attach:'Vest',blend:0,smooth:1,detail:.0026,shapes:[...teeth,cap(zipAt(.0085,1.142,.004),zipAt(.0085,1.128,.004),.0062,.0068),cap(zipAt(.0085,1.126,.0075),zipAt(.0085,1.104,.0085),.0032,.0042)]},
 {name:'Vest buttons',attach:'Vest',...BRASS,blend:0,smooth:2,detail:.0025,shapes:[...brass,tube(BUCK,.0032,M),tube(ring,.0022)]});

/* ---- the vest opens ---- each front swings round its side seam; nothing at the seam and shoulder, all the way at the zip */
const swing={half:true,...M,within:[{type:'box',at:[0,.98,.40],size:[.6,.34,.36]}],soft:.14,at:[.19,1,0],turn:[0,66,0]};
R.shapes.push({name:'Vest open',value:0,arc:true,parts:Object.fromEntries(['Vest','Vest trim','Vest pockets','Vest zip','Vest buttons'].map(n=>[n,[swing]]))});

/* ---- ears ---- the brim is in the way of raised ears: they go up as far as they can under it (Curious, Hissing, Laughing) */
{ const UNDER={Hissing:.6,Curious:.45,Laughing:.6}; for(const e of R.expressions) for(const S of ['L','R']){ const q=e.joints['Ear '+S], f=UNDER[e.name]; if(!f||!q) continue; const l=hypot(q[0],q[1],q[2]); if(l<1e-6) continue; const a=Math.atan2(l,q[3])*f; e.joints['Ear '+S]=[...[0,1,2].map(i=>r4(q[i]/l*sin(a))),r4(cos(a))]; } }

/* ---- cloth gives way ---- (the user's idea) where a thigh comes up into the vest and shirt, the cloth there quietly shrinks upwards, and comes
   back down when the leg does. The second step is for a leg folded right up. Pockets, buttons and snaps ride along whole. The shirt gives right to the middle, as its fronts may be open. tools/cloth-check.mjs measures it. */
const CLOTH=['Shirt','Vest','Vest trim','Vest zip'], WHOLE=['Shirt buttons','Vest pockets','Vest buttons'];
const give=(s,A,k,wide,mid=.035)=>({at:[0,A,0],scale:[wide,k,wide],within:[{type:'box',at:[s*(mid+.5)/2,(A+.47)/2,.24],size:[(.5-mid)/2,(A-.53)/2,.33]}],soft:.15});
for(const [S,s] of [['L',1],['R',-1]]) for(const [name,from,A,k,wide] of [['Cloth gives way',0,1.06,.6,1.05],['Cloth gives way more',.68,1.12,.68,1.10]])
  R.shapes.push({name:name+' '+S,joint:'Hip '+S,turn:[-135,0,0],...(from?{from}:{}),parts:Object.fromEntries([...CLOTH,...WHOLE].map(n=>[n,[{...give(s,A,k,wide,/^Shirt/.test(n)?0:.035),...(WHOLE.includes(n)?{rigid:true}:{})}]]))});

/* ---- the shirt opens ---- the buttons undo from the top down. Half-way it is open to his belly, then all the way. The two fronts slide back round
   his sides, close to him, so it works under the shut vest too. */
// Up by his arms only the edge moves: the cloth nearer the armhole goes with the arm.
const slideBy=(y,all)=>(all?1:ease((y-1.0)/.17))*mix(.88,.30,ease((y-.90)/.28))*(1-ease((y-1.27)/.09));
const slide=(p,all,off)=>{ const yy=min(p[1],1.33), th=p[2]<.02?PI/2:sign(p[0]||1)*thetaAt(yy,q=>q[0]>=min(abs(p[0]),.176),0,PI/2), t2=th+slideBy(p[1],all)*max(0,1-(th+.08)/mix(1.62,.56,ease((p[1]-1.04)/.12)))**1.25, a=form(th,yy,-.0125), b=form(t2,yy,-.0125); let q=clear(add(p,sub(b,a)),off); const k=ease((t2-th)/.15); for(let i=0;i<4;i++){ const d=skin(q)-off; if(d>0) q=add(q,grad(skin,q),-d*k*.9); }   // it lies against him, so it never pushes the vest out
  return {p:q,turn:(t2-th)*180/PI}; };
{ const shirt=part('Shirt'), sh=shirt.sheets, own=(G,s,all,off)=>tidy(G.map(r=>r.map(p=>{ const q=slide([p[0]*s,p[1],p[2]],all,off).p; return [q[0]*s,q[1],q[2]]; })));
  const nets=all=>({rows:sh.map((q,i)=>i===1?own(q.rows,1,all,SOFF+.0025):i===2?own(q.rows,-1,all,SOFF):i===3?own(q.rows,1,all,SOFF+.0062):null)});
  const dots=all=>part('Shirt buttons').shapes.map(b=>{ const c=b.from.map((x,i)=>(x+b.to[i])/2), {p,turn}=slide(c,all,SOFF+.0086); return {within:[ball(c,.0125)],soft:.002,at:c.map(r4),turn:[0,r4(turn),0],by:sub(p,c).map(r4)}; }).filter(h=>hypot(...h.by)>1e-4);
  R.shapes.push({name:'Shirt open',value:0,parts:{Shirt:nets(true),'Shirt buttons':dots(true)},halfway:{Shirt:nets(false),'Shirt buttons':dots(false)}}); }
const {format,version,...rest}=R; save(OUT,rest);
