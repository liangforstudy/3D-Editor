// Opens the hunched cat's mouth: a jaw on its own bone, a hollow mouth, tongue, fangs and teeth, from the open-mouth sheet.
//   node tools/examples/hunched-cat.mjs out.json --open
// The jaw is written shut, in the turnaround's pixels, and turned OPEN degrees about its hinge. So the recipe rests with
// the mouth open, and turning the Jaw joint back by OPEN shuts it onto the closed-mouth head ("Mouth shut" below).
import {ell,ball,tube,curve} from '../kit.mjs';
export const OPEN=34;
export function openMouth(R,{P,X,Y,Z,M,F,on,add,norm,torso,bones,skull,face,holes,shapes,layer,TOR,J,CREAM}){
  const A=OPEN*Math.PI/180, c=Math.cos(A), s=Math.sin(A), HY=192, HZ=426, body=R.parts.find(p=>p.name==='Body');
  const turn=(x,y,z)=>{ const dz=z-HZ, dy=y-HY; return [x,HY+dy*c-dz*s,HZ+dz*c+dy*s]; }, up=(x,y,z)=>P(x,y,z), low=(x,y,z)=>P(...turn(x,y,z));   // up: skull side. low: jaw side, written shut
  const T=(pts,at,o={},grow=0,k=4)=>{ const q=curve(pts,k); return tube(q.map(a=>at(a[0],a[1],a[2])),q.map(a=>X(a[3]+grow)),o); };
  const [bridge,pads,noseBase,cheeks,chinT,chinE,jawT,brow]=face;
  // x, y, z, radius
  const RAIL=[[0,209,375.5,7.8],[6,208.6,376.5,7.7],[10.5,207,380,7.4],[15,204.5,388,7.2],[20.5,201.5,398,7.6],[26,198,409,8.6],[31,193.5,421,10]];
  const UNDER=[[0,208.5,381,8.2],[0,205,397,10],[0,200,414,12.5]], WEB=[[26.5,198.5,411,6.3],[27,204,413.5,6.6],[26.5,210,415,7]];
  const ROOF=[[5,206,370,6],[7,205,380,8],[9,204,392,10],[9,205,403,11],[5,207,413,9.5]], FLOOR=[[3.5,202,376.3,4.8],[5.5,200.5,385,6.2],[8.5,197.5,396,8],[9,194,408,9.5]];
  // lip lines: upper on the skull, lower on the jaw. The gape is cut out between them.
  const LIPU=[[27.5,201,404],[25.5,203.2,397],[22,205,388],[17.5,206,379],[10,206,371],[0,204,366]], LIPL=[[26,193.5,405],[22.5,195.5,399],[18,197.6,390],[13,199.3,382],[8,200.5,375],[0,201.3,371]];
  const gape=[-7,0,7].map(dx=>{ const U=curve(LIPU,4), L=curve(LIPL,4).map(a=>turn(...a)); return tube(U.map((u,i)=>P(Math.max(0,(u[0]+L[i][0])/2+dx),(u[1]+L[i][1])/2,(u[2]+L[i][2])/2)),U.map((u,i)=>X(Math.hypot(u[1]-L[i][1],u[2]-L[i][2])/2*.9)),{...M,cut:true,blend:.004}); });
  const roof=(g=0)=>T(ROOF,up,{...M,cut:true,blend:.007},g), floor=(g=0)=>T(FLOOR,low,{...M,cut:true,blend:.006},g);
  const jaw=[T(RAIL,low,{...M,blend:.012}),T(UNDER,low,{blend:.02})], web=T(WEB,up,{...M,blend:.018});
  const own=new Set([...torso,...bones,...skull,...face].map(q=>JSON.stringify(q))), rest=shapes.filter(q=>{ const {joint,...p}=q; return !q.cut&&!own.has(JSON.stringify(p)); });
  body.shapes=[...on(TOR,[...torso,...bones]),...on('Head',[...skull,bridge,noseBase,cheeks,brow]),...on(['Head','Jaw'],[web]),roof(),...on('Head',[pads]),...on(['Head','Jaw'],jaw),floor(),...gape,...rest,...holes];
  body.fine={detail:.0032,smooth:3,from:P(-52,252,470),to:P(52,108,346)};

  /* colour */
  const FLESH='#6d3f42', DEEP='#2c1719', LIP='#33211f', q=({cut,blend,...o})=>o, 
    // one dark band: along the lower lip, round the corner of the mouth and a little way up the upper lip
    band=(()=>{ const a=curve(LIPL,4).reverse().map(([x,y,z],i,L)=>[...turn(x*.99,y+.1,z-.5*(1-i/L.length)),3.5-.6*i/L.length]), b=curve(LIPU.slice(0,5),4).map(([x,y,z],i,L)=>[x-.6,y,z,2.9-2*i/L.length]), J=[...a,...b]; return tube(J.map(p=>P(...p.slice(0,3))),J.map(p=>X(p[3])),M); })();
  const i=body.paint.findIndex(p=>p.layer==='Brown patches');
  body.paint.splice(i,0,{color:CREAM,layer:'Belly',soft:.012,shapes:[T(RAIL.slice(0,6),low,M,4),T(WEB,up,M,1.5)]});
  const first=body.paint.findIndex(p=>p.layer==='Face lines');
  body.paint.splice(first,0,{color:FLESH,layer:'Mouth',soft:.004,shapes:[q(roof(2.2)),q(floor(1.6)),ell(P(0,199,381),[X(13),X(7),X(12)]),T([[14,203,384,5],[19,202,395,5.5],[21.5,202.5,404,5.5]],up,M),T([[12,198,386,3.5],[17,196,396,4.5],[21,194,405,5]],low,M)]},{color:DEEP,layer:'Mouth',soft:.03,shapes:[ell(P(0,207,419),[X(20),X(18),X(12)])]},{color:LIP,layer:'Mouth',soft:.003,shapes:[band]});

  /* tongue */
  const TG=[[4.6,197.5,410,6.2],[5.2,196.6,401,6.3],[5,197.4,392,5.8],[4.3,199.4,383.5,5],[2.8,200.8,378,4]];
  const tongue={name:'Tongue',color:'#ad5d5e',detail:.0032,blend:.007,smooth:3,shine:.6,joint:'Jaw',shapes:[T(TG,low,M),T(TG.map(([x,y,z,r])=>[0,y+.6,z,r*.86]),low,{blend:.01})],
    paint:[{color:'#884246',soft:.006,shapes:[T(TG.slice(0,4).map(([x,y,z,r])=>[0,y-r*.9,z,.9]),low)]},{color:'#6b3238',soft:.03,shapes:[ball(low(0,196,411),X(11))]}]};
  /* teeth: root, tip, radius */
  const tooth=(at,[a,b,r])=>{ const m=a.map((v,i)=>v+(b[i]-v)*.55); return tube([a,m,b].map(p=>at(...p)),[r,r*.76,r*.2].map(X),M); };
  const UT=[[[1.3,201,364],[1.3,206,363.6],1.05],[[3.7,202,364.5],[3.8,206.9,364],1.1],[[6.2,203,365.5],[6.3,208.2,365],1.2],[[11.6,201,368.5],[12,217.5,370],3],[[17,202,381],[16.8,208.6,381],1.5],[[19,201,388.5],[18.8,208.2,388.5],1.9]];
  const LT=[[[1.3,205,372.2],[1.3,199.6,371.4],1.05],[[3.8,205,372.8],[3.9,199.4,372],1.1],[[8.2,205,375],[9.6,190.5,371.8],2.9],[[10.6,203,384],[10.8,196.4,383.5],1.5],[[12.8,201.5,390.5],[13,193,390],2.1],[[15.2,199.5,397.5],[15.2,190.6,397],2.3]];
  const IV='#e8dfbd', mk=(name,at,L,joint)=>({name,color:IV,detail:.0021,blend:.001,smooth:1,shine:.6,joint,shapes:L.map(t=>tooth(at,t)),paint:[{color:'#b98d78',soft:.004,shapes:L.map(([a,,r])=>ball(at(...a),X(r*1.15),M))}]});
  R.parts.push(tongue,mk('Upper teeth',up,UT,'Head'),mk('Lower teeth',low,LT,'Jaw'));

  /* jaw bone, and the skin of the shut mouth */
  R.joints.splice(R.joints.findIndex(j=>j.name==='Ear'),0,J('Jaw',P(0,HY,HZ),'Head',.045),J('Jaw tip',low(0,210,372),'Jaw'));
  const at=(x,y,z,r,by,o=M)=>({at:P(x,y,z).map(v=>+v.toFixed(4)),r:+X(r).toFixed(4),by:by.map(v=>+X(v).toFixed(4)),...o});
  // pushes: by is [out, up, forward] in px
  const snarl=[at(11,154,376,17,[-1.2,-3.2,1.6]),at(33,152,386,13,[0,1.2,0]),at(12,186,366,15,[.8,1.6,.6]),at(8,172,370,9,[1,1.4,1.4])];
  R.shapes=[{name:'Snarl',value:0,parts:{Body:snarl,'Eye lines':snarl,Nose:snarl,'Upper teeth':snarl}},
    {name:'Mouth shut',joint:'Jaw',turn:[-OPEN,0,0],parts:{Body:{match:[...torso,...bones,...skull,...face],blend:.02,limit:.03,outside:.1,soft:.05,tuck:.004,round:.008,relax:600,within:[ell(P(0,207,394),[X(38),X(26),X(46)])]},
      'Upper teeth':[{at:P(0,205,378),r:X(60),by:[0,X(16),0]}],'Lower teeth':[{at:low(0,200,384),r:X(60),by:[0,-X(5)*c,-X(5)*s]}],Tongue:[{at:low(0,199,392),r:X(60),by:[0,X(6)*s-X(3)*c,-X(6)*c-X(3)*s]}]}}];
  const shut={Jaw:[-OPEN,0,0]}; for(const p of R.poses){ p.joints={...p.joints,...shut}; p.shapes={Snarl:0}; }
  R.poses.splice(1,0,{name:'Snarl',joints:{Head:[6,0,0],'Ear L':[0,-6,-8],'Ear R':[0,6,8]},shapes:{Snarl:1}},{name:'Yowl',joints:{Neck:[-8,0,0],Head:[-20,0,0],Jaw:[7,0,0],'Ear L':[0,-10,-14],'Ear R':[0,10,14]},shapes:{Snarl:0}},{name:'Mouth half open',joints:{Jaw:[-OPEN/2,0,0]},shapes:{Snarl:0}});
  R.name='Hunched cat, open mouth'; return low; }
