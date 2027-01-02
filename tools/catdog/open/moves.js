// How the characters on the turntables move: breathing, the idles for a character selection screen, and getting dizzy (the user, 2026-12-29).
// No three.js in here. A character is his joints J (from bake.mjs), a pose is a list of numbers (SLOT), and `solve` turns it into one matrix per bone. The pose `rest` gives matrices that change nothing: he stands exactly as in the first moment of the merge.
// x: his left, y: up, z: forwards. Angles in degrees: [pitch: bends forwards, yaw: turns to his left, roll: leans to his right].
// A NEW ANIMATION: one more entry in CLIPS. `f` gets the breathing pose p and changes it; easing in and out is done outside. The buttons in the Tune tab follow by themselves.
export const BONES=['hips','spine','chest','neck','head','eyeL','eyeR','earL','earR','tipL','tipR','armL','armR','foreL','foreR','handL','handR','curlL','curlR','legL','legR','shinL','shinR','hockL','hockR','toesL','toesR','tail1','tail2','tail3','tail4','tail5','tail6','capL','capR','delL','delR','uppL','uppR','jaw'];
export const MOVES=(()=>{
const AT=Object.fromEntries(BONES.map((b,i)=>[b,i])), RAD=Math.PI/180, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), sm=x=>{ x=clamp(x); return x*x*(3-2*x); }, mix=(a,b,t)=>a+(b-a)*t;
// a value over time: [second, value], eased between them
const K=(t,...k)=>{ if(t<=k[0][0]) return k[0][1]; for(let i=1;i<k.length;i++) if(t<k[i][0]) return mix(k[i-1][1],k[i][1],sm((t-k[i-1][0])/(k[i][0]-k[i-1][0]))); return k[k.length-1][1]; }, bump=(t,a,b)=>t<=a||t>=b?0:Math.sin((t-a)/(b-a)*Math.PI);

/* ---------- small maths: a vector is [x,y,z], a turn nine numbers in rows, a movement {r,t} ---------- */
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k], sub=(a,b)=>add(a,b,-1), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(a[0],a[1],a[2]), unit=a=>{ const l=len(a)||1; return [a[0]/l,a[1]/l,a[2]/l]; }, cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const ID=[1,0,0,0,1,0,0,0,1], mul=(a,b)=>{ const r=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) r.push(a[i*3]*b[j]+a[i*3+1]*b[3+j]+a[i*3+2]*b[6+j]); return r; }, turnV=(r,v)=>[r[0]*v[0]+r[1]*v[1]+r[2]*v[2],r[3]*v[0]+r[4]*v[1]+r[5]*v[2],r[6]*v[0]+r[7]*v[1]+r[8]*v[2]], flip=r=>[r[0],r[3],r[6],r[1],r[4],r[7],r[2],r[5],r[8]];
const axis=(u,a)=>{ const c=Math.cos(a), s=Math.sin(a), k=1-c, [x,y,z]=u; return [c+x*x*k,x*y*k-z*s,x*z*k+y*s,y*x*k+z*s,c+y*y*k,y*z*k-x*s,z*x*k-y*s,z*y*k+x*s,c+z*z*k]; };
const euler=(p,y,r)=>mul(axis([0,1,0],y*RAD),mul(axis([1,0,0],p*RAD),axis([0,0,1],r*RAD))), on=(m,v)=>add(turnV(m.r,v),m.t), then=(a,b)=>({r:mul(a.r,b.r),t:on(a,b.t)}), about=(j,r)=>({r,t:sub(j,turnV(r,j))}), from=(a,b,r)=>({r,t:sub(b,turnV(r,a))}); // from: point a goes to b, turned by r
const basis=(y,z)=>{ y=unit(y); z=add(z,y,-dot(z,y)); if(len(z)<1e-4) z=cross(y,[1,0,.2]); z=unit(z); const x=cross(y,z); return [x[0],y[0],z[0],x[1],y[1],z[1],x[2],y[2],z[2]]; }, swing=(y0,z0,y1,z1)=>mul(basis(y1,z1),flip(basis(y0,z0)));
// part of a turn, k 0 nothing, 1 all of it; and the shortest turn from one direction to another
const part=(r,k)=>{ const w0=1+r[0]+r[4]+r[8]; let q; if(w0>.2) q=[w0,r[7]-r[5],r[2]-r[6],r[3]-r[1]]; else if(r[0]>r[4]&&r[0]>r[8]) q=[r[7]-r[5],1+r[0]-r[4]-r[8],r[1]+r[3],r[2]+r[6]]; else if(r[4]>r[8]) q=[r[2]-r[6],r[1]+r[3],1-r[0]+r[4]-r[8],r[5]+r[7]]; else q=[r[3]-r[1],r[2]+r[6],r[5]+r[7],1-r[0]-r[4]+r[8]]; const f=q[0]<0?-1:1, v=[q[1]*f,q[2]*f,q[3]*f], l=len(v); return l<1e-9?ID:axis([v[0]/l,v[1]/l,v[2]/l],2*Math.atan2(l,q[0]*f)*k); }, turnTo=(a,b)=>{ const c=cross(a,b), l=len(c); return l<1e-9?ID:axis([c[0]/l,c[1]/l,c[2]/l],Math.atan2(l,dot(a,b))); };
const reach=(S,E,l1,l2,pole)=>{ let d=sub(E,S); const n=clamp(len(d),Math.abs(l1-l2)+.02,(l1+l2)*.9995); d=unit(d); const x=(l1*l1-l2*l2+n*n)/2/n, side=unit(add(pole,d,-dot(pole,d))); return [add(add(S,d,x),side,Math.sqrt(Math.max(0,l1*l1-x*x))),add(S,d,n)]; };

