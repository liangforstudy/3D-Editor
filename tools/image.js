// Runs in the browser page: finds figures and coloured marks in a picture.
export async function pixels(url){ const im=new Image(); im.src=url; await im.decode(); const c=document.createElement('canvas'); c.width=im.width; c.height=im.height; const g=c.getContext('2d',{willReadFrequently:true}); g.fillStyle='#fff'; g.fillRect(0,0,c.width,c.height); g.drawImage(im,0,0); return {c,w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data}; }
// The backdrop as a smooth colour field (a quadratic in x and y per channel), fitted to the
// picture's edges first and then to everything that agrees with it.
export function backdrop({w,h,d}){ const B=(x,y)=>{ const u=x/w-.5,v=y/h-.5; return [1,u,v,u*u,u*v,v*v]; }; let C=null;
  const at=(x,y)=>{ const b=B(x,y); return C.map(c=>c.reduce((a,k,i)=>a+k*b[i],0)); };
  const fit=S=>{ const A=Array.from({length:6},()=>new Float64Array(9)); for(const [x,y] of S){ const b=B(x,y), i=(y*w+x)*4; for(let r=0;r<6;r++){ for(let c=0;c<6;c++) A[r][c]+=b[r]*b[c]; for(let c=0;c<3;c++) A[r][6+c]+=b[r]*d[i+c]; } }
    for(let r=0;r<6;r++) A[r][r]+=1e-6*S.length; for(let c=0;c<6;c++){ for(let r=0;r<6;r++) if(r!==c){ const k=A[r][c]/A[c][c]; for(let e=c;e<9;e++) A[r][e]-=k*A[c][e]; } } return [0,1,2].map(c=>A.map((row,r)=>row[6+c]/row[r])); };
  const st=Math.max(1,Math.round(Math.max(w,h)/300)), edge=[], all=[]; for(let y=0;y<h;y+=st) for(let x=0;x<w;x+=st){ all.push([x,y]); if(x<w*.02||x>w*.98||y<h*.02||y>h*.98) edge.push([x,y]); }
  const mid=[0,1,2].map(c=>edge.map(([x,y])=>d[(y*w+x)*4+c]).sort((a,b)=>a-b)[edge.length>>1]), off=(m,x,y)=>{ const i=(y*w+x)*4; return Math.hypot(d[i]-m[0],d[i+1]-m[1],d[i+2]-m[2]); };
  C=fit(edge.filter(([x,y])=>off(mid,x,y)<45)); for(let k=0;k<6;k++){ const S=all.filter(([x,y])=>off(at(x,y),x,y)<20); if(S.length>200) C=fit(S); } return at; }
// The figures = everything that can't be reached from the picture's edge across backdrop.
// Soft shadows count as backdrop: a little darker at a time, never lighter.
export function figureMask({w,h,d},tol,at){ const M=new Uint8Array(w*h).fill(1), dark=new Float32Array(w*h), q=[];
  const put=(x,y,from)=>{ const i=y*w+x; if(!M[i]) return; const b=at(x,y), r=d[i*4]-b[0],g=d[i*4+1]-b[1],s=d[i*4+2]-b[2], m=(r+g+s)/3, off=Math.hypot(r,g,s);
    if(off<tol||(m<0&&m>-60&&Math.hypot(r-m,g-m,s-m)<9&&Math.abs(m-from)<4)){ M[i]=0; dark[i]=m; q.push(i); } };
  for(let x=0;x<w;x++){ put(x,0,0); put(x,h-1,0); } for(let y=0;y<h;y++){ put(0,y,0); put(w-1,y,0); }
  for(let k=0;k<q.length;k++){ const i=q[k],x=i%w,y=(i/w)|0,m=dark[i]; if(x) put(x-1,y,m); if(x<w-1) put(x+1,y,m); if(y) put(x,y-1,m); if(y<h-1) put(x,y+1,m); }
  // A leak through a gap in a faint outline has a thin neck: only backdrop that can still be
  // reached from the edge after trimming 3 px off it counts, then those 3 px go back.
  const grow=(A,v)=>{ const B=A.slice(); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const i=y*w+x; if(A[i]!==v&&((x&&A[i-1]===v)||(x<w-1&&A[i+1]===v)||(y&&A[i-w]===v)||(y<h-1&&A[i+w]===v))) B[i]=v; } return B; };
  let T=M; for(let k=0;k<3;k++) T=grow(T,1); let F=new Uint8Array(w*h).fill(1), z=[]; const go=i=>{ if(!T[i]&&F[i]){ F[i]=0; z.push(i); } };
  for(let x=0;x<w;x++){ go(x); go((h-1)*w+x); } for(let y=0;y<h;y++){ go(y*w); go(y*w+w-1); }
  for(let k=0;k<z.length;k++){ const i=z[k],x=i%w; if(x) go(i-1); if(x<w-1) go(i+1); if(i>=w) go(i-w); if(i<w*(h-1)) go(i+w); }
  for(let k=0;k<3;k++){ F=grow(F,0); for(let i=0;i<w*h;i++) if(M[i]) F[i]=1; } return F; }
