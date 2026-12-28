// The four lattice windows on the +x wall: where they are, for the curtains and the light, and how one is built.
// x is the face of the frame; nothing of the room between a window's sides sticks out further into the room than that.
// The wall is free for 0.33 m on each side of a window (then a post starts), and from the floor up to y = 2.95 (then a beam starts).
import {ROOM} from './layout.js';
export const WINDOWS=[-6.6,-3.4,-.2,3].map(z=>({x:ROOM.x1-.12,y:1.6,z,w:2.2,h:1.9,turn:-Math.PI/2}));

import * as THREE from 'three';
import {canvas,texture} from './room-kit.js';
// Bars of one lattice leaf, after the old "steps and squares" pattern: [x0,y0,x1,y1] in the leaf's own 0..1 box
const H=(y,a,b)=>[a,y,b,y], U=(x,a,b)=>[x,a,x,b];
const LEAF=[U(.2,.06,.94),U(.8,.06,.94),H(.06,.2,.8),H(.94,.2,.8),
  H(.15,0,.2),H(.15,.8,1),H(.85,0,.2),H(.85,.8,1),H(.5,0,.36),H(.5,.64,1),
  U(.36,.36,.64),U(.64,.36,.64),H(.36,.2,.8),H(.64,.2,.8),
  U(.5,.06,.2),U(.5,.8,.94),H(.2,.34,.66),H(.8,.34,.66),U(.34,.2,.36),U(.66,.2,.36),U(.34,.64,.8),U(.66,.64,.8)];
// Frosted paper with the moon behind it and a bamboo's shadow on it
function paper(){ return texture(canvas(512,448,(x,w,h)=>{ const g=x.createRadialGradient(w*.62,h*.2,10,w*.55,h*.4,h*1.15); g.addColorStop(0,'#cdd6e6'); g.addColorStop(.35,'#8f9fbd'); g.addColorStop(1,'#465069'); x.fillStyle=g; x.fillRect(0,0,w,h);
  x.filter='blur(5px)'; x.strokeStyle=x.fillStyle='rgba(24,34,58,.55)'; const stem=(a,b,c,s)=>{ x.lineWidth=s; x.beginPath(); x.moveTo(a,h+10); x.quadraticCurveTo(b,h*.5,c,-10); x.stroke(); }; stem(90,120,170,9); stem(150,140,110,6); stem(430,400,440,8);
  let s=7; const r=()=>(s=(s*16807)%2147483647)/2147483647; for(let i=0;i<46;i++){ const left=r()<.62, X=(left?70:380)+r()*130, Y=r()*h, a=.5+r()*1.9, l=50+r()*50; x.save(); x.translate(X,Y); x.rotate(a); x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(l*.4,-9,l,0); x.quadraticCurveTo(l*.4,9,0,0); x.fill(); x.restore(); } })); }
// The moonlit panes, one mesh. The lattice goes into the room's own wood (bins).
export function windows(bins){ const base=bins.m.clone(), quads=[];
  for(const w of WINDOWS){ bins.m.makeRotationY(w.turn).setPosition(w.x,w.y,w.z); const n=4,f=.075,lw=(w.w-f*2)/n, z=-.03;
    for(const s of [-1,1]){ bins.wood(f,w.h,.07,s*(w.w/2-f/2),0,-.035,.01); bins.wood(w.w,f,.07,0,s*(w.h/2-f/2),-.035,.01); }
    for(let i=0;i<n;i++){ const cx=-w.w/2+f+lw*(i+.5), lh=w.h-f*2, st=.042, iw=lw-st*2, ih=lh-st*2; for(const s of [-1,1]){ bins.wood(st,lh,.045,cx+s*(lw/2-st/2),0,z-.022,.006); bins.wood(iw,st,.045,cx,s*(lh/2-st/2),z-.022,.006); }
      for(const [a,b,c,d] of LEAF){ const t=.019, W=(c-a)*iw+t, G=(d-b)*ih+t; bins.wood(W,G,.018,cx+((a+c)/2-.5)*iw,((b+d)/2-.5)*ih,z-.026,0); } }
    const q=new THREE.PlaneGeometry(w.w-.1,w.h-.1); q.translate(0,0,-.075); q.applyMatrix4(bins.m); quads.push(q); }
  bins.m.copy(base); return quads; }
export const paperMaterial=()=>new THREE.MeshBasicMaterial({map:paper(),color:new THREE.Color('#b4b4bc').multiplyScalar(.36)});
