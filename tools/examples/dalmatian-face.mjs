// Dalmatian with a face that moves: eyelids, face sliders, a head tilt joint and expressions.
//   node tools/examples/dalmatian-face.mjs ../../examples/dalmatian-dog.json ../../examples/dalmatian-face.json
// Runs after dalmatian-dog.mjs. The face runs on sliders, not bones, so a merged character with no joints to
// spare can have it too. Only the jaw, the ears and the head tilt are joints.
// He is built with his mouth wide open; the jaw at SHUT closes it. Lip moves are written for the shut mouth.
// L is his own left (+x).
import fs from 'fs'; import * as THREE from 'three'; import {save} from '../kit.mjs'; import {field,shapeList} from '../../js/maths.js';
const [,,IN,OUT]=process.argv, R=JSON.parse(fs.readFileSync(IN)), part=n=>R.parts.find(p=>p.name===n), body=part('Body'), M={mirror:true}, r4=x=>+x.toFixed(4), P4=p=>p.map(r4);
R.name='Dalmatian, expressions'; R.about+=' Eyelids, face sliders and expressions.'; const SHUT=-31, rad=Math.PI/180;

/* ---- head tilt ---- a joint of its own above Head, so an expression can cock his head in any body pose */
const TILT='Head tilt', up=j=>j==='Head'?TILT:j;
R.joints.splice(R.joints.findIndex(j=>j.name==='Head')+1,0,{name:TILT,at:[0,1.56,.0],parent:'Head',bend:.09});
for(const j of R.joints) if(j.parent==='Head'&&j.name!==TILT) j.parent=TILT;
for(const p of R.parts){ if(p.joint) p.joint=up(p.joint); for(const s of p.shapes||[]) if(s.joint==='Head') s.joint=TILT; else if(Array.isArray(s.joint)&&s.joint[0]==='Head') s.joint=s.joint.map(up); }

/* ---- ears ---- a fold half-way down, so a raised ear flops over, and pink skin on the inside */
R.joints.splice(R.joints.findIndex(j=>j.name==='Ear')+1,0,{name:'Ear fold',at:[.172,1.655,.035],parent:'Ear',mirror:true,bend:.1}); R.joints.find(j=>j.name==='Ear tip').parent='Ear fold';
{ const ears=part('Ears'), rows=ears.shapes.filter(s=>s.type==='tube'); for(const s of ears.shapes) if(!s.cut){ s.joint=s.type==='capsule'?TILT:['Ear','Ear fold']; if(s.type==='capsule') Object.assign(s,{from:[.094,1.738,.058],to:[.112,1.75,.04],r:.013,r2:.01}); }
  const inner=rows.slice(3,-3).map(({points:[a,b,c]})=>{ const l=Math.hypot(c[0]-a[0],c[2]-a[2]), n=[(c[2]-a[2])/l,0,-(c[0]-a[0])/l], in_=p=>P4(p.map((x,k)=>x+n[k]*.0115)), t=(p,q,u)=>p.map((x,k)=>x+(q[k]-x)*u); return {type:'tube',points:[in_(t(a,b,.42)),in_(b),in_(t(b,c,.58))],r:.0098,...M}; });
  ears.paint.push({color:'#e6aaa3',layer:'Inner ear',soft:.007,shapes:inner}); }

/* ---- a dark edge on the upper lip, so a shut mouth reads as a line from the front ---- */
body.paint.push({color:'#3f2529',layer:'Mouth',soft:.004,shapes:[{type:'tube',points:[[-.053,1.4835,.262],[-.03,1.4835,.302],[0,1.485,.318],[.03,1.4835,.302],[.053,1.4835,.262]],r:.0068}]});

