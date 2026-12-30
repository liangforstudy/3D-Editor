// Packs the Dalmatian for this page into dog.bin: his skin with its bones, and the face sliders his part needs.
//   node --max-old-space-size=5500 experiments/goo-deer/pack-dog.mjs [coarser 1.8]     (from examples/dalmatian-face.json)
import fs from 'fs'; import {build} from '../../js/maths.js';
const here=f=>new URL(f,import.meta.url), R=JSON.parse(fs.readFileSync(here('../../examples/dalmatian-face.json'))), COARSE=+process.argv[2]||1.8;
const FACE=['Mouth shut','Eye shut L','Eye shut R','Eyes wide','Lids sad','Small pupils','Brow up L','Brow up R','Brows sad','Smile','Frown','Wide mouth','Round lips','Lower lids up','Tongue out'];
R.parts=R.parts.filter(p=>p.name!=='Tears'); R.shapes=R.shapes.filter(s=>FACE.includes(s.name)); R.expressions=[]; R.animations=[]; const poses=R.poses; R.poses=[];
R.detail*=COARSE; for(const p of R.parts){ const k=/Eyes|lids|brows|Nose|Glasses|teeth|Claws|pads/i.test(p.name)?1.35:COARSE; p.detail=(p.detail??R.detail)*k; if(p.fine) p.fine.detail*=1.3; }
const O=build(R), J=O.joints, id=new Map(J.map((j,i)=>[j.id,i])); let nv=0,ni=0; for(const o of O){ nv+=o.P.length/3; ni+=o.F.length; }
// the paint on the soles: which of the five pads of which foot is nearest (1 to 5 left, 6 to 10 right)
const PADS=[[.157,.02],[.106,.072],[.1435,.096],[.1825,.095],[.2166,.066]];
const pos=new Float32Array(nv*3), col=new Uint8Array(nv*4), si=new Uint8Array(nv*4), sw=new Uint8Array(nv*4), kind=new Uint8Array(nv*2), idx=new Uint32Array(ni), keys=FACE.map(()=>({i:[],d:[]})), parts=[]; let v0=0,i0=0;
const KIND={Eyes:2,'Upper eyelids':6,'Lower eyelids':6,Nose:3,Eyebrows:3,Glasses:4,Tongue:5,'Upper teeth':5,'Lower teeth':5};
for(const o of O){ const n=o.P.length/3; parts.push([o.name,n,o.F.length/3]); for(let i=0;i<o.F.length;i++) idx[i0++]=o.F[i]+v0;
  for(let v=0;v<n;v++){ const q=v0+v, x=o.P[v*3],y=o.P[v*3+1],z=o.P[v*3+2]; kind[q*2]=KIND[o.name]||1; if(/^F(ee|oo)t/.test(o.name)&&y<.034){ let b=0,bd=9; PADS.forEach(([a,c],k)=>{ const d=(Math.abs(x)-a)**2+(z-c)**2; if(d<bd){ bd=d; b=k; } }); kind[q*2+1]=1+b+(x>0?0:5); } for(let c=0;c<3;c++){ pos[q*3+c]=o.P[v*3+c]; col[q*4+c]=Math.round(Math.min(1,Math.max(0,o.C[v*3+c]))**(1/2.2)*255); } col[q*4+3]=Math.round((o.finish?.shine??(/Eyes|Nose|Glasses/.test(o.name)?.9:.15))*255);
    if(o.skin){ let t=0; for(let c=0;c<4;c++){ si[q*4+c]=Math.max(0,o.skin.j[v*4+c]-1); t+=sw[q*4+c]=Math.round(o.skin.w[v*4+c]*255); } sw[q*4]+=255-t; } else{ si[q*4]=id.get(o.follow); sw[q*4]=255; } }
  for(const m of o.morph?.keys||[]){ const k=FACE.indexOf(O.shapes[m.id-1].name); if(k<0) continue; for(let i=0;i<m.i.length;i++){ if(Math.hypot(m.d[i*3],m.d[i*3+1],m.d[i*3+2])<1e-4) continue; keys[k].i.push(m.i[i]+v0); for(let c=0;c<3;c++) keys[k].d.push(m.d[i*3+c]); } }
  v0+=n; }
const Q=1.95, M=.12, q16=(x,s)=>Int16Array.from(x,v=>{ if(Math.abs(v)>s) throw Error('out of range '+v); return Math.round(v/s*32767); }), data={pos:q16(pos,Q),col,si,sw,kind,idx:nv<65536?Uint16Array.from(idx):idx}, dir={}; keys.forEach((k,i)=>{ data['i'+i]=Uint32Array.from(k.i); data['d'+i]=q16(k.d,M); }); let off=0; for(const [k,x] of Object.entries(data)){ dir[k]=[x.constructor.name,off,x.length]; off+=x.byteLength+3&~3; }
const head=Buffer.from(JSON.stringify({verts:nv,scale:Q,move:M,face:FACE,joints:J.map(j=>({name:j.name,at:j.p,parent:j.parent})),stand:poses.find(p=>p.name==='Standing').joints,fours:poses.find(p=>p.name==='All fours').joints,pads:PADS,dir}));
const pad=Buffer.alloc((4-(head.length+4)%4)%4,32), len=Buffer.alloc(4); len.writeUInt32LE(head.length+pad.length); const body=Buffer.alloc(off); for(const [k,x] of Object.entries(data)) Buffer.from(x.buffer,x.byteOffset,x.byteLength).copy(body,dir[k][1]);
fs.writeFileSync(here('dog.bin'),Buffer.concat([len,head,pad,body])); console.log('points',nv,'triangles',ni/3,'MB',(fs.statSync(here('dog.bin')).size/1e6).toFixed(2)); console.log(parts.map(p=>p.join(' ')).join(', ')); console.log(FACE.map((f,i)=>f+' '+keys[i].i.length).join(', ')); console.log(J.map(j=>j.name+'<'+(J[j.parent]?.name??'-')).join(' '));
