// The hunched cat's first coat: painted fur strokes over a sleek body, with overlapping locks only where the
// turnaround draws tufts (crown, cheeks, nape, shoulders, chest, elbows, hips, thighs, calves, tail), and whiskers.
//   node tools/examples/hunched-cat.mjs out.json [--open] [--bald]      --bald leaves all of this out
// Positions are in the turnaround's pixels: x from the middle line, y down, z the side view's own x (small = forward).
import {ell,ball,cap,tube,curve,lookup,solid} from '../kit.mjs'; import {field,shapeList,build} from '../../js/maths.js';
export function growFur(R,{P,X,S,M,add,norm,cross,skull,face,ear,tC,low,EAR,earN}){
  let seed=20261225; const rnd=()=>{ seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }, spread=k=>(rnd()+rnd()-1)*k;
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]), cl=v=>Math.min(1,Math.max(0,v)), ramp=(v,a,b)=>cl((v-a)/(b-a)), D=Math.PI/180, px=p=>[p[0]/S,756-p[1]/S,555-p[2]/S];
  const body=R.parts.find(p=>p.name==='Body'), near=(p,a,b)=>{ const d=add(b,a,-1), t=cl(dot(add(p,a,-1),d)/dot(d,d)); return dist(p,add(a,d,t)); };
  /* roots: points spread evenly over a rough build of the skin, with the skin's own colour there */
  const skin=build({format:'3d-editor-maths',version:1,name:'rough',joints:R.joints,parts:[{...body,fine:undefined,detail:.0095}]})[0], tris=[]; let area=0;
  for(let i=0;i<skin.F.length;i+=3){ const [a,b,c]=[0,1,2].map(k=>skin.P.slice(skin.F[i+k]*3,skin.F[i+k]*3+3)), n=cross(add(b,a,-1),add(c,a,-1)), l=Math.hypot(...n); if(l<1e-12||a[0]<-.004) continue; area+=l; tris.push({a,b,c,n:n.map(v=>v/l),area,col:skin.C.slice(skin.F[i]*3,skin.F[i]*3+3)}); }
  const pick=()=>{ const v=rnd()*area; let lo=0,hi=tris.length-1; while(lo<hi){ const k=lo+hi>>1; tris[k].area<v?lo=k+1:hi=k; } const t=tris[lo]; let u=rnd(),w=rnd(); if(u+w>1){ u=1-u; w=1-w; } return {p:t.a.map((q,i)=>q+(t.b[i]-q)*u+(t.c[i]-q)*w),n:t.n,col:t.col}; };
  // One lock: lies along `flow`, lifted `lift` degrees, flat side to the skin. len, wid in px.
  const lock=(o,extra={})=>{ const {p,n,flow,len,wid,lift,curl=.03,yaw=11,sway=.26,ridge=.13}=o, sink=X(1.5); let t=norm(add(flow,n,-dot(flow,n))); const side=cross(n,t), y=spread(yaw)*D; t=norm(add(t.map(v=>v*Math.cos(y)),side,Math.sin(y)));
    const L=X(len)*(.85+rnd()*.4), a=(lift+spread(5))*D, dir=norm(add(t.map(v=>v*Math.cos(a)),n,Math.sin(a))), Z=norm(add(n,dir,-dot(n,dir))), ref=Math.abs(dir[1])<.9?[0,1,0]:[0,0,1], X0=norm(cross(ref,dir)), Z0=cross(X0,dir), sw=spread(sway), W=add(X0.map(v=>v*dot(Z,Z0)),Z0,-dot(Z,X0));
    const from=add(add(p,n,-sink),dir,-L*.08), w=X(wid)*(.85+rnd()*.3), r=v=>+v.toFixed(5), f={from:from.map(r),dir:dir.map(r),length:r(L),width:r(w),thick:r(w*ridge),twist:+(Math.atan2(-dot(Z,X0),dot(Z,Z0))/D).toFixed(2),curl:r(curl),sway:r(sw),lock:true,rows:5,sides:4,...extra};
    return {f,w,p,col:o.col,tail:o.tail,mid:u=>add(add(add(from,dir,L*u),Z,curl*L*u*u),W,sw*L*u*u)}; };

  /* which way it lies: back from the nose, down the back, chest and every limb, along the tail */
  const LINES=[[[0,150,400],[0,160,480],[0,.25,1],38],[[0,172,480],[0,215,560],[0,.55,1],45],[[0,225,585],[0,400,625],[0,1,.12],48],[[0,215,440],[0,300,470],[0,1,.15],48],[[0,310,500],[0,455,545],[0,1,.05],48],
    [[20,225,520],[62,250,505],[.8,.75,.1],34],[[66,262,500],[95,366,503],[.2,1,.1],28],[[95,372,502],[112,466,455],[.15,1,-.35],24],[[45,440,580],[60,540,540],[.12,1,.05],50],[[60,560,530],[40,650,580],[-.1,1,.45],32],[[39,662,580],[55,730,560],[.12,1,-.2],24]].map(([a,b,d,r])=>[P(...a),P(...b),norm([d[0],-d[1],-d[2]]),X(r)]);
  const T=tC.map(a=>P(a[0],a[1],a[2])), Tr=tC.map(a=>X(a[3])), tailAt=p=>{ let m=9,i=0; T.slice(1).forEach((q,k)=>{ const d=near(p,T[k],q)-Tr[k]; if(d<m){ m=d; i=k; } }); return [m,i]; };
  const flow=p=>{ let g=[0,0,0]; for(const [a,b,d,r] of LINES) g=add(g,d,Math.exp(-((near(p,a,b)/r)**2))+1e-9); return norm(g); };
  const F=(name,b)=>field(shapeList(R.parts.find(p=>p.name===name).shapes,name),b), handF=F('Hands',.01), feetF=F('Feet',.012), eyes=[P(25,161.5,382)], earF=field(shapeList(ear.map(({joint,...s})=>s),'ear'),.006), headF=field(shapeList([...skull,...face],'head'),.018);

  // The style at a spot: length, lift, gap between roots (px) and a flow of its own, or nothing where the coat lies flat.
  // Each tuft is a patch that thins out and lies down towards its edge.
  const G=(v,m,w)=>Math.exp(-(((v-m)/w)**2)), mixS=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const style=(p,n,col)=>{ const [x,y,z]=px(p); if(x<-.6||handF(p)<X(.4)||feetF(p)<X(.4)||y>640&&z<600) return; const [td,ti]=tailAt(p), fl=flow(p); let best=0, s, f=fl;
    const tuft=(w,v,to)=>{ if(w>best){ best=w; s=[v[0]*(.66+.34*w),v[1]*(.45+.55*w)*(v[3]||.7),v[2]*.86]; f=to?norm(add(fl.map(q=>q*.35),norm(to))):fl; } }, done=()=>best>.42&&rnd()<ramp(best,.3,.6)?{flow:f,s}:undefined;
    if(td<X(3)&&(y>470||z>640)&&ti>8){ const t=ti/(T.length-1), end=ramp(t,.74,.9), root=1-ramp(t,.12,.26); if(end<.15&&root<.4) return; f=norm(add(T[ti+1],T[ti],-1)); s=end?[15+5*end,10,5.8]:[20*root,9,7.4]; return {flow:f,s,tail:end>.55}; }
    if(y<205&&z<470){ if(earF(p)<headF(p)+X(1.5)&&x>36&&y<153||dist(p,eyes[0])<X(26)||z<398||col[2]>.13&&z<440) return;
      tuft(ramp(x,28,40)*ramp(y,156,170)*ramp(y,204,196)*ramp(z,398,414)*ramp(z,462,444),[25,28,5.3,1],[1,-.75,-.75]); tuft(ramp(z,438,458)*ramp(y,192,166)*ramp(x,42,26),[20,15,7.4]); return done(); }
    if(z<424&&y<250) return; const back=n[2]<-.25||n[1]>.6, front=n[2]>.35;
    if(x>66&&y>290){ tuft(G(y,374,24)*ramp(n[2],.05,-.45),[23,20,7.2],[.12,-1,-.5]); tuft(.7*G(y,338,17)*ramp(n[0],.2,.7),[17,14,8]); tuft(.6*G(y,300,16)*ramp(n[0],.3,.8),[16,12,8.4]); return done(); }
    if(back&&x<50){ tuft(G(y,212,44)*ramp(z,468,492),[26,17,9]); tuft(.85*G(x,0,20)*ramp(y,235,260)*ramp(y,455,430),[25,12,9.5]); }
    if(x>42) tuft(G(y,240,24)*ramp(x,42,58)*ramp(n[1],-.35,.05),[25,18,8.6],[.7,-1,-.2]);
    if(front&&x<46&&y>206) tuft(G(y,254,40)*G(x,0,31),[31,11,8.4]);
    if(y>385&&y<475&&n[0]>.35) tuft(.75*G(y,430,32),[20,12,9]); if(y>430&&y<545&&n[2]<-.05) tuft(G(y,496,36),[25,17,8.4],[.05,-1,-.25]);
    if(y>560&&n[2]<.25) tuft(G(y,590,17),[20,17,7.4],[.08,-1,-.4]); return done(); };
  const roots=[]; const cell=X(11), grid=new Map(), key=p=>p.map(v=>Math.floor(v/cell)); const clash=(p,g)=>{ const k=key(p); for(let a=-1;a<2;a++) for(let b=-1;b<2;b++) for(let c=-1;c<2;c++) for(const o of grid.get([k[0]+a,k[1]+b,k[2]+c].join())||[]) if(dist(o.p,p)<Math.min(g,o.g)) return true; };
  for(let i=0;i<60000;i++){ const h=pick(), o=style(h.p,h.n,h.col); if(!o) continue; const [len,lift,gap]=o.s, g=X(gap); if(clash(h.p,g)) continue; const q={...h,tail:o.tail,flow:o.flow,len,lift,wid:gap*.62,g}; roots.push(q); const k=key(h.p).join(); grid.has(k)?grid.get(k).push(q):grid.set(k,[q]); }
  const coat=roots.map(o=>lock(o));

  /* placed by hand */
  const HS=solid({H:{shapes:[...skull,...face],blend:.018}}), up=(x,z)=>HS.hit('top',X(x),(555-z)*S);
  const crest=[[0,404,21,20,[0,.3,-1],4.6],[6,409,20,17,[.25,.3,-1],4.4],[-6,411,21,18,[-.25,.3,-1],4.5],[1,417,22,15,[.05,.2,-1],4.8],[-12,417,18,13,[-.35,.2,-1],4.2],[12,416,18,13,[.35,.2,-1],4.2],[-3,430,21,12,[-.1,.1,-1],4.6],[7,431,20,12,[.15,.1,-1],4.6],[-14,431,18,10,[-.25,.1,-1],4.2],[17,430,18,10,[.25,.1,-1],4.2]].map(([x,z,len,lift,d,wid])=>{ const h=up(x,z); return lock({p:h.p,n:h.n,flow:d,len,lift:lift*.8,wid,curl:.05,yaw:4,sway:.25,col:[0,0,0]},{rows:6,sides:4}); });
  const chin=[-3,-2,-1,0,1,2,3].flatMap(i=>[0,1,2].map(k=>{ const q=[i*3+k*1.1-1,217.2-Math.abs(i)*1.1,374+k*4.5+Math.abs(i)*1.1], at=v=>low?low(...v):P(...v), p=at(q), dn=add(at([q[0],q[1]+1,q[2]+.55]),p,-1); return lock({p:add(p,norm(dn),-X(1.7)),n:norm(add(norm(add(at([q[0],q[1],q[2]-1]),p,-1)),[i*.1,0,0])),flow:dn,len:4.6-Math.abs(i)*.35,lift:4,wid:2.4,yaw:8,sway:.2,col:[.6,.55,.25]},{joint:low?'Jaw':'Head'}); }));
  // Ears: a few strands across the pink.
  const strand=(j,i,d,len,wid)=>{ const p=add(EAR[j][i],earN,X(3.4)); return lock({p,n:earN,flow:d,len,lift:3,wid,yaw:5,sway:.25,col:[0,0,0]},{joint:'Ear',mirror:true}); };
  const earIn=[[5,1,[1,.25,-.3],20,2],[6,1,[1,.05,-.3],22,2.1],[7,1,[1,-.15,-.3],19,2],[8,2,[1,-.3,-.2],15,1.9],[4,2,[1,.35,-.3],16,1.7]].map(a=>strand(...a));
  // Whiskers: dots on the pads they grow from, direction, length px, droop.
  const WH=[[13,191,[1,.12,.15],62],[13,194.5,[1,-.08,.25],64],[14,198,[1,-.32,.2],58],[18,190.5,[1,.2,-.2],58],[18,194,[1,-.02,-.15],62],[18.5,197.5,[1,-.28,-.2],54]], whisker=(p,d,len,droop,w=.42)=>({from:add(p,norm(d),-X(1)),dir:norm(d),length:X(len),width:X(w),thick:X(w),curl:droop,rows:8,sides:3,mirror:true});
  const whiskers=[...WH.map(([x,y,d,L])=>whisker(HS.hit('front',X(x),P(0,y,0)[1]).p,d,L,-.12)),...[[11,147,[.15,1,.45],30],[14.5,147,[.4,1,.35],33],[18,147.5,[.6,1,.2],28]].map(([x,y,d,L])=>whisker(HS.hit('front',X(x),P(0,y,0)[1]).p,d,L,.1,.36))];

  /* colour: the coat wears the same paint as the skin under it, reaching a little higher, plus single lighter and darker strokes */
  const g=X(2.6), big=s=>s.type==='box'?{...s,size:s.size.map((v,i)=>i===1?v:v+g)}:s.type==='ellipsoid'?{...s,size:s.size.map(v=>v+g)}:{...s,r:Array.isArray(s.r)?s.r.map(v=>Math.hypot(v,g)):Math.hypot(s.r,g),...(s.r2!==undefined?{r2:Math.hypot(s.r2,g)}:{})};
  const clean=({blend,cut,...s})=>s, streak=(L,o=M)=>L.map(l=>tube([l.mid(.1),l.mid(.5),l.mid(.95)],[l.w,l.w*.8,l.w*.5],o)), ochre=c=>c[0]>.42&&c[1]>.24&&c[1]<.46&&c[2]<.09, pale=c=>c[2]>.16, green=c=>c[1]>c[0]*1.3;
  const marks=body.paint.filter(p=>p.layer&&!['Mouth','Face lines'].includes(p.layer)).map(p=>({...p,shapes:p.shapes.map(clean).map(big)}));
  const TINT=[[ochre,['#b0852f','#dcb552'],.26,null],[pale,['#b5aa74','#e2daaa'],.24,'Belly'],[c=>c[0]>.55&&c[1]>.55&&c[2]<.2,['#b9b83f','#e3e36a'],.3,'Yellow bands'],[c=>c[0]>.18&&c[0]<.34&&c[2]<.06&&c[1]<.2,['#78602c','#9d8142'],.26,'Brown patches'],[green,['#22372f','#43604f'],.2,'Green mask']];
  const strokes=TINT.flatMap(([t,C,k,lay])=>C.map(color=>({color,...(lay?{layer:lay}:{}),soft:.004,shapes:streak(coat.filter(l=>t(l.col)&&rnd()<k))}))).filter(e=>e.shapes.length);
  // Brushed strokes on the bare skin between the tufts: short tapered lines along the lie of the coat.
  const hold=[]; for(let i=0;i<5200&&hold.length<1100;i++){ const h=pick(), [x,y,z]=px(h.p); if(y>690||dist(h.p,eyes[0])<X(22)||z<392||y>192&&z<415||hold.some(o=>dist(o.p,h.p)<X(9.5))) continue; const [td,ti]=tailAt(h.p); hold.push({...h,flow:td<X(3)&&(y>470||z>640)?norm(add(T[ti+1],T[ti],-1)):flow(h.p)}); }
  const bodyF=field(shapeList(body.shapes.filter(q=>!q.cut).map(({joint,...q})=>q),'body'),body.blend), drop=(p,n)=>{ let q=add(p,n,X(5)); for(let i=0;i<12;i++) q=add(q,n,-bodyF(q)); return q; };
  const brush=h=>{ const t0=norm(add(h.flow,h.n,-dot(h.flow,h.n))), sd=cross(h.n,t0), y=spread(14)*D, t=norm(add(t0.map(v=>v*Math.cos(y)),sd,Math.sin(y))), L=X(9+rnd()*9); return tube([0,.5,1].map(u=>drop(add(h.p,t,L*(u-.5)),h.n)),[X(1),X(1.7),X(.7)],M); };
  for(const [t,C,,lay] of TINT) C.forEach((color,i)=>{ const L=hold.filter((h,k)=>k%2===i&&t(h.col)).map(brush); if(!L.length) return; const e={color,...(lay?{layer:lay}:{}),soft:.005,shapes:L}, at=lay?body.paint.findLastIndex(p=>p.layer===lay)+1:0; body.paint.splice(at,0,e); });
  R.parts.push({name:'Fur',color:body.color,attach:'Body',shine:.2,feathers:[...coat.map(l=>({...l.f,mirror:true})),...chin.map(l=>l.f)],paint:[...marks,...strokes,{color:'#33322c',layer:'Dark paws',soft:.006,shapes:streak(coat.filter(l=>l.tail)).map(q=>({...q,r:q.r.map(v=>v*1.7)}))}]},
    {name:'Crest',color:'#2d443b',attach:'Body',shine:.2,feathers:crest.map(l=>l.f),paint:[{color:'#3f5c50',soft:.004,shapes:streak(crest.filter((_,i)=>i%3===1),{})}]},
    {name:'Ear tufts',color:'#33473f',joint:'Ear',shine:.2,feathers:earIn.map(l=>l.f)});
  for(const [n,d] of [['Hands',.0042],['Feet',.005],['Eyes',.0032],['Claws',.0027],['Eye lines',.0021],['Upper teeth',.0024],['Lower teeth',.0024]]) { const p=R.parts.find(p=>p.name===n); if(p) p.detail=d; }   // leaves room for the coat on a phone
  R.parts.unshift({name:'Whiskers',color:'#ebe6d2',joint:'Head',feathers:whiskers});   // first: what is selected when he opens
  console.log('locks:',R.parts.filter(p=>p.feathers).map(p=>p.name+' '+p.feathers.reduce((n,f)=>n+(f.mirror?2:1),0)).join(', ')); }
