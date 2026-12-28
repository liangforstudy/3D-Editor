// Catches posing mistakes: each body part in its own colour, and a measurement of what goes inside what.
import * as THREE from 'three';
import {TABLE,CHAIR,DOG,CAT,CAT_LOW,SPARE} from './layout.js';
import {TABLES,chairPlaces} from './room-dining.js';
export const KEY={Body:'#f2c230',Head:'#ff7ac8','Left arm':'#e53935','Left hand':'#ff8a50','Right arm':'#1e66ff','Right hand':'#35d0ff','Left leg':'#1fa34a','Left foot':'#9be36b','Right leg':'#7b3fe4','Right foot':'#cda6ff',Tail:'#8a5a34'};
const NAMES=Object.keys(KEY);
const partOf=n=>{ const s=/_L$/.test(n)?'Left ':'Right '; if(/^(Head|Jaw|Ear)/.test(n)) return 'Head'; if(/^Tail/.test(n)) return 'Tail'; if(/^(Shoulder|Elbow)/.test(n)) return s+'arm'; if(/^(Wrist|Knuckles|Fingers|Index|Middle|Ring|Pinky|Thumb)/.test(n)) return s+'hand'; if(/^(Hip|Knee)_/.test(n)) return s+'leg'; if(/^(Hock|Ball|Toe)/.test(n)) return s+'foot'; return 'Body'; };
const skins=p=>{ const l=[]; p.group.traverse(o=>{ if(o.isSkinnedMesh) l.push(o); }); return l; };
// For each point of a mesh: the part it belongs to, and how much of it does.
function owners(m){ if(m.userData.own) return m.userData.own; const g=m.geometry.attributes, n=g.position.count, at=m.skeleton.bones.map(b=>NAMES.indexOf(partOf(b.name))), part=new Uint8Array(n), sure=new Float32Array(n), w=new Float32Array(NAMES.length);
  for(let v=0;v<n;v++){ w.fill(0); for(let k=0;k<4;k++) w[at[g.skinIndex.getComponent(v,k)]]+=g.skinWeight.getComponent(v,k); let b=0; for(let i=1;i<w.length;i++) if(w[i]>w[b]) b=i; part[v]=b; sure[v]=w[b]; } return m.userData.own={part,sure}; }
export function codes(app,on){ for(const who of ['dog','cat']) if(app.parts[who]) for(const m of skins(app.parts[who])){
  if(on&&!m.userData.plain){ const {part}=owners(m), C=new Float32Array(part.length*3), c=new THREE.Color(), cols=NAMES.map(n=>c.set(KEY[n]).toArray()); for(let v=0;v<part.length;v++) C.set(cols[part[v]],v*3); m.userData.plain=[m.geometry.attributes.color,m.material]; m.geometry.setAttribute('color',new THREE.BufferAttribute(C,3)); m.material=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}); }
  else if(!on&&m.userData.plain){ m.material.dispose(); const [c,k]=m.userData.plain; m.geometry.setAttribute('color',c); m.material=k; m.userData.plain=null; } } }
// All of a character as it is posed now, in the room: points, triangles, parts. Fur and whiskers are left out, they are meant to overlap.
function solid(p){ p.group.updateMatrixWorld(true); const P=[],F=[],part=[],sure=[],v=new THREE.Vector3(); for(const m of skins(p)){ if(/Fur|Crest|tufts|Whiskers|Glasses|teeth|Tongue|lines|Eye/i.test(m.name)) continue; m.skeleton.update(); const o=owners(m), base=P.length/3, n=o.part.length, ix=m.geometry.index.array; for(let i=0;i<n;i++){ m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld); P.push(v.x,v.y,v.z); part.push(o.part[i]); sure.push(o.sure[i]); } for(const i of ix) F.push(i+base); } return {P,F,part,sure}; }
// How many times the surface wraps round a point: about 1 (or -1) inside, 0 outside. Works on surfaces with an open end.
function wraps(s,tris,x,y,z){ let sum=0; const P=s.P; for(let t=0;t<tris.length;t+=3){ const a=tris[t]*3,b=tris[t+1]*3,c=tris[t+2]*3, ax=P[a]-x,ay=P[a+1]-y,az=P[a+2]-z,bx=P[b]-x,by=P[b+1]-y,bz=P[b+2]-z,cx=P[c]-x,cy=P[c+1]-y,cz=P[c+2]-z;
    const la=Math.sqrt(ax*ax+ay*ay+az*az),lb=Math.sqrt(bx*bx+by*by+bz*bz),lc=Math.sqrt(cx*cx+cy*cy+cz*cz), det=ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx); sum+=Math.atan2(det,la*lb*lc+(ax*bx+ay*by+az*bz)*lc+(bx*cx+by*cy+bz*cz)*la+(cx*ax+cy*ay+cz*az)*lb); } return Math.abs(sum/(2*Math.PI)); }