/* ---- eyelids ---- half balls just bigger than the eye. Each rolls around the eye's middle. The upper one is a hair bigger, so it closes over the lower one. */
const EYE=[.0726,1.6485,.1566], OPEN={up:41,low:-41}, LIDC='#ddd3cc', RIM='#2b2322';
const lid=(name,deg,s,LID)=>{ const a=deg*rad, n=[0,s*Math.cos(a),-s*Math.sin(a)], e=[0,Math.sin(a),Math.cos(a)], far=1.5;   // e: the way its edge faces, n: into the lid
  const rim=[...Array(15)].map((_,i)=>{ const t=(i/14-.5)*Math.PI*.98; return P4(EYE.map((c,k)=>c+LID*(k===0?Math.sin(t):e[k]*Math.cos(t))+n[k]*.0005)); });
  return {name,color:LIDC,blend:0,smooth:2,detail:.0036,joint:TILT,shapes:[{type:'sphere',at:EYE,r:LID,...M},{type:'sphere',at:EYE.map((c,k)=>c-n[k]*far),r:far,cut:true,blend:.0012,...M}],
    paint:[{color:RIM,soft:.0022,shapes:[{type:'tube',points:rim,r:.0034,...M}]}]}; };
R.parts.splice(R.parts.findIndex(p=>p.name==='Eyes')+1,0,lid('Upper eyelids',OPEN.up,1,.0431),lid('Lower eyelids',OPEN.low,-1,.0424));
const side=s=>[{type:'box',at:[s*.08,1.65,.15],size:[.07,.07,.09]}], both={within:side(1),soft:.001,at:EYE,mirror:true}, one=s=>({within:side(s),soft:.001,at:[s*EYE[0],EYE[1],EYE[2]]});

/* ---- eyebrows ---- slid over the forehead, staying the same height off it */
const skin=field(shapeList(body.shapes,'body'),body.blend), front=(x,y)=>{ let z=.36; while(skin([x,y,z])>0&&z>0) z-=.0005; return z; };
const BROW=part('Eyebrows').shapes[0].points.filter((_,i)=>i%2===0).reverse();   // from the inner end out
const brow=(f,k=1)=>{ const to=BROW.map(([x,y,z],i)=>{ const [dx,dy]=f(i/(BROW.length-1)), X=x+dx, Y=y+dy; return P4([X,Y,z+front(X,Y)-front(x,y)]); }); return {Eyebrows:[{path:BROW,to,r:.05,...M}],Body:[{path:BROW,to:BROW.map((p,i)=>P4(p.map((c,a)=>c+(to[i][a]-c)*.55*k))),r:.032,...M}]}; };
const oneSide=(parts,s)=>Object.fromEntries(Object.entries(parts).map(([n,l])=>[n,l.map(({mirror,...h})=>({...h,path:h.path.map(([x,y,z])=>[s*x,y,z]),to:h.to.map(([x,y,z])=>[s*x,y,z])}))]));

/* ---- lips ---- one line: along the upper lip to the corner, then back along the lower one. Moves are [x out, y up, z forward] */
const UP=[[0,1.494,.322],[.03,1.492,.303],[.053,1.4915,.262],[.0655,1.493,.205],[.0755,1.502,.165],[.0835,1.514,.131]], CORNER=[.091,1.513,.113], LOW=[[.0855,1.487,.122],[.0715,1.458,.15],[.0585,1.431,.19],[.0465,1.411,.234],[.025,1.4,.2655],[0,1.399,.2735]];
const LINE=[...UP,CORNER,...LOW], away=[0,.25,.55,.9,1,1];
// up(k), low(k): k runs 0 at the corner to 1 at the front. Lower lip moves are turned with the open jaw.
const lips=(corner,upF,lowF,r=.03)=>({path:LINE,r,...M,to:LINE.map((p,i)=>{ let d; if(i===UP.length) d=corner; else if(i<UP.length) d=upF(1-i/UP.length); else { const n=i-UP.length-1, [x,y,z]=lowF((n+1)/LOW.length), a=-SHUT*rad*away[n]; d=[x,y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)]; } return P4(p.map((c,a)=>c+d[a])); })});
const mix=(c,f,pow=1.6)=>k=>c.map((x,a)=>x*(1-k)**pow+f[a]*k);   // from the corner's move to the front's
const same=(c,f,pow)=>[c,mix(c,f,pow),mix(c,f,pow)], CHEEK=[.098,1.548,.112];

