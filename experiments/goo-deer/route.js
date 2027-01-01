// route: she walks along a line drawn on the map and melts on the way, just like when you steer her. What is left is kept, so a scene can start with exactly that paint.
export const EDGE=2.45;   // as far out as a line may go
// The heat follows how far she has got: dots while she still has legs, a thick trail as a slug, and her head at the end of the line
export function createWalk(route){ const line=[]; for(let i=1;i<route.length;i++){ const [p,q]=[route[i-1],route[i]], l=Math.hypot(q[0]-p[0],q[1]-p[1]); for(let s=0;s<l;s+=.05) line.push([p[0]+(q[0]-p[0])*s/l,p[1]+(q[1]-p[1])*s/l]); } line.push(route.at(-1)); let k=0; const end=line.length-1, bend=Math.min(2.2,Math.max(.8,end*.05/9)),   // a short line: she waits until enough of her has melted, or it would all lie at the end
     W={at:0,start:[...line[0],end?Math.atan2(line[Math.min(end,6)][0]-line[0][0],line[Math.min(end,6)][1]-line[0][1]):0]};
  // steers her, and gives the heat she would like for this step. free: the heat isn't hers, so she just walks on, however much of her is left
  W.step=(actor,goo,free=false)=>{ while(k<end&&Math.hypot(line[k][0]-actor.x,line[k][1]-actor.z)<.22) k++; const x=line[k][0]-actor.x, z=line[k][1]-actor.z, l=Math.hypot(x,z)||1, there=k>=end; W.at=end?k/end:1; const want=.8*W.at**bend, late=want-goo.melted, pace=free?1:late>.06?0:late>.02?.35:1; actor.steer=there&&l<.2||!pace?null:[x/l*pace,z/l*pace]; return there?1.2:Math.min(1.2,Math.max(.02,.1+late*6)); };
  return W; }
// The paint as text or bytes: how many drops, then for each its place, size and colour
export const toBytes=s=>{ const b=new Uint8Array(4+s.n*8), d=new DataView(b.buffer); d.setUint32(0,s.n,true); for(let i=0;i<s.n;i++){ for(let c=0;c<3;c++) d.setInt16(4+i*8+c*2,Math.round(s.x[i*3+c]*8000),true); b[10+i*8]=Math.min(255,Math.round(s.size[i]*100)); b[11+i*8]=s.tone[i]; } return b; };
export const fromBytes=b=>{ const d=new DataView(b.buffer,b.byteOffset), n=d.getUint32(0,true), s={n,x:new Float32Array(n*3),size:new Float32Array(n),tone:new Uint8Array(n)}; for(let i=0;i<n;i++){ for(let c=0;c<3;c++) s.x[i*3+c]=d.getInt16(4+i*8+c*2,true)/8000; s.size[i]=b[10+i*8]/100; s.tone[i]=b[11+i*8]; } return s; };
export const toText=b=>{ let t=''; for(const v of b) t+=String.fromCharCode(v); return btoa(t); }, fromText=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
