// Pattern F, where the two meet: clay fingers, a fade, the dog's spots shrinking into the cat.
const h=(a,b,c)=>{ let n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453; return n-Math.floor(n); }, sm=t=>t*t*(3-2*t), noise=(x,y,z)=>{ const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),u=sm(x-X),v=sm(y-Y),w=sm(z-Z); let r=0; for(let i=0;i<8;i++){ const a=i&1,b=i>>1&1,c=i>>2; r+=h(X+a,Y+b,Z+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w); } return r*2-1; };
const fade=y=>Math.min(1,Math.max(0,(1.5-y)/.08));
const finger=p=>{ const f=fade(p[1]), y=p[1]+Math.abs(p[0])*.9; return (noise(y*11,p[2]*3+4,1)*.13+noise(y*24,p[2]*7,5)*.045)*f; };
const SP=[]; for(let i=0;i<900&&SP.length<34;i++){ const a=h(i,1,1)**1.5*.21+.012, q=[-a,.76+h(i,2,1)*.7,(h(i,3,1)<.5?-1:1)*.13], r=(.021-.075*a)*(.75+.5*h(i,4,1)); if(r<.004||SP.some(o=>Math.hypot(o[0]-q[0],o[1]-q[1],o[2]-q[2])<o[3]+r+.026)) continue; SP.push([...q,r,.75+.6*h(i,6,1)]); }
const lin=h=>[1,3,5].map(i=>{ const x=parseInt(h.slice(i,i+2),16)/255; return x<=.04045?x/12.92:((x+.055)/1.055)**2.4; });
export {h,noise,finger,fade,SP,lin};