// Which way the elbow points, d: where the hand is. When the two nearly line up the answer used to flip from one side to the other in a single frame, and the whole arm with it. There it now swings round underneath instead.
const elbow=(d,pole)=>{ const p=add(pole,d,-dot(pole,d)), k=1-sm(len(p)/.6); return k>0?add(p,unit(cross([0,.35,-1],d)),.45*k):p; };

/* ---------- a pose ----------
   hip: moved x y z (metres), then turned. arm: where the wrist is from the shoulder in arm lengths [outwards, up, forwards], where the elbow points, where the fingers point, where the palm faces, how curled the fingers are.
   foot: moved x y z, heel up (degrees), turned outwards. ear: back, down, left then right. eye: how open, left and right. tail: lift, curl, to his left, and a wave (its sine and cosine, so that two poses can be mixed). */
const SLOT={hip:6,spine:3,chest:3,neck:3,head:3,ear:4,eye:2,tail:5,breath:1,armL:13,armR:13,footL:5,footR:5,jaw:1}, SIZE=Object.values(SLOT).reduce((a,b)=>a+b), SIDES=[['L',1],['R',-1]];
const pose=()=>{ const all=new Float64Array(SIZE), p={all}; let i=0; for(const k in SLOT){ p[k]=all.subarray(i,i+SLOT[k]); i+=SLOT[k]; } return p; }, blend=(p,q,w)=>{ if(w>0) for(let i=0;i<SIZE;i++) p.all[i]+=(q.all[i]-p.all[i])*w; return p; };
// everything about one character that never changes
const character=J=>{ const C={J,arm:{},leg:{},rest:pose(),tails:BONES.filter(b=>/^tail/.test(b)&&J[b])}; C.rest.eye.fill(1);
 for(const [q,s] of SIDES){ const S=J['arm'+q], E=J['fore'+q], W=J['hand'+q], l1=len(sub(E,S)), l2=len(sub(W,E)), L=l1+l2, line=unit(sub(W,S)), pole=unit(add(sub(E,S),line,-dot(sub(E,S),line))), d=unit(sub(J['curl'+q],W)), n0=[-s,0,0], n=unit(add(n0,d,-dot(n0,d))); C.arm[q]={S,E,W,l1,l2,L,pole,d,n,hinge:cross(line,pole)}; const h=sub(W,S).map(x=>x/L), m=v=>[v[0]*s,v[1],v[2]]; C.rest['arm'+q].set([...m(h),...m(pole),...m(d),...m(n),0]);
  const H=J['leg'+q], N=J['shin'+q], A=J['hock'+q], u=unit(sub(A,H)); C.leg[q]={H,N,A,T:J['toes'+q],l1:len(sub(N,H)),l2:len(sub(A,N)),pole:unit(add(sub(N,H),u,-dot(sub(N,H),u)))}; }
 // a place on him, as he stands at rest, for a wrist
 C.to=(q,p)=>{ const s=q==='L'?1:-1, a=C.arm[q]; return [(p[0]-a.S[0])*s/a.L,(p[1]-a.S[1])/a.L,(p[2]-a.S[2])/a.L]; }; C.top=Math.max(J.earL[1],J.tipL[1]); return C; };
