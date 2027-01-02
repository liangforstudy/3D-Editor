// The Medium sized cat's face: eyelids, gaze, brows and lips as Face sliders, and expressions. Part of the open-mouth version.
//   node tools/examples/medium-sized-cat.mjs out.json open [bald]
// Made the way of thin-cat-face.mjs: pins move a spot of skin exactly that far, the skin between flows along. The same pins go to
// every part that lies there, so lid lines, whiskers and hair stay on the skin. There are no drawings of his expressions yet.
// Points are in metres, as seen from the front (x, y); moves are [out, up, forward].
import {tube,curve} from '../kit.mjs';
export function rigFace(R,{S,RIM,EC,ER,EN,LIPU,LIPL,low,spin,OPEN}){
  const r5=p=>p.map(v=>+v.toFixed(5)), sub=(a,b)=>a.map((v,i)=>v-b[i]), has=n=>R.parts.some(p=>p.name===n), parts=(L,how)=>Object.fromEntries(L.filter(has).map(n=>[n,how]));
  const pin=(p,d=[0,0,0])=>[r5(p),r5(d)], to=(p,q)=>pin(p,sub(q,p)), pins=(L,r)=>({pins:L,r,mirror:true}), skin=(x,y)=>S.hit('front',x,y).p;
  const over=(x,y,c=.004)=>{ const e=ER+c, u=x-EC[0], v=y-EC[1]; return [x,y,EC[2]+Math.sqrt(Math.max(1e-6,e*e-u*u-v*v))]; };
  /* ---- lids ---- RIM runs from the outer corner along the top to the inner one, and back below */
  const top=RIM.slice(0,13), bot=[...RIM.slice(12)].reverse(), at=(L,t)=>{ const k=Math.min(L.length-1.001,t*(L.length-1)), i=Math.floor(k), f=k-i; return L[i].map((v,n)=>v+(L[i+1][n]-v)*f); };
  const T=[.1,.22,.34,.46,.58,.7,.82,.92], bump=t=>Math.sin(Math.PI*t);
  // hi, lo: how far up each lid goes at t. The skin one and two steps further out goes along less.
  const lids=(hi,lo,ring=[.6,.2],o={})=>{ const L=[]; for(const [E,go,s] of [[top,hi,1],[bot,lo,-1]]) for(const t of T){ const [x,y]=at(E,t), d=go(t), dx=s>0&&d<0?(at(bot,t)[0]-x)*Math.min(1,-d/.02):0; L.push(d?to(over(x,y),over(x+dx,y+d)):pin(over(x,y)));
      ring.forEach((k,i)=>{ const Y=y+s*(.0085+.0095*i), p=s>0&&!i?over(x,Y,.007):skin(x,Y); const q=over(x,Y+d*k,.0085); L.push(d&&k?pin(p,[dx*k,d*k,Math.max(-.002,Math.min(.006,q[2]-p[2]))]):pin(p)); }); }
    for(const q of [RIM[0],RIM[12]]) L.push(pin(over(...q))); return {...pins(L,.03),...o}; };
  const none=()=>0, shut=t=>at(bot,t)[1]-at(top,t)[1]+.001, eyeParts=['Body','Eyelids'], box=s=>({within:[{type:'box',at:[s*.3,1.5,.4],size:[.3,.3,.3]}],soft:.0005});
  const back=s=>({...box(s),by:[0,0,-.002]}), roll=t=>[1,-1].map(s=>({at:r5([s*EC[0],EC[1],EC[2]]),turn:t,...box(s)}));
  const lidsFor=(hi,lo,ring)=>({...parts(eyeParts,[lids(hi,lo,ring)])});
  /* ---- brows ---- */
  const BROW=[[.022,1.53],[.045,1.535],[.07,1.537],[.095,1.535],[.12,1.528]], still=[[0,1.625],[.05,1.622],[.1,1.61],[.15,1.57],[0,1.47],[.03,1.455]].map(p=>pin(skin(...p)));
  const brow=(M,mid=[0,0,0])=>parts(['Body','Eyelids','Whiskers','Fur'],[pins([...BROW.map((p,i)=>pin(skin(...p),M[i])),pin(skin(0,1.53),mid),...T.map(t=>pin(over(...at(top,t)))),...T.map(t=>pin(over(...at(bot,t)))),...still],.08)]);
  /* ---- lips ---- from the corner to the middle. Pins on the jaw are written shut and turned with it */
  const K=[0,2,3,4,5], lip=(du,dl,more=[])=>[pins([...K.map((k,i)=>pin(LIPU[k],du[i])),...K.map((k,i)=>pin(low(LIPL[k]),spin(dl[i]))),...[[0,1.42],[.035,1.43],[.07,1.43]].map(p=>pin(skin(...p))),pin(low([0,1.319,.46])),pin(low([.035,1.327,.45])),...more],.05)];
  const N=[0,0,0], cheek=d=>pin(skin(.1,1.425),d), face=['Body','Whiskers','Fur'], slide=(name,p,o={})=>({name,value:0,face:true,...o,parts:p});
  R.shapes.push(
    slide('Eyes shut',{...lidsFor(shut,none),Eyes:[back(1),back(-1)]},{blink:1}),
    slide('Eyes wide',{...lidsFor(t=>.011*bump(t),t=>-.004*bump(t),[.7,.3]),Eyes:[back(1),back(-1)]},{blink:0}),
    slide('Squint',lidsFor(none,t=>.008*bump(t),[.7,.3])),
    slide('Look to his left',{Eyes:roll([0,13,0])}),slide('Look to his right',{Eyes:roll([0,-13,0])}),slide('Look up',{Eyes:roll([-9,0,0])}),slide('Look down',{Eyes:roll([9,0,0])}),
    slide('Brows up',brow([[0,.01,.001],[0,.012,.001],[0,.0125,.001],[0,.011,0],[0,.007,0]],[0,.007,0])),
    slide('Brows sad',brow([[-.003,.0125,.003],[-.002,.0095,.002],[0,.0035,0],[0,-.004,0],[0,-.008,0]],[0,.009,.001])),
    slide('Smile',parts(face,lip([[.008,.024,-.003],[.006,.0165,0],[.003,.006,0],N,N],[[.008,.024,-.003],[.006,.0165,0],[.003,.006,0],N,N],[cheek([.005,.014,.003])]))),
    slide('Frown',parts(face,lip([[.003,-.013,.002],[.003,-.009,.002],[.001,-.003,.001],N,[0,.002,0]],[[.003,-.013,.002],[.003,-.009,.002],[.001,-.003,.001],N,[0,.002,0]]))),
    slide('Snarl',{...parts(['Body','Whiskers','Nose'],[pins([pin(LIPU[3],[0,.011,.002]),pin(LIPU[4],[0,.009,.002]),pin(LIPU[5],[0,.004,0]),pin(LIPU[1]),pin(skin(.035,1.425),[0,.006,.003]),pin(skin(0,1.47),[0,-.004,.004]),pin(skin(.06,1.44),[0,.005,.003]),pin(skin(.08,1.4)),pin(skin(0,1.5))],.04)])}));
  /* ---- expressions ---- jaw: 0 shut, 1 wide open. Neutral is how he has always looked */
  const E=(name,open,ear,shapes)=>({name,joints:{Jaw:[+(open*OPEN-OPEN).toFixed(1),0,0],'Ear L':ear,'Ear R':[ear[0],-ear[1],-ear[2]]},shapes}), flat=[0,-14,-22];
  R.expressions=[E('Neutral',0,[0,0,0],{}),E('Happy',.45,[0,6,8],{Smile:1,'Eyes shut':.9,'Brows up':.4}),E('Pleased',0,[0,4,4],{Smile:.9,'Brows up':.5,Squint:.5}),E('Sad',0,[0,-6,-16],{'Brows sad':1,Frown:1,'Look down':.6}),E('Asleep',0,[0,-4,-8],{'Eyes shut':1}),
    E('Surprised',.6,[0,8,10],{'Eyes wide':1,'Brows up':1}),E('Angry',.3,flat,{Snarl:1,Squint:.6}),E('Hissing',1,flat,{Snarl:1,Squint:1}),E('Shouting',1,[0,0,0],{'Eyes wide':.3})];
  for(const p of R.poses) delete p.joints.Jaw; R.poses=R.poses.filter(p=>!/Mouth half open|Yowl/.test(p.name)); }
