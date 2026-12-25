// The halves for the twin slider: node --max-old-space-size=5500 tools/twins/prep.mjs [1.35]  -> out/twins/{Cat,Dog}.json
// Each character is built as a pair with himself, so his half is his own shape right up to the middle. His twin is the same half mirrored, in the page.
import fs from 'fs'; import * as THREE from 'three'; import {build} from '../../js/maths.js'; import {buildSkinned} from '../../js/rig.js'; import {HALF,sideBySide} from '../examples/merge.mjs';
const out=new URL('../../out/twins/',import.meta.url), coarse=+(process.argv[2]||1.35); fs.mkdirSync(out,{recursive:true});
const rad=Math.PI/180, eul=a=>new THREE.Quaternion().setFromEuler(new THREE.Euler(...a.map(x=>x*rad),'XYZ')).toArray();
const half=(kind,side)=>{ const R=sideBySide(HALF[kind]({name:'A',side:'R'}),HALF[kind]({name:'B',side:'L'}),{name:'twins',top:1.56}), me=side==='R'?'A':'B';
  R.joints=R.joints.filter(j=>!/ (index|middle|ring|pinky|thumb|jaw|toe) tips?$| head top$/.test(j.name)&&(j.name.startsWith(me+' ')||!/ (knuckles|fingers|index|middle|ring|pinky|thumb|toes)/.test(j.name))); R.parts=R.parts.filter(p=>p.name.startsWith(me+' ')||/ body$/.test(p.name)); for(const s of R.shapes) s.parts=Object.fromEntries(Object.entries(s.parts).filter(([n])=>R.parts.some(p=>p.name===n)));
  for(const p of R.parts){ if(p.detail) p.detail*=coarse; if(p.fine) p.fine.detail*=coarse; } R.detail*=coarse;
  const B=build({format:'3d-editor-maths',...R}), J=B.joints, parts=B.map((o,i)=>({id:i,name:o.name,m:o,follow:o.follow??'auto',skin:o.skin,morph:o.morph})).filter(p=>p.name.startsWith(me+' '));
  // `apart`: the same half with room for a twin beside him
  const pose=T=>{ const k=buildSkinned(parts,J.map(j=>({...j,q:T[j.name.replace(me+' ','')]&&j.name.startsWith(me+' ')?eul(T[j.name.replace(me+' ','')]):[0,0,0,1]})),true,B.shapes.map(s=>({...s,value:s.value??0}))); k.root.updateMatrixWorld(true); k.skeleton.update(); const a=new THREE.Vector3(); return k.parts.map(({id,mesh})=>{ const n=mesh.geometry.attributes.position.count, P=new Float32Array(n*3); for(let i=0;i<n;i++){ mesh.getVertexPosition(i,a); a.toArray(P,i*3); } return {name:B[id].name.slice(2),P,C:B[id].C,F:B[id].F}; }); };
  return pose; };

const APART={CAT:{jaw:[-34,0,0],neck:[0,0,3],head:[0,0,2]},DOG:{jaw:[-31,0,0],neck:[0,0,-4],head:[0,0,-4],'ear R':[0,-35,28]}};
for(const [kind,side,name] of [['CAT','R','Cat'],['DOG','L','Dog']]){ const t=Date.now(), pose=half(kind,side), a=pose({jaw:APART[kind].jaw}), b=pose(APART[kind]);
  fs.writeFileSync(new URL(name+'.json',out),JSON.stringify(a.map((p,i)=>({name:p.name,P:Array.from(p.P,x=>+x.toFixed(5)),A:Array.from(b[i].P,x=>+x.toFixed(5)),C:Array.from(p.C,x=>+x.toFixed(3)),F:Array.from(p.F)})))); console.log(name,a.map(p=>p.name+' '+p.F.length/3).join(', '),a.reduce((s,p)=>s+p.F.length/3,0),(Date.now()-t)/1000|0,'s'); }
