// On all fours (the user, 2026-12-31: who becomes the back half of a taur stands on all fours first). Works for any character: how far he leans comes from how long his arms and his back are.
// w: how far he is on the way down, 0 to 1. level: 1 the back is level and as high as his legs allow, for a taur, whose back half has no arms to stand on; 0 he stands on his hands
export const FOURS=(C,p,w,level=0)=>{ if(w<=0) return p; const J=C.J, RAD=Math.PI/180, L=C.arm.L.L, back=C.arm.L.S[1]-J.hips[1], tall=J.hips[1], mix=(a,b,k)=>a+(b-a)*k;
 const sho=L*.955+.075, hipY=mix(Math.min(tall-.08,sho+.1),tall-.035,level), shoY=mix(sho,hipY+.015,level), dip=Math.asin(Math.max(-.6,Math.min(.6,(hipY-shoY)/back)))/RAD, all=90+dip, hip=all-8, spine=3, chest=5, P=all*RAD, Z=-.3;
 // a direction in the room, as seen from his chest
 const at=([x,y,z])=>[x,y*Math.cos(P)+z*Math.sin(P),-y*Math.sin(P)+z*Math.cos(P)], q=new Float64Array(p.all), n=p.all, set=(slot,v)=>{ const i=(slot.byteOffset-n.byteOffset)/8; v.forEach((x,k)=>{ q[i+k]=x; }); };
 set(p.hip,[p.hip[0]*.5,hipY-tall+p.hip[1]*.3,Z-J.hips[2],hip,0,p.hip[5]*.5]); set(p.spine,[spine,0,p.spine[2]*.5]); set(p.chest,[chest+p.chest[0]*.5,p.chest[1]*.4,0]); set(p.neck,[-34+p.neck[0]*.5,p.neck[1]*.7,0]); set(p.head,[-(all-34-12)+p.head[0],p.head[1]*.8,p.head[2]]);
 for(const k of ['L','R']){ const h=at([.04,-.97,.05]), e=at([.25,.1,-1]), d=at([.05,-.05,1]), m=at([0,-1,0]); set(p['arm'+k],[...h,...e,...d,...m,.05]); set(p['foot'+k],[0,0,Z-J['toes'+k][2]-.02,0,4]); }
 set(p.tail,[p.tail[0]+62,p.tail[1]+18,p.tail[2],p.tail[3],p.tail[4]]);
 for(let i=0;i<n.length;i++) n[i]+=(q[i]-n[i])*w; return p; };