const still={r:ID,t:[0,0,0]};
const solve=(C,p,out)=>{ const J=C.J, D={}, turn=(k,parent,r)=>D[k]=then(D[parent]||still,about(J[k],r)), e=a=>euler(a[0],a[1],a[2]);
 D.hips=then({r:ID,t:[p.hip[0],p.hip[1],p.hip[2]]},about(J.hips,euler(p.hip[3],p.hip[4],p.hip[5]))); turn('spine','hips',e(p.spine)); turn('chest','spine',e(p.chest)); turn('neck','chest',e(p.neck)); turn('head','neck',e(p.head)); if(J.jaw) turn('jaw','head',euler(p.jaw[0],0,0)); /* how far his mouth is open, in degrees: only v3's models have a jaw */
 SIDES.forEach(([q,s],i)=>{ const o=p.eye[i], c=J['eye'+q]; D['eye'+q]=then(D.head,{r:[1,0,0,0,o,0,0,0,1],t:[0,c[1]*(1-o),0]}); const back=p.ear[i*2], down=p.ear[i*2+1]; turn('ear'+q,'head',euler(-back,0,-s*down)); D['tip'+q]=then(D['ear'+q],about(J['tip'+q],euler(-back*.6,0,-s*down*.6)));
  // the arm, inside the chest
  const a=C.arm[q], P=p['arm'+q], m=k=>[P[k]*s,P[k+1],P[k+2]], aim=unit(m(0)), pole=elbow(aim,m(3)), high=sm((aim[1]+.15)/1.05), S=add(a.S,[-s*.03*high,.1*high,0],a.L), /* a raised arm takes the shoulder up and in with it */ [E,W]=reach(S,add(S,m(0),a.L),a.l1,a.l2,pole), hinge=cross(aim,pole), up=swing(sub(a.E,a.S),a.hinge,sub(E,S),hinge); let low=swing(sub(a.W,a.E),a.hinge,sub(W,E),hinge); const hand=swing(a.d,a.n,m(6),m(9));
  { // half of the hand's twist is taken by the forearm, or the wrist looks wrung out
   const u=unit(sub(W,E)), R=mul(hand,flip(low)), x=basis(u,[.3,.2,1]), z=[x[2],x[5],x[8]], y=turnV(R,z), f=add(y,u,-dot(y,u)); if(len(f)>.05){ const w=Math.atan2(dot(cross(z,f),u),dot(z,f)); low=mul(axis(u,.5*w*(1-sm((Math.abs(w)-1.9)/1.2))),low); } /* none of it at half a circle, where left and right change places */ }
  D['arm'+q]=then(D.chest,from(a.S,S,up)); // the shoulder's skin gets there in four small turns, so it stays round: half-way is the arm held out sideways, without the arm's own twist
  { const e=unit(sub(E,S)), l0=unit(sub(a.E,a.S)), side=turnTo(l0,unit(add(add(l0,e),[s,0,.25],1-dot(l0,e)))), at=(k,R)=>then(D.chest,from(a.S,add(a.S,sub(S,a.S),k),R)); D['cap'+q]=at(.3,part(side,.5)); D['del'+q]=at(.6,side); D['upp'+q]=at(.85,mul(part(mul(up,flip(side)),.5),side)); } D['fore'+q]=then(D.chest,from(a.E,E,low)); D['hand'+q]=then(D.chest,from(a.W,W,hand)); D['curl'+q]=then(D['hand'+q],about(J['curl'+q],axis(unit(cross(a.d,a.n)),P[12]*1.5)));
  // the leg: the foot stays where it is told, the knee follows
  const l=C.leg[q], F=p['foot'+q], out=axis([0,1,0],F[4]*s*RAD), toes=from(l.T,add(l.T,[F[0],F[1],F[2]]),out), hock=then(toes,about(l.T,axis([1,0,0],F[3]*RAD))), H=on(D.hips,l.H), A=on(hock,l.A), way=turnV(axis([0,1,0],(F[4]*s+p.hip[4]*.5)*RAD),l.pole), [N,A1]=reach(H,A,l.l1,l.l2,way);
  D['leg'+q]=from(l.H,H,swing(sub(l.N,l.H),l.pole,sub(N,H),way)); D['shin'+q]=from(l.N,N,swing(sub(l.A,l.N),l.pole,sub(A1,N),way)); D['hock'+q]=hock; D['toes'+q]=toes; });
 // the tail: every bone turns on the one before it, sideways across its own direction
 C.tails.forEach((k,i)=>{ const n=C.tails.length, next=J[C.tails[i+1]], d=unit(next?sub(next,J[k]):sub(J[k],J[C.tails[i-1]])), T=p.tail, side=T[2]/n*1.6+(T[3]*Math.cos(i*.75)-T[4]*Math.sin(i*.75))*(.35+i*.17), r=mul(axis(unit(cross(d,[1,0,0])),side*RAD),axis([1,0,0],((i?0:T[0]*.55)+(i===1?T[0]*.45:0)+T[1]*(i?1:.2)/n)*RAD)); D[k]=then(i?D[C.tails[i-1]]:D.hips,about(J[k],r)); });
 const b=1+p.breath[0], c=J.chest; const wide=then(D.chest,{r:[b,0,0,0,1,0,0,0,1+p.breath[0]*2],t:[0,0,-c[2]*p.breath[0]*2]});
 BONES.forEach((k,i)=>{ const m=k==='chest'?wide:D[k], o=i*16; if(!m){ out.set([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],o); return; } const r=m.r; out[o]=r[0]; out[o+1]=r[3]; out[o+2]=r[6]; out[o+3]=0; out[o+4]=r[1]; out[o+5]=r[4]; out[o+6]=r[7]; out[o+7]=0; out[o+8]=r[2]; out[o+9]=r[5]; out[o+10]=r[8]; out[o+11]=0; out[o+12]=m.t[0]; out[o+13]=m.t[1]; out[o+14]=m.t[2]; out[o+15]=1; });
 return on(D.head,[0,C.top,J.head[2]]); }; // the top of his head, for the stars

