// cat: the app's own model, asleep in his chair on folded arms. The model is never changed, only its joints are turned.
// Finished poses are plain joint turns in cat-poses.js. solve() is the workshop that makes them: arms and legs that reach a point, hands that lie flat.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {CAT,CAT_LOW} from './layout.js';
import {POSES} from './cat-poses.js';
const V=(x=0,y=0,z=0)=>Array.isArray(x)?new THREE.Vector3(...x):new THREE.Vector3(x,y,z), Q=()=>new THREE.Quaternion(), D=Math.PI/180, SIDES=['L','R'], FINGERS=['Index','Middle','Ring','Pinky'];
const turn=(x=0,y=0,z=0,order='YXZ')=>Q().setFromEuler(new THREE.Euler(x*D,y*D,z*D,order)), about=(axis,a)=>Q().setFromAxisAngle(axis,a*D);
// The turn that takes direction a0 to a, and n0 as near to n as it can.
function basis(a0,n0,a,n){ const m=(a,n)=>{ const x=a.clone().normalize(), z=x.clone().cross(n).normalize(), y=z.clone().cross(x); return new THREE.Matrix4().makeBasis(x,y,z); }; return Q().setFromRotationMatrix(m(a,n).multiply(m(a0,n0).transpose())); }
// How far q turns round an axis, in degrees.
const twistOf=(q,axis)=>{ const t=2*Math.atan2(V(q.x,q.y,q.z).dot(axis),q.w)/D; return ((t+540)%360)-180; };

// A recipe is in the cat's own space: metres from the floor under his chair, +z forward, his left is +x. Every joint is at zero turn when he stands, so turns read directly.
// hips: place. turns: {joint:[x,y,z]} degrees on top of the parent. head: turn in the cat's space.
// armL/armR: {to: wrist, pole: point the elbow leans to, fingers: direction, palm: direction the palm faces, share: how much hand twist the forearm takes, curl:[knuckle,finger], spread}
// legL/legR: {to: hock, pole, toes: direction, tips}. tail: a direction for each piece.
export function solve(bone,rest,r){ const W={}, P={}, name=Object.keys(rest), out={}, r0=(a,b)=>rest[b].at.clone().sub(rest[a].at);
  const put=(n,w)=>{ const p=rest[n].up, up=W[p]||Q(); W[n]=w; P[n]=p?P[p].clone().add(r0(p,n).applyQuaternion(up)):V(r.hips); out[n]=up.clone().invert().multiply(w); };
  const add=(n,q=Q())=>put(n,(W[rest[n].up]||Q()).clone().multiply(q)), t=n=>r.turns?.[n]?turn(...r.turns[n]):Q();
  const reach=(a,b,c,o,extra=0)=>{ const S=P[rest[a].up].clone().add(r0(rest[a].up,a).applyQuaternion(W[rest[a].up])), u0=r0(a,b), f0=r0(b,c), n0=u0.clone().cross(f0), A=u0.length(), B=f0.length(), to=V(o.to), d=to.clone().sub(S), L=Math.min(d.length(),(A+B)*.998); if(d.length()>L+.002) (r.notes??=[]).push(`${c} is ${((d.length()-L)*100).toFixed(1)} cm out of reach`); d.normalize();
    const pole=V(o.pole).sub(S); pole.addScaledVector(d,-pole.dot(d)).normalize(); const x=(A*A-B*B+L*L)/(2*L), h=Math.sqrt(Math.max(0,A*A-x*x)), u=d.clone().multiplyScalar(x).addScaledVector(pole,h), f=d.clone().multiplyScalar(L).sub(u), n=u.clone().cross(f);
    put(a,about(u.clone().normalize(),extra).multiply(basis(u0,n0,u,n))); put(b,basis(f0,n0,f,n)); return f.normalize(); };
  put('Hips',t('Hips')); for(const n of ['Spine','Chest','Neck']) add(n,t(n)); put('Head',turn(...r.head)); add('Jaw',about(V(1,0,0),-34*(r.shut??1)));
  for(const s of SIDES){ add('Ear_'+s,t('Ear_'+s));
    const a=r['arm'+s], f=reach('Shoulder_'+s,'Elbow_'+s,'Wrist_'+s,a,a.roll), F0=r0('Wrist_'+s,'Middle_'+s), across=r0('Pinky_'+s,'Index_'+s), palm0=F0.clone().cross(across).multiplyScalar(s==='L'?1:-1).normalize();
    const hand=basis(F0,palm0,V(a.fingers),V(a.palm)), fore=W['Elbow_'+s], tw=twistOf(hand.clone().multiply(fore.clone().invert()),f); put('Elbow_'+s,about(f,tw*(a.share??.5)).multiply(fore)); put('Wrist_'+s,hand);
    (r.twist??={})[s]=Math.round(tw);
    const axis=across.clone().normalize().multiplyScalar(s==='L'?1:-1); FINGERS.forEach((n,i)=>{ const c=a.curls?.[i]??a.curl??[0,0], k=(a.spread??0)*(1.5-i)*(s==='L'?1:-1); add(`${n}_${s}`,about(palm0,k).multiply(about(axis,c[0]))); add(`${n}_mid_${s}`,about(axis,c[1])); }); add('Thumb_'+s,a.thumb?turn(...a.thumb):Q()); add('Thumb_mid_'+s);
    const l=r['leg'+s]; reach('Hip_'+s,'Knee_'+s,'Hock_'+s,l,l.roll); const h0=r0('Hock_'+s,'Toes_'+s), side=V(1,0,0); put('Hock_'+s,basis(h0,side,V(l.foot),V(l.side??[1,0,0]))); put('Toes_'+s,l.toes?turn(...l.toes):W['Hock_'+s].clone()); }
  let side=V(1,0,0); r.tail.forEach((d,i)=>{ const n='Tail_'+(i+1), next=i<4?'Tail_'+(i+2):'Tail_tip'; put(n,basis(r0(n,next),V(1,0,0),V(d),side)); });
  for(const n of name) if(!out[n]&&rest[n].up) add(n);
  const q={}; for(const n of name) q[n]=out[n].normalize().toArray().map(x=>+x.toFixed(4)); r.places=P; return {root:[...r.hips],shut:r.shut??1,q}; }

