// Opens the Medium sized cat's mouth: a jaw on its own bone, a hollow mouth, tongue, fangs and teeth. Made the way of thin-cat-mouth.mjs.
//   node tools/examples/medium-sized-cat.mjs out.json open [bald]
// There is no drawing of him with his mouth open: the size of it follows his own lips and chin, the teeth are the Thin cat's.
// The jaw is written shut and turned OPEN degrees about its hinge. So the recipe rests with the mouth open, and turning
// the Jaw joint back by OPEN shuts it onto his old face ("Mouth shut" below). The expressions do that: see medium-sized-cat-face.mjs.
import {ell,ball,tube,curve,lookup} from '../kit.mjs'; import {field,shapeList,build} from '../../js/maths.js';
export const OPEN=30, HINGE=[0,1.432,.3];
const A=OPEN*Math.PI/180, c=Math.cos(A), s=Math.sin(A), M={mirror:true}, D=180/Math.PI;
const spin=([x,y,z],t=1)=>{ const c=Math.cos(A*t), s=Math.sin(A*t); return [x,y*c-z*s,z*c+y*s]; }, turn=(p,t=1)=>{ const q=spin(p.map((v,i)=>v-HINGE[i]),t); return q.map((v,i)=>v+HINGE[i]); }, back=p=>{ const [x,y,z]=p.map((v,i)=>v-HINGE[i]); return [x,y*c+z*s,z*c-y*s].map((v,i)=>v+HINGE[i]); };
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=v=>{ const l=Math.hypot(...v); return v.map(x=>x/l); };
export function openMouth(R,{C,on,neck,head,mouth}){
  const body=R.parts.find(p=>p.name==='Body'), up=p=>p, low=p=>turn(p), T=(P,at,o={},grow=0,k=4)=>{ const q=curve(P,k); return tube(q.map(a=>at(a.slice(0,3))),q.map(a=>a[3]+grow),o); };
  const [skull,cheeks,bones,forehead,bridge,muzzle,pads,chin,jawE,brow]=head, same=new Set([...head].map(q=>JSON.stringify(q)));
  // x, y, z, radius
  const RAIL=[[0,1.3555,.485,.021],[.02,1.3525,.48,.021],[.038,1.3445,.463,.021],[.051,1.342,.432,.022],[.058,1.348,.402,.024],[.06,1.362,.37,.029],[.058,1.385,.33,.036]];
  const UNDER=[[0,1.346,.455,.029],[0,1.35,.415,.034],[0,1.364,.375,.04],[0,1.388,.335,.046]], SIDE=[[.066,1.39,.345,.026],[.065,1.388,.385,.023],[.06,1.386,.425,.021]], CORNER=[.05,1.37,.378,.029];
  const ROOF=[[.008,1.378,.48,.011],[.016,1.379,.464,.016],[.02,1.382,.437,.022],[.018,1.386,.405,.024],[.01,1.387,.375,.022]], FLOOR=[[.008,1.363,.474,.0115],[.014,1.362,.455,.015],[.02,1.364,.425,.018],[.018,1.372,.395,.02]];
  const MID=[[.014,1.37,.468,.02],[.017,1.371,.435,.026],[.012,1.374,.398,.027]];   // between the two: the hollow itself
  // lip lines, from the corner to the middle: upper on the skull, lower on the jaw. The gape is cut out between them.
  const LIPU=[[.068,1.367,.42],[.067,1.36,.443],[.06,1.355,.47],[.046,1.3535,.498],[.027,1.361,.519],[0,1.3715,.528]], LIPL=[[.066,1.363,.417],[.062,1.358,.436],[.053,1.3535,.457],[.04,1.362,.481],[.02,1.3645,.498],[0,1.3655,.503]];
  const gape=[-.014,0,.014].map(dx=>{ const U=curve(LIPU,4), L=curve(LIPL,4).map(p=>low(p)); return tube(U.map((u,i)=>[Math.max(0,(u[0]+L[i][0])/2+dx),u[1]*.45+L[i][1]*.55,u[2]*.45+L[i][2]*.55]),U.map((u,i)=>Math.hypot(u[1]-L[i][1],u[2]-L[i][2])/2*(.48+.38*Math.min(1,i/6))),{...M,cut:true,blend:.007}); });
  const roof=(g=0)=>T(ROOF,up,{...M,cut:true,blend:.01},g), mid=(g=0)=>[.25,.5,.75].map(t=>tube(MID.map(p=>turn(p,t)),MID.map(p=>p[3]+g),{...M,cut:true,blend:.01})), floor=(g=0)=>T(FLOOR,low,{...M,cut:true,blend:.009},g), jaw=[T(RAIL,low,{...M,blend:.018}),T(UNDER,low,{blend:.03})], side=T(SIDE,up,{...M,blend:.03});
  // the cheek behind the corner of the mouth: one ball, in steps from shut to open
  const web=[0,.25,.5,.75,1].map(t=>({...ball(turn(CORNER.slice(0,3),t),CORNER[3],{...M,blend:.02}),joint:t<.6?'Head':'Jaw'}));
  const plain=q=>{ const {joint,...p}=q; return JSON.stringify(p); }, isMouth=q=>q.cut&&q.type==='tube'&&q.mirror, rest=body.shapes.filter(q=>!same.has(plain(q))&&!isMouth(q)), cuts=rest.filter(q=>q.cut), at0=body.shapes.findIndex(q=>same.has(plain(q))), first=new Set(body.shapes.slice(0,at0)), solids=rest.filter(q=>!q.cut&&first.has(q)), after=rest.filter(q=>!q.cut&&!first.has(q));
  body.shapes=[...solids,...on(['Neck','Head'],[skull,cheeks]),...on('Head',[bones,forehead,bridge,muzzle,brow,side]),...web,roof(),...on('Head',[pads]),...on(['Head','Jaw'],jaw),floor(),...mid(),...gape,...after,...cuts];
  body.softenNear.within.push({...ball(turn(CORNER.slice(0,3),.5),.035),mirror:true});
  const furry=R.parts.some(p=>p.name==='Fur'); body.fine={...body.fine,detail:furry?.0038:.0034,from:[-.1,1.25,.37],to:[.1,1.535,.56]};
  // The app holds 480,000 triangles: lighter where the hair covers him, or where nobody looks that close
  if(!furry) body.detail=.0088;
  if(furry) for(const [n,d] of [['Body',.0125],['Hands',.0045],['Feet',.007],['Ears',.0052],['Hand pads',.0048],['Paw pads',.0055]]) R.parts.find(p=>p.name===n).detail=d;

  /* colour */
  const FLESH='#7d4747', DEEP='#2c1719', q=({cut,blend,...o})=>o, i=body.paint.findIndex(p=>p.layer==='Reflective stripes'), ink=body.paint.findIndex(p=>p.color===C.ink);
  // the inside of both lips is dark too, or a red line shows between them with the mouth shut
  const EDGE=[[.066,1.363,.417],[.061,1.354,.452],[.05,1.3535,.474],[.04,1.354,.486],[.03,1.3565,.495],[.02,1.3575,.501],[.01,1.3595,.504],[0,1.36,.5045]];   // where the edge of his lower lip is, measured on the built skin
  const along=(P,at,[kx,dy,dz],rr)=>tube(curve(P,4).map(p=>at([p[0]*kx,p[1]+dy,p[2]+dz])),rr,M), rims=[along(LIPU,up,[.93,.004,-.008],.007)];
  // the user's paint-over (2027-01-02): a smooth dark lower lip all the way round, and lighter gum between it and the teeth
  const lipDark=[along(EDGE,low,[1.01,-.001,.001],curve(EDGE,4).map((_,i)=>.0045+.0037*Math.min(1,i/8)))], gum=[along(EDGE,low,[.86,-.002,-.0135],.0085)];
  body.paint.splice(ink,0,{color:C.cream,soft:.022,shapes:[T(RAIL.slice(0,4),low,M,.007),T(UNDER.slice(0,2),low,{},.006)]},
    {color:FLESH,soft:.006,shapes:[q(roof(.007)),q(floor(.003)),...mid(.01).map(q),T([[.02,1.366,.42,.02],[.046,1.366,.408,.021]],p=>turn(p,.5),M),T([[.02,1.37,.42,.02],[.044,1.372,.405,.018]],p=>turn(p,.25),M),T([[.02,1.366,.42,.02],[.044,1.364,.405,.018]],p=>turn(p,.75),M),T([[.03,1.367,.49,.009],[.046,1.366,.46,.011],[.056,1.37,.425,.012]],up,M),T([[.03,1.357,.47,.007],[.045,1.357,.447,.009],[.055,1.362,.415,.01]],low,M)]},{color:DEEP,soft:.05,shapes:[ell([0,1.37,.355],[.045,.045,.03])]},{color:C.ink,soft:.003,shapes:rims});

  /* tongue: x, y, z, radius */
  const TG=[[.011,1.35,.405,.0135],[.012,1.3485,.428,.0135],[.0115,1.351,.448,.0125],[.0095,1.3555,.466,.0105],[.006,1.3585,.478,.008]];
  const tongue={name:'Tongue',color:'#b46166',detail:.0046,blend:.012,smooth:3,shine:.6,joint:'Jaw',shapes:[T(TG,low,M),T(TG.map(([x,y,z,r])=>[0,y-.001,z,r*.86]),low,{blend:.016})],paint:[{color:'#8c474c',soft:.01,shapes:[T(TG.slice(0,4).map(([x,y,z,r])=>[0,y+r*.9,z,.0016]),low)]},{color:'#6b3238',soft:.04,shapes:[ball(low([0,1.35,.395]),.02)]}]};
  /* teeth: root, tip, radius */
  const tooth=(at,[a,b,r])=>{ const m=a.map((v,i)=>v+(b[i]-v)*.55); return tube([a,m,b].map(at),[r,r*.76,r*.2],M); };
  const UT=[[[.0032,1.379,.513],[.0032,1.3625,.5135],.0031],[[.0094,1.378,.512],[.0095,1.361,.5125],.0031],[[.0156,1.376,.51],[.0158,1.357,.5105],.0034],[[.0245,1.371,.5065],[.0255,1.3325,.5035],.006],[[.0405,1.366,.49],[.041,1.345,.49],.0033],[[.051,1.366,.468],[.0515,1.347,.468],.004],[[.058,1.37,.442],[.058,1.3525,.442],.0044]];
  const LT0=[[[.0024,1.348,.4875],[.0024,1.3615,.489],.0021],[[.0072,1.348,.4868],[.0073,1.3615,.4882],.0022],[[.0165,1.345,.482],[.0195,1.3765,.488],.0055],[[.032,1.342,.472],[.0325,1.3555,.473],.0031],[[.042,1.341,.457],[.0425,1.358,.458],.0041],[[.05,1.346,.436],[.05,1.3635,.437],.0045]];
  const LT=LT0.map(([a,b,r])=>[[a[0],a[1]+.009,a[2]],[b[0],b[1]+.0115,b[2]+.001],r*1.08]);
  const mk=(name,at,L,joint)=>({name,color:'#e8dfbd',detail:.0023,blend:.001,smooth:1,shine:.6,joint,shapes:L.map(t=>tooth(at,t)),paint:[{color:'#b98d78',soft:.005,shapes:L.map(([a,,r])=>ball(at(a),r*1.15,M))}]});
  R.parts.push(tongue,mk('Upper teeth',up,UT,'Head'),mk('Lower teeth',low,LT,'Jaw'));

  /* the jaw bone, and his old face with the mouth shut */
  R.joints.splice(R.joints.findIndex(j=>j.name==='Ear'),0,{name:'Jaw',at:HINGE,parent:'Head',bend:.07},{name:'Jaw tip',at:low([0,1.335,.49]).map(v=>+v.toFixed(4)),parent:'Jaw'});
  const all=by=>[{within:[ell([0,1.36,.43],[.2,.3,.3])],by:by.map(v=>+v.toFixed(4))}];
  R.shapes=[...R.shapes||[],{name:'Mouth shut',joint:'Jaw',turn:[-OPEN,0,0],parts:{Body:{match:[...neck,...head],blend:.045,limit:.05,outside:.1,soft:.06,tuck:.007,round:.012,relax:400,within:[ell([0,1.36,.42],[.15,.08,.16])]},
    'Upper teeth':all([0,.034,-.01]),'Lower teeth':all([0,-.004*c+.012*s,-.004*s-.012*c]),Tongue:all([0,.006*c+.012*s,.006*s-.012*c])}}];
  /* his lips as they look with the mouth shut ---- built once here: wherever a point of skin lies on his old face when the mouth is
     shut, it is coloured as it was there. So no red shows between the lips, and the line of his mouth runs where it always did */
  { const made=build({format:'3d-editor-maths',version:1,name:'shut',detail:R.detail,joints:R.joints,parts:[body],shapes:R.shapes.filter(q=>q.name==='Mouth shut').map(q=>({...q,parts:{Body:q.parts.Body}}))}), b=made[0], id=made.joints.find(j=>j.name==='Jaw').id, d=b.morph.keys[0], D2=new Map([...d.i].map((v,i)=>[v,d.d.slice(i*3,i*3+3)])), f=field(shapeList([...neck,...head].map(({joint,...v})=>v),'face'),.045);
    const skinAt=[], line=curve(mouth,2), inkAt=[], jawAt=[]; for(let v=0;v<b.P.length/3;v++){ const p=[b.P[v*3],b.P[v*3+1],b.P[v*3+2]]; if(p[0]<-.001||p[1]>1.41||p[2]<.33||p[0]>.1) continue; const m=D2.get(v)||[0,0,0], q=p.map((x,i)=>x+m[i]), t=back(q); let w=0; for(let k=v*4;k<v*4+4;k++) if(b.skin.j[k]===id) w+=b.skin.w[k]; const at=q.map((x,i)=>x+(t[i]-x)*w); if(w>.9) jawAt.push([back(p),at]); if(Math.abs(f(at))>.0022) continue;
      const near=Math.min(...line.map(l=>Math.hypot(...l.map((x,i)=>x-at[i])))); if(near<(w>.5?0:.0047)) inkAt.push(p); else if(b.C[v*3]>b.C[v*3+2]*2.4&&b.C[v*3+1]<b.C[v*3]*.5||b.C[v*3]<.06) skinAt.push(p); }
    // With the mouth shut the dark lip and the gum slip in behind the upper lip, and the pale chin comes up to the line, as before.
    const lineAt=x=>{ const k=Math.max(1,line.findIndex(l=>l[0]>=x)), [a,b]=[line[k-1],line[k]], t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]))); return a.map((v,i)=>v+(b[i]-v)*t); }, went=q=>{ const L=[...jawAt].sort((a,b)=>Math.hypot(...a[0].map((v,i)=>v-q[i]))-Math.hypot(...b[0].map((v,i)=>v-q[i]))).slice(0,3); return [0,1,2].map(a=>L.reduce((m,l)=>m+l[1][a],0)/L.length); }, PIN=[], edge=x=>lookup(EDGE.map(e=>[...e]).sort((a,b)=>a[0]-b[0]),x);
    for(const x of [0,.01,.02,.03,.04,.048]){ const [ey,ez]=edge(x); for(const [dy,dz,to] of [[-.0095,.0045,[0,-.0005,-.0025]],[.002,0,[0,.004,-.011]],[.001,-.0135,[0,.004,-.024]],[-.03,-.004,null]]){ const q=[x,ey+dy,ez+dz], a=went(q), l=lineAt(x); PIN.push([low(q).map(v=>+v.toFixed(5)),to?spin(l.map((v,i)=>v+to[i]-a[i])).map(v=>+v.toFixed(5)):[0,0,0]]); } }
    for(const [x,y,z] of [EDGE[0],EDGE[1]]) PIN.push([low([x,y,z]).map(v=>+v.toFixed(5)),[0,0,0]]);
    R.shapes.push({name:'Lips meet',joint:'Jaw',turn:[-OPEN,0,0],from:.5,parts:{Body:[{pins:PIN.map(([p,d])=>[p,[p[0]<1e-4?0:d[0],d[1],d[2]]]),r:.016,mirror:true}]}});
    const few=(L,g)=>{ const o=[]; for(const p of L) if(!o.some(q=>Math.hypot(...q.map((x,i)=>x-p[i]))<g)) o.push(p); return o; }, balls=(L,r)=>few(L,.0022).map(p=>ball(p,r,M)); const k=body.paint.findIndex(p=>p.shapes===rims), put=[]; if(skinAt.length) put.push({color:C.cream,soft:.002,shapes:balls(skinAt,.0026)}); if(inkAt.length) put.push({color:C.ink,soft:.0025,shapes:balls(inkAt,.0027)}); put.push({color:'#6b604d',soft:.005,shapes:gum},{color:'#2e2822',soft:.0035,shapes:lipDark}); body.paint.splice(k+1,0,...put); console.log('lips: skin',skinAt.length,'ink',inkAt.length); }

  /* the hairs on his jaw and chin were combed on the shut face: they turn open with it */
  const jawF=field(shapeList([{...jawE},{...chin},...jaw.map(t=>({...t,points:t.points.map(back)}))].map(({joint,...v})=>v),'jaw'),.01);
  let n=0; for(const p of R.parts) if(p.name==='Fur') p.feathers=p.feathers.map(f=>{ const a=[Math.abs(f.from[0]),f.from[1],f.from[2]], chinHair=f.joint==='Head'; if(!chinHair&&!(a[1]<1.385&&a[2]>.33&&jawF(a)<.014)) return f; n++;
    const ref=d=>Math.abs(d[1])<.9?[0,1,0]:[0,0,1], dir=norm(f.dir), X=norm(cross(ref(dir),dir)), Z=cross(X,dir), t=(f.twist||0)/D, face=X.map((v,i)=>-v*Math.sin(t)+Z[i]*Math.cos(t)), d2=norm(spin(dir)), F2=spin(face), X2=norm(cross(ref(d2),d2)), Z2=cross(X2,d2);
    return {...f,from:turn(f.from).map(v=>+v.toFixed(5)),dir:d2.map(v=>+v.toFixed(5)),twist:+(Math.atan2(-dot(F2,X2),dot(F2,Z2))*D).toFixed(2),joint:'Jaw'}; }); if(n){ console.log('locks on the jaw:',n); R.parts.find(p=>p.name==='Fur').paint.push({color:C.cream,soft:.012,shapes:[ell(low([0,1.325,.465]),[.055,.05,.055])]}); }
  R.name=R.name.replace('Medium sized cat','Medium sized cat, open mouth'); return {LIPU,LIPL,low,spin,OPEN}; }