export function blobs(M,w,h,min){ const L=new Int32Array(w*h), out=[]; for(let s=0;s<w*h;s++){ if(!M[s]||L[s]) continue; const id=out.length+1, q=[s]; L[s]=id; let x0=w,x1=0,y0=h,y1=0; for(let k=0;k<q.length;k++){ const i=q[k],x=i%w,y=(i/w)|0; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w]) if(j>=0&&j<w*h&&M[j]&&!L[j]){ L[j]=id; q.push(j); } } out.push({x0,x1,y0,y1,px:q}); }
  return out.filter(b=>b.px.length>=min); }
export function runs(on,n){ const o=[]; let s=-1; for(let i=0;i<=n;i++){ const v=i<n&&on(i); if(v&&s<0) s=i; if(!v&&s>=0){ o.push([s,i]); s=-1; } } return o; }
export const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// Marks of one colour: a centre and an ellipse each, plus covering circles for odd shapes.
export function marks({w,h,d},M,colour,tol,min){ const c=hex(colour), K=new Uint8Array(w*h); for(let i=0;i<w*h;i++) K[i]=M[i]&&Math.hypot(d[i*4]-c[0],d[i*4+1]-c[1],d[i*4+2]-c[2])<tol?1:0;
  return blobs(K,w,h,min).map(b=>{ const n=b.px.length; let x=0,y=0,xx=0,yy=0,xy=0; for(const i of b.px){ x+=i%w; y+=(i/w)|0; } x/=n; y/=n; for(const i of b.px){ const a=i%w-x,e=((i/w)|0)-y; xx+=a*a; yy+=e*e; xy+=a*e; } xx/=n; yy/=n; xy/=n;
    const m=(xx+yy)/2, r=Math.hypot((xx-yy)/2,xy), a=2*Math.sqrt(m+r), s=2*Math.sqrt(Math.max(m-r,.1)), t=.5*Math.atan2(2*xy,xx-yy), o={x:x+.5,y:y+.5,a,b:s,dir:[Math.cos(t),Math.sin(t)],area:n};
    const set=new Set(b.px), depth=i=>{ let r=1; const X=i%w,Y=(i/w)|0; for(;r<200;r++){ const N=Math.max(8,r*4|0); for(let k=0;k<N;k++){ const j=Math.round(Y+Math.sin(k/N*6.2832)*r)*w+Math.round(X+Math.cos(k/N*6.2832)*r); if(!set.has(j)) return r; } } return r; };
    let inside=0; for(const i of b.px){ const p=i%w-x,q=((i/w)|0)-y, u=(p*o.dir[0]+q*o.dir[1])/a, v=(q*o.dir[0]-p*o.dir[1])/s; if(u*u+v*v<=1) inside++; }
    if(inside/n<.93&&n>min*4){ const D=b.px.map(i=>[i,depth(i)]).sort((p,q)=>q[1]-p[1]), pick=[]; for(const [i,r] of D){ if(pick.length>=16||r<2) break; const X=i%w,Y=(i/w)|0; if(pick.every(p=>Math.hypot(p[0]-X,p[1]-Y)>p[2]*.7)) pick.push([X+.5,Y+.5,r]); } o.circles=pick; }
    return o; }); }
