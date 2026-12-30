// One body, and what plugs into it (the user, 2026-12-30: "maybe an api system that can hook into it when we add stuff on it").
// The skin is Mix's (../stage/bodies/halves.js): four halves on one line. Everything else he can do is an add-on, given to `use`:
//   {id,                      a short name
//    on: ()=>true or false,   is it doing something now? Only then is its code on the graphics chip, so what is off costs nothing
//    uniforms: {uName:{value}}, its numbers; textures too
//    per: half=>({uName:{value}}), the same, but different for each half. half: {name:'Cat' or 'Dog', side: 0 right, 1 left}
//    vertex: 'glsl',          its uniforms and functions
//    before: 'glsl',          once for each point, before the normal is used. May change objectNormal; who needs it as it was before the add-ons after him keeps a copy here (puff.js)
//    shape: 'glsl',           moves the point: changes `transformed`. bodyAt: where the point is on him standing, in metres.
//                             bodyPart: how much of it is head, arm and leg (x, y, z; what is left is trunk)
//    fragment, paint: 'glsl', its functions, and what changes diffuseColor. bodyFold=true: here the back of the skin is skin too, not the inside of him
//    shadow: 'glsl',          in the program that draws his shadow: may `discard`
//    tick: dt=>{} }           as time goes by
// They run in the order they were added, each on what the one before made. Names of its own: start them with its id, as all share one program.
const BODY=({T,halves})=>{ const list=[], skins=Object.values(halves.W).map(w=>({w,m:w.m,made:new Map()}));
 const put=(s,a,b)=>{ if(s.split(a).length!==2) throw Error('body: no place for an add-on at '+a); return s.replace(a,()=>a+b); };
 const wrap=(base,act,x)=>{ const depth=!!base.isMeshDepthMaterial, m=base.clone(); m.onBeforeCompile=s=>{ base.onBeforeCompile(s); const code=k=>act.map(a=>a[k]?(k==='vertex'||k==='fragment'?a[k]+'\n':`{ ${a[k]} }\n`):'').join('');
   for(const a of act) Object.assign(s.uniforms,a.uniforms||{},x.w.per?.[a.id]||{}); let v=s.vertexShader; const main='void main() {'; v=v.replace(main,()=>(depth?'#define DEPTH\n':'')+'vec3 bodyAt,bodyPart;\n'+code('vertex')+main+' bodyAt=vec3(rest.x*SGN,rest.yz); bodyPart=vec3(way.y,max(limb.y,limb.w),max(leg.y,leg.w));\n'); const ready='vec3 transformed=place(position);';
   if(depth) v=v.replace(ready,()=>'vec3 objectNormal=normal;\n'+code('before')+ready); /* the shadow's program has no direction of its own */ else v=put(v,'objectNormal=normalize(objectNormal);','\n'+code('before')); s.vertexShader=put(v,ready,'\n'+code('shape'));
   if(depth&&code('shadow')) s.fragmentShader=s.fragmentShader.replace(main,()=>code('fragment')+main+'\n'+code('shadow'));
   if(!depth){ s.fragmentShader=s.fragmentShader.replace(main,()=>'bool bodyFold=false;\n'+code('fragment')+main); s.fragmentShader=s.fragmentShader.replace('if(!gl_FrontFacing) outgoingLight','if(!gl_FrontFacing&&!bodyFold) outgoingLight'); s.fragmentShader=put(s.fragmentShader,'#include <color_fragment>','\n'+code('paint')); } };
  const key=base.customProgramCacheKey(); m.customProgramCacheKey=()=>key+' + '+act.map(a=>a.id).join(' '); return m; };
 const wear=x=>{ const act=list.filter(a=>a.on()), k=act.map(a=>a.id).join(' '); let q=x.made.get(k); if(!q){ const [plain]=x.w.skins; q=act.length?{material:wrap(plain.material,act,x),customDepthMaterial:wrap(plain.customDepthMaterial,act,x)}:plain; x.made.set(k,q); } if(x.m.material!==q.material) Object.assign(x.m,q); };
 return {list,use:a=>{ if(list.some(b=>b.id===a.id)) throw Error('there is an add-on '+a.id+' already'); list.push(a); for(const {w} of skins) (w.per||={})[a.id]=a.per?.({name:w.name,side:w.side})||{}; return a; },
  // before each picture: every skin gets the program for what is on
  dress:()=>skins.forEach(wear), tick:dt=>{ for(const a of list) a.tick?.(dt); }}; };