// Wrinkles over the top of the snout, and tears
const front2=(x,y)=>[x,y,front(x,y)], crease=[[.262,.034],[.226,.038]].map(([z,w])=>{ let top=1.7; while(skin([0,top,z])>0) top-=.0005; return {type:'tube',points:[-1,-.5,0,.5,1].map(t=>{ const x=t*w; let y=1.7; while(skin([x,y,z-.012*Math.abs(t)])>0&&y>1.5) y-=.0005; return P4([x,y,z-.012*Math.abs(t)]); }),r:.007}; });
const DROP=front2(.093,1.592), POOL=[-.021,-.0105,0,.0105,.021].map(x=>{ const y=-.0245+.012*(x/.021)**2; return P4([EYE[0]+x,EYE[1]+y,EYE[2]+Math.sqrt(.0436**2-x*x-y*y)]); });
R.parts.push({name:'Tears',color:'#bcdff2',opacity:.7,shine:.95,blend:.004,smooth:2,detail:.0022,joint:TILT,shapes:[{type:'tube',points:POOL,r:[.0018,.0032,.0038,.0032,.0018],...M},{type:'capsule',from:P4([DROP[0],DROP[1],DROP[2]+.001]),to:P4([DROP[0]-.001,DROP[1]+.013,front(DROP[0]-.001,DROP[1]+.013)]),r:.0052,r2:.0015,...M}]});

const F=(name,parts,o={})=>({name,value:0,face:true,parts,...o});
const TONGUE=[[0,1.464,.1],[0,1.47,.13],[0,1.452,.17],[0,1.431,.21],[0,1.41,.256]];
R.shapes=[...R.shapes,
 F('Eye shut L',{'Upper eyelids':[{...one(1),turn:[OPEN.up+25,0,0]}],'Lower eyelids':[{...one(1),turn:[-14,0,0]}]},{arc:true,blink:1}), F('Eye shut R',{'Upper eyelids':[{...one(-1),turn:[OPEN.up+25,0,0]}],'Lower eyelids':[{...one(-1),turn:[-14,0,0]}]},{arc:true,blink:1}),
 F('Lower lids up',{'Lower eyelids':[{...both,turn:[-27,0,0]}],Body:[{at:[.08,1.605,.17],r:.045,by:[.001,.005,.002],...M}]}),
 F('Eyes wide',{'Upper eyelids':[{...both,turn:[-13,0,0]}],'Lower eyelids':[{...both,turn:[10,0,0]}],Body:[{at:[.0726,1.6485,.185],r:.075,scale:[1.13,1.17,1],...M}]},{blink:0}),
 F('Lids angry',{'Upper eyelids':[{...both,turned:[22,0,0],turn:[0,0,19]}]}), F('Lids sad',{'Upper eyelids':[{...both,turned:[22,0,0],turn:[0,0,-17]}]}),
 F('Look left',{Eyes:[{...one(1),turn:[0,24,0]},{...one(-1),turn:[0,24,0]}]}), F('Look right',{Eyes:[{...one(1),turn:[0,-24,0]},{...one(-1),turn:[0,-24,0]}]}),
 F('Look up',{Eyes:[{...both,turn:[-17,0,0]}]}), F('Look down',{Eyes:[{...both,turn:[18,0,0]}]}),
 F('Small pupils',{Eyes:[{at:[.0678,1.6473,.1959],r:.04,scale:[.55,.55,1],...M}]}),
 F('Brow up L',oneSide(brow(t=>[0,.017+.006*Math.sin(t*Math.PI)]),1)), F('Brow up R',oneSide(brow(t=>[0,.017+.006*Math.sin(t*Math.PI)]),-1)),
 F('Brows angry',brow(t=>[-.009*(1-t),-.030*(1-t)**1.3+.006*t])), F('Brows sad',brow(t=>[-.004*(1-t),.017*(1-t)**1.2-.010*t])),
 F('Smile',{Body:[lips([.009,.042,-.012],k=>[.006*(1-k),.042*(1-k)**1.7,-.012*(1-k)],k=>[.006*(1-k),.042*(1-k)**1.7,-.010*(1-k)],.036),{at:CHEEK,r:.055,by:[.002,.008,0],puff:.008,...M}]}),
 F('Frown',{Body:[lips([.003,-.030,.006],k=>[.002*(1-k),-.030*(1-k)**1.5+.004*k,0],k=>[.002*(1-k),-.030*(1-k)**1.5+.005*k,.003*k],.036)]}),
 F('Wide mouth',{Body:[lips([.008,0,0],k=>[.012*Math.sin(Math.PI*Math.min(1,k*1.05))+.004*(1-k),0,0],k=>[.019*Math.sin(Math.PI*Math.min(1,k*.98)),.004*k,0],.036)],'Lower teeth':[{at:[.04,1.43,.2],r:.09,by:[.006,0,0],...M}]}),
 F('Snarl',{Body:[lips([.005,.014,-.006],k=>[.005*Math.sin(k*Math.PI),.012+.016*Math.sin(Math.min(1,k*1.1)*Math.PI)-.001*k,.0],k=>[.003,.010*(1-k)-.010*k,.002*k],.034),{within:crease,soft:.024,puff:.0085},{at:[.075,1.575,.165],r:.045,puff:.009,...M}],'Upper teeth':[{within:[{type:'box',at:[0,1.5,.24],size:[.2,.1,.2]}],by:[0,-.005,-.001]}],Nose:[{at:[0,1.566,.335],r:.12,by:[0,.006,-.002]}]}),
 F('Round lips',{Body:[lips(...same([-.017,.002,.034],[0,0,.008],1)),{at:[.075,1.52,.165],r:.045,by:[-.007,0,.008],...M}]}),
 F('Cheek out L',{Body:[{at:[.082,1.528,.165],r:.055,puff:.017}]}), F('Cheek out R',{Body:[{at:[-.082,1.528,.165],r:.055,puff:.017}]}), F('Cheeks in',{Body:[{at:[.084,1.535,.165],r:.05,puff:-.013,...M}]}),
 F('Tears',{},{grow:{parts:['Tears'],from:[P4([.082,1.612,.19])],hide:[P4([.0726,1.6485,.14])]}}),
 F('Tongue out',{Tongue:[{path:TONGUE,to:[[0,1.464,.11],[0,1.472,.155],[0,1.462,.215],[0,1.438,.275],[0,1.385,.318]],r:.08}]})];

