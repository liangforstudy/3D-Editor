// Lines over the finished picture that go behind the characters and things in front of them, but never under the paint on the ground: the cameras and the frustum in Dev > Freecam.
// Each line is a strip with round ends, as wide on the screen as you say, near or far. It is compared with the depth of the picture, dot by dot.
import * as THREE from 'three';
const MAX=1200, LEFT=[-1,1,-1,1], SIDE=[-1,-1,1,1];
export function createLines(R,raw,cam){
  const geo=new THREE.InstancedBufferGeometry(), put=(name,n)=>{ const a=new THREE.InstancedBufferAttribute(new Float32Array(MAX*n),n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name,a); return a; };
  geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(LEFT.flatMap((x,i)=>[x,SIDE[i],0])),3)); geo.setIndex([0,1,2,2,1,3]); const a=put('a',3), b=put('b',3), ink=put('ink',4), how=put('how',2);
  const mat=raw({uniforms:{eye:{value:cam.matrixWorldInverse},lens:{value:cam.projectionMatrix},size:{value:new THREE.Vector2()},near:{value:cam.near},dash:{value:new THREE.Vector2()},deep:{value:null},what:{value:null},back:{value:new THREE.Matrix4()}},transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`in vec3 position,a,b; in vec4 ink; in vec2 how; uniform mat4 eye,lens; uniform vec2 size; uniform float near; flat out vec4 col; flat out vec2 A,B; flat out float r,dashed; out float z;
      void main(){ vec3 p=(eye*vec4(a,1.)).xyz, q=(eye*vec4(b,1.)).xyz; float n=-near; col=ink; r=how.x*.5; dashed=how.y; z=0.; A=B=vec2(0.); if(p.z>n&&q.z>n){ gl_Position=vec4(2.,2.,2.,1.); return; }
        if(p.z>n) p=mix(p,q,(p.z-n)/(p.z-q.z)); else if(q.z>n) q=mix(q,p,(q.z-n)/(q.z-p.z));   /* a line that goes past you is cut off there */
        vec4 P=lens*vec4(p,1.), Q=lens*vec4(q,1.); P/=P.w; Q/=Q.w; A=(P.xy*.5+.5)*size; B=(Q.xy*.5+.5)*size; vec2 d=B-A; float l=length(d); d=l>.001?d/l:vec2(1.,0.); float R=r+1.5;
        vec2 s=(position.x<0.?A-d*R:B+d*R)+vec2(-d.y,d.x)*R*position.y; z=(position.x<0.?P.z:Q.z)*.5+.5; gl_Position=vec4(s/size*2.-1.,0.,1.); }`,   // w is 1, so z runs evenly over the screen, as depth does
    fragmentShader:`flat in vec4 col; flat in vec2 A,B; flat in float r,dashed; in float z; uniform vec2 size,dash; uniform mat4 back; uniform sampler2D deep,what; out vec4 o;
      float open(ivec2 i){ i=clamp(i,ivec2(0),ivec2(size)-1); float d=texelFetch(deep,i,0).r; if(z<=d) return 1.; int k=int(texelFetch(what,i,0).a*255.+.5); if(k==23) return 1.; if(k!=18) return 0.;   /* paint on the ground (.09 in draw.js) hides nothing, and neither do its drops (.07) while they lie that low */
        vec4 p=back*vec4((vec2(i)+.5)/size*2.-1.,d*2.-1.,1.); return step(p.y/p.w,.135); }
      void main(){ vec2 d=B-A, g=gl_FragCoord.xy-A; float l=length(d); d=l>.001?d/l:vec2(1.,0.); float x=dot(g,d), y=dot(g,vec2(-d.y,d.x)), t=clamp(x,0.,l); if(dashed>.5){ float m=mod(t,dash.y), s=t-m; if(m>dash.x) t=m-dash.x<dash.y-m||s+dash.y>l?s+dash.x:s+dash.y; }
        float k=clamp(r+.5-length(vec2(x-t,y)),0.,1.); if(k<=0.) discard; ivec2 i=ivec2(gl_FragCoord.xy); k*=(open(i)*2.+open(i+ivec2(1,0))+open(i-ivec2(1,0))+open(i+ivec2(0,1))+open(i-ivec2(0,1)))/6.; if(k<=0.) discard; o=vec4(col.rgb,col.a*k); }`});
  const mesh=new THREE.Mesh(geo,mat), scene=new THREE.Scene(); mesh.frustumCulled=false; scene.add(mesh);
  // list: {a,b,w,col,dash}. a and b are places in the world, w and the dashes are in the page's dots, sharp is how many real ones go into one of those
  return (list,sharp,{depthTexture:deep,textures},W,H)=>{ const n=Math.min(MAX,list.length); if(!n) return; for(let i=0;i<n;i++){ const l=list[i]; a.setXYZ(i,l.a.x,l.a.y,l.a.z); b.setXYZ(i,l.b.x,l.b.y,l.b.z); ink.setXYZW(i,...l.col); how.setXY(i,l.w*sharp,l.dash?1:0); } for(const q of [a,b,ink,how]) q.needsUpdate=true; geo.instanceCount=n;
    const u=mat.uniforms; u.deep.value=deep; u.what.value=textures[1]; u.back.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse); u.size.value.set(W,H); u.dash.value.set(4,11).multiplyScalar(sharp); R.setRenderTarget(null); R.render(scene,cam); }; }
