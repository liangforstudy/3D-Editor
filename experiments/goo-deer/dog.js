// dog: reads dog.bin (made by pack-dog.mjs): the Dalmatian's skin, bones and face sliders. What he does is in helper.js.
import {skeleton} from './deer.js';
export function unpackDog(buf){ const n=new DataView(buf).getUint32(0,true), H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))), at=4+n, kinds={Int16Array,Uint8Array,Uint16Array,Uint32Array}, A={}; for(const [k,[t,off,len]] of Object.entries(H.dir)) A[k]=new kinds[t](buf,at+off,len);
  const f=(x,s)=>Float32Array.from(x,v=>v*s/32767); return {...H,...A,pos:f(A.pos,H.scale),keys:H.face.map((name,i)=>({name,i:A['i'+i],d:f(A['d'+i],H.move)}))}; }
const EYE=[.0726,1.6485,.1566];
// His face: sliders (0 to 1) added together. Only worked out again when one of them moves; the shaded sides of the points it touches as well.
export function createFace(D){ const n=D.verts, F=D.idx, now=D.pos.slice(), nor=new Float32Array(n*3), hit=new Uint8Array(n), last=D.keys.map(()=>0);
  const add=(list)=>{ for(let k=0;k<list.length;k++){ const f=list[k]*3, i=F[f]*3,j=F[f+1]*3,l=F[f+2]*3, a=now[j]-now[i],b=now[j+1]-now[i+1],c=now[j+2]-now[i+2],d=now[l]-now[i],e=now[l+1]-now[i+1],g=now[l+2]-now[i+2], x=b*g-c*e,y=c*d-a*g,z=a*e-b*d; for(const v of [i,j,l]){ nor[v]+=x; nor[v+1]+=y; nor[v+2]+=z; } } };
  add(Uint32Array.from({length:F.length/3},(_,i)=>i)); for(const k of D.keys) for(const v of k.i) hit[v]=1; const moved=[]; for(let v=0;v<n;v++) if(hit[v]) moved.push(v); const near=[]; for(let f=0;f<F.length;f+=3) if(hit[F[f]]||hit[F[f+1]]||hit[F[f+2]]) near.push(f/3); const edge=new Set(); for(const f of near) for(let k=0;k<3;k++) edge.add(F[f*3+k]); const keep=nor.slice(), rim=[...edge].filter(v=>!hit[v]), from=moved[0], to=moved.at(-1)+1;
  function set(w){ let same=true; D.keys.forEach((k,i)=>{ const v=Math.min(1.2,Math.max(0,w[k.name]||0)); if(Math.abs(v-last[i])>.004){ same=false; last[i]=v; } }); if(same) return false;
    for(const v of moved) for(let c=v*3;c<v*3+3;c++){ now[c]=D.pos[c]; nor[c]=0; } D.keys.forEach((k,q)=>{ const s=last[q]; if(!s) return; for(let i=0;i<k.i.length;i++){ const v=k.i[i]*3; now[v]+=k.d[i*3]*s; now[v+1]+=k.d[i*3+1]*s; now[v+2]+=k.d[i*3+2]*s; } });
    for(const v of moved) if(D.kind[v*2]===6){ const i=v*3, x=D.pos[i]>0?EYE[0]:-EYE[0], r=Math.hypot(D.pos[i]-x,D.pos[i+1]-EYE[1],D.pos[i+2]-EYE[2]), a=now[i]-x,b=now[i+1]-EYE[1],c=now[i+2]-EYE[2], q=r/(Math.hypot(a,b,c)||1); now[i]=x+a*q; now[i+1]=EYE[1]+b*q; now[i+2]=EYE[2]+c*q; }   // lids go round the eye, not through it
    add(near); for(const v of rim) for(let c=v*3;c<v*3+3;c++) nor[c]=keep[c]; return true; }
  return {set,pos:now,nor,from,to,EYE}; }
export const dogSkeleton=D=>skeleton(D);
