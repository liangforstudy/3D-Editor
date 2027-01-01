// shots: the camera script of the rescue. For each part of the act: what must be in the picture (a box), from which side, and how the camera gets there. main.js does the moving.
// way: 'cut' a hard cut, 'glide' a soft move, 'calm' goes along with him (createCalm). rate: how fast it follows what is in the box. eye:false: she goes on looking where the camera was before
// Nothing given back: the normal view. After 'hm' the way back is a hard cut, else a glide
import {SPOT} from './bucket.js';
export const LEAN=1.7, FOOT=.55, PEEL=.8, AHEAD=1;   // LEAN: how long he leans over the bucket before the cut into it. FOOT: when the camera goes to his foot. PEEL: how much longer you see the paint on his pads before he rubs it off
const box=(x,z,r,low,high)=>[[x-r,low,z-r],[x+r,high,z+r]];
export function shotOf(dog,deer){ if(!dog?.on) return null; const {phase:p,t}=dog.info(), {x,z,yaw}=dog, s=Math.sin(yaw), c=Math.cos(yaw), [bx,bz]=SPOT;
  const cut=(key,b,dir,more)=>({key,box:b,dir,way:'cut',rate:8,...more}), him=(key,low,r=.42)=>cut(key,box(x,z,r,low,1.9),[s*.95,.1,c*.95+.35],{eye:false});
  const her=(key,r,low,high)=>{ const a=Math.atan2(x-deer.x,z-deer.z)-1.05, n=deer.noseAt(); return cut(key,box(n[0]-Math.sin(a)*.12,n[2]-Math.cos(a)*.12,r,low,high),[Math.sin(a),.1,Math.cos(a)]); };
  switch(p){
    // it stays in front of him through the jump and "Oh no! What a mess!", and cuts back as soon as he is about to reach for the handkerchief (the user: any later is too late)
    case 'feel': case 'notice': case 'jump': case 'ohno': return cut('hm',box(x,z,.3,0,/feel|notice/.test(p)?1.85:2.05),[s,.1,c]);
    // him and a bit of the way to the bucket, so the camera gets there before him and needn't hurry after him
    case 'fetch': case 'squat': { const dx=bx-x, dz=bz-z, k=Math.min(1,AHEAD/(Math.hypot(dx,dz)||1)), X=x+dx*k, Z=z+dz*k; return {key:'follow',box:[[Math.min(x,X)-.4,0,Math.min(z,Z)-.4],[Math.max(x,X)+.4,1.85,Math.max(z,Z)+.4]],dir:[-.3,.3,.95],way:'calm'}; }
    case 'wring': return cut('front',[[bx-.14,0,bz-.38],[x+.1,1.35,bz+.38]],[-1,.3,.3]);
    case 'toss': case 'peek': if(p==='toss'||t<LEAN) return cut('front',[[bx-.14,0,bz-.4],[x+.1,1.75,bz+.4]],[-1,.3,.3],{rate:4}); return cut('bucket',box(bx,bz,.12,.14,.32),[.68,.75,.73]);
    // the fast ones: his face, his foot, and she comes out
    case 'alarm': return cut('alarm',box(x,z,.4,1,1.95),[-1,.08,.3]);
    case 'kick': if(t<.4) return cut('kick',[[bx-.35,0,bz-.15],[x+.2,.75,bz+.15]],[-.35,.25,1]);
    case 'stare': if(p==='kick'||t<.95) return cut('leap',box(deer.x,deer.z,.8,0,1.9),[-.25,.12,1],{rate:14}); return t<2.5?her('her',.4,.75,1.75):him('him',.8);
    // the print of a paw in her nose. Whose? There, on his own pads
    case 'miss': return t<1.85?her('dented',.17,.98,1.42):him('shrug',.5,.5);
    case 'check': if(t<FOOT) return him('shrug',.5,.5); if(t<2.05+PEEL){ const f=dog.footUp(); return cut('foot',box(f[0],f[2],.13,f[1]-.13,f[1]+.13),[s*.6-c*.65,.5,c*.6+s*.65],{eye:false}); } return cut('found',box(x+s*.36,z+c*.36,.27,1,1.72),[s*.8,.05,c*.8+.6],{eye:false});
    case 'give': case 'end': { if(p==='give'&&dog.touch!==undefined){ const n=deer.noseAt(), a=Math.atan2(x-n[0],z-n[2])-.85; return cut('paste',box(n[0],n[2],.2,.98,1.42),[Math.sin(a),.15,Math.cos(a)],{eye:false}); } const near=dog.reach!==undefined, low=near?.75:0; return cut('two',[[Math.max(Math.min(x-.25,deer.x-.35),x-1.6),low,Math.min(z,deer.z)-.2],[Math.max(x+.3,deer.x+.35),1.9,Math.max(z,deer.z)+.2]],[-.05,.12,1],{rate:3}); }
    // he tidies up, and the camera goes to look at her instead. It stays there to the end: "Not again!" comes from outside the picture, and it is up to the player to turn round and see who said that (the user). On a wide screen he peeks in at the edge: that is meant to be, the user likes it
    case 'tidy': case 'putback': case 'fold': case 'proud': case 'palm': case 'leave': return {key:'hot',box:box(deer.x,deer.z,.5,0,1.8),dir:[.1,.25,1],way:'glide',rate:1.6}; }
  return null; }