/* ---- expressions ---- */
// up: lifts the ear out sideways. show: turns its pink inside to the front. fold: how far the lower half flops back down.
const q=(ax,d)=>new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...ax),d*rad), earOne=(s,up,show,fold)=>{ const n=s>0?' L':' R', f=k=>k.toArray().map(r4); return {['Ear'+n]:f(q([1,0,0],-show).multiply(q([0,0,1],s*up))),['Ear fold'+n]:f(q([0,0,1],-s*fold))}; };
const ear=(up,show=0,fold=0)=>({...earOne(1,up,show,fold),...earOne(-1,up,show,fold)}), jaw=open=>({Jaw:[SHUT*(1-open),0,0]}), eyes=k=>({'Eye shut L':k,'Eye shut R':k}), brows=k=>({'Brow up L':k,'Brow up R':k});
const E=(name,joints,shapes={})=>({name,joints,shapes});
R.expressions=[
 // From the user's sheets (2026-12-29)
 E('Neutral',jaw(0),{Smile:.2}),
 E('Happy',{...jaw(.5),...ear(6)},{Smile:1,'Wide mouth':1,'Lower lids up':.35,...brows(.5)}),
 E('Sad',{...jaw(0),...ear(-5)},{...eyes(.34),'Lids sad':1,'Brows sad':1,Frown:.8,'Look down':.25}),
 E('Not in a mood',jaw(0),{...eyes(.53),Frown:.6,...brows(.15)}),
 E('Hissing',{...jaw(.55),...ear(58,55,45)},{Snarl:1,'Wide mouth':1,'Brows angry':1,'Lids angry':1,...eyes(.20),'Lower lids up':.5}),
 E('Curious',{...jaw(.12),[TILT]:[0,8,-13],...earOne(1,4,0,0),...earOne(-1,95,60,75)},{'Brow up R':1,'Brow up L':.35,'Eyes wide':.35,'Round lips':.25}),
 E('Angry',jaw(.2),{Snarl:1,'Wide mouth':.6,'Brows angry':1,'Lids angry':1,...eyes(.23),'Lower lids up':.4}),
 E('Upset',{...jaw(0),[TILT]:[5,-14,0],...ear(-5)},{...eyes(.15),'Lids sad':1,'Brows sad':1,Frown:1,'Lower lids up':.35,'Look left':.4,Tears:1}),
 E('Shocked',jaw(.8),{'Eyes wide':1,...brows(1),'Small pupils':.35,'Wide mouth':.8}),
 E('Chewing',jaw(0),{'Cheek out L':1,Smile:.45,...brows(.3)}),
 E('Drinking',jaw(.05),{'Cheeks in':1,'Round lips':1,...brows(.35),'Look down':.2}),
 // New ones
 E('Laughing',{...jaw(.8),[TILT]:[-10,0,0],...ear(12)},{Smile:1,'Wide mouth':1,...eyes(1),'Lower lids up':.9,...brows(.8)}),
 E('Crying',{...jaw(.45),[TILT]:[-6,0,0],...ear(-5)},{...eyes(1),'Lower lids up':.6,'Brows sad':1,Frown:1,'Wide mouth':.7,Tears:1}),
 E('Smug',{...jaw(0),[TILT]:[-5,0,5]},{Smile:1,...eyes(.44),'Lower lids up':.3,'Brow up L':.9,'Look left':.6}),
 E('Wink',{...jaw(.25),[TILT]:[0,0,-7]},{Smile:1,'Wide mouth':.6,'Eye shut L':1,'Lower lids up':.45,'Brow up R':.7}),
 E('Suspicious',{...jaw(0),[TILT]:[0,8,0]},{...eyes(.40),'Lower lids up':.75,'Brows angry':.45,'Look right':.9,Frown:.35}),
 E('Unamused',jaw(0),{...eyes(.41),'Look right':1,Frown:.6,'Brow up L':.55}),
 E('Scared',{...jaw(.3),[TILT]:[6,0,0],...ear(-7)},{'Eyes wide':1,'Small pupils':1,'Brows sad':1,Frown:1,'Wide mouth':.7}),
 E('Disgusted',{...jaw(.12),[TILT]:[-6,-10,0]},{Snarl:.6,...eyes(.29),'Lower lids up':.7,'Brows angry':.35,'Brow up L':.5,Frown:.6,'Tongue out':.3}),
 E('Embarrassed',{...jaw(0),[TILT]:[9,8,0],...ear(-5)},{Smile:.7,'Brows sad':.9,'Look down':.6,'Look left':.7,...eyes(.21),'Lower lids up':.4}),
 E('Sleepy',{...jaw(0),[TILT]:[8,0,5]},{...eyes(.71),'Lids sad':.35,'Brows sad':.3}),
 E('Eyes shut',jaw(.06),{...eyes(1),Smile:.4}),
 E('Yawning',{...jaw(1),[TILT]:[-13,0,0]},{...eyes(1),'Lower lids up':.5,'Brows sad':.5,...brows(.5),'Wide mouth':.5}),
 E('Howling',{...jaw(.55),[TILT]:[-24,0,0],...ear(-3)},{...eyes(1),'Round lips':1,...brows(.7)}),
 E('Panting',{...jaw(.55),...ear(5)},{Smile:.9,'Wide mouth':1,'Tongue out':1,...brows(.4)})];
// His body poses leave the face alone now, so the jaw goes.
for(const p of R.poses) delete p.joints.Jaw;
const {format,version,...rest}=R; save(OUT,rest);
