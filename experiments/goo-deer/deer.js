// deer: reads deer.bin (made by pack.mjs) and works out where every bone is.
// Bones are kept as 12 numbers each: how far the skin goes from where it was built (3 x 4, row by row).
const rad=Math.PI/180;
export function unpack(buf){ const n=new DataView(buf).getUint32(0,true), H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n))), at=4+n, kinds={Int16Array,Uint8Array,Uint16Array,Uint32Array}, A={}; for(const [k,[t,off,len]] of Object.entries(H.dir)) A[k]=new kinds[t](buf,at+off,len);
  const f=(x,s)=>Float32Array.from(x,v=>v*s/32767), out={...H,...A,pos:f(A.pos,H.scale),dpos:f(A.dpos,H.scale)}, a=new Float32Array(H.verts*3), b=new Float32Array(H.verts*3); A.mi.forEach((v,i)=>{ for(let c=0;c<3;c++){ a[v*3+c]=A.ma[i*3+c]*H.move/32767; b[v*3+c]=A.mb[i*3+c]*H.move/32767; } }); return Object.assign(out,{fed:a,shut:b,fedJoints:H.fed}); }

const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]];
export const turned=([x,y,z])=>{ const s=[x,y,z].map(v=>Math.sin(v*rad/2)), c=[x,y,z].map(v=>Math.cos(v*rad/2)); return mul(mul([0,s[1],0,c[1]],[s[0],0,0,c[0]]),[0,0,s[2],c[2]]); };   // degrees, the same order as the app (YXZ)
// Turns per joint in degrees (added together) to bone numbers. root: {at:[x,y,z], pitch, yaw, roll: degrees, hinge: how high up he tips}
export function skeleton(D){ const J=D.joints, up=J.map(j=>j.parent??-1), id=Object.fromEntries(J.map((j,i)=>[j.name,i])), M=new Float32Array(J.length*12), Q=J.map(()=>[0,0,0,1]), P=J.map(()=>[0,0,0]);
  const turn=(q,v)=>{ const [x,y,z,w]=q, a=2*(y*v[2]-z*v[1]), b=2*(z*v[0]-x*v[2]), c=2*(x*v[1]-y*v[0]); return [v[0]+w*a+y*c-z*b,v[1]+w*b+z*a-x*c,v[2]+w*c+x*b-y*a]; };
  function set(E,root){ const rq=turned([root.pitch||0,root.yaw||0,root.roll||0]); J.forEach((j,i)=>{ const p=up[i], par=p<0?rq:Q[p], from=p<0?[0,root.hinge||0,0]:J[p].at, base=p<0?[root.at[0],root.at[1]+(root.hinge||0),root.at[2]]:P[p], d=turn(par,[j.at[0]-from[0],j.at[1]-from[1],j.at[2]-from[2]]); P[i]=[base[0]+d[0],base[1]+d[1],base[2]+d[2]]; const e=E[j.name]; Q[i]=e&&(e[0]||e[1]||e[2])?mul(par,turned(e)):par;
      const [x,y,z,w]=Q[i], o=i*12, r=[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]; for(let k=0;k<3;k++){ M[o+k*4]=r[k*3]; M[o+k*4+1]=r[k*3+1]; M[o+k*4+2]=r[k*3+2]; M[o+k*4+3]=P[i][k]-(r[k*3]*j.at[0]+r[k*3+1]*j.at[1]+r[k*3+2]*j.at[2]); } }); return M; }
  // Where the bones carry some points: out[i] = the weighted sum over its bones.
  function carry(rest,si,sw,out,list){ const n=list?list.length:rest.length/3; for(let k=0;k<n;k++){ const i=list?list[k]:k, x=rest[i*3],y=rest[i*3+1],z=rest[i*3+2]; let a=0,b=0,c=0; for(let q=i*4;q<i*4+4;q++){ const w=sw[q]; if(!w) continue; const o=si[q]*12; a+=w*(M[o]*x+M[o+1]*y+M[o+2]*z+M[o+3]); b+=w*(M[o+4]*x+M[o+5]*y+M[o+6]*z+M[o+7]); c+=w*(M[o+8]*x+M[o+9]*y+M[o+10]*z+M[o+11]); } out[k*3]=a/255; out[k*3+1]=b/255; out[k*3+2]=c/255; } return out; }
  return {set,carry,M,P,id}; }