const trisOf=(s,k)=>{ const o=[]; for(let i=0;i<s.F.length;i+=3) if(s.part[s.F[i]]===k) o.push(s.F[i],s.F[i+1],s.F[i+2]); return o; };
const boxOf=(s,t)=>{ const b=new THREE.Box3(),v=new THREE.Vector3(); for(const i of t) b.expandByPoint(v.fromArray(s.P,i*3)); return b; };
// Points of part a (in A) that are inside part b (in B): how many of those tried, and how deep the deepest is.
function into(A,a,B,b,tris,box,tries){ const v=new THREE.Vector3(), near=[]; for(let i=0;i<A.part.length;i++) if(A.part[i]===a&&A.sure[i]>.97&&box.containsPoint(v.fromArray(A.P,i*3))) near.push(i);
  const step=Math.max(1,near.length/tries), used=[...new Set(tris)]; let deep=0,hits=0,at=null,tried=0; for(let q=0;q<near.length;q+=step){ const i=near[Math.floor(q)]*3,x=A.P[i],y=A.P[i+1],z=A.P[i+2]; tried++; if(wraps(B,tris,x,y,z)<.6) continue; hits++; let d=1e9; for(const u of used){ const k=u*3; d=Math.min(d,(B.P[k]-x)**2+(B.P[k+1]-y)**2+(B.P[k+2]-z)**2); } d=Math.sqrt(d); if(d>deep){ deep=d; at=[x,y,z]; } }
  return {deep,hits,tried,at}; }
// Lines like "dog: Left hand goes 3.1 cm into Body". Under 6 mm is soft skin touching, and is not listed. tries: points tried for each pair; fewer is quicker and rougher.
export function check(app,min=.006,tries=220){ const out=[], say=(t,r)=>{ if(r.deep>=min) out.push(`${t}: ${(r.deep*100).toFixed(1)} cm deep, ${r.hits} of ${r.tried} points tried, deepest at ${r.at.map(x=>x.toFixed(2))}`); }, S={};
  for(const n of ['dog','cat']) if(app.parts[n]){ const s=S[n]=solid(app.parts[n]); s.t=NAMES.map((_,k)=>trisOf(s,k)); s.b=s.t.map(t=>boxOf(s,t)); }
  const next=(a,b)=>{ const [x,y]=[NAMES[a],NAMES[b]], limb=n=>n.replace(/hand/,'arm').replace(/foot/,'leg'); return limb(x)===limb(y); };
  for(const n in S){ const s=S[n]; for(let a=0;a<NAMES.length;a++) for(let b=0;b<NAMES.length;b++) if(a!==b&&!next(a,b)&&s.t[a].length&&s.t[b].length&&s.b[a].intersectsBox(s.b[b])) say(`${n}: ${NAMES[a]} inside ${NAMES[b]}`,into(s,a,s,b,s.t[b],s.b[b],tries));
    // furniture: the table top (a disc), the floor, and the chair's seat and back (boxes in the chair's own space)
    const seat=app.parts[n].seat||{dog:DOG,cat:CAT}[n], c=Math.cos(-seat.turn), q=Math.sin(-seat.turn), worst={}; for(let i=0;i<s.part.length;i++){ const [x,y,z]=s.P.slice(i*3,i*3+3), hit=(k,d)=>{ const w=worst[NAMES[s.part[i]]+' inside '+k]??={deep:0,hits:0,tried:0,at:null}; w.tried++; if(d<=0) return; w.hits++; if(d>w.deep){ w.deep=d; w.at=[x,y,z]; } };
      hit('the floor',-y); hit('the table top',Math.min(TABLE.r-Math.hypot(x,z),TABLE.cloth-y,y-(TABLE.top-.04)));
      const dx=x-seat.x,dz=z-seat.z,lx=dx*c+dz*q,lz=-dx*q+dz*c, wide=CHAIR.width/2-Math.abs(lx); hit('the chair seat',Math.min(wide,CHAIR.depth/2-Math.abs(lz),CHAIR.seat-y,y-CHAIR.seat+.08)); hit('the chair back',Math.min(wide,-CHAIR.depth/2+.03-lz,lz+CHAIR.depth/2+.03,CHAIR.back-y,y-CHAIR.seat)); }
    for(const k in worst) say(`${n}: ${k}`,worst[k]); }
  if(S.dog&&S.cat) for(let a=0;a<NAMES.length;a++) for(let b=0;b<NAMES.length;b++) for(const [x,y] of [['dog','cat'],['cat','dog']]) if(S[x].t[a].length&&S[y].t[b].length&&S[x].b[a].intersectsBox(S[y].b[b])) say(`${x}'s ${NAMES[a]} inside ${y}'s ${NAMES[b]}`,into(S[x],a,S[y],b,S[y].t[b],S[y].b[b],tries));
  return out; }