/* ---------- arms ---------- */
const arm=(p,q,{h,e=[.35,0,-1],d,n,c=0},w=1)=>{ if(w<=0) return; const a=p['arm'+q], v=[...h,...unit(e),...unit(d),...unit(n),c]; for(let i=0;i<13;i++) a[i]+=(v[i]-a[i])*w; }, both=(p,f,w)=>SIDES.forEach(([q,s])=>arm(p,q,f(q,s),w)), nod=(a,...v)=>v.forEach((x,i)=>a[i]+=x);
const wag=(p,size,at)=>{ p.tail[3]=size*Math.sin(at); p.tail[4]=size*Math.cos(at); }, lids=(p,o)=>{ p.eye[0]=Math.min(p.eye[0],o); p.eye[1]=Math.min(p.eye[1],o); };
const HIPS=C=>(q,s)=>({h:C.to(q,[s*(Math.abs(C.J.legL[0])+.095),C.J.hips[1]+.1,C.J.hips[2]+.035]),e:[1,.05,-.55],d:[-.75,-.45,.5],n:[-.75,.1,-.6],c:.15});

/* ---------- always: he breathes, looks about, blinks, shifts his weight, and his tail and ears are never quite still ---------- */
const breathe=(C,T,p=pose())=>{ p.all.set(C.rest.all); const b=Math.sin(T*1.9), w=Math.sin(T*.47)+.35*Math.sin(T*1.13+1), look=Math.sin(T*.31+.6)+.6*Math.sin(T*.73), blink=T%3.7, twice=(T+1.4)%9.1, flick=(T+2)%5.3, f2=(T+.5)%7.7;
 nod(p.hip,.011*w,-.004+.0035*b,0,0,0,-.9*w); nod(p.spine,0,0,.6*w); nod(p.chest,-.9*b,1.2*look,.5*w); p.breath[0]=.011*(1+b); nod(p.neck,.5*b,3*look,0); nod(p.head,.8*Math.sin(T*.9),6*look,1.6*Math.sin(T*.53));
 lids(p,1-.93*Math.max(bump(blink,0,.17),bump(twice,.28,.44))); p.ear[0]+=16*bump(flick,0,.16)+11*bump(flick,.18,.32); p.ear[2]+=16*bump(f2,0,.16); wag(p,7+3*Math.sin(T*.4),T*1.7);
 for(const [q,s] of SIDES){ p['arm'+q][0]+=.012*(1+b); p['arm'+q][2]+=.012*Math.sin(T*1.1+s); } return p; };

