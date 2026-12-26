// Takes her slither out of the real app: which bones move each point, and where every bone is at FRAMES moments.
// Her skeleton and her real hands' weights come too, for the page's own movement and for closing the ghost hand into a fist.
//   CHROMIUM=/usr/bin/google-chrome node tools/spirit/slither.mjs   (after dump.mjs)
import fs from 'fs'; import path from 'path'; import {open,ROOT} from '../lib.mjs';
const FRAMES=48, a=await open({width:500,height:500}), p=a.page; p.setDefaultTimeout(400000);
try{ await p.goto(a.url); await p.waitForFunction(()=>window.__app); await p.evaluate(()=>__app.O.clear());
  await p.setInputFiles('#fMaths',path.join(ROOT,'examples/snow-leopard-arms.json')); await p.waitForFunction(()=>__app.O.list.length>1&&!__app.Play.on);
  await p.evaluate(()=>__app.setMode('animate')); await p.evaluate(()=>{ __app.Anim.start('Slither'); __app.Anim.seek(0); });
  const r=await p.evaluate(F=>{ const A=__app, S=A.R.skin, sk=S.skeleton, out={bones:S.bones.length,frames:[],parts:[],joints:A.R.joints.map(j=>({name:j.name,parent:j.parent,p:Array.from(j.p,x=>+x.toFixed(5))})),hands:[]};
    for(let f=0;f<F;f++){ A.Anim.seek(f/F); S.root.updateMatrixWorld(true); sk.update(); out.frames.push(Array.from(sk.boneMatrices.slice(0,S.bones.length*16),x=>+x.toFixed(6))); }
    for(const {name,id,mesh} of S.parts){ const g=mesh.geometry; if(/^Hand/.test(mesh.name)) out.hands.push({name:mesh.name,P:Array.from(g.attributes.position.array,x=>+x.toFixed(5)),si:Array.from(g.attributes.skinIndex.array),sw:Array.from(g.attributes.skinWeight.array,x=>+x.toFixed(4))}); const P=Float32Array.from(g.attributes.position.array), M=g.morphAttributes.position||[], w=mesh.morphTargetInfluences||[]; M.forEach((m,k)=>{ if(w[k]) for(let i=0;i<P.length;i++) P[i]+=m.array[i]*w[k]; });
      out.parts.push({name:mesh.name,P:Array.from(P,x=>+x.toFixed(5)),si:Array.from(g.attributes.skinIndex.array),sw:Array.from(g.attributes.skinWeight.array,x=>+x.toFixed(4))}); } return out; },FRAMES);
  fs.writeFileSync(path.join(ROOT,'out/spirit/slither.json'),JSON.stringify(r)); console.log(r.bones,'bones',r.parts.map(q=>q.name+' '+q.P.length/3).join(', ')); }
finally{ await a.close(); }
