// The soft divide (pattern F: clay fingers, fade, the dog's spots shrinking into the cat), for both scenes of the cat-and-dog page. uSoft 0 is the hard straight line, 1 the softest.
// d is how far a point is past the line, towards the dog; p is where it is on the body.
export const SOFT=`
uniform float uSoft;
float h31(vec3 q){ q=fract(q*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float n31(vec3 q){ vec3 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z)*2.-1.; }
float fadeUp(float y){ return clamp((1.5-y)/.08,0.,1.); }
float softLine(float d,vec3 p,float a,float lw){ float f=fadeUp(p.y), k=smoothstep(0.,.45,a), y=p.y+abs(d)*.9, fg=(n31(vec3(y*11.+7.,p.z*3.+9.,1.))*.13+n31(vec3(y*24.+3.,p.z*7.+5.,5.))*.045)*f*k, w=max(lw,.15*smoothstep(.15,1.,a)*f); return smoothstep(-w,w,d-fg); }
// dog spots on the cat's side: smaller the further they get. Little balls of black all through the body, so they come out round on arms and tails too
float strays(float d,vec3 p,float a){ float x=min(d,0.), big=.026+.085*x; if(d>0.||big<.004) return 0.; float s=0.; vec3 q=p/.062, c=floor(q-.5); for(int i=0;i<8;i++){ vec3 g=c+vec3(i&1,(i>>1)&1,(i>>2)&1); float r1=h31(g+50.), r2=h31(g+71.), r3=h31(g+93.); s=max(s,1.-smoothstep(.84,1.08,length((q-g-.25-.5*vec3(r1,r2,r3))*.062)/(big*(.65+.5*r3)))); } return s*(1.-smoothstep(-.035,0.,d))*smoothstep(.1,.6,a)*fadeUp(p.y); }
vec3 blendSkin(vec3 cat,vec3 dog,float t,float a){ vec3 c=mix(cat,dog,t); float m=.55*a*4.*t*(1.-t), g=dot(c,vec3(.3333)); return max(vec3(0.),mix(vec3(g),c,1.+m)); } // a little richer in the middle, so it doesn't turn muddy
`;
