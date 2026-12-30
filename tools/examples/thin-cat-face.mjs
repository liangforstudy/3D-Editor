// The thin cat's rigged face, from his two expression sheets: sliders for lids, gaze, pupils, brows and lips, tears, and a pose for each expression.
//   node tools/examples/thin-cat.mjs out.json --open      (the open-mouth version always has it)
// Intended behaviour:
//  - every slider is one part of one expression, so they mix: Happy is Eyes closed + Smile + the jaw. Poses only set sliders and joints
//  - lids: the skin round the eye hole slides over the eyeball. The dark lid line goes with it, and is the lash line when shut
//  - the jaw stays a bone, because it swings. Lip pins on the jaw are written with the mouth shut and turned with it, like everything in thin-cat-mouth.mjs
// Points are in the turnaround's pixels: x from the middle, y down, z the side view's x (small = forward). Moves are [out, up, forward] in px.
import {ell,ball,tube,curve} from '../kit.mjs';
import {OPEN} from './thin-cat-mouth.mjs';
export function rigFace(R,{P,X,Y,Z,S,M,add,norm,EDGE,EN,EU,EY,ER,eyeP,hf,drop,low}){
  const has=n=>R.parts.some(p=>p.name===n), parts=(L,how)=>Object.fromEntries(L.filter(has).map(n=>[n,how])), r5=p=>p.map(v=>+v.toFixed(5)), sub=(a,b)=>add(a,b,-1), mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const pin=(p,q)=>[r5(p),r5(sub(q,p))], pins=(L,r)=>({pins:L,r:+X(r).toFixed(5),mirror:true});
  // skull and jaw pins: x, y, z, move
  const up=(x,y,z,d=[0,0,0])=>[r5(P(x,y,z)),r5(d.map(v=>X(v)))], jaw=(x,y,z,d=[0,0,0])=>pin(low(x,y,z),low(x+d[0],y-d[1],z-d[2]));

  /* ---------- eyes ---------- */
  const at=(L,t)=>{ const k=Math.min(L.length-1.0001,t*(L.length-1)), i=Math.floor(k); return mix(L[i],L[i+1],k-i); };
  const UP=curve([[14.2,165],[16.5,159.5],[22,156],[29,155.2],[35.5,156.3]],5), LOW=curve([[14.2,165],[19,168.2],[26,169.2],[31.5,166.8],[35,162],[35.5,156.3]],5), T=[.12,.25,.38,.5,.62,.75,.88];   // the two lids, from the inner corner to the outer one
  // A spot over the eyeball, `c` px off it, straight out from a point on the front view.
  const over=(q,c=1)=>{ const [u,v]=eyeP(q), e=ER+X(c); return add(add(add(EY,EU,u),[0,1,0],v),EN,Math.sqrt(Math.max(0,e*e-u*u-v*v))); }, skin=q=>drop(hf,eyeP(q));
  // Where both lids go: hi and lo give [out, up] in px at t (0 the inner corner, 1 the outer). ring: how much the skin 5 px and 10 px further out goes along.
  const lids=(hi,lo,ring=[.5,0],c=1)=>{ const L=[]; for(const [E,go,s] of [[UP,hi,1],[LOW,lo,-1]]) for(const t of T){ const q=at(E,t), [a,b]=go(t), rim=skin(q); L.push(pin(rim,a||b?over([q[0]+a,q[1]-b],c):rim));
      ring.forEach((k,i)=>{ const o=[q[0]+(t-.5)*5*(i+1),q[1]-s*(5*(i+1)+(i?1:0))], p=skin(o), z=over([o[0]+a*k,o[1]-b*k],c+.4); L.push(k&&(a||b)?pin(p,add(add(p,EU,X(a*k)),[0,X(b*k),0]).map((v,n)=>n===2?Math.max(v,z[2]):v)):pin(p,p)); }); }
    for(const [q,e] of [[UP[0],0],[UP.at(-1),1]]){ const p=skin(q), [a,b]=hi(e); L.push(pin(p,add(add(p,EU,X(a)),[0,X(b),0]))); } return pins(L,19); };
  const none=()=>[0,0], bump=t=>Math.sin(Math.PI*t), eyeSkin=how=>parts(['Body','Eye lines'],how), back=[{within:[{type:'box',at:[0,Y(160),Z(400)],size:[.3,.2,.3]}],by:[0,0,-X(.8)]}];   // a moving lid needs a little room, so the eyeballs sink a touch
  { const box=x=>({from:r5(P(x-3.6,167.5,425)),to:r5(P(x+3.6,155.5,372))}), e=R.parts.find(p=>p.name==='Eyes'); e.detail=.003; e.fine={detail:.0015,smooth:1,...box(24.3),also:[box(-24.3)]}; }   // extra detail at the slits, so a wide pupil stays round
  const shut=t=>{ const a=at(UP,t), b=at(LOW,t); return t<=0||t>=1?[0,0]:[b[0]-a[0],a[1]-b[1]-.4]; };
  const roll=t=>[{at:EY,turn:t,within:[{type:'box',at:[.3,Y(160),0],size:[.3,.3,.6]}],soft:.0005},{at:[-EY[0],EY[1],EY[2]],turn:t,within:[{type:'box',at:[-.3,Y(160),0],size:[.3,.3,.6]}],soft:.0005}].map(h=>({...h,at:r5(h.at)}));
  // Pupils: the ring round the slit spreads, the edge of the iris stays.
  const PQ=[24.3,161.5], ring=(w,h,k=10)=>[...Array(k)].map((_,i)=>{ const a=i/k*2*Math.PI; return [PQ[0]+w*Math.cos(a),PQ[1]+h*Math.sin(a)]; }), pupil=pins([...ring(1.7,4.1).map((q,i)=>pin(over(q,0),over(ring(5,5.9)[i],0))),...ring(9.5,9.5,14).map(q=>pin(over(q,0),over(q,0)))],14);
  // wink: only his left eye
  const oneSide=h=>({...h,mirror:false});

  /* ---------- brows ---------- */
  const brow=(b,rim,o=[])=>{ const L=[[10,155,374.5],[17,152.6,375.5],[24,150.8,379],[31,150.6,383],[38,153,392]].map((p,i)=>up(...p,b[i])); for(const [i,t] of T.entries()) L.push(pin(skin(at(UP,t)),rim[i]?over([at(UP,t)[0],at(UP,t)[1]-rim[i]],1):skin(at(UP,t))),pin(skin(at(LOW,t)),skin(at(LOW,t))));
    return pins([...L,...[[0,134,384],[14,136,383],[28,136,387],[40,140,402],[0,168,372],[9,170,378]].map(p=>up(...p)),...o],26); };

  /* ---------- lips ---------- */
  // Both lips from the corner to the middle. du, dl: moves of [corner, side, half way, fang, middle]
  const LU=[[27.5,200,404],[24,203.5,394],[18,206,380],[10.5,206,371],[0,204.5,366]], LL=[[27,194,406],[22.5,196,398.5],[16,198.6,386],[8.5,200.4,375],[0,201.4,371]];
  const lips=(du,dl,o=[],r=30)=>pins([...LU.map((p,i)=>up(...p,du[i])),...LL.map((p,i)=>jaw(...p,dl[i])),...o],r), still=[[0,186,361],[12,186,364],[0,172,369]].map(p=>up(...p)), chin=[jaw(0,214,372),jaw(12,212,380)], N=[0,0,0];
  const face=['Body','Fur','Whiskers'];

  // tears: a pool on the lower lid and a drop running down the cheek
  const rim=T.slice(1,6).map(t=>{ const q=at(LOW,t); return over([q[0],q[1]-1.2],.9); }), run=[[31.5,167],[32.2,171],[32.6,176],[32.8,181],[33,186]].map((q,i)=>drop(hf,eyeP(q),X(i?.1:.3)));
  R.parts.push({name:'Tears',color:'#bfe3f2',detail:.0023,blend:.003,smooth:1,shine:.95,opacity:.72,joint:'Head',shapes:[tube(rim,[.7,1.2,1.4,1.4,1].map(X),M),tube(run,[1,.8,.75,.9,1.5].map(X),M)]});

  const slide=(name,p)=>({name,value:0,parts:p});
  const angry=[[-2.2,-5.5,3.2],[-1.6,-4,3],[-.6,-1.4,1.8],[.4,.9,.8],[.6,1.6,0]], sad=[[-2,7.6,3.4],[-1,4.8,2.8],[0,.8,1.2],[.3,-2.4,1],[.5,-4,.4]];
  R.shapes.push(
    slide('Eyes closed',{...eyeSkin([lids(shut,none,[.45,0])]),Eyes:back}),
    slide('Wink',{...eyeSkin([oneSide(lids(shut,none,[.45,0]))]),Eyes:[{within:[{type:'box',at:[.15,Y(160),Z(400)],size:[.15,.2,.3]}],by:[0,0,-X(.8)]}]}),
    slide('Eyes wide',{...eyeSkin([lids(t=>[(t-.5)*2.4,.8+3.4*bump(t)],t=>[(t-.5)*2.4,-.4-2.6*bump(t)],[.75,.35])]),Eyes:back}),
    slide('Squint',eyeSkin([lids(none,t=>[0,3.6*bump(t)],[.7,.2],1.1)])),
    slide('Pupils big',{Eyes:[pupil]}),
    slide('Look to his left',{Eyes:roll([0,12,0])}),slide('Look to his right',{Eyes:roll([0,-12,0])}),slide('Look up',{Eyes:roll([-8,0,0])}),slide('Look down',{Eyes:roll([8,0,0])}),
    slide('Brows angry',parts(['Body','Eye lines','Whiskers'],[brow(angry,[-1.6,-2.8,-2.6,-1.8,-.9,0,0],[up(0,150,378.5,[0,-2.6,1.6]),up(5,160,379,[0,-1,1.2])])])),
    slide('Brows sad',parts(['Body','Eye lines','Whiskers'],[brow(sad,[1,2.2,1.6,.2,-1.4,-2.4,-1.8],[up(0,148,378.5,[0,2.4,1])])])),
    slide('Brows up',parts(['Body','Eye lines','Whiskers'],[brow([[0,3.6,2],[0,4.4,2.2],[0,4.6,2.2],[0,4.2,2],[0,3,1.4]],[0,0,0,0,0,0,0],[up(0,150,378.5,[0,3,.4]),up(9,161,379)])])),
    slide('Smile',parts(face,[lips([[4,6.5,-1],[2.8,3.6,0],[1.2,.8,.4],[.3,-.4,0],N],[[4,6.5,-1],[2.8,3.4,0],[1.2,.6,.3],[.2,-.5,0],[0,-.6,0]],[...still,...chin,up(33,184,400,[2.2,3.4,2]),up(20,178,382,[.6,1.2,1])])])),
    slide('Frown',parts(face,[lips([[.5,-10,2],[1,-9,2.4],[1.6,-5.8,2],[.6,-1,.6],[0,2.4,.2]],[[.5,-10,2],[1,-9,2.2],[1.4,-6,1.8],[.4,-1,.6],[0,2.4,.6]],[...still,jaw(0,214,372,[0,1.2,1.2]),jaw(12,212,380,[0,-.6,.6]),up(33,184,400,[0,-1.4,0])])])),
    slide('Grimace',parts(face,[lips([[1.6,-2,1],[2.2,1,.8],[1.6,1.8,.6],[.4,1.4,.4],[0,.8,.2]],[[1.6,-3.4,1],[3.6,-4.8,.6],[2.6,-3.6,.4],[.6,-1.6,0],[0,-1,0]],[...still,jaw(0,216,374),up(33,184,400,[1.6,1,.6])])])),
    slide('Pucker',parts(face,[lips([[-3,.4,1.6],[-2,.4,1],[-1,0,.6],N,N],[[-7,1.6,4],[-6,.6,3],[-3.4,0,1.6],[-1,0,.6],[0,0,.5]],[...still,...chin,up(33,184,400)])])),
    {name:'Tears',value:0,grow:{parts:['Tears'],from:[r5(mix(rim[2],run[2],.5))],hide:[r5(P(25,164,410))]}});

  /* ---------- one pose per expression ---------- the jaw rests open; shut is -OPEN */
  const ears=(x,y,z)=>({'Ear L':[x,y,z],'Ear R':[x,-y,-z]}), all=R.shapes.filter(s=>!s.joint).map(s=>s.name), E=(name,open,joints,shapes)=>({name,joints:{Jaw:[Math.round(open*OPEN)-OPEN,0,0],...joints},shapes:{...Object.fromEntries(all.map(n=>[n,0])),...shapes}});
  for(const p of R.poses) p.shapes={...Object.fromEntries(all.map(n=>[n,0])),...p.shapes};
  Object.assign(R.poses.find(p=>p.name==='Snarl').shapes,{'Brows angry':.7});
  const UPR=[0,6,42], i=R.poses.findIndex(p=>p.name==='Tail to his left');
  R.poses.splice(i,0,
    E('Happy',.8,{Neck:[-8,0,0],Head:[2,0,0],...ears(...UPR)},{'Eyes closed':1,Smile:1,'Brows up':.12}),
    E('Sad',0,{Neck:[-4,0,0],Head:[5,-12,0],...ears(0,-6,-20)},{'Brows sad':1,Frown:1,'Pupils big':.55,'Look down':.35}),
    E('Not in a mood',0,{Neck:[-8,0,0],Head:[4,0,0],...ears(0,4,18)},{'Eyes closed':.42,Frown:.55,Squint:.25}),
    E('Hissing',1.12,{Neck:[-4,0,0],Head:[-2,-12,0],...ears(0,-18,-14)},{'Brows angry':1,Snarl:.9,Grimace:.5,Squint:.5}),
    E('Curious',.2,{Neck:[-10,0,0],Head:[2,0,-14],...ears(...UPR)},{'Eyes wide':1,'Brows up':.8,'Pupils big':.35,Pucker:.9}),
    E('Angry',1.05,{Neck:[-6,0,0],Head:[4,0,0],...ears(0,-4,-4)},{'Brows angry':1,Snarl:.6}),
    E('Upset',.2,{Neck:[-6,0,0],Head:[6,0,0],...ears(0,-6,-22)},{'Brows sad':1,Frown:1,Grimace:.9,'Pupils big':.75,Tears:1}),
    E('Shocked',1.08,{Neck:[-10,0,0],Head:[0,0,0],...ears(0,8,40)},{'Eyes wide':1,'Brows up':1,'Pupils big':.25,Pucker:.5}));
}
