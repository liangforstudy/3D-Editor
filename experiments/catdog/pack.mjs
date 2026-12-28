// Packs Catdog for this page: one mesh with its bones, and how the skin moves when an arm or a neck changes length.
//   node --max-old-space-size=5500 experiments/catdog/pack.mjs      (from examples/catdog.json; writes model.json beside this file)
import fs from 'fs'; import * as THREE from 'three'; import {build} from '../../js/maths.js';
const here=f=>new URL(f,import.meta.url), R=JSON.parse(fs.readFileSync(here('../../examples/catdog.json'))), COARSE=1.25;
for(const p of R.parts) if(p.name!=='Body') p.detail*=COARSE;
// The model's arms are 1.6 times his own. "Short arms" takes them back to 1; here each arm does that by itself.
const short=R.shapes.find(s=>s.name==='Short arms').joints, tw=n=>/^twin/i.test(n), x2=(p,g)=>[p[0]*g,p[1],p[2]];
R.shapes=R.shapes.filter(s=>!['Short arms','Long back'].includes(s.name)); for(const t of [0,1]) for(const [side,g] of [['L',1],['R',-1]]) R.shapes.push({name:(t?'Twin arm ':'Arm ')+side,value:0,joints:Object.fromEntries(Object.entries(short).filter(([n])=>tw(n)===!!t).map(([n,v])=>[n+' '+side,{at:x2(v.at,g)}]))});
delete R.poses; delete R.ground;
const O=build(R), J=O.joints, id=new Map(J.map((j,i)=>[j.id,i])), SHINY=['Eyes','Twin eyes','Nose','Twin nose'], order=[...O.filter(o=>!SHINY.includes(o.name)),...O.filter(o=>SHINY.includes(o.name))];
let nv=0,ni=0,dull=0; for(const o of order){ nv+=o.P.length/3; ni+=o.F.length; if(!SHINY.includes(o.name)) dull=ni; }
const S=2, pos=new Int16Array(nv*3), col=new Uint8Array(nv*3), si=new Uint8Array(nv*4), sw=new Uint8Array(nv*4), idx=new Uint32Array(ni), kind=new Uint8Array(nv), moves=O.shapes.map(()=>({i:[],d:[]})); let v0=0,i0=0;
const KIND=n=>/ears/i.test(n)?2:/glasses/i.test(n)?3:/pads|claws/i.test(n)?4:1;   // what a point belongs to: skin, ears, glasses, pads
for(const o of order){ const n=o.P.length/3; for(let i=0;i<o.F.length;i++) idx[i0++]=o.F[i]+v0;
  for(let v=0;v<n;v++){ const q=v0+v; kind[q]=KIND(o.name); for(let c=0;c<3;c++){ pos[q*3+c]=Math.round(o.P[v*3+c]/S*32767); col[q*3+c]=Math.round(Math.min(1,Math.max(0,o.C[v*3+c]))**(1/2.2)*255); }
    if(o.skin){ let t=0; for(let c=0;c<4;c++){ si[q*4+c]=Math.max(0,o.skin.j[v*4+c]-1); t+=sw[q*4+c]=Math.round(o.skin.w[v*4+c]*255); } sw[q*4]+=255-t; } else { si[q*4]=id.get(o.follow); sw[q*4]=255; } }
  for(const k of o.morph?.keys||[]) { const m=moves[k.id-1]; for(let a=0;a<k.i.length;a++){ m.i.push(k.i[a]+v0); m.d.push(k.d[a*3],k.d[a*3+1],k.d[a*3+2]); } }
  if(!o.skin&&!id.has(o.follow)) throw Error(o.name+' has no bone'); v0+=n; }
const b64=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'), D=.6;
const out={verts:nv,scale:S,move:D,dull,joints:J.map(j=>({name:j.name,at:j.p,parent:j.parent})),pos:b64(pos),col:b64(col),si:b64(si),sw:b64(sw),idx:b64(idx),kind:b64(kind),
  shapes:O.shapes.map((s,k)=>({name:s.name,joints:s.joints?.filter(m=>Math.hypot(...m.d)>1e-6).map(m=>[id.get(m.id),m.d]),turn:s.joint&&{joint:J[id.get(s.joint)].name,q:s.q},i:b64(Uint32Array.from(moves[k].i)),d:b64(Int16Array.from(moves[k].d,x=>{ if(Math.abs(x)>D) throw Error('moves too far'); return Math.round(x/D*32767); }))}))};
fs.writeFileSync(here('model.json'),JSON.stringify(out)); console.log('points',nv,'triangles',ni/3,'MB',(fs.statSync(here('model.json')).size/1e6).toFixed(1)); for(const s of out.shapes) console.log(s.name,s.turn?.joint||'',(s.joints||[]).map(([i,d])=>J[i].name+' '+d.map(x=>x.toFixed(3))).join(' | ').slice(0,260));