// He has no eyelids in the app, so these are two loose pieces over his eyes, held by the Head joint. lids.visible=false gives the plain model back.
// Each is a small sheet laid over his own eyeball and upper eye line, from the lower eye line up into the fur, coloured from the fur it lies on. A lash line runs along its lower edge.
function eyelids(group,rest){ const out=new THREE.Group(), geo=n=>group.getObjectByName(n).geometry, H=rest.Head.at, NU=26, NV=12, OUT=35*D; out.name='lids';
  const lash=new THREE.MeshStandardMaterial({color:'#0a0f0e',roughness:.8}), sheet=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide}), ray=new THREE.Raycaster(), p=V();
  for(const s of [1,-1]){ const n0=V(Math.sin(OUT)*s,0,Math.cos(OUT)), a0=V(Math.cos(OUT)*s,0,-Math.sin(OUT)), rim=geo('Eye_lines').attributes.position, R=[];   // a sheet's own directions: a0 along the eye, y up, n0 out of the face
    for(let i=0;i<rim.count;i++) if(rim.getX(i)*s>0){ p.fromBufferAttribute(rim,i); R.push([p.dot(a0),p.y,p.dot(n0)]); } R.sort((a,b)=>a[0]-b[0]);
    const a1=R[0][0], a2=R.at(-1)[0], top=Math.max(...R.map(r=>r[1])), mid=V().addScaledVector(a0,(a1+a2)/2).addScaledVector(n0,R.reduce((m,r)=>m+r[2],0)/R.length).setY(top-.02);
    // only the triangles round this eye, so that finding the surface is quick
    const near=n=>{ const g=geo(n), P=g.attributes.position, ix=[]; for(let t=0;t<g.index.count;t+=3) if(p.fromBufferAttribute(P,g.index.getX(t)).distanceTo(mid)<.065) ix.push(g.index.getX(t),g.index.getX(t+1),g.index.getX(t+2)); const o=new THREE.BufferGeometry(); o.setAttribute('position',P); if(g.attributes.color) o.setAttribute('color',g.attributes.color); o.setIndex(ix); return new THREE.Mesh(o,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})); };
    const body=near('Body'), eye=near('Eyes'), line=near('Eye_lines'), hit=(m,a,y)=>{ ray.set(V().addScaledVector(a0,a).addScaledVector(n0,.8).setY(y),n0.clone().negate()); return ray.intersectObject(m)[0]; };
    const lower=a=>{ const q=R.filter(r=>Math.abs(r[0]-a)<.007), lo=Math.min(...q.map(r=>r[1])), hi=Math.max(...q.map(r=>r[1])); return [lo,hi]; }, soft=new THREE.Color(0,0,0), h=[],Y=[],A=[],C=[],id=(i,j)=>i*(NV+1)+j; let k=0;
    for(let i=0;i<=NU;i++){ const u=i/NU, a=a1+.0006+(a2-a1-.0012)*u, [lo,hi]=lower(a), y0=lo+Math.min(.0022,(hi-lo)*.4), y1=hi+.0035+.003*Math.sin(Math.PI*u); for(let j=0;j<=NV;j++){ const y=y0+(y1-y0)*j/NV, b=hit(body,a,y), e=hit(eye,a,y), l=hit(line,a,y); A.push(a); Y.push(y); h.push(Math.max(b?.8-b.distance+.0007:-1,e?.8-e.distance+.0022:-1,l?.8-l.distance+.0006:-1));
        const c=new THREE.Color(); if(j===NV&&b) c.fromBufferAttribute(body.geometry.attributes.color,b.face.a); C.push(c); if(j===NV){ soft.add(c); k++; } } }
    soft.multiplyScalar(1/k); const edge=(i,j)=>i===0||i===NU||j===NV;
    for(let r=0;r<10;r++){ const o=h.slice(); for(let i=0;i<=NU;i++) for(let j=0;j<=NV;j++){ if(edge(i,j)) continue; const q=[id(i-1,j),id(i+1,j),id(i,j+1)]; if(j) q.push(id(i,j-1)); h[id(i,j)]=Math.max(o[id(i,j)],q.reduce((m,x)=>m+o[x],0)/q.length); } }
    const at=[],co=[],ix=[], place=(i,j,d=0)=>V().addScaledVector(a0,A[id(i,j)]).addScaledVector(n0,h[id(i,j)]+d).setY(Y[id(i,j)]).sub(H);
    for(let i=0;i<=NU;i++) for(let j=0;j<=NV;j++){ const t=j/NV, c=C[id(i,NV)].clone().lerp(soft,.5*(1-t)).multiplyScalar(1-.35*(1-t)**3); at.push(...place(i,j,edge(i,j)?-.0009:0).toArray()); co.push(c.r,c.g,c.b); if(i<NU&&j<NV) ix.push(id(i,j),id(i+1,j),id(i,j+1),id(i+1,j),id(i+1,j+1),id(i,j+1)); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(at,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(co,3)); g.setIndex(s>0?ix:ix.reverse()); g.computeVertexNormals();
    const side=s>0?'L':'R', lid=new THREE.Mesh(g,sheet), tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({length:NU+1},(_,i)=>place(i,0,.0002))),40,.0016,6), m=new THREE.Mesh(tube,lash); lid.name='Lid_'+side; m.name='Lash_'+side; lid.receiveShadow=true; out.add(lid,m); for(const x of [body,eye,line]) x.material.dispose(); }
  return out; }