// While he mops the camera walks round him to stay in front (the user: it ended up behind his back). It follows where he faces on the whole, not every turn, and never faster than PAN. Gives the side it looks from, as an angle
const PAN=.3, SLACK=.8; export function createFront(){ let s=0,c=0,a=null; return {reset(){ a=null; },step(dog,from,dt){ if(a===null){ a=from; s=Math.sin(dog.yaw); c=Math.cos(dog.yaw); } const k=1-Math.exp(-dt/1.2); s+=(Math.sin(dog.yaw)-s)*k; c+=(Math.cos(dog.yaw)-c)*k; const d=Math.atan2(Math.sin(Math.atan2(s,c)-a),Math.cos(Math.atan2(s,c)-a)), off=Math.sign(d)*Math.max(0,Math.abs(d)-SLACK); a+=Math.max(-PAN*dt,Math.min(PAN*dt,off*dt)); return a; }}; }

// The calm camera, for when it goes along with him (mopping, and to the bucket). It used to chase every stroke of the towel, and that made the user feel sick.
// room: the space it shows. It grows soon when he walks out of it, and shrinks slowly, so strokes back and forth inside it don't move the camera at all.
// move: starts and stops softly, and never jerks. Where it looks, how far away it is and from which side each move by themselves, so it doesn't bob nearer and further on the way round
export const CALM=2, GROW=3, SHRINK=.15;
export function createCalm(){ let lo=null,hi,at,far,up,side,v; const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const ease=(x,to,i,dt)=>{ const d=x-to, q=(v[i]+CALM*d)*dt, e=Math.exp(-CALM*dt); v[i]=(v[i]-CALM*q)*e; return to+(d+q)*e; };
  return {
    room(a,b,dt){ if(!lo){ lo=[...a]; hi=[...b]; } else for(let i=0;i<3;i++){ lo[i]+=(a[i]-lo[i])*(1-Math.exp(-dt*(a[i]<lo[i]?GROW:SHRINK))); hi[i]+=(b[i]-hi[i])*(1-Math.exp(-dt*(b[i]>hi[i]?GROW:SHRINK))); } return [lo,hi]; },
    move(from,to,dt){ const polar=q=>{ const d=q.pos.map((p,i)=>p-q.at[i]), l=Math.hypot(...d); return [l,Math.asin(d[1]/l),Math.atan2(d[0],d[2])]; }, f=polar(from), t=polar(to); if(!v) v=[0,0,0,0,0,0];
      at=from.at.map((q,i)=>ease(q,to.at[i],i,dt)); far=ease(f[0],t[0],3,dt); up=ease(f[1],t[1],4,dt); side=ease(f[2],f[2]+wrap(t[2]-f[2]),5,dt); const c=Math.cos(up)*far; return {at,pos:[at[0]+Math.sin(side)*c,at[1]+Math.sin(up)*far,at[2]+Math.cos(side)*c]}; },
    stop(){ lo=null; v=null; }}; }

// ---- for the Dev menu ----
// The scenes one can jump to: name, the part of the act where it starts, and whether the mopping can be skipped on the way there
export const SCENES=[['She stands in the sun','start'],['Nothing left but paint','art'],['Someone is coming','enter'],['Hm?','feel'],['Oh no!','ohno'],['The handkerchief','pull'],['Mopping','mop'],['Not clean at all','look'],['To the bucket','fetch',1],['Every last drop','wring',1],['Is she all right?','peek',1],['The kick','alarm',1],['Not impressed','stare',1],['Whose paw is that?','miss',1],['Oh. That.','check',1],['He pastes it on','give',1],['Good as new','end',1],['Still a hot day','tidy',1],['Not again!','palm',1]];
export const NAMES={play:'Normal view',art:'Artwork',hm:'Hm?',follow:'To the bucket',front:'Wringing',bucket:'In the bucket',alarm:'Shock',kick:'Kick',leap:'Leap',her:'Not impressed',him:'His smile',dented:'Paw print',shrug:'Shrug',foot:'Under his foot',found:'On his fingers',two:'He goes to her',paste:'Pasting',hot:'Still hot'};
// Where each camera will stand, before its shot has been played: worked out with stand-ins at the places where the two of them usually are
export function planned(){ const deer=(x=-.51)=>({x,z:.55,up:0,noseAt:()=>[x+.31,1.13,.94]}), dog=(phase,t,x=3.27,z=.36,yaw=-1.51,more)=>({on:true,x,z,yaw,info:()=>({phase,t}),footUp:()=>[2.96,.71,.09],...more});
  return [[dog('feel',0,0,-.07,-1.77)],[dog('fetch',2,2,.6)],[dog('wring',1)],[dog('peek',3)],[dog('alarm',0)],[dog('kick',0)],[dog('stare',0),deer(1.4)],[dog('stare',2)],[dog('stare',3)],[dog('miss',1)],[dog('miss',2.5)],[dog('check',1)],[dog('check',3.2)],[dog('give',1,1.5,.5)],[dog('give',4,.34,.57,-1.2,{touch:3.8})],[dog('tidy',1)]].map(([d,h])=>shotOf(d,h||deer())); }