/* ---------- while the turntable spins fast, and after ---------- */
const spinning=(C,p,v)=>{ const w=sm((Math.abs(v)-1.8)/5), s0=Math.sign(v); if(w<=0) return p; both(p,(q,s)=>({h:[.84,-.02,.12+s*s0*.3],e:[.1,-.6,-.9],d:[.9,.12,s*s0*.4],n:[0,-1,.15],c:0}),w); nod(p.hip,0,-.035*w,0,4*w,0,0); nod(p.head,-9*w,-s0*14*w,0); p.eye[0]+=.1*w; p.eye[1]+=.1*w; for(const i of [1,3]) p.ear[i]+=-18*w; nod(p.tail,38*w,10*w,s0*30*w); for(const [q,s] of SIDES) nod(p['foot'+q],s*.035*w,0,0,0,8*w); return p; };
// A foot that follows a drifting body in steps: [second he steps, where to]
const step=(p,q,t,l)=>{ let x=0,y=0,lift=0; for(const [at,to,z=0] of l){ const u=(t-at)/.26; if(u<=0) break; const k=sm(u); x=mix(x,to,k); y=mix(y,z,k); if(u<1) lift=Math.sin(u*Math.PI); } nod(p['foot'+q],x,.05*lift,y,16*lift,0); };
// A: how dizzy, 0 to 1. L: how long it lasts. He circles, staggers and flails, then shakes it off.
const dizzy=(C,p,t,A,L)=>{ if(t<=0||t>=L) return p; const shake=L-1.05, e=sm(t/.25)*(1-sm((t-shake+.15)/.4)), g=A*e, f=1-.35*sm(t/shake), a=t*4.3, s=Math.sin(a), c=Math.cos(a), k=shake/3.4, D=.085*A*K(t,[0,0],[.45*k,1],[1.25*k,-1.05],[2.1*k,.75],[2.8*k,-.3],[shake,0]);
 nod(p.hip,D+.03*g*s,-.05*g-.012*g*Math.abs(c),.032*g*c,5*g*c,9*g*Math.sin(a*.5),-6*g*s); nod(p.spine,7*g*c*f,0,5*g*s); nod(p.chest,8*g*Math.cos(a-.5)*f,6*g*s,8*g*Math.sin(a-.5)); nod(p.neck,9*g*Math.cos(a-.9),0,10*g*Math.sin(a-.9)); nod(p.head,(5+13*Math.cos(a-1.3))*g,8*g*Math.sin(a*.5),15*g*Math.sin(a-1.3));
 both(p,(q,i)=>({h:[.72+.1*Math.sin(a*1.3+i),-.32+.22*Math.sin(a+i*1.4),.24+.18*Math.cos(a+i)],e:[.2,-.5,-1],d:[.8,.1+.45*Math.cos(a+i*1.4),.35],n:[0,-1,.25],c:.05}),g*.92);
 step(p,'L',t,[[.1*k,.09*A,.02],[.95*k,-.03*A,.06*A],[1.75*k,.08*A,-.02],[2.65*k,-.01*A],[shake-.35,0]]); step(p,'R',t,[[.5*k,.035*A,-.03*A],[1.35*k,-.1*A,.02],[2.2*k,.02*A,.05*A],[2.95*k,-.03*A],[shake-.05,0]]);
 const lid=.62+.22*Math.sin(t*2.7); p.eye[0]=mix(p.eye[0],Math.min(p.eye[0],lid),g); p.eye[1]=mix(p.eye[1],Math.min(p.eye[1],1.25-lid),g); nod(p.ear,14*g*c,22*g+8*g*s,14*g*s,22*g-8*g*s); p.tail[3]+=16*g*s; p.tail[4]+=16*g*c;
 // he shakes his head clear
 const h=bump(t,shake-.05,L-.1), v=Math.sin((t-shake)*24)*h*(.5+.5*A); nod(p.head,6*h,24*v,0); nod(p.neck,4*h,8*v,0); nod(p.chest,0,-5*v,0); nod(p.hip,0,-.02*h,0,0,0,0); nod(p.ear,0,-26*v,0,26*v); lids(p,1-.93*sm(h*2.2)); return p; };
// how big the stars round his head are
const stars=(t,A,L)=>t<=0||t>=L?0:sm(t/.35)*(1-sm((t-L+1.15)/.4))*sm(A*2.2);