export async function make(app){
  const {scene:group}=await new GLTFLoader().loadAsync('models/cat.glb'), bone={}, api={}, morphs=[], mouth=[], rest={};
  group.updateMatrixWorld(true);
  group.traverse(o=>{ if(o.isBone){ bone[o.name]=o; rest[o.name]={at:o.getWorldPosition(V()),up:o.parent.isBone?o.parent.name:null}; } if(o.isMesh){ o.castShadow=o.receiveShadow=true; o.frustumCulled=false; if('Mouth shut' in (o.morphTargetDictionary||{})) morphs.push(o); if(/teeth|Tongue/.test(o.name)) mouth.push(o); } });
  group.position.set(CAT.x,0,CAT.z); group.rotation.y=CAT.turn;
  const lids=eyelids(group,rest); bone.Head.add(lids);
  const to=Q(), at=V(), shift=bone.Hips.position.clone().sub(rest.Hips.at);
  // With his mouth shut the tongue and teeth can't be seen, but their tips come through under the chin (the app's own shape), so they are switched off then.
  // blend 1 goes all the way; less goes part of the way from the pose he is in now.
  const apply=(p,blend=1)=>{ for(const n in p.q) if(bone[n]) bone[n].quaternion.slerp(to.fromArray(p.q[n]),blend); bone.Hips.position.lerp(at.fromArray(p.root).add(shift),blend); for(const m of morphs){ const i=m.morphTargetDictionary['Mouth shut']; m.morphTargetInfluences[i]+=(Math.min(1,p.shut)-m.morphTargetInfluences[i])*blend; } for(const m of mouth) m.visible=m.morphTargetInfluences[0]<.97; };
  // The low poses are measured from another place for his chair, so the chair goes with him.
  const sit=low=>{ const s=api.seat=low?CAT_LOW:CAT; for(const o of [group,app.parts.chairs?.catChair]) if(o){ o.position.set(s.x,0,s.z); o.rotation.y=s.turn; } };
  const setPose=(name,blend=1)=>{ if(!POSES[name]) throw Error('No cat pose called '+name); sit(!!POSES[name].low); apply(POSES[name],blend); };
  Object.assign(api,{group,bone,setPose,poses:POSES,lids,rest,apply}); setPose('showing'); return api;
}