// Furniture that stands in other furniture, seen from above. A chair is a rectangle: its legs, and its back leaning out behind.
const BOX={w:.24,front:.23,back:-.341}, corners=(c,m)=>{ const s=Math.sin(c.turn),k=Math.cos(c.turn); return [[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,j])=>{ const x=i*(BOX.w+m),z=j>0?BOX.front+m:BOX.back-m; return [c.x+x*k+z*s,c.z-x*s+z*k]; }); };
const within=(c,x,z,m)=>{ const s=Math.sin(c.turn),k=Math.cos(c.turn),dx=x-c.x,dz=z-c.z,a=dx*k-dz*s,b=dx*s+dz*k; return Math.min(BOX.w+m-Math.abs(a),BOX.front+m-b,b-BOX.back+m); };   // above 0: inside, by that much
// How far two chairs reach into each other. Below 0 is the space between them.
const overlap=(a,b)=>{ const A=corners(a,0),B=corners(b,0); let least=9; for(const t of [a.turn,b.turn]) for(const [x,z] of [[Math.cos(t),-Math.sin(t)],[Math.sin(t),Math.cos(t)]]){ const on=l=>{ const v=l.map(p=>p[0]*x+p[1]*z); return [Math.min(...v),Math.max(...v)]; }, [a0,a1]=on(A),[b0,b1]=on(B); least=Math.min(least,Math.min(a1,b1)-Math.max(a0,b0)); } return least; };
// Points of the walls, columns, plants and curtains, up to the height of a chair.
export function standing(app){ const out=[], v=new THREE.Vector3(); for(const n of ['room','curtains']) app.parts[n]?.group.traverse(o=>{ if(!o.isMesh||o.isInstancedMesh||o.material.blending===THREE.AdditiveBlending) return; o.updateWorldMatrix(true,false); const p=o.geometry.attributes.position; for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); if(v.y>.03&&v.y<CHAIR.back) out.push(v.x,v.y,v.z); } }); return out; }
// gap: the space there should be around a chair. Lines name the table (counted from 0 in TABLES) and the place.
export function clashes(points,tables=TABLES,gap=.03){ const own=chairPlaces(tables), main=[['the dog\'s chair',DOG],['the cat\'s chair',CAT],['the cat\'s chair, low',CAT_LOW],['spare chair 1',SPARE[0]],['spare chair 2',SPARE[1]]].map(([name,s])=>({...s,name})), out=[], say=(a,b,d,c)=>out.push({a,b,d,text:`${a} / ${b}: ${d>0?(d*100).toFixed(0)+' cm into it':(-d*100).toFixed(0)+' cm apart'}, at ${c.x.toFixed(2)}, ${c.z.toFixed(2)}`});
  own.forEach((c,i)=>{ c.name=`chair ${i} of table ${c.table}`; });
  own.forEach((c,i)=>{ for(const o of [...own.slice(i+1),...main]){ const d=overlap(c,o); if(d>-gap) say(c.name,o.name,d,c); }
    tables.forEach(([x,z],t)=>{ if(t===c.table) return; let d=-9; for(const [px,pz] of [...corners(c,0),[c.x,c.z]]) d=Math.max(d,.88-Math.hypot(px-x,pz-z)); if(d>-gap) say(c.name,'table '+t,d,c); });
    let d=-9; for(let k=0;k<points.length;k+=3){ if(points[k+1]>CHAIR.seat+.05&&within(c,points[k],points[k+2],gap)>0){ const s=Math.sin(c.turn),q=Math.cos(c.turn); if((points[k]-c.x)*s+(points[k+2]-c.z)*q>-.15) continue; } d=Math.max(d,within(c,points[k],points[k+2],0)); } if(d>-gap) say(c.name,'the room or a curtain',d,c); });
  return out; }