/* ---------- the animations: d is how long, in seconds ---------- */
const SPUN=2.5, WOOZY=4.7, yawOf=t=>Math.PI*6*sm(t/SPUN); // three times round
const CLIPS=[
 {id:'dizzy',name:'Dizzy',d:SPUN+WOOZY-.3,ease:.01,yaw:yawOf,f:(p,t,C)=>{ spinning(C,p,(yawOf(t+.02)-yawOf(t-.02))/.04*sm((SPUN+.05-t)/.3)); dizzy(C,p,t-SPUN+.3,1,WOOZY); },stars:t=>stars(t-SPUN+.3,1,WOOZY)},
 // on his toes with his fists up, two quick punches in the middle
 {id:'ready',name:'Ready to fight',d:4.4,f:(p,t,C)=>{ const a=t*Math.PI*2*2.05, b=Math.abs(Math.sin(a/2)), j1=bump(t,1.75,2.1), j2=bump(t,2.1,2.55); nod(p.hip,.015*Math.sin(a/2),-.075+.035*b,0,6,-24+16*j2,0); nod(p.spine,5,4*j1,0); nod(p.chest,6,-6-14*j1+30*j2,0); nod(p.neck,-6,12+8*j1-20*j2,0); nod(p.head,-5,14,0); nod(p.footL,.03,.012*b,.1,10*b,4); nod(p.footR,-.035,.012*b,-.1,22+8*b,16); p.tail[0]+=30; wag(p,14,t*7); nod(p.ear,8,0,8,0);
  arm(p,'L',{h:[mix(.06,.5,j1),mix(-.1,.1,j1),mix(.5,.84,j1)],e:[.45,-1,-.1],d:[mix(-.05,.55,j1),mix(.95,.1,j1),mix(.35,.85,j1)],n:[-1,mix(0,-.8,j1),.1],c:1}); arm(p,'R',{h:[mix(.02,.26,j2),mix(-.1,.1,j2),mix(.42,.95,j2)],e:[.45,-1,-.1],d:[mix(-.1,.25,j2),mix(.95,.1,j2),mix(.35,1,j2)],n:[-1,mix(0,-.8,j2),.1],c:1}); }},
 // hands on his hips, chest out, tapping one foot; he looks to one side, then nods at you
 {id:'proud',name:'Hands on hips',d:4.8,f:(p,t,C)=>{ both(p,HIPS(C)); const u=K(t,[.6,0],[1.1,1],[2.3,1],[2.8,0]), n=bump(t,3.05,3.45); nod(p.hip,.022,0,0,-2,0,-3); nod(p.spine,-4,0,3); nod(p.chest,-6,0,1); nod(p.neck,-2,10*u,0); nod(p.head,-5+15*n,22*u,-4*u); nod(p.footR,-.03,0,.05,0,14); if(t>.8&&t<3.4) p.footR[3]+=9*Math.max(0,Math.sin(t*9)); p.tail[0]+=24; p.tail[1]+=20; wag(p,16,t*2.6); }},
 // up on his toes, arms up and a long yawn, then everything drops
 {id:'stretch',name:'Big stretch',d:5,f:(p,t,C)=>{ const u=K(t,[.1,0],[1.3,1],[2.9,1],[3.4,0]), q=K(t,[1.2,0],[2,1],[2.9,1],[3.2,0]), drop=bump(t,3.05,4.5), hum=Math.sin(t*34)*.25*q; both(p,(k,s)=>({h:[mix(.6,.42,u),.82+.004*hum,mix(.2,.06,u)],e:[.45,0,-1],d:[-.45,1,-.12],n:[-.2,.2,1],c:.12}),u); nod(p.hip,0,.028*u-.035*drop,.018*q,-4*q+4*drop,0,3*q); nod(p.spine,-7*q+8*drop,0,-6*q); nod(p.chest,-9*q+9*drop+hum,0,-5*q); nod(p.neck,-7*q+6*drop,0,0); nod(p.head,-12*q+9*drop,0,5*q+hum); for(const k of 'LR') p['foot'+k][3]+=17*u; lids(p,1-.93*Math.max(q,K(t,[.6,0],[1.2,1],[3.3,1],[3.6,0]))); nod(p.ear,24*q,14*drop,24*q,14*drop); p.tail[0]+=55*u; p.tail[1]+=25*q; }},
 // waves at you, up on one foot
 {id:'wave',name:'Wave hello',d:3.4,f:(p,t,C)=>{ const v=Math.sin(t*12.5), h=.022*Math.abs(Math.sin(t*6.25)); nod(p.hip,-.02,-.012+h*.5,0,0,0,3); nod(p.spine,0,0,3); nod(p.chest,-2,0,4); nod(p.neck,0,0,-6); nod(p.head,-3,0,-9+2*v); arm(p,'L',{h:[.48+.06*v,.5,.3],e:[.8,-1,0],d:[.12+.55*v,1,.12],n:[0,-.1,1]}); arm(p,'R',{h:[.2,-.86,.2],e:[.5,0,-1],d:[.25,-1,.25],n:[-1,0,.2],c:.2}); nod(p.footL,.02,.004,.0,20,6); p.tail[0]+=35; wag(p,24,t*9); nod(p.ear,-4,-6,-4,-6); }},
 // looks at his claws, turns the paw over, then looks up at you with one eye half shut
 {id:'claws',name:'Claws',d:5.2,f:(p,t,C)=>{ const o=K(t,[1.9,0],[2.4,1]), up=K(t,[3.3,0],[3.7,1]), f=.3+.25*Math.sin(t*5)*(1-up); nod(p.hip,-.022,0,0,0,6,3); nod(p.spine,0,0,3); nod(p.chest,1,4,2); nod(p.neck,mix(7,0,up),mix(12,0,up),0); nod(p.head,mix(13,-3,up),mix(16,-2,up),mix(-5,7,up)); arm(p,'L',{h:[.1,mix(-.13,-.2,up),.55],e:[.8,-1,-.1],d:[-.3,1,mix(.25,.1,o)],n:[mix(-.3,-.1,o),mix(.2,-.1,o),mix(-1,1,o)],c:f}); arm(p,'R',HIPS(C)('R',-1)); p.eye[1]=mix(p.eye[1],Math.min(p.eye[1],.45),up); p.eye[0]=mix(p.eye[0],Math.min(p.eye[0],.8),up); nod(p.footL,.03,0,.04,0,10); p.tail[0]+=20; p.tail[1]+=30; wag(p,12,t*2.2); }},
 // a jump with one fist up, for the one who is picked
 {id:'picked',name:'Picked!',d:3,f:(p,t,C)=>{ const c=K(t,[.1,0],[.42,1],[.58,0]), a=clamp((t-.55)/.52), air=a>0&&a<1?4*a*(1-a):0, land=bump(t,1.05,1.5), up=K(t,[.36,0],[.78,1],[2.7,1],[3,.8]), pump=bump(t,1.55,1.85)+bump(t,1.95,2.25); nod(p.hip,0,-.13*c+.2*air-.09*land-.012,-.02*c-.012*land,14*c+9*land,0,0); nod(p.spine,9*c-4*up+5*land,0,0); nod(p.chest,8*c-7*up,-6*up,2*up); nod(p.neck,-10*c-4*up,0,0); nod(p.head,-9*c-7*up+8*land,0,5*up);
  arm(p,'L',{h:[mix(.35,.24,up),mix(-.75,.87-.2*pump,up),mix(-.4,.2,up)],e:[1,mix(0,-.3,up),-1],d:[0,mix(-1,1,up),.1],n:[mix(-1,-.6,up),0,mix(0,.8,up)],c:1},Math.max(c,up)); arm(p,'R',{h:[.35,-.7,-.35],e:[1,0,-1],d:[.2,-1,-.3],n:[-1,0,0],c:.6},c); if(up) arm(p,'R',{h:[.16,-.42,.34],e:[.7,-.4,-1],d:[-.3,.3,1],n:[-1,.2,0],c:1},up); for(const [k,s] of SIDES){ nod(p['foot'+k],s*.03*Math.max(land,up*.6),.2*air+(k==='R'?.07*air:0),k==='R'?-.05*air:0,38*air,6*up); } nod(p.ear,22*air,-10*land,22*air,-10*land); p.tail[0]+=45*up; wag(p,20*up,t*8); }}];
const byId=Object.fromEntries(CLIPS.map(c=>[c.id,c]));
// breathing at time T with a clip, t seconds in, over it
const clip=(C,T,c,t,p=breathe(C,T))=>{ if(!c||t<0||t>c.d) return p; const e=c.ease||.38, w=Math.min(sm(t/e),sm((c.d-t)/e)); const q=pose(); q.all.set(p.all); c.f(q,t,C); return blend(p,q,w); };
return {CLIPS,byId,character,pose,blend,solve,breathe,clip,spinning,dizzy,stars,sm,clamp}; })();
